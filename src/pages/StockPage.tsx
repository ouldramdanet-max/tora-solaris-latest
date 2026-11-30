import { useEffect, useMemo, useState, type FormEvent } from "react";
import JsBarcode from "jsbarcode";
import {
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  Barcode,
  ChevronLeft,
  ChevronRight,
  Download,
  PackageCheck,
  PackagePlus,
  Plus,
  Printer,
  ScanBarcode,
  FolderTree,
  TriangleAlert,
} from "lucide-react";
import { trpc } from "@/providers/trpc";
import { SmartSearchBox } from "@/components/SmartSearchBox";
import { usePreferences } from "@/lib/preferences";
import { Modal } from "@/components/Modal";
import { CatalogClassificationFields } from "@/components/CatalogClassificationFields";
import { CatalogReferences } from "@/components/CatalogReferences";
import type { Session } from "@contracts/session";

const PAGE_SIZE = 50;
type StockTab = "items" | "references" | "movements" | "alerts" | "scan" | "direction" | "tree";
const emptyItem = {
  reference: "",
  designation: "",
  category: "",
  subcategory: "",
  familyCode: "",
  subfamilyCode: "",
  categoryCode: "",
  categoryLabel: "",
  supplierReference: "",
  buyer: "",
  supplier: "",
  assignment: "",
  oldFamily: "",
  oldSubfamily: "",
  barcode: "",
  unit: "U",
  quantity: 0,
  minStock: 0,
  site: "Magasin central",
};
const emptyMovement = {
  itemId: 0,
  type: "entry" as "entry" | "exit" | "transfer" | "adjustment",
  quantity: 1,
  fromSite: "",
  toSite: "",
  note: "",
};

function downloadText(content: string, name: string, type = "text/csv;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function StockPage({ session }: { session: Session }) {
  const { t } = usePreferences();
  const utils = trpc.useUtils();
  const itemsQuery = trpc.stock.items.useQuery();
  const movementsQuery = trpc.stock.movements.useQuery();
  const [tab, setTab] = useState<StockTab>("items");
  const [scanCode, setScanCode] = useState("");
  const [scannedId, setScannedId] = useState(0);
  const [treeOpen, setTreeOpen] = useState("");
  const barcodeSvgRef = { current: null as SVGSVGElement | null };
  const bonsQuery = trpc.workspace.records.useQuery({ module: "bons" });
  const bons = (bonsQuery.data || []) as Array<{ id: number; title: string; status: string; data: Record<string, unknown> }>;
  const [query, setQuery] = useState("");
  const [catalogFilter, setCatalogFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [showItem, setShowItem] = useState(false);
  const [showMovement, setShowMovement] = useState(false);
  const [printError, setPrintError] = useState("");
  const [itemForm, setItemForm] = useState(emptyItem);
  const [movementForm, setMovementForm] = useState(emptyMovement);
  const items = itemsQuery.data || [];
  const historicalCount = items.filter(item => item.catalogStatus === "historical").length;
  const needsReviewCount = items.filter(item => item.catalogStatus === "needs_review").length;
  const canRestoreCanonicalCatalog =
    session.organization.name.trim().toLocaleLowerCase("fr-FR") === "betobag" &&
    (historicalCount < 801 || needsReviewCount < 151);
  const filtered = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return items.filter(item => {
      const haystack = `${item.reference} ${item.designation} ${item.site} ${item.category} ${item.subcategory || ""} ${item.barcode || ""} ${JSON.stringify(item.sourceData || {})}`.toLocaleLowerCase();
      const matchesQuery = !needle || haystack.includes(needle);
      const matchesFilter =
        catalogFilter === "all" ||
        item.catalogStatus === catalogFilter ||
        (catalogFilter === "untracked" && !item.stockTracked);
      return matchesQuery && matchesFilter;
    });
  }, [items, query, catalogFilter]);
  const lowStock = useMemo(
    () => items.filter(item => item.stockTracked && item.quantity <= item.minStock),
    [items]
  );
  const ruptures = useMemo(() => items.filter(item => item.stockTracked && item.quantity <= 0), [items]);
  const trackedItems = useMemo(() => items.filter(item => item.stockTracked), [items]);
  const scannedItem = useMemo(() => items.find(item => item.id === scannedId) || null, [items, scannedId]);
  const itemMovements = useMemo(() => (movementsQuery.data || []).filter(movement => movement.itemId === scannedId).slice(0, 8), [movementsQuery.data, scannedId]);
  const scanLookup = (code: string) => {
    const clean = code.replace(/^\*+|\*+$/g, "").trim().toLocaleLowerCase("fr-FR");
    if (clean.length < 2) return 0;
    const exact = items.find(item => (item.barcode || "").toLocaleLowerCase("fr-FR") === clean || item.reference.toLocaleLowerCase("fr-FR") === clean);
    if (exact) return exact.id;
    const prefix = items.find(item => item.reference.toLocaleLowerCase("fr-FR").startsWith(clean) || (item.barcode || "").toLocaleLowerCase("fr-FR").startsWith(clean));
    return prefix ? prefix.id : 0;
  };
  const direction = useMemo(() => {
    const sorties = bons.filter(bon => (bon.data as { documentType?: string }).documentType === "sortie");
    let lignesSortie = 0, valeurSorties = 0;
    const byNature = new Map<string, { lignes: number; quantite: number; valeur: number }>();
    const byCause = new Map<string, number>();
    const byType = new Map<string, number>();
    const bump = (map: Map<string, { lignes: number; quantite: number; valeur: number }>, key: string, qty: number, val: number) => {
      const entry = map.get(key) || { lignes: 0, quantite: 0, valeur: 0 };
      entry.lignes += 1; entry.quantite += qty; entry.valeur += val;
      map.set(key, entry);
    };
    sorties.forEach(bon => {
      const data = bon.data as { nature?: string; cause?: string; interventionType?: string; lines?: Array<{ quantity?: number; unitPrice?: number; nature?: string }> };
      const keyType = data.interventionType || "—";
      byType.set(keyType, (byType.get(keyType) || 0) + 1);
      const keyCause = data.cause || "—";
      byCause.set(keyCause, (byCause.get(keyCause) || 0) + 1);
      (Array.isArray(data.lines) ? data.lines : []).forEach(line => {
        const qty = Number(line.quantity || 0);
        const val = qty * Number(line.unitPrice || 0);
        lignesSortie += 1; valeurSorties += val;
        bump(byNature, line.nature || data.nature || "—", qty, val);
      });
    });
    const exitMovements = (movementsQuery.data || []).filter(movement => movement.type === "exit").length;
    return { sorties: sorties.length, lignesSortie, valeurSorties, exitMovements, byNature, byCause, byType, sansDate: sorties.filter(bon => !(bon.data as { date?: string }).date).length };
  }, [bons, movementsQuery.data]);
  const codeTree = useMemo(() => {
    const tree = new Map<string, { subfamilies: Map<string, number>; code: string }>();
    items.forEach(item => {
      const metadata = (item.sourceData || {}) as Record<string, unknown>;
      const family = item.category || "—";
      const entry = tree.get(family) || { subfamilies: new Map<string, number>(), code: String(metadata.familyCode || "") };
      const sub = item.subcategory || "—";
      entry.subfamilies.set(sub, (entry.subfamilies.get(sub) || 0) + 1);
      if (!entry.code && metadata.familyCode) entry.code = String(metadata.familyCode);
      tree.set(family, entry);
    });
    return [...tree.entries()].sort((a, b) => b[1].subfamilies.size - a[1].subfamilies.size);
  }, [items]);
  useEffect(() => {
    if (!barcodeSvgRef.current || !scannedItem?.barcode) return;
    try {
      JsBarcode(barcodeSvgRef.current, scannedItem.barcode, { format: "CODE128", displayValue: true, fontSize: 15, height: 52, margin: 4 });
    } catch { /* format non supporté */ }
  }, [scannedItem]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  useEffect(() => setPage(1), [query, catalogFilter]);
  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  async function refresh() {
    await Promise.all([
      utils.stock.items.invalidate(),
      utils.stock.movements.invalidate(),
      utils.workspace.summary.invalidate(),
      utils.governance.dataQuality.invalidate(),
    ]);
  }
  const createItem = trpc.stock.createItem.useMutation({
    onSuccess: async () => {
      setShowItem(false);
      setItemForm(emptyItem);
      await refresh();
    },
  });
  const addMovement = trpc.stock.addMovement.useMutation({
    onSuccess: async () => {
      setShowMovement(false);
      setMovementForm(emptyMovement);
      await refresh();
    },
  });
  const restoreCatalog = trpc.stock.restoreCanonicalCatalog.useMutation({
    onSuccess: async () => {
      await refresh();
    },
  });

  function submitItem(event: FormEvent) {
    event.preventDefault();
    createItem.mutate(itemForm);
  }
  function submitMovement(event: FormEvent) {
    event.preventDefault();
    addMovement.mutate({
      ...movementForm,
      itemId: Number(movementForm.itemId),
      quantity: Number(movementForm.quantity),
    });
  }
  function openMovement(itemId = 0, type: typeof movementForm.type = "entry") {
    const item = items.find(entry => entry.id === itemId);
    setMovementForm({ ...emptyMovement, itemId, type, fromSite: item?.site || "" });
    setShowMovement(true);
  }
  function exportCsv() {
    const escape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;
    const csv = [
      "Reference;Code_barres;Designation;Code_famille;Famille;Code_sous_famille;Sous_famille;Code_categorie;Categorie;Ref_fournisseur;Acheteur;Fournisseur;Affectation;Ancienne_famille;Ancienne_sous_famille;Unite;Quantite;Seuil;Inventaire_confirme;Statut_catalogue;Site",
      ...filtered.map(item => {
        const metadata = (item.sourceData || {}) as Record<string, unknown>;
        return [
          item.reference,
          item.barcode,
          item.designation,
          metadata.familyCode,
          item.category,
          metadata.subfamilyCode,
          item.subcategory,
          metadata.categoryCode,
          metadata.categoryLabel,
          metadata.supplierReference,
          metadata.buyer,
          metadata.supplier,
          metadata.assignment,
          metadata.oldFamily,
          metadata.oldSubfamily,
          item.unit,
          item.stockTracked ? item.quantity : "",
          item.minStock,
          item.stockTracked ? "oui" : "non",
          item.catalogStatus,
          item.site,
        ].map(escape).join(";");
      }),
    ].join("\n");
    downloadText("\ufeff" + csv, "TORA_CATALOGUE_UNIFIE.csv");
  }
  function printBarcodes() {
    setPrintError("");
    const printable = filtered.filter(item => item.barcode);
    if (!printable.length) {
      setPrintError(t("لا توجد باركودات ضمن النتائج.", "Aucun code-barres dans les résultats.", "No barcodes in these results.", "Ulac corrades deg igmuḍa."));
      return;
    }
    const popup = window.open("", "_blank", "width=1000,height=760");
    if (!popup) {
      setPrintError(t("اسمح بالنوافذ المنبثقة ثم أعد المحاولة.", "Autorisez la fenêtre d’impression puis réessayez.", "Allow the print window and try again.", "Sireg asfaylu n tsedda syen εreḍ tikelt nniḍen."));
      return;
    }
    const escapeHtml = (value: string) => value.replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character] || character);
    const labels = printable.map(item => {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      try {
        JsBarcode(svg, item.barcode as string, { format: "CODE128", displayValue: true, fontSize: 14, height: 48, margin: 0 });
      } catch {
        return "";
      }
      return `<article><strong>${escapeHtml(item.designation)}</strong><span>${escapeHtml(item.reference)} · ${escapeHtml(item.category)}</span>${svg.outerHTML}</article>`;
    }).join("");
    popup.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>TORA — Codes-barres</title><style>body{font-family:Arial,sans-serif;margin:20px;color:#111}header{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #111;padding-bottom:12px}button{padding:10px 16px}main{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:16px}article{break-inside:avoid;border:1px solid #bbb;padding:10px;min-height:120px;text-align:center}article strong,article span{display:block;min-height:32px;font-size:11px}article span{color:#555;font-size:9px;min-height:24px}article svg{max-width:100%;height:58px}@media print{header button{display:none}body{margin:6mm}main{gap:3mm}article{padding:2mm}}</style></head><body><header><div><h1>TORA NEXUS</h1><p>${printable.length} codes-barres · Catalogue TORA</p></div><button onclick="window.print()">Imprimer</button></header><main>${labels}</main><script>window.addEventListener('load',()=>setTimeout(()=>window.print(),350))<\/script></body></html>`);
    popup.document.close();
  }

  const catalogLabel = (status: string) =>
    status === "historical"
      ? t("أرشيف أصلي", "Archive d’origine", "Original archive", "Aḥraz amezwaru")
      : status === "needs_review"
        ? t("مراجعة الفهرس", "À classer", "Needs classification", "Ad yettwasenkec")
        : t("جديد", "Natif", "Native", "Aqbayli");

  return (
    <div className="native-page page-enter">
      <div className="page-heading">
        <div>
          <span className="system-kicker">TORA / STOCK + CATALOGUE UNIFIÉ</span>
          <h1>{t("المخزون والكتالوج الموحّد", "Stock et catalogue unifiés", "Unified stock and catalog", "Amasal d wamuɣ unifiyé")}</h1>
          <p>{t(`${historicalCount} قطعة أصلية و${needsReviewCount} فهرسًا للمراجعة، مع الباركود والعائلات والكميات المؤكدة فقط.`, `${historicalCount} articles originaux et ${needsReviewCount} références à classer, avec codes-barres, familles et seules les quantités confirmées.`, `${historicalCount} original items and ${needsReviewCount} records for review, with barcodes, families, and confirmed quantities only.`, `${historicalCount} n yiɣerfan u ${needsReviewCount} n tferkit i usenkec, s tengilt n wumuɣ d yighlan.`)}</p>
        </div>
        <div className="heading-actions">
          {canRestoreCanonicalCatalog && <button className="primary-button" disabled={restoreCatalog.isPending} onClick={() => {
            if (window.confirm(t("ستُستعاد المراجع الناقصة من كتالوج BETOBAG الأصلي مع باركوداتها. لن تتغير الكميات أو الأصناف الحالية. هل تريد المتابعة؟", "Restaurer les références manquantes du catalogue BETOBAG avec leurs codes-barres ? Les quantités et les articles actuels seront conservés.", "Restore the missing BETOBAG catalog records and their barcodes? Current quantities and items will be preserved.", "Ad d-ttwassugen tiferkiyin ukṣuṣen n wamuɣ BETOBAG s corrades-nsen? Amasal d yiɣerfan imiranen ur ad ttubedlen."))) {
              restoreCatalog.mutate();
            }
          }}><PackagePlus size={16} />{restoreCatalog.isPending ? t("جارٍ الاستعادة…", "Restauration…", "Restoring…", "Asugem…") : t("استعادة 952 مرجعًا وباركوداتها", "Restaurer les 952 références et codes-barres", "Restore 952 records and barcodes", "Ssugen 952 n tferkiyin d corrades")}</button>}
          <button className="secondary-button" onClick={exportCsv}><Download size={16} />{t("تصدير CSV", "Exporter CSV", "Export CSV", "Sufeɣ CSV")}</button>
          <button className="secondary-button" onClick={printBarcodes}><Printer size={16} />{t("طباعة الباركود", "Imprimer les codes", "Print barcodes", "Seḍwaṛ corrades")}</button>
          <button className="secondary-button" onClick={() => openMovement()}><ArrowLeftRight size={16} />{t("حركة مخزون", "Mouvement", "Stock movement", "Asenkec n usmas")}</button>
          <button className="primary-button" onClick={() => setShowItem(true)}><Plus size={16} />{t("صنف جديد", "Nouvel article", "New item", "Aɣerfu amaynut")}</button>
        </div>
      </div>
      {printError && <div className="form-error">{printError}</div>}
      {restoreCatalog.error && <div className="form-error">{restoreCatalog.error.message}</div>}
      {restoreCatalog.data && <div className="success-banner">{t(`تمت استعادة ${restoreCatalog.data.imported} مرجعًا، وتخطي ${restoreCatalog.data.skipped} موجودًا مسبقًا. الإجمالي الآن ${restoreCatalog.data.total} مع ${restoreCatalog.data.uniqueBarcodes} باركودًا فريدًا.`, `${restoreCatalog.data.imported} références restaurées et ${restoreCatalog.data.skipped} déjà présentes. Total : ${restoreCatalog.data.total}, avec ${restoreCatalog.data.uniqueBarcodes} codes-barres uniques.`, `${restoreCatalog.data.imported} records restored and ${restoreCatalog.data.skipped} already present. Total: ${restoreCatalog.data.total}, with ${restoreCatalog.data.uniqueBarcodes} unique barcodes.`, `${restoreCatalog.data.imported} n tferkiyin ttussugen, ${restoreCatalog.data.skipped} yellan yakan. Aḥrud: ${restoreCatalog.data.total}, s ${restoreCatalog.data.uniqueBarcodes} corrades imaynuten.`)}</div>}
      <div className="inline-metrics">
        <div><span>{t("إجمالي الفهارس", "Références catalogue", "Catalog records", "Tiferkiyin")}</span><strong>{items.length}</strong></div>
        <div><span>{t("الأرشيف الأصلي", "Archives d’origine", "Original archives", "Iḥrazen imenzayen")}</span><strong>{items.filter(item => item.catalogStatus === "historical").length}</strong></div>
        <div><span>{t("تحتاج تصنيفًا", "À classer", "To classify", "Ad ttwasenkecen")}</span><strong>{items.filter(item => item.catalogStatus === "needs_review").length}</strong></div>
        <div><span>{t("تحتاج جردًا", "Inventaire à confirmer", "Inventory pending", "Ad ttwasenqaden")}</span><strong>{items.filter(item => !item.stockTracked).length}</strong></div>
        <div className={lowStock.length ? "warning" : ""}><span>{t("تحت الحد الأدنى", "Sous le seuil", "Below minimum", "Ddaw n uñaṭṭaf")}</span><strong>{lowStock.length}</strong></div>
      </div>
      <div className="content-surface">
        <div className="surface-toolbar catalog-toolbar">
          <div className="segmented-tabs" role="tablist">
            <button className={tab === "items" ? "active" : ""} onClick={() => setTab("items")}>{t("الكتالوج", "Catalogue", "Catalog", "Amaɣrud")}</button>
            <button className={tab === "references" ? "active" : ""} onClick={() => setTab("references")}>{t("التصنيف والمشتريات", "Classification et achats", "Classification and purchases", "Aseggem d tiɣi")}</button>
            <button className={tab === "movements" ? "active" : ""} onClick={() => setTab("movements")}>{t("الحركات", "Mouvements", "Movements", "Asenkec")}</button>
            <button className={tab === "alerts" ? "active" : ""} onClick={() => setTab("alerts")}>{t("التنبيهات", "Alertes", "Alerts", "Ilɣa")} {lowStock.length > 0 && <b>{lowStock.length}</b>}</button>
            <button className={tab === "scan" ? "active" : ""} onClick={() => setTab("scan")}>{t("محطة المسح", "Station scan", "Scan station", "Asmel n uskan")}</button>
            <button className={tab === "direction" ? "active" : ""} onClick={() => setTab("direction")}>{t("لوحة المدير", "Tableau de bord", "Director board", "Tafelwit n wemda")}</button>
            <button className={tab === "tree" ? "active" : ""} onClick={() => setTab("tree")}>{t("شجرة الأكواد", "Arbre des codes", "Code tree", "Izerb n yikodyan")}</button>
          </div>
          {["items", "alerts"].includes(tab) && <>
            <SmartSearchBox value={query} onChange={setQuery} placeholder={t("اكتب حرفين — مرجع أو باركود…", "Deux lettres — référence ou code-barres…")} />
            <select className="catalog-filter" value={catalogFilter} onChange={event => setCatalogFilter(event.target.value)} aria-label={t("فلترة الكتالوج", "Filtrer le catalogue", "Filter catalog", "Isem n wamuɣ")}>
              <option value="all">{t("كل الفهارس", "Tout le catalogue", "All records", "Akk tiferkiyin")}</option>
              <option value="historical">{t(`الأرشيف الأصلي — ${historicalCount}`, `Archives d’origine — ${historicalCount}`, `Original archives — ${historicalCount}`, `Iḥrazen imenzayen — ${historicalCount}`)}</option>
              <option value="needs_review">{t(`تحتاج مراجعة — ${needsReviewCount}`, `À classer — ${needsReviewCount}`, `Needs review — ${needsReviewCount}`, `Ad ttwasenkecen — ${needsReviewCount}`)}</option>
              <option value="native">{t("الأصناف الجديدة", "Articles natifs", "Native items", "Iɣerfan imaynuten")}</option>
              <option value="untracked">{t("يحتاج جردًا", "Inventaire à confirmer", "Inventory pending", "Asenqad yettraǧun")}</option>
            </select>
          </>}
        </div>
        {(itemsQuery.isLoading || movementsQuery.isLoading) && <div className="loading-table">{t("جارٍ تحميل بيانات المخزون…", "Chargement du stock…", "Loading stock…", "Asider n usmas…")}</div>}
        {itemsQuery.error && <div className="form-error">{itemsQuery.error.message}</div>}
        {tab === "items" && <>
          <div className="data-table-wrap">
            <table className="data-table catalog-table">
              <thead><tr><th>{t("المرجع / الباركود", "Référence / code", "Reference / barcode", "Tasmektit / tangalt")}</th><th>{t("الصنف", "Désignation", "Item", "Aɣerfu")}</th><th>{t("العائلة", "Famille", "Family", "Tawacult")}</th><th>{t("الموقع", "Site", "Site", "Asmel")}</th><th>{t("الرصيد", "Solde", "Balance", "Amasal")}</th><th>{t("الفهرس", "Catalogue", "Catalog", "Amaɣrud")}</th><th>{t("المخزون", "Stock", "Stock", "Amasal")}</th><th></th></tr></thead>
              <tbody>{visible.map(item => <tr key={item.id}>
                <td><strong className="mono">{item.reference}</strong><small className="cell-subtitle mono barcode-text"><Barcode size={13} />{item.barcode || "—"}</small></td>
                <td><strong>{item.designation}</strong></td>
                <td>{item.category}<small className="cell-subtitle">{item.subcategory || "—"}</small></td>
                <td>{item.site}</td>
                <td className="quantity-cell">{item.stockTracked ? <><strong>{item.quantity}</strong> {item.unit}<small>min. {item.minStock}</small></> : <span className="muted-copy">— {item.unit}</span>}</td>
                <td><span className={`status-badge catalog-${item.catalogStatus}`}>{catalogLabel(item.catalogStatus)}</span></td>
                <td><span className={`status-badge ${!item.stockTracked || item.quantity <= item.minStock ? "warning" : "success"}`}>{!item.stockTracked ? t("يحتاج جردًا", "À inventorier", "Inventory needed", "Asenqad yettraǧa") : item.quantity <= item.minStock ? t("منخفض", "Bas", "Low", "Meẓẓi") : t("آمن", "Sain", "Healthy", "Ih")}</span></td>
                <td><div className="row-actions"><button onClick={() => openMovement(item.id, "entry")} title={t("إدخال", "Entrée", "Entry", "Anekcam")}><ArrowDownToLine size={15} /></button><button onClick={() => openMovement(item.id, "exit")} title={t("إخراج", "Sortie", "Issue", "Tuffɣa")}><ArrowUpFromLine size={15} /></button><button onClick={() => openMovement(item.id, "transfer")} title={t("تحويل", "Transfert", "Transfer", "Asenkec")}><ArrowLeftRight size={15} /></button></div></td>
              </tr>)}</tbody>
            </table>
            {!filtered.length && !itemsQuery.isLoading && <div className="empty-state"><PackageCheck size={32} /><strong>{t("لا توجد أصناف مطابقة", "Aucun article correspondant", "No matching items", "Ulac igmaḍ")}</strong></div>}
          </div>
          <div className="pagination-bar"><span>{filtered.length} {t("نتيجة", "résultats", "results", "igmaḍ")}</span><div><button className="icon-button" disabled={page <= 1} onClick={() => setPage(value => value - 1)} aria-label={t("السابق", "Précédent", "Previous", "Zdat")}><ChevronLeft size={17} /></button><strong>{page} / {pageCount}</strong><button className="icon-button" disabled={page >= pageCount} onClick={() => setPage(value => value + 1)} aria-label={t("التالي", "Suivant", "Next", "D waya")}><ChevronRight size={17} /></button></div></div>
        </>}
        {tab === "references" && <CatalogReferences canImport={["owner", "admin"].includes(session.role)} />}
        {tab === "movements" && <div className="data-table-wrap"><table className="data-table"><thead><tr><th>{t("التاريخ", "Date", "Date", "Azemz")}</th><th>{t("الصنف", "Article", "Item", "Aɣerfu")}</th><th>{t("النوع", "Type", "Type", "Anaw")}</th><th>{t("الكمية", "Quantité", "Quantity", "Amasal")}</th><th>{t("من / إلى", "De / Vers", "From / To", "Seg / ɣer")}</th><th>{t("المستخدم", "Utilisateur", "User", "Aseqdac")}</th></tr></thead><tbody>{movementsQuery.data?.map(movement => <tr key={movement.id}><td>{new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "short" }).format(new Date(movement.createdAt))}</td><td><strong>{movement.item}</strong><small className="cell-subtitle mono">{movement.reference}</small></td><td><span className={`movement-type type-${movement.type}`}>{movement.type}</span></td><td><strong>{movement.type === "exit" ? "−" : "+"}{movement.quantity}</strong></td><td>{movement.fromSite || "—"}{movement.toSite ? ` → ${movement.toSite}` : ""}</td><td>{movement.actor || "TORA"}</td></tr>)}</tbody></table>{!movementsQuery.data?.length && !movementsQuery.isLoading && <div className="empty-state"><ArrowLeftRight size={32} /><strong>{t("لا توجد حركات بعد", "Aucun mouvement enregistré", "No movements yet", "Ulac asenkec")}</strong><button className="secondary-button" onClick={() => openMovement()}>{t("تسجيل أول حركة", "Enregistrer un mouvement", "Record a movement", "Aru asenkec")}</button></div>}</div>}
        {tab === "alerts" && <div className="alert-grid">{lowStock.map(item => <div className="stock-alert" key={item.id}><TriangleAlert size={21} /><div><strong>{item.designation}</strong><span className="mono">{item.reference}</span><small>{item.site} · {t("الحد الأدنى", "Seuil", "Minimum", "Añaṭṭaf")} {item.minStock} {item.unit}</small></div><div className="alert-stock"><strong>{item.quantity}</strong><span>{item.unit}</span></div><button className="secondary-button" onClick={() => openMovement(item.id, "entry")}><PackagePlus size={15} />{t("تزويد", "Réapprovisionner", "Replenish", "Asemrem")}</button></div>)}{!lowStock.length && <div className="empty-state"><PackageCheck size={34} /><strong>{t("لا توجد نواقص مؤكدة", "Aucune rupture confirmée", "No confirmed shortages", "Ulac tḥuzant")}</strong></div>}</div>}
        {tab === "scan" && <div className="scan-station">
          <form className="scan-form" onSubmit={event => { event.preventDefault(); setScannedId(scanLookup(scanCode)); }}>
            <ScanBarcode size={20} />
            <input autoFocus value={scanCode} onChange={event => setScanCode(event.target.value)} placeholder={t("امسح أو اكتب BB-0001 ثم Enter…", "Scannez ou tapez BB-0001 puis Entrée…", "Scan or type BB-0001 then Enter…", "Sken neɣ aru BB-0001 syen Enter…")} />
            <button className="primary-button" type="submit">{t("بحث", "Rechercher", "Search", "Nadi")}</button>
          </form>
          {scannedItem ? <div className="scan-result">
            <div className="scan-card">
              <div className="scan-head"><div><span className="system-kicker">{t("بطاقة المادة الفورية", "Fiche article instantanée", "Instant item card", "Tafelwit n wuɣerfu srid")}</span><h2>{scannedItem.designation}</h2><p className="mono">{scannedItem.reference} · {scannedItem.barcode}</p></div><svg ref={node => { barcodeSvgRef.current = node; }} /></div>
              <div className="inline-metrics">
                <div><span>{t("العائلة", "Famille", "Family", "Tawacult")}</span><strong className="scan-value">{scannedItem.category}</strong></div>
                <div><span>{t("النوع", "Sous-famille", "Sub-family", "Tawacult tameẓẓyt")}</span><strong className="scan-value">{scannedItem.subcategory || "—"}</strong></div>
                <div><span>{t("الرصيد الحالي", "Stock actuel", "Current stock", "Amasal amiran")}</span><strong className="scan-value">{scannedItem.stockTracked ? `${scannedItem.quantity} ${scannedItem.unit}` : t("جرد مطلوب", "Inventaire requis", "Inventory required", "Asenqad yettraǧa")}</strong></div>
                <div><span>{t("الحد الأدنى", "Seuil", "Minimum", "Añaṭṭaf")}</span><strong className="scan-value">{scannedItem.minStock} {scannedItem.unit}</strong></div>
                <div><span>{t("حالة التنبيه", "Alerte achat", "Purchase alert", "Alɣu n tiɣi")}</span><strong className={`scan-value ${!scannedItem.stockTracked ? "" : scannedItem.quantity <= 0 ? "text-danger" : scannedItem.quantity <= scannedItem.minStock ? "text-warning" : "text-success"}`}>{!scannedItem.stockTracked ? t("غير مؤكد", "Non confirmé", "Unconfirmed", "Ur yettwasenqad") : scannedItem.quantity <= 0 ? "RUPTURE" : scannedItem.quantity <= scannedItem.minStock ? "STOCK CRITIQUE" : "OK"}</strong></div>
              </div>
              <div className="scan-actions"><button className="secondary-button" onClick={() => openMovement(scannedItem.id, "entry")}><ArrowDownToLine size={15} />{t("إدخال", "Entrée", "Entry", "Anekcam")}</button><button className="secondary-button" onClick={() => openMovement(scannedItem.id, "exit")}><ArrowUpFromLine size={15} />{t("إخراج", "Sortie", "Issue", "Tuffɣa")}</button></div>
              {itemMovements.length > 0 && <div className="scan-history"><h3>{t("آخر الحركات", "Derniers mouvements", "Recent movements", "Isensenkecan imaynuten")}</h3>{itemMovements.map(movement => <div key={movement.id} className="scan-history-row"><span className={`movement-type type-${movement.type}`}>{movement.type}</span><strong>{movement.type === "exit" ? "−" : "+"}{movement.quantity}</strong><small>{new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "short" }).format(new Date(movement.createdAt))} · {movement.actor || "TORA"}</small></div>)}</div>}
            </div>
          </div> : <div className="empty-state"><ScanBarcode size={36} /><strong>{scanCode.trim().length >= 2 ? t("لا يطابق أي مرجع أو باركود.", "Aucune correspondance référence/code-barres.", "No matching reference/barcode.", "Ulac amsaḍ reference/tangalt.") : t("وجّه المؤشر هنا وامسح بالدُّوشة — يعمل كلوحة مفاتيح.", "Pointez ici et scannez avec la douchette — elle agit comme un clavier.", "Focus here and scan — the reader acts as a keyboard.", "Sken dagi — ad tekki am wawal uffar.")}</strong></div>}
        </div>}
        {tab === "direction" && <div className="direction-board">
          <div className="inline-metrics">
            <div><span>{t("أصناف مؤكدة", "Articles suivis", "Tracked items", "Iɣerfan yettwasɣan")}</span><strong>{trackedItems.length}</strong></div>
            <div><span>{t("بيانات إخراج", "Lignes de sortie", "Issue lines", "Izalin n tuffɣa")}</span><strong>{direction.lignesSortie + direction.exitMovements}</strong></div>
            <div><span>{t("قيمة المخرجات (دج)", "Valeur sorties (DA)", "Issues value", "Azal n tuffɣa")}</span><strong>{direction.valeurSorties.toLocaleString("fr-FR")}</strong></div>
            <div className="warning"><span>{t("انقطاع (RUPTURE)", "Ruptures", "Stockouts", "Tḥuzant")}</span><strong>{ruptures.length}</strong></div>
            <div className={lowStock.length - ruptures.length > 0 ? "warning" : ""}><span>{t("حرج (CRITIQUE)", "Stock critique", "Critical", "Amasal ḥarij")}</span><strong>{Math.max(0, lowStock.length - ruptures.length)}</strong></div>
            <div><span>{t("بيانات بلا تاريخ", "Lignes sans date", "Undated lines", "Izalen war azemz")}</span><strong>{direction.sansDate}</strong></div>
          </div>
          <div className="direction-grid">
            <section className="content-surface"><h3>{t("حسب طبيعة العملية", "Par nature d’opération", "By operation nature", "S natura n wexdam")}</h3><table className="data-table"><thead><tr><th>{t("الطبيعة", "Nature", "Nature", "Tabaayt")}</th><th>{t("الأسطر", "Lignes", "Lines", "Izerban")}</th><th>{t("الكمية", "Quantité", "Qty", "Amasal")}</th><th>{t("القيمة (دج)", "Valeur (DA)", "Value", "Azal")}</th></tr></thead><tbody>{[...direction.byNature.entries()].sort((a, b) => b[1].valeur - a[1].valeur).map(([nature, row]) => <tr key={nature}><td><strong>{nature}</strong></td><td>{row.lignes}</td><td>{row.quantite}</td><td><strong>{row.valeur.toLocaleString("fr-FR")}</strong></td></tr>)}</tbody></table>{!direction.byNature.size && <div className="empty-compact">{t("لا بيانات بعد — استورد «Bons de sortie».", "Aucune donnée — importez « Bons de sortie ».", "No data yet — import “Bons de sortie”.", "Ulac isefka — kcem « Bons de sortie ».")}</div>}</section>
            <section className="content-surface"><h3>{t("حسب نوع التدخل", "Par type d’intervention", "By intervention type", "S wanaw n usemmiḍ")}</h3><div className="direction-bars">{[...direction.byType.entries()].sort((a, b) => b[1] - a[1]).map(([type, count]) => { const max = Math.max(...direction.byType.values(), 1); return <div key={type} className="direction-bar-row"><span>{type}</span><div><b style={{ width: `${(count / max) * 100}%` }} /></div><strong>{count}</strong></div>; })}</div>{!direction.byType.size && <div className="empty-compact">{t("لا بيانات بعد.", "Aucune donnée.", "No data yet.", "Ulac isefka.")}</div>}</section>
            <section className="content-surface"><h3>{t("حسب السبب", "Par cause", "By cause", "S wagi")}</h3><div className="direction-bars">{[...direction.byCause.entries()].sort((a, b) => b[1] - a[1]).map(([cause, count]) => { const max = Math.max(...direction.byCause.values(), 1); return <div key={cause} className="direction-bar-row"><span>{cause}</span><div><b style={{ width: `${(count / max) * 100}%` }} /></div><strong>{count}</strong></div>; })}</div>{!direction.byCause.size && <div className="empty-compact">{t("لا بيانات بعد.", "Aucune donnée.", "No data yet.", "Ulac isefka.")}</div>}</section>
          </div>
        </div>}
        {tab === "tree" && <div className="code-tree">{codeTree.map(([family, node]) => <div className="tree-family" key={family}>
          <button className="tree-family-head" onClick={() => setTreeOpen(value => value === family ? "" : family)}><FolderTree size={16} /><strong>{family}</strong>{node.code && <span className="mono">{node.code}</span>}<span className="tree-count">{node.subfamilies.size} {t("تصنيفات", "classes", "classes", "Tisbaɣiyin")} · {[...node.subfamilies.values()].reduce((sum, count) => sum + count, 0)} {t("صنفًا", "articles", "items", "Iɣerfan")}</span></button>
          {treeOpen === family && <div className="tree-subfamilies">{[...node.subfamilies.entries()].sort((a, b) => b[1] - a[1]).map(([sub, count]) => <div key={sub} className="tree-subfamily"><span>{sub}</span><b>{count}</b></div>)}</div>}
        </div>)}</div>}
      </div>

      {showItem && <Modal title={t("إضافة صنف إلى TORA", "Ajouter un article à TORA", "Add item to TORA", "Rnu aɣerfu ɣer TORA")} onClose={() => setShowItem(false)}><form className="form-stack" onSubmit={submitItem}>
        <div className="field-row"><label className="field"><span>{t("المرجع", "Référence", "Reference", "Tasmektit")}</span><input required value={itemForm.reference} onChange={event => setItemForm({ ...itemForm, reference: event.target.value })} /></label><label className="field"><span>{t("الباركود", "Code-barres", "Barcode", "Tangalt n tfirt")}</span><input value={itemForm.barcode} onChange={event => setItemForm({ ...itemForm, barcode: event.target.value })} /></label></div>
        <label className="field"><span>{t("التسمية", "Désignation", "Designation", "Azwel")}</span><input required value={itemForm.designation} onChange={event => setItemForm({ ...itemForm, designation: event.target.value })} /></label>
        <CatalogClassificationFields value={itemForm} onChange={patch => setItemForm({ ...itemForm, ...patch })} />
        <div className="field-row three"><label className="field"><span>{t("الوحدة", "Unité", "Unit", "Tigawt")}</span><input required value={itemForm.unit} onChange={event => setItemForm({ ...itemForm, unit: event.target.value })} /></label><label className="field"><span>{t("الكمية", "Quantité", "Quantity", "Amasal")}</span><input required type="number" min="0" value={itemForm.quantity} onChange={event => setItemForm({ ...itemForm, quantity: Number(event.target.value) })} /></label><label className="field"><span>{t("الحد الأدنى", "Seuil", "Minimum", "Añaṭṭaf")}</span><input required type="number" min="0" value={itemForm.minStock} onChange={event => setItemForm({ ...itemForm, minStock: Number(event.target.value) })} /></label></div>
        <label className="field"><span>{t("الموقع", "Site", "Site", "Asmel")}</span><input required value={itemForm.site} onChange={event => setItemForm({ ...itemForm, site: event.target.value })} /></label>
        {createItem.error && <div className="form-error">{createItem.error.message}</div>}<button className="primary-button" disabled={createItem.isPending}><Plus size={16} />{t("حفظ الصنف", "Enregistrer l’article", "Save item", "Sekles aɣerfu")}</button>
      </form></Modal>}

      {showMovement && <Modal title={t("تسجيل حركة مخزون", "Enregistrer un mouvement de stock", "Record stock movement", "Aru asenkec n usmas")} onClose={() => setShowMovement(false)}><form className="form-stack" onSubmit={submitMovement}>
        <label className="field"><span>{t("الصنف", "Article", "Item", "Aɣerfu")}</span><select required value={movementForm.itemId} onChange={event => setMovementForm({ ...movementForm, itemId: Number(event.target.value) })}><option value={0} disabled>{t("اختر صنفًا", "Sélectionner un article", "Select an item", "Fren aɣerfu")}</option>{items.map(item => <option key={item.id} value={item.id}>{item.barcode || item.reference} — {item.designation} ({item.stockTracked ? `${item.quantity} ${item.unit}` : t("جرد مطلوب", "inventaire requis", "inventory required", "asenqad yettraǧa")})</option>)}</select></label>
        <div className="movement-selector">{(["entry", "exit", "transfer", "adjustment"] as const).map(type => <button type="button" key={type} className={movementForm.type === type ? "active" : ""} onClick={() => setMovementForm({ ...movementForm, type })}>{t({ entry: "إدخال", exit: "إخراج", transfer: "تحويل", adjustment: "تسوية" }[type], { entry: "Entrée", exit: "Sortie", transfer: "Transfert", adjustment: "Ajustement" }[type], { entry: "Entry", exit: "Issue", transfer: "Transfer", adjustment: "Adjustment" }[type], { entry: "Anekcam", exit: "Tuffɣa", transfer: "Asenkec", adjustment: "Aseggem" }[type])}</button>)}</div>
        <label className="field"><span>{movementForm.type === "adjustment" ? t("الرصيد الجديد", "Nouveau solde", "New balance", "Amasal amaynut") : t("الكمية", "Quantité", "Quantity", "Amasal")}</span><input required type="number" min={movementForm.type === "adjustment" ? 0 : 1} value={movementForm.quantity} onChange={event => setMovementForm({ ...movementForm, quantity: Number(event.target.value) })} /></label>
        {movementForm.type === "transfer" && <div className="field-row"><label className="field"><span>{t("من موقع", "Du site", "From site", "Seg usmel")}</span><input value={movementForm.fromSite} onChange={event => setMovementForm({ ...movementForm, fromSite: event.target.value })} /></label><label className="field"><span>{t("إلى موقع", "Vers le site", "To site", "Ɣer usmel")}</span><input required value={movementForm.toSite} onChange={event => setMovementForm({ ...movementForm, toSite: event.target.value })} /></label></div>}
        <label className="field"><span>{t("ملاحظة / مرجع الوثيقة", "Note / référence du document", "Note / document reference", "Tazmilt / tasmektit")}</span><textarea value={movementForm.note} onChange={event => setMovementForm({ ...movementForm, note: event.target.value })} rows={3} /></label>
        {addMovement.error && <div className="form-error">{addMovement.error.message}</div>}<button className="primary-button" disabled={addMovement.isPending || !movementForm.itemId}><ArrowLeftRight size={16} />{t("تأكيد الحركة وتحديث الرصيد", "Valider et mettre à jour le solde", "Confirm and update balance", "Sentem syen siffus amsal")}</button>
      </form></Modal>}
    </div>
  );
}
