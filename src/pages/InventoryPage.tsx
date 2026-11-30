import { useMemo, useState, type FormEvent } from "react";
import { Building2, CheckCircle2, ClipboardCheck, Download, FileUp, History, PackageCheck, Search, ShieldCheck } from "lucide-react";
import type { Session } from "@contracts/session";
import { trpc } from "@/providers/trpc";
import { SmartSearchBox } from "@/components/SmartSearchBox";
import { usePreferences } from "@/lib/preferences";

function PhysicalInventory() {
  const { t } = usePreferences(); const utils = trpc.useUtils();
  const itemsQuery = trpc.stock.items.useQuery(); const movementsQuery = trpc.stock.movements.useQuery();
  const [itemId, setItemId] = useState(""); const [counted, setCounted] = useState(0); const [note, setNote] = useState("");
  const [query, setQuery] = useState(""); const [notice, setNotice] = useState("");
  const adjustment = trpc.stock.addMovement.useMutation();
  const items = itemsQuery.data || [];
  const selected = items.find(item => item.id === Number(itemId));
  const filtered = useMemo(() => items.filter(item => `${item.reference} ${item.designation} ${item.barcode} ${item.site}`.toLowerCase().includes(query.toLowerCase())), [items, query]);
  const adjustments = (movementsQuery.data || []).filter(movement => movement.type === "adjustment");
  function choose(id: string) { setItemId(id); const item = items.find(row => row.id === Number(id)); setCounted(item?.quantity || 0); setNotice(""); }
  async function submit(event: FormEvent) {
    event.preventDefault(); if (!selected) { setNotice(t("اختر صنفًا للجرد.", "Sélectionnez un article à inventorier.")); return; }
    try {
      await adjustment.mutateAsync({ itemId: selected.id, type: "adjustment", quantity: counted, fromSite: selected.site, note: note || `Inventaire physique · ${selected.reference}` });
      await Promise.all([utils.stock.items.invalidate(), utils.stock.movements.invalidate(), utils.workspace.summary.invalidate(), utils.governance.dataQuality.invalidate()]);
      setNotice(t("تم اعتماد العد وتحديث الرصيد الفعلي.", "Comptage validé et solde physique mis à jour.")); setItemId(""); setCounted(0); setNote("");
    } catch (error) { setNotice(error instanceof Error ? error.message : String(error)); }
  }
  function exportCsv() { const escape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`; const lines = ["Reference;Code_barres;Designation;Site;Stock;Suivi;Dernier_comptage", ...filtered.map(item => [item.reference, item.barcode, item.designation, item.site, item.quantity, item.stockTracked ? "Oui" : "Non", item.updatedAt].map(escape).join(";"))]; const url = URL.createObjectURL(new Blob(["\ufeff" + lines.join("\n")], { type: "text/csv;charset=utf-8" })); const link = document.createElement("a"); link.href = url; link.download = "TORA_INVENTAIRE.csv"; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
  return <div className="native-page inventory-page page-enter"><div className="page-heading"><div><span className="system-kicker"><ClipboardCheck size={15} /> TORA / INVENTAIRE PHYSIQUE</span><h1>{t("الجرد الفعلي", "Inventaire physique")}</h1><p>{t("اختر الصنف، أدخل العد الفعلي، ثم اعتمد التسوية. لا يتغير الرصيد قبل الحفظ.", "Sélectionnez l’article, saisissez le comptage puis validez l’ajustement. Le solde ne change qu’à l’enregistrement.")}</p></div><button className="secondary-button" onClick={exportCsv}><Download size={16} />CSV</button></div>
    <div className="inline-metrics"><div><span>{t("الأصناف", "Articles")}</span><strong>{items.length}</strong></div><div><span>{t("بانتظار أول جرد", "En attente de premier comptage")}</span><strong>{items.filter(item => !item.stockTracked).length}</strong></div><div><span>{t("مخزون مؤكد", "Stock confirmé")}</span><strong>{items.filter(item => item.stockTracked).length}</strong></div><div><span>{t("تسويات مسجلة", "Ajustements enregistrés")}</span><strong>{adjustments.length}</strong></div></div>
    <form className="inventory-count-panel" onSubmit={submit}><div className="inventory-count-heading"><PackageCheck size={25} /><div><h2>{t("جلسة عد جديدة", "Nouveau comptage")}</h2><p>{t("اعتماد العد يحوّل الصنف إلى مخزون متتبع.", "La validation active le suivi physique de l’article.")}</p></div></div><label className="field"><span>{t("الصنف", "Article")}</span><select required value={itemId} onChange={event => choose(event.target.value)}><option value="">{t("اختر بالمرجع أو الباركود…", "Choisir par référence ou code-barres…")}</option>{items.map(item => <option key={item.id} value={item.id}>{item.reference} · {item.designation} · {item.barcode || "sans code"}</option>)}</select></label>{selected && <div className="inventory-selected"><span><small>{t("الرصيد الحالي", "Solde actuel")}</small><strong>{selected.quantity} {selected.unit}</strong></span><span><small>{t("الموقع", "Site")}</small><strong>{selected.site}</strong></span><span><small>{t("الحالة", "Suivi")}</small><strong>{selected.stockTracked ? t("مؤكد", "Confirmé") : t("بانتظار الجرد", "À inventorier")}</strong></span></div>}<div className="field-row"><label className="field"><span>{t("العد الفعلي", "Quantité comptée")}</span><input type="number" min="0" required value={counted} onChange={event => setCounted(Number(event.target.value))} /></label><label className="field"><span>{t("ملاحظة الجرد", "Note d’inventaire")}</span><input value={note} onChange={event => setNote(event.target.value)} /></label></div>{notice && <div className={notice.includes("mis à jour") || notice.includes("تحديث") ? "success-banner" : "form-error"}>{notice.includes("mis à jour") || notice.includes("تحديث") ? <CheckCircle2 size={17} /> : null}{notice}</div>}<button className="primary-button" disabled={adjustment.isPending || !selected}><ClipboardCheck size={16} />{t("اعتماد العد وتسوية المخزون", "Valider le comptage et ajuster")}</button></form>
    <div className="content-surface"><div className="surface-toolbar"><div><h2>{t("أصناف الجرد", "Articles à inventorier")}</h2><span className="surface-caption">CATALOGUE → COMPTE → AJUSTEMENT</span></div><label className="table-search"><Search size={16} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder={t("مرجع، باركود، تسمية…", "Référence, code-barres, désignation…")} /></label></div><div className="data-table-wrap"><table className="data-table"><thead><tr><th>Référence</th><th>Désignation</th><th>Code-barres</th><th>Site</th><th>Stock actuel</th><th>Suivi</th><th></th></tr></thead><tbody>{filtered.slice(0, 100).map(item => <tr key={item.id}><td className="mono">{item.reference}</td><td><strong>{item.designation}</strong></td><td className="barcode-text">{item.barcode || "—"}</td><td>{item.site}</td><td>{item.quantity} {item.unit}</td><td><span className={`status-badge ${item.stockTracked ? "success" : "warning"}`}>{item.stockTracked ? "Confirmé" : "À inventorier"}</span></td><td><button className="secondary-button" onClick={() => { choose(String(item.id)); window.scrollTo({ top: 0, behavior: "smooth" }); }}>{t("عد", "Compter")}</button></td></tr>)}</tbody></table></div></div>
    <div className="content-surface"><div className="surface-toolbar"><div><h2>{t("آخر التسويات", "Derniers ajustements")}</h2><span className="surface-caption"><History size={12} /> AUDIT STOCK</span></div></div><div className="data-table-wrap"><table className="data-table"><thead><tr><th>Date</th><th>Article</th><th>Nouveau solde compté</th><th>Site</th><th>Note</th><th>Opérateur</th></tr></thead><tbody>{adjustments.slice(0, 20).map(movement => <tr key={movement.id}><td>{new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "short" }).format(new Date(movement.createdAt))}</td><td><strong>{movement.item}</strong><small className="table-subline">{movement.reference}</small></td><td>{movement.quantity}</td><td>{movement.fromSite}</td><td>{movement.note}</td><td>{movement.actor}</td></tr>)}</tbody></table>{!adjustments.length && <div className="empty-compact">{t("لا توجد تسويات بعد.", "Aucun ajustement enregistré.")}</div>}</div></div>
  </div>;
}


type InventoryReferenceRecord = { id: number; title: string; reference: string | null; status: string; data: unknown };
type InventoryReferenceData = {
  sourceKey?: string; sourceSheet?: string; sourceRow?: number; inventoryYear?: number;
  designation?: string; family?: string; subfamily?: string; quantity?: number | null;
  code?: string; location?: string; observation?: string; site?: string;
  supplierReference?: string; internalReference?: string; unit?: string;
  countedQuantity?: number | null; unitPrice?: number | null; sourceTotal?: number | null;
  calculatedTotal?: number | null; countedOn?: string; arithmeticMismatch?: boolean; needsReview?: boolean;
};

function InventoryReference({ target, session }: { target: string; session: Session }) {
  const { t } = usePreferences();
  const utils = trpc.useUtils();
  const isAssets = target.endsWith("assets");
  const module = isAssets ? "inventaire_admin" : "inventaire_magasin";
  const kind = isAssets ? "inventoryAdmin" as const : "inventoryStore" as const;
  const recordsQuery = trpc.workspace.records.useQuery({ module });
  const importReference = trpc.referenceImports.import.useMutation();
  const [query, setQuery] = useState("");
  const [reviewOnly, setReviewOnly] = useState(false);
  const [notice, setNotice] = useState("");
  const records = (recordsQuery.data || []) as unknown as InventoryReferenceRecord[];
  const read = (record: InventoryReferenceRecord) => (record.data || {}) as InventoryReferenceData;
  const filtered = useMemo(() => records.filter(record => {
    const data = read(record);
    const needle = query.trim().toLocaleLowerCase("fr-FR");
    const haystack = `${record.title} ${record.reference || ""} ${data.code || ""} ${data.designation || ""} ${data.family || ""} ${data.subfamily || ""} ${data.location || ""} ${data.site || ""} ${data.internalReference || ""} ${data.supplierReference || ""}`.toLocaleLowerCase("fr-FR");
    return (!needle || haystack.includes(needle)) && (!reviewOnly || data.needsReview || data.arithmeticMismatch);
  }), [records, query, reviewOnly]);
  const reviewCount = records.filter(record => read(record).needsReview).length;
  const mismatchCount = records.filter(record => read(record).arithmeticMismatch).length;
  async function runImport() {
    const expected = isAssets ? 101 : 283;
    if (!window.confirm(t(`استيراد ${expected} مرجعًا إلى هذه المؤسسة دون إنشاء حركة مخزون؟`, `Importer ${expected} références dans cette organisation sans créer aucun mouvement de stock ?`))) return;
    try {
      const result = await importReference.mutateAsync({ kind });
      await Promise.all([utils.workspace.records.invalidate(), utils.workspace.events.invalidate()]);
      setNotice(t(`تم حفظ ${result.imported} مرجعًا، وتم تجاهل ${result.skipped} مكررًا.`, `${result.imported} références enregistrées ; ${result.skipped} doublons ignorés. Aucun mouvement de stock créé.`));
    } catch (error) { setNotice(error instanceof Error ? error.message : String(error)); }
  }
  function exportCsv() {
    const escape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;
    const header = isAssets
      ? ["Code_ou_plage", "Designation", "Famille", "Quantite_source", "Site", "Emplacement", "Observation", "Feuille", "Ligne"]
      : ["Reference_interne", "Reference_fournisseur", "Designation", "Famille", "Sous_famille", "Quantite_comptee", "Unite", "Prix_unitaire", "Total_source", "Total_calcule", "Anomalie", "Site", "Date"];
    const lines = [header.join(";"), ...filtered.map(record => {
      const d = read(record);
      const values = isAssets
        ? [d.code, d.designation, d.family, d.quantity, d.site, d.location, d.observation, d.sourceSheet, d.sourceRow]
        : [d.internalReference, d.supplierReference, d.designation, d.family, d.subfamily, d.countedQuantity, d.unit, d.unitPrice, d.sourceTotal, d.calculatedTotal, d.arithmeticMismatch ? "Oui" : "Non", d.site, d.countedOn];
      return values.map(escape).join(";");
    })];
    const url = URL.createObjectURL(new Blob(["\ufeff" + lines.join("\n")], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a"); link.href = url; link.download = isAssets ? "TORA_ACTIFS_ADMINISTRATION_2022.csv" : "TORA_REFERENCE_MAGASIN_TABAINET.csv"; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <div className="native-page inventory-reference-page page-enter">
    <div className="page-heading"><div><span className="system-kicker">{isAssets ? <Building2 size={15} /> : <ClipboardCheck size={15} />} TORA / RÉFÉRENCES D’INVENTAIRE</span><h1>{isAssets ? t("جرد الأصول الإدارية 2022", "Actifs administratifs · inventaire 2022") : t("مرجع جرد مخزن تبينت", "Référence · magasin Tabainet · 10/11/2026")}</h1><p>{isAssets ? t("الأكواد والنطاقات والمواقع كما وردت في المصدر؛ لا تُنشأ أصول فردية من النطاقات تلقائيًا.", "Codes, plages et emplacements conservés tels que fournis ; aucune immobilisation individuelle n’est inventée à partir d’une plage.") : t("الكميات والقيم الحسابية للمراجعة فقط. التسوية الفعلية تبقى إجراءً مستقلًا في شاشة الجرد الفعلي.", "Quantités et contrôles arithmétiques pour revue uniquement. La régularisation reste une action distincte dans l’inventaire physique.")}</p></div><div className="heading-actions">{["owner", "admin"].includes(session.role) && <button className="primary-button" disabled={importReference.isPending} onClick={runImport}><FileUp size={16} />{t("استيراد المرجع", "Importer la référence")}</button>}<button className="secondary-button" onClick={exportCsv}><Download size={16} />CSV</button></div></div>
    <div className="inline-metrics"><div><span>{t("المراجع", "Références")}</span><strong>{records.length}</strong></div><div><span>{t("تحتاج مراجعة", "À vérifier")}</span><strong className={reviewCount ? "text-warning" : ""}>{reviewCount}</strong></div><div><span>{t("فروق حسابية", "Écarts arithmétiques")}</span><strong className={mismatchCount ? "text-danger" : ""}>{mismatchCount}</strong></div><div><span>{t("حركات مخزون من الاستيراد", "Mouvements créés par l’import")}</span><strong>0</strong></div></div>
    {notice && <div className={notice.includes("enregistr") || notice.includes("حفظ") ? "success-banner" : "form-error"}><ShieldCheck size={16} />{notice}</div>}
    <div className="content-surface"><div className="surface-toolbar"><div><h2>{t("بحث ومراجعة المصدر", "Recherche et revue de la source")}</h2><span className="surface-caption">{filtered.length} / {records.length} · SOURCE · LIGNE · STATUT</span></div><SmartSearchBox value={query} onChange={setQuery} placeholder={t("اكتب حرفين — كود أو تسمية…", "Deux lettres — code ou désignation…")} /><label className="review-toggle"><input type="checkbox" checked={reviewOnly} onChange={event => setReviewOnly(event.target.checked)} />{t("للمراجعة فقط", "À vérifier uniquement")}</label></div>
      <div className="data-table-wrap"><table className="data-table inventory-reference-table"><thead><tr>{isAssets ? <><th>Code / plage</th><th>Désignation</th><th>Famille</th><th>Quantité source</th><th>Site</th><th>Emplacement</th><th>Observation</th></> : <><th>Référence interne</th><th>Désignation</th><th>Famille</th><th>Qté comptée</th><th>PU</th><th>Total source</th><th>Total calculé</th><th>Contrôle</th><th>Site / date</th></>}<th>Source</th></tr></thead><tbody>{filtered.slice(0, 300).map(record => { const d = read(record); return <tr key={record.id} className={d.arithmeticMismatch ? "row-warning" : ""}>{isAssets ? <><td className="mono">{d.code || record.reference}</td><td><strong>{d.designation || record.title}</strong>{d.needsReview && <small className="table-subline text-warning">À vérifier</small>}</td><td>{d.family || "—"}</td><td>{d.quantity ?? "—"}</td><td>{d.site || "—"}</td><td>{d.location || "—"}</td><td>{d.observation || "—"}</td></> : <><td className="mono">{d.internalReference || "—"}<small className="table-subline">{d.supplierReference || "Sans réf. fournisseur"}</small></td><td><strong>{d.designation || record.title}</strong></td><td>{d.family || "—"}<small className="table-subline">{d.subfamily || ""}</small></td><td>{d.countedQuantity ?? "—"} {d.unit || ""}</td><td className="mono">{d.unitPrice ?? "—"}</td><td className="mono">{d.sourceTotal ?? "—"}</td><td className="mono">{d.calculatedTotal ?? "—"}</td><td>{d.arithmeticMismatch ? <span className="status-badge danger">Écart source</span> : <span className="status-badge">Conservé</span>}</td><td>{d.site || "—"}<small className="table-subline">{d.countedOn || "—"}</small></td></>}<td className="mono">{d.sourceSheet}<small className="table-subline">Ligne {d.sourceRow}</small></td></tr>; })}</tbody></table>{!filtered.length && !recordsQuery.isLoading && <div className="empty-state"><ClipboardCheck size={36} /><strong>{t("لا توجد مراجع مطابقة.", "Aucune référence correspondante.")}</strong></div>}</div>
    </div>
  </div>;
}

export default function InventoryPage({ target, session }: { target: string; session: Session }) {
  if (target.endsWith("assets") || target.endsWith("magasin")) return <InventoryReference target={target} session={session} />;
  return <PhysicalInventory />;
}
