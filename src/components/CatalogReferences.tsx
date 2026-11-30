import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Database, Layers3, Search, ShoppingCart, Upload } from "lucide-react";
import { trpc } from "@/providers/trpc";
import { usePreferences } from "@/lib/preferences";
import { CATALOG_TAXONOMY } from "@/data/catalogTaxonomy";

type PurchaseData = {
  sourceRow: number;
  date: string;
  familyCode: string;
  family: string;
  subfamilyCode: string;
  subfamily: string;
  categoryCode: string;
  category: string;
  designation: string;
  supplierReference: string;
  articleCode: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  total: number;
  buyer: string;
  supplier: string;
  assignment: string;
  oldFamily: string;
  oldSubfamily: string;
};
type PurchaseRecord = { id: number; reference: string | null; data: unknown };
const PAGE_SIZE = 50;

function number(value: number) {
  return new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(Number(value || 0));
}

export function CatalogReferences({ canImport }: { canImport: boolean }) {
  const { t } = usePreferences();
  const utils = trpc.useUtils();
  const [view, setView] = useState<"taxonomy" | "purchases">("taxonomy");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState("");
  const recordsQuery = trpc.workspace.records.useQuery({ module: "catalogue_achats" });
  const importReference = trpc.workspace.importProvidedReference.useMutation({
    onSuccess: async result => {
      setNotice(t(`تم استيراد ${result.count} سجل شراء داخل قاعدة المؤسسة.`, `${result.count} achats reclassés importés dans la base de l’organisation.`));
      await Promise.all([utils.workspace.records.invalidate(), utils.workspace.events.invalidate()]);
    },
  });
  const records = useMemo(() => ((recordsQuery.data || []) as unknown as PurchaseRecord[])
    .map(record => ({ record, data: record.data as PurchaseData }))
    .sort((a, b) => Number(a.data.sourceRow || 0) - Number(b.data.sourceRow || 0)), [recordsQuery.data]);
  const filtered = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    if (!needle) return records;
    return records.filter(({ record, data }) => `${record.reference || ""} ${Object.values(data).join(" ")}`.toLocaleLowerCase().includes(needle));
  }, [records, query]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible = filtered.slice((Math.min(page, pageCount) - 1) * PAGE_SIZE, Math.min(page, pageCount) * PAGE_SIZE);
  const subfamilyCount = CATALOG_TAXONOMY.reduce((sum, family) => sum + family.subfamilies.length, 0);
  const categoryCount = CATALOG_TAXONOMY.reduce((sum, family) => sum + family.subfamilies.reduce((subtotal, subfamily) => subtotal + subfamily.categories.length, 0), 0);
  const purchaseTotal = records.reduce((sum, item) => sum + Number(item.data.total || 0), 0);
  const mismatches = records.filter(({ data }) => Math.abs(Number(data.quantity || 0) * Number(data.unitPrice || 0) - Number(data.total || 0)) > 0.01).length;

  function startImport() {
    setNotice("");
    if (window.confirm(t("استيراد 2660 سجل شراء في قاعدة هذه المؤسسة؟ لن تتغير كميات المخزون الفعلية.", "Importer les 2 660 achats fournis dans cette organisation ? Les quantités de stock physique ne seront pas modifiées."))) {
      importReference.mutate({ kind: "articles" });
    }
  }

  return (
    <div className="catalog-references">
      <div className="catalog-reference-tabs segmented-tabs" role="tablist">
        <button className={view === "taxonomy" ? "active" : ""} onClick={() => setView("taxonomy")}><Layers3 size={15} />{t("شجرة التصنيف", "Arborescence de classification")}</button>
        <button className={view === "purchases" ? "active" : ""} onClick={() => setView("purchases")}><ShoppingCart size={15} />{t("سجل المشتريات المعاد تصنيفها", "Achats reclassés")}</button>
      </div>
      {notice && <div className="success-banner">{notice}</div>}
      {importReference.error && <div className="form-error">{importReference.error.message}</div>}
      {view === "taxonomy" ? <>
        <div className="inline-metrics taxonomy-metrics">
          <div><span>Familles</span><strong>{CATALOG_TAXONOMY.length}</strong></div>
          <div><span>Sous-familles</span><strong>{subfamilyCount}</strong></div>
          <div><span>Catégories</span><strong>{categoryCount}</strong></div>
          <div><span>Utilisation</span><strong>Articles · Achats</strong></div>
        </div>
        <div className="taxonomy-intro"><Layers3 size={20} /><p>{t("هذه الشجرة مستمدة من المرجع المرفق، وتُستعمل مباشرة في نموذج الصنف وفي سجل المشتريات داخل TORA NEXUS.", "Cette arborescence, issue du référentiel fourni, alimente directement la fiche article et le journal des achats dans TORA NEXUS.")}</p></div>
        <div className="taxonomy-tree">{CATALOG_TAXONOMY.map(family => <details key={family.code} className="taxonomy-family">
          <summary><span className="mono">{family.code}</span><strong>{family.name}</strong><small>{family.subfamilies.length} sous-familles</small></summary>
          <div>{family.subfamilies.map(subfamily => <details key={subfamily.code} className="taxonomy-subfamily">
            <summary><span className="mono">{subfamily.code}</span><strong>{subfamily.name}</strong><small>{subfamily.categories.length}</small></summary>
            <ul>{subfamily.categories.map(category => <li key={category.code}><span className="mono">{category.code}</span><span>{category.name}</span></li>)}</ul>
          </details>)}</div>
        </details>)}</div>
      </> : <>
        <div className="inline-metrics purchase-metrics">
          <div><span>{t("السجلات المستوردة", "Achats importés")}</span><strong>{records.length} / 2660</strong></div>
          <div><span>{t("قيمة السجل", "Valeur du journal")}</span><strong className="metric-money">{number(purchaseTotal)} DZD</strong></div>
          <div><span>{t("أكواد الأصناف", "Codes article")}</span><strong>{new Set(records.map(item => item.data.articleCode).filter(Boolean)).size}</strong></div>
          <div className={mismatches ? "warning" : ""}><span>{t("فروق الحساب المصدرية", "Écarts de calcul source")}</span><strong>{mismatches}</strong></div>
        </div>
        <div className="content-surface">
          <div className="surface-toolbar">
            <div><h2>{t("المشتريات والتصنيفات الأصلية", "Achats et classifications d’origine")}</h2><span className="surface-caption">19 CHAMPS · SANS MODIFICATION DU STOCK PHYSIQUE</span></div>
            <label className="table-search"><Search size={16} /><input value={query} onChange={event => { setQuery(event.target.value); setPage(1); }} placeholder={t("صنف، مورد، عائلة، تعيين…", "Article, fournisseur, famille, affectation…")} /></label>
          </div>
          {recordsQuery.isLoading && <div className="loading-table">Chargement du journal…</div>}
          {!recordsQuery.isLoading && !records.length && <div className="empty-state reference-import-empty">
            <Database size={38} />
            <strong>{t("سجل 2660 عملية شراء جاهز للاستيراد الأصلي", "Le journal de 2 660 achats est prêt pour l’import natif")}</strong>
            <p>{t("تُحفظ كل الحقول والقيم كما وردت، ولا تُضاف الكميات إلى الأرصدة الفعلية.", "Tous les champs et montants sont conservés. Aucune quantité n’est ajoutée aux soldes physiques.")}</p>
            {canImport ? <button className="primary-button" disabled={importReference.isPending} onClick={startImport}><Upload size={16} />{importReference.isPending ? t("جارٍ الاستيراد…", "Import en cours…") : t("استيراد السجل داخل TORA NEXUS", "Importer le journal dans TORA NEXUS")}</button> : <span className="muted-copy">Un administrateur peut effectuer cet import.</span>}
          </div>}
          {!!records.length && <div className="data-table-wrap"><table className="data-table purchase-table"><thead><tr>
            <th>N°</th><th>Date</th><th>Code famille</th><th>Famille</th><th>Code S/Famille</th><th>Sous-famille</th><th>Code catégorie</th><th>Catégorie</th><th>Désignation</th><th>Réf. fournisseur</th><th>Code article</th><th>Unité</th><th>Quantité</th><th>P.U</th><th>Total</th><th>Acheteur</th><th>Fournisseur</th><th>Affectation</th><th>Ancienne famille</th><th>Ancienne sous-famille</th>
          </tr></thead><tbody>{visible.map(({ record, data }) => <tr key={record.id}>
            <td className="mono">{data.sourceRow - 1}</td><td>{data.date || "—"}</td><td className="mono">{data.familyCode}</td><td>{data.family}</td><td className="mono">{data.subfamilyCode}</td><td>{data.subfamily}</td><td className="mono">{data.categoryCode}</td><td>{data.category}</td><td><strong>{data.designation}</strong></td><td>{data.supplierReference || "—"}</td><td className="mono">{data.articleCode || "—"}</td><td>{data.unit}</td><td className="mono">{number(data.quantity)}</td><td className="mono">{number(data.unitPrice)}</td><td className="mono">{number(data.total)}</td><td>{data.buyer}</td><td>{data.supplier || "—"}</td><td>{data.assignment}</td><td>{data.oldFamily}</td><td>{data.oldSubfamily}</td>
          </tr>)}</tbody></table></div>}
          {!!records.length && !visible.length && <div className="empty-state">Aucun achat ne correspond à la recherche.</div>}
          {!!records.length && <div className="pagination-bar"><span>{filtered.length} résultats</span><div><button className="icon-button" aria-label="Précédent" disabled={page <= 1} onClick={() => setPage(value => value - 1)}><ChevronLeft size={17} /></button><strong>{Math.min(page, pageCount)} / {pageCount}</strong><button className="icon-button" aria-label="Suivant" disabled={page >= pageCount} onClick={() => setPage(value => value + 1)}><ChevronRight size={17} /></button></div></div>}
        </div>
      </>}
    </div>
  );
}
