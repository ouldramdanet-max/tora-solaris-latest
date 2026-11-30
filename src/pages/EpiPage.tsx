import { useEffect, useMemo, useState, type FormEvent } from "react";
import { TORA_PRINT_CREDIT } from "@contracts/brand";
import { CheckCircle2, Download, Eye, FileUp, HardHat, History, Plus, Printer, RotateCcw, Search, UserRoundCheck } from "lucide-react";
import type { Session } from "@contracts/session";
import { trpc } from "@/providers/trpc";
import { SmartSearchBox } from "@/components/SmartSearchBox";
import { usePreferences } from "@/lib/preferences";
import { Modal } from "@/components/Modal";

const EQUIPMENT = ["Gilet", "Veste", "Pantalon", "Soulier de sécurité", "Ensemble de pluie", "PULL", "Casquette"] as const;
type EquipmentName = (typeof EQUIPMENT)[number];
type DischargeData = {
  employeeId: number | null;
  employeeNo: string;
  employeeName: string;
  jobTitle: string;
  site: string;
  date: string;
  issueDate?: string;
  items: Record<EquipmentName, number>;
  legacyItems: Record<string, number>;
  note: string;
};
type DischargeRecord = { id: number; reference: string | null; status: string; data: unknown; createdAt: Date | string };
const blankItems = () => Object.fromEntries(EQUIPMENT.map(name => [name, 0])) as Record<EquipmentName, number>;

function readDischarge(record: DischargeRecord): DischargeData {
  const data = (record.data || {}) as Partial<DischargeData>;
  const items = { ...blankItems(), ...(data.items || {}) };
  const legacyItems = Object.fromEntries(Object.entries({ ...(data.legacyItems || {}), ...items })
    .filter(([name]) => !EQUIPMENT.includes(name as EquipmentName))) as Record<string, number>;
  return {
    employeeId: null, employeeNo: "", employeeName: "—", jobTitle: "—", site: "—",
    date: data.date || data.issueDate || record.createdAt.toString().slice(0, 10),
    note: "", ...data, items, legacyItems,
  };
}
function csv(rows: string[]) {
  const url = URL.createObjectURL(new Blob(["\ufeff" + rows.join("\n")], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a"); link.href = url; link.download = "TORA_EPI_DECHARGES.csv"; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function DischargeSheet({ record, organization }: { record: DischargeRecord; organization: string }) {
  const data = readDischarge(record);
  return <article className="document-sheet epi-document" dir="ltr" lang="fr" data-testid="epi-print-sheet">
    <header className="document-sheet-header"><div className="document-company"><span className="document-logo">TN</span><div><strong>{organization}</strong><span>TORA NEXUS · SÉCURITÉ DU PERSONNEL</span></div></div><div className="document-title"><h1>DÉCHARGE EPI</h1><span>{record.reference}</span></div></header>
    <section className="document-meta-grid"><div><span>Matricule</span><strong>{data.employeeNo || "—"}</strong></div><div><span>Nom et prénom</span><strong>{data.employeeName}</strong></div><div><span>Fonction</span><strong>{data.jobTitle}</strong></div><div><span>Site</span><strong>{data.site}</strong></div><div><span>Date de dotation</span><strong>{data.date}</strong></div></section>
    <table className="document-lines"><thead><tr><th>N°</th><th>Équipement de protection individuelle</th><th>Quantité</th><th>Unité</th></tr></thead><tbody>{EQUIPMENT.map((name, index) => <tr key={name}><td>{index + 1}</td><td>{name}</td><td>{data.items[name]}</td><td>U</td></tr>)}{Object.entries(data.legacyItems).map(([name, quantity], index) => <tr key={`legacy-${name}`}><td>{EQUIPMENT.length + index + 1}</td><td>{name} · ancien libellé</td><td>{quantity}</td><td>U</td></tr>)}</tbody></table>
    <section className="document-bottom"><div className="document-notes"><strong>Engagement du salarié</strong><p>Je reconnais avoir reçu les équipements mentionnés ci-dessus et je m’engage à les utiliser et les conserver conformément aux consignes de sécurité.</p>{data.note && <p>Observation : {data.note}</p>}</div></section>
    <footer className="document-signatures"><div>Responsable RH / Magasin</div><div>Responsable HSE</div><div>Signature du salarié</div></footer>
    <div className="document-footer"><span>{organization} · {record.reference}</span><span>{TORA_PRINT_CREDIT}</span></div>
  </article>;
}

export default function EpiPage({ target, session }: { target: string; session: Session }) {
  const { t } = usePreferences();
  const utils = trpc.useUtils();
  const people = trpc.people.list.useQuery();
  const recordsQuery = trpc.workspace.records.useQuery({ module: "epi" });
  const records = (recordsQuery.data || []) as unknown as DischargeRecord[];
  const initialSection = target.endsWith("history") ? "history" : "issue";
  const [tab, setTab] = useState(initialSection);
  const [site, setSite] = useState("all");
  const [employeeId, setEmployeeId] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [items, setItems] = useState(blankItems);
  const [note, setNote] = useState("");
  const [query, setQuery] = useState("");
  const [workerQuery, setWorkerQuery] = useState("");
  const [notice, setNotice] = useState("");
  const [preview, setPreview] = useState<DischargeRecord | null>(null);
  const [printAfterPreview, setPrintAfterPreview] = useState(false);
  const create = trpc.workspace.createRecord.useMutation();
  const importReference = trpc.referenceImports.import.useMutation();
  const sites = useMemo(() => Array.from(new Set((people.data || []).map(person => person.site))).sort(), [people.data]);
  const workers = useMemo(() => (people.data || []).filter(person => {
    const needle = workerQuery.trim().toLocaleLowerCase("fr-FR");
    return (site === "all" || person.site === site) && (!needle || `${person.employeeNo} ${person.name} ${person.jobTitle} ${person.site}`.toLocaleLowerCase("fr-FR").includes(needle));
  }), [people.data, site, workerQuery]);
  const selected = (people.data || []).find(person => person.id === Number(employeeId));
  const filtered = useMemo(() => records.filter(record => {
    const data = readDischarge(record); const needle = query.toLowerCase();
    return (site === "all" || data.site === site) && (!needle || `${record.reference} ${data.employeeName} ${data.jobTitle} ${data.site}`.toLowerCase().includes(needle));
  }), [records, site, query]);
  useEffect(() => { setTab(target.endsWith("history") ? "history" : "issue"); }, [target]);
  useEffect(() => {
    if (preview && printAfterPreview) { const timer = window.setTimeout(() => { window.print(); setPrintAfterPreview(false); }, 180); return () => window.clearTimeout(timer); }
  }, [preview, printAfterPreview]);
  function reset() { setEmployeeId(""); setItems(blankItems()); setNote(""); setDate(new Date().toISOString().slice(0, 10)); setNotice(""); }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!selected) { setNotice(t("اختر العامل أولًا.", "Sélectionnez d’abord un employé.")); return; }
    if (!Object.values(items).some(quantity => quantity > 0)) { setNotice(t("أدخل كمية واحدة على الأقل.", "Saisissez au moins une quantité.")); return; }
    const reference = `EPI-${new Date().toISOString().slice(2, 10).replaceAll("-", "")}-${String(records.length + 1).padStart(4, "0")}`;
    const data: DischargeData = { employeeId: selected.id, employeeNo: selected.employeeNo, employeeName: selected.name, jobTitle: selected.jobTitle, site: selected.site, date, items, legacyItems: {}, note };
    try {
      await create.mutateAsync({ module: "epi", title: `Décharge EPI · ${selected.name}`, reference, status: "validated", data });
      await Promise.all([utils.workspace.records.invalidate(), utils.workspace.summary.invalidate()]);
      reset(); setNotice(t("تم إنشاء الدِّشارج وحفظه في السجل.", "Décharge créée et enregistrée dans l’historique.")); setTab("history");
    } catch (error) { setNotice(error instanceof Error ? error.message : String(error)); }
  }
  async function runImport() {
    if (!window.confirm(t("استيراد 98 سجل عامل/دِّشارج إلى هذه المؤسسة؟ لن تُدمج الأسماء الملتبسة تلقائيًا.", "Importer 98 lignes employés/décharges dans cette organisation ? Les homonymes ambigus ne seront pas fusionnés automatiquement."))) return;
    try {
      const result = await importReference.mutateAsync({ kind: "epi" });
      await Promise.all([utils.workspace.records.invalidate(), utils.people.list.invalidate(), utils.workspace.summary.invalidate()]);
      setNotice(t(`تم الاستيراد إلى السجل: ${result.imported} دِّشارج و${result.createdPeople || 0} عامل جديد.`, `Import terminé : ${result.imported} décharges enregistrées et ${result.createdPeople || 0} nouvelles fiches RH. ${result.skipped} doublons ignorés.`));
    } catch (error) { setNotice(error instanceof Error ? error.message : String(error)); }
  }
  function show(record: DischargeRecord, print = false) { setPreview(record); setPrintAfterPreview(print); }
  const totalItems = records.reduce((sum, record) => sum + Object.values(readDischarge(record).items).reduce((a, b) => a + Number(b), 0), 0);
  return <div className="native-page epi-page page-enter">
    <div className="page-heading"><div><span className="system-kicker"><HardHat size={15} /> TORA / SÉCURITÉ & DOTATIONS</span><h1>{t("معدات الوقاية والدِّشارج", "EPI et décharges")}</h1><p>{t("العمال والمهن والمواقع من دليل المؤسسة، مع سبع فئات معدات وسجل قابل للطباعة.", "Employés, fonctions et sites de l’annuaire, sept équipements et historique imprimable.")}</p></div><div className="heading-actions">{["owner", "admin"].includes(session.role) && <button className="secondary-button" disabled={importReference.isPending} onClick={runImport}><FileUp size={16} />{t("استيراد مرجع 2026", "Importer la référence 2026")}</button>}<button className="secondary-button" onClick={() => csv(["Reference;Date;Matricule;Employe;Fonction;Site;" + EQUIPMENT.join(";"), ...filtered.map(record => { const d = readDischarge(record); return [record.reference, d.date, d.employeeNo, d.employeeName, d.jobTitle, d.site, ...EQUIPMENT.map(name => d.items[name])].map(value => `"${String(value).replaceAll('"', '""')}"`).join(";"); })])}><Download size={16} />CSV</button><button className="primary-button" onClick={() => setTab("issue")}><Plus size={16} />{t("دِّشارج جديد", "Nouvelle décharge")}</button></div></div>
    <div className="segmented-tabs module-main-tabs"><button className={tab === "issue" ? "active" : ""} onClick={() => setTab("issue")}><Plus size={15} />{t("إنشاء دِّشارج", "Créer une décharge")}</button><button className={tab === "history" ? "active" : ""} onClick={() => setTab("history")}><History size={15} />{t("السجل", "Historique")}</button></div>
    <div className="inline-metrics"><div><span>{t("العمال المرجعيون", "Employés référencés")}</span><strong>{people.data?.length || 0}</strong></div><div><span>{t("الدِّشارجات", "Décharges")}</span><strong>{records.length}</strong></div><div><span>{t("معدات موزعة", "Équipements distribués")}</span><strong>{totalItems}</strong></div><div><span>{t("المواقع", "Sites")}</span><strong>{sites.length}</strong></div></div>
    <div className="epi-filter-bar"><label className="field"><span>{t("الموقع", "Site")}</span><select value={site} onChange={event => { setSite(event.target.value); setEmployeeId(""); }}><option value="all">{t("كل المواقع", "Tous les sites")}</option>{sites.map(item => <option key={item}>{item}</option>)}</select></label>{tab === "history" && <SmartSearchBox value={query} onChange={setQuery} placeholder={t("اكتب حرفين — اسم عامل، مهنة…", "Deux lettres — nom, fonction…")} />}</div>
    {notice && <div className={notice.includes("enregistrée") || notice.includes("السجل") ? "success-banner" : "form-error"}>{notice.includes("enregistrée") || notice.includes("السجل") ? <CheckCircle2 size={17} /> : null}{notice}</div>}
    {tab === "issue" ? <form className="epi-layout" onSubmit={submit}>
      <section className="content-surface epi-worker-panel"><div className="surface-toolbar"><div><h2>{t("العامل والموقع", "Employé et site")}</h2><span className="surface-caption">RH → EPI</span></div></div><div className="epi-form-body"><label className="table-search epi-worker-search"><Search size={16} /><input value={workerQuery} onChange={event => setWorkerQuery(event.target.value)} placeholder={t("ابحث بالاسم أو المهنة أو الرقم…", "Rechercher par nom, fonction ou matricule…")} /></label><label className="field"><span>{t("اختر العامل", "Sélectionner l’employé")}</span><select required value={employeeId} onChange={event => setEmployeeId(event.target.value)}><option value="">{t("اختر من دليل العمال…", "Choisir dans l’annuaire…")}</option>{workers.map(person => <option key={person.id} value={person.id}>{person.employeeNo} · {person.name}</option>)}</select></label>
        {selected ? <div className="selected-worker"><span className="avatar avatar-large">{selected.name.split(" ").map(part => part[0]).slice(0, 2).join("")}</span><div><strong>{selected.name}</strong><span>{selected.jobTitle}</span><small>{selected.employeeNo} · {selected.company} · {selected.site}</small></div><UserRoundCheck size={23} /></div> : <div className="empty-compact">{t("ستُملأ المهنة ورقم العامل والموقع تلقائيًا.", "La fonction, le matricule et le site seront renseignés automatiquement.")}</div>}
        <label className="field"><span>{t("تاريخ التوزيع", "Date de dotation")}</span><input type="date" required value={date} onChange={event => setDate(event.target.value)} /></label><label className="field"><span>{t("ملاحظات", "Observations")}</span><textarea rows={4} value={note} onChange={event => setNote(event.target.value)} /></label></div></section>
      <section className="content-surface"><div className="surface-toolbar"><div><h2>{t("كميات المعدات", "Quantités des équipements")}</h2><span className="surface-caption">7 CATÉGORIES EPI</span></div></div><div className="epi-equipment-grid">{EQUIPMENT.map((name, index) => <label key={name}><span className="epi-equipment-index">{String(index + 1).padStart(2, "0")}</span><HardHat size={20} /><strong>{name}</strong><input aria-label={name} type="number" min="0" max="999" value={items[name]} onChange={event => setItems({ ...items, [name]: Number(event.target.value) })} /></label>)}</div><div className="epi-submit-bar"><button type="button" className="secondary-button" onClick={reset}><RotateCcw size={16} />{t("تفريغ", "Réinitialiser")}</button><button className="primary-button" disabled={create.isPending}><Plus size={16} />{t("حفظ الدِّشارج", "Enregistrer la décharge")}</button></div></section>
    </form> : <div className="content-surface"><div className="surface-toolbar"><div><h2>{site === "all" ? t("سجل كل المواقع", "Historique tous sites") : site}</h2><span className="surface-caption">{filtered.length} DÉCHARGES</span></div></div><div className="data-table-wrap"><table className="data-table epi-table"><thead><tr><th>Référence</th><th>Date</th><th>Employé</th><th>Fonction</th><th>Site</th>{EQUIPMENT.map(name => <th key={name}>{name}</th>)}<th></th></tr></thead><tbody>{filtered.map(record => { const data = readDischarge(record); return <tr key={record.id}><td className="mono">{record.reference}</td><td>{data.date}</td><td><strong>{data.employeeName}</strong><small className="table-subline">{data.employeeNo}</small></td><td>{data.jobTitle}</td><td>{data.site}</td>{EQUIPMENT.map(name => <td key={name} className="mono">{data.items[name]}</td>)}<td><div className="row-actions"><button type="button" className="icon-button" aria-label={t("معاينة الدِّشارج", "Prévisualiser la décharge")} title={t("معاينة", "Prévisualiser")} onClick={() => show(record)}><Eye size={15} /></button><button type="button" className="icon-button" aria-label={t("طباعة الدِّشارج", "Imprimer la décharge")} title={t("طباعة", "Imprimer")} onClick={() => show(record, true)}><Printer size={15} /></button></div></td></tr>; })}</tbody></table>{!filtered.length && <div className="empty-state"><History size={34} /><strong>{t("لا توجد دِّشارجات مطابقة", "Aucune décharge correspondante")}</strong></div>}</div></div>}
    {preview && <Modal title={preview.reference || "Décharge EPI"} onClose={() => { setPreview(null); setPrintAfterPreview(false); }} className="document-preview-modal"><div className="preview-actions no-print"><button className="primary-button" onClick={() => window.print()}><Printer size={16} />{t("طباعة الدِّشارج", "Imprimer la décharge")}</button></div><DischargeSheet record={preview} organization={session.organization.name} /></Modal>}
  </div>;
}
