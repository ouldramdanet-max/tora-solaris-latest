import { useEffect, useMemo, useState, type FormEvent } from "react";
import { BellRing, CarFront, CheckCircle2, Download, Pencil, Plus, ShieldAlert, Trash2, Upload } from "lucide-react";
import { trpc } from "@/providers/trpc";
import { SmartSearchBox } from "@/components/SmartSearchBox";
import { usePreferences } from "@/lib/preferences";
import { Modal } from "@/components/Modal";
import type { Session } from "@contracts/session";

type ControlData = {
  sourceNumber?: number;
  oldCode: string;
  newCode: string;
  vehicle: string;
  registration: string;
  vehicleType: string;
  serialNumber: string;
  insuranceExpiry: string;
  lastControl: string;
  controlExpiry: string;
  circulationPermit: string;
  observation: string;
  tradeRegister: string;
  condition: string;
  color: string;
  driverOrLocation: string;
  assignedTo: string;
  site: string;
  storageLocation: string;
};
type ControlRecord = { id: number; reference: string | null; status: string; data: unknown; createdAt: Date | string };

const emptyControl = (): ControlData => ({
  oldCode: "", newCode: "", vehicle: "", registration: "", vehicleType: "", serialNumber: "",
  insuranceExpiry: "", lastControl: "", controlExpiry: "", circulationPermit: "",
  observation: "", tradeRegister: "", condition: "En service", color: "",
  driverOrLocation: "", assignedTo: "", site: "", storageLocation: "",
});
function readControl(record: ControlRecord): ControlData {
  return { ...emptyControl(), ...((record.data || {}) as Partial<ControlData>) };
}
function daysUntil(date: string) {
  if (!date) return null;
  return Math.ceil((new Date(`${date}T23:59:59`).getTime() - Date.now()) / 86400000);
}
function controlState(date: string) {
  const days = daysUntil(date);
  if (days === null) return "unknown";
  if (days < 0) return "expired";
  if (days <= 30) return "warning";
  return "valid";
}
function exportFile(rows: string[]) {
  const url = URL.createObjectURL(new Blob(["\ufeff" + rows.join("\n")], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "TORA_CONTROLE_TECHNIQUE.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function TechnicalControlPage({ session }: { session: Session }) {
  const { t } = usePreferences();
  const utils = trpc.useUtils();
  const recordsQuery = trpc.workspace.records.useQuery({ module: "controle" });
  const records = (recordsQuery.data || []) as unknown as ControlRecord[];
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [editor, setEditor] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<ControlData>(emptyControl);
  const [notice, setNotice] = useState("");
  const create = trpc.workspace.createRecord.useMutation();
  const update = trpc.workspace.updateRecord.useMutation();
  const remove = trpc.workspace.deleteRecord.useMutation({ onSuccess: () => utils.workspace.records.invalidate() });
  const importReference = trpc.workspace.importProvidedReference.useMutation({
    onSuccess: async result => {
      setNotice(t(`تم استيراد ${result.count} مركبة ومعدة في السجل الأصلي.`, `${result.count} véhicules et matériels importés dans le registre natif.`));
      await Promise.all([utils.workspace.records.invalidate(), utils.workspace.summary.invalidate(), utils.workspace.events.invalidate()]);
    },
  });
  const syncVehicles = trpc.referenceImports.import.useMutation({
    onSuccess: async result => {
      setNotice(t(`تم تحديث سجل المركبات: ${result.imported || 0} جديدة و${result.updated || 0} مدموجة بدقة.`, `Affectations synchronisées : ${result.imported || 0} nouvelles fiches et ${result.updated || 0} fiches enrichies par code exact. ${result.skipped || 0} doublons ignorés.`));
      await Promise.all([utils.workspace.records.invalidate(), utils.workspace.summary.invalidate(), utils.workspace.events.invalidate()]);
    },
  });
  const filtered = useMemo(() => records.filter(record => {
    const data = readControl(record);
    const needle = query.toLocaleLowerCase();
    return (filter === "all" || controlState(data.controlExpiry) === filter) && (!needle || `${data.oldCode} ${data.newCode} ${data.vehicle} ${data.registration} ${data.vehicleType} ${data.serialNumber} ${data.tradeRegister} ${data.driverOrLocation} ${data.assignedTo} ${data.site} ${data.storageLocation}`.toLocaleLowerCase().includes(needle));
  }), [records, query, filter]);
  useEffect(() => { if (!editor) setNotice(""); }, [editor]);

  function openNew() {
    setForm(emptyControl());
    setEditingId(null);
    setEditor(true);
  }
  function openEdit(record: ControlRecord) {
    setForm(readControl(record));
    setEditingId(record.id);
    setEditor(true);
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    const reference = form.newCode || form.oldCode || form.registration;
    try {
      const input = { title: `${form.vehicle} · ${form.registration}`, reference, status: controlState(form.controlExpiry), data: form };
      if (editingId) await update.mutateAsync({ id: editingId, ...input });
      else await create.mutateAsync({ module: "controle", ...input });
      await Promise.all([utils.workspace.records.invalidate(), utils.workspace.summary.invalidate()]);
      setEditor(false);
      setNotice(t("تم حفظ سجل المراقبة في قاعدة المؤسسة.", "Contrôle enregistré dans la base de l’organisation."));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : String(error));
    }
  }
  function startImport() {
    if (window.confirm(t("استيراد 66 مركبة ومعدة من المرجع المرفق داخل هذه المؤسسة؟", "Importer les 66 véhicules et matériels du référentiel fourni dans cette organisation ?"))) {
      importReference.mutate({ kind: "controls" });
    }
  }
  function startVehicleSync() {
    if (window.confirm(t("مزامنة 37 مركبة فعلية حسب الكود الدقيق؟ تُحفظ التعارضات للمراجعة ولا تُستبدل القيم المختلفة.", "Synchroniser les 37 véhicules réels par code exact ? Les conflits seront conservés pour revue, sans remplacer les valeurs différentes."))) {
      syncVehicles.mutate({ kind: "vehicles" });
    }
  }

  const expired = records.filter(record => controlState(readControl(record).controlExpiry) === "expired").length;
  const warnings = records.filter(record => controlState(readControl(record).controlExpiry) === "warning").length;
  const insuranceWarnings = records.filter(record => {
    const days = daysUntil(readControl(record).insuranceExpiry);
    return days !== null && days <= 30;
  }).length;

  return <div className="native-page control-page page-enter">
    <div className="page-heading">
      <div><span className="system-kicker"><CarFront size={15} /> TORA / FLOTTE & CONFORMITÉ</span><h1>{t("المراقبة التقنية", "Contrôle technique")}</h1><p>{t("سجل الشاحنات والمعدات والتأمينات والمواعيد، مع النوع ورقم السلسلة وحساب الحالة تلقائيًا.", "Camions, équipements, assurances et échéances, avec type, numéro de série et calcul automatique des statuts.")}</p></div>
      <div className="heading-actions">
        {!records.length && ["owner", "admin"].includes(session.role) && <button className="secondary-button" disabled={importReference.isPending} onClick={startImport}><Upload size={16} />{importReference.isPending ? t("جارٍ الاستيراد…", "Import en cours…") : t("استيراد 66 مرجعًا مرفقًا", "Importer les 66 références fournies")}</button>}
        {["owner", "admin"].includes(session.role) && <button className="secondary-button" disabled={syncVehicles.isPending} onClick={startVehicleSync}><Upload size={16} />{t("مزامنة السائقين والمواقع", "Synchroniser affectations")}</button>}
        <button className="secondary-button" onClick={() => exportFile(["N;Ancien_code;Nouveau_code;Camion_Materiel;Matricule;Chauffeur_ou_site;Affectation;Site;Emplacement;Type;Numero_serie;Echeance_assurance;Dernier_CT;Expiration_CT;Jours_restants;Statut_CT;Permis_circuler;Observation;Registre_commerce;Etat;Couleur", ...filtered.map((record, index) => { const d = readControl(record); return [index + 1, d.oldCode, d.newCode, d.vehicle, d.registration, d.driverOrLocation, d.assignedTo, d.site, d.storageLocation, d.vehicleType, d.serialNumber, d.insuranceExpiry, d.lastControl, d.controlExpiry, daysUntil(d.controlExpiry), controlState(d.controlExpiry), d.circulationPermit, d.observation, d.tradeRegister, d.condition, d.color].map(value => `"${String(value ?? "").replaceAll('"', '""')}"`).join(";"); })])}><Download size={16} />CSV</button>
        <button className="primary-button" onClick={openNew}><Plus size={16} />{t("إضافة شاحنة أو معدة", "Ajouter un véhicule / matériel")}</button>
      </div>
    </div>
    <div className="inline-metrics"><div><span>{t("المركبات والمعدات", "Véhicules et matériels")}</span><strong>{records.length}</strong></div><div><span>{t("CT منتهية", "CT expirés")}</span><strong className={expired ? "text-danger" : ""}>{expired}</strong></div><div><span>{t("CT خلال 30 يومًا", "CT sous 30 jours")}</span><strong className={warnings ? "text-warning" : ""}>{warnings}</strong></div><div><span>{t("تنبيهات التأمين", "Alertes assurance")}</span><strong>{insuranceWarnings}</strong></div></div>
    {notice && !editor && <div className="success-banner">{notice}</div>}
    {(importReference.error || syncVehicles.error) && <div className="form-error">{importReference.error?.message || syncVehicles.error?.message}</div>}
    {(expired > 0 || warnings > 0) && <div className="security-banner control-alert"><ShieldAlert size={22} /><div><strong>{t("مواعيد تحتاج معالجة", "Échéances à traiter")}</strong><span>{t(`${expired} منتهية و${warnings} تقترب من الانتهاء.`, `${expired} contrôle(s) expiré(s) et ${warnings} échéance(s) proche(s).`)}</span></div></div>}
    <div className="content-surface">
      <div className="surface-toolbar"><div><h2>{t("سجل المراقبة", "Registre de contrôle")}</h2><span className="surface-caption">TYPE · N° SÉRIE · ASSURANCE · CT · PERMIS · OBSERVATIONS</span></div><SmartSearchBox value={query} onChange={setQuery} placeholder={t("اكتب حرفين — MC، do، اسم سائق…", "Deux lettres suffisent — MC, do, chauffeur…")} /><select className="compact-select" aria-label={t("تصفية حالة CT", "Filtrer le statut CT")} value={filter} onChange={event => setFilter(event.target.value)}><option value="all">{t("كل الحالات", "Tous les statuts")}</option><option value="expired">{t("منتهية", "Expirés")}</option><option value="warning">{t("قريبة", "Sous 30 jours")}</option><option value="valid">{t("سارية", "Valides")}</option><option value="unknown">{t("غير محددة", "Non renseignés")}</option></select></div>
      <div className="data-table-wrap"><table className="data-table control-table"><thead><tr><th>N°</th><th>Ancien code</th><th>Nouveau code</th><th>Camion / Matériel</th><th>Matricule</th><th>Chauffeur / source</th><th>Affectation</th><th>Site</th><th>Emplacement</th><th>Type</th><th>N° série</th><th>Échéance assurance</th><th>Dernier CT</th><th>Expiration CT</th><th>Jours restants CT</th><th>Statut CT</th><th>Permis de circuler</th><th>Observations</th><th>Registre de commerce</th><th>État</th><th>Couleur</th><th>Action</th></tr></thead>
        <tbody>{filtered.map((record, index) => { const d = readControl(record); const days = daysUntil(d.controlExpiry); const state = controlState(d.controlExpiry); return <tr key={record.id}><td>{index + 1}</td><td>{d.oldCode || "—"}</td><td className="mono">{d.newCode || "—"}</td><td><strong>{d.vehicle}</strong></td><td className="mono">{d.registration || "—"}</td><td>{d.driverOrLocation || "—"}</td><td>{d.assignedTo || "—"}</td><td>{d.site || "—"}</td><td>{d.storageLocation || "—"}</td><td>{d.vehicleType || "—"}</td><td className="mono">{d.serialNumber || "—"}</td><td className={daysUntil(d.insuranceExpiry) !== null && Number(daysUntil(d.insuranceExpiry)) <= 30 ? "text-warning" : ""}>{d.insuranceExpiry || "—"}</td><td>{d.lastControl || "—"}</td><td>{d.controlExpiry || "—"}</td><td className="mono">{days === null ? "—" : days}</td><td><span className={`status-badge ${state === "valid" ? "success" : state === "unknown" ? "" : state === "warning" ? "warning" : "danger"}`}>{state === "valid" ? <CheckCircle2 size={12} /> : <BellRing size={12} />}{state === "expired" ? "Expiré" : state === "warning" ? "À renouveler" : state === "valid" ? "Valide" : "À renseigner"}</span></td><td>{d.circulationPermit || "—"}</td><td>{d.observation || "—"}</td><td>{d.tradeRegister || "—"}</td><td>{d.condition || "—"}</td><td><span className="vehicle-color"><i data-color={d.color.toLowerCase()} />{d.color || "—"}</span></td><td><div className="row-actions"><button type="button" className="icon-button" aria-label={t("تعديل السجل", "Modifier le contrôle")} title={t("تعديل", "Modifier")} onClick={() => openEdit(record)}><Pencil size={15} /></button><button type="button" className="row-delete" aria-label={t("حذف السجل", "Supprimer le véhicule")} title={t("حذف", "Supprimer")} onClick={() => { if (window.confirm(t("حذف هذا السجل؟", "Supprimer ce véhicule ?"))) remove.mutate({ id: record.id }); }}><Trash2 size={15} /></button></div></td></tr>; })}</tbody></table>
        {!filtered.length && !recordsQuery.isLoading && <div className="empty-state"><CarFront size={35} /><strong>{records.length ? t("لا توجد نتائج مطابقة", "Aucun résultat correspondant") : t("السجل جاهز لاستقبال المركبات والمعدات", "Le registre est prêt pour les véhicules et matériels")}</strong>{!records.length && <p>{t("يمكن للمسؤول استيراد 66 مرجعًا مرفقًا أو إنشاء سجل جديد.", "Un administrateur peut importer les 66 références fournies ou créer une nouvelle fiche.")}</p>}</div>}
      </div>
    </div>
    {editor && <Modal title={editingId ? t("تعديل سجل المراقبة", "Modifier le contrôle") : t("شاحنة أو معدة جديدة", "Nouveau véhicule / matériel")} onClose={() => setEditor(false)} className="wide-form-modal"><form className="form-stack" onSubmit={submit}>
      <div className="field-row three"><label className="field"><span>Ancien code</span><input value={form.oldCode} onChange={event => setForm({ ...form, oldCode: event.target.value })} /></label><label className="field"><span>Nouveau code</span><input value={form.newCode} onChange={event => setForm({ ...form, newCode: event.target.value })} /></label><label className="field"><span>Matricule *</span><input required value={form.registration} onChange={event => setForm({ ...form, registration: event.target.value })} /></label></div>
      <label className="field"><span>Camion / Matériel *</span><input required value={form.vehicle} onChange={event => setForm({ ...form, vehicle: event.target.value })} /></label>
      <div className="field-row three"><label className="field"><span>Chauffeur ou site · source</span><input value={form.driverOrLocation} onChange={event => setForm({ ...form, driverOrLocation: event.target.value })} /></label><label className="field"><span>Chauffeur / affectation confirmée</span><input value={form.assignedTo} onChange={event => setForm({ ...form, assignedTo: event.target.value })} /></label><label className="field"><span>Site confirmé</span><input value={form.site} onChange={event => setForm({ ...form, site: event.target.value })} /></label></div>
      <label className="field"><span>Emplacement / magasin</span><input value={form.storageLocation} onChange={event => setForm({ ...form, storageLocation: event.target.value })} /></label>
      <div className="field-row"><label className="field"><span>Type</span><input value={form.vehicleType} onChange={event => setForm({ ...form, vehicleType: event.target.value })} placeholder="TGS 41,400…" /></label><label className="field"><span>N° série</span><input value={form.serialNumber} onChange={event => setForm({ ...form, serialNumber: event.target.value })} /></label></div>
      <div className="field-row three"><label className="field"><span>Échéance assurance</span><input type="date" value={form.insuranceExpiry} onChange={event => setForm({ ...form, insuranceExpiry: event.target.value })} /></label><label className="field"><span>Dernier contrôle technique</span><input type="date" value={form.lastControl} onChange={event => setForm({ ...form, lastControl: event.target.value })} /></label><label className="field"><span>Date d’expiration CT</span><input type="date" value={form.controlExpiry} onChange={event => setForm({ ...form, controlExpiry: event.target.value })} /></label></div>
      <div className="field-row"><label className="field"><span>Échéance permis de circuler</span><input type="date" value={form.circulationPermit} onChange={event => setForm({ ...form, circulationPermit: event.target.value })} /></label><label className="field"><span>Registre de commerce</span><input value={form.tradeRegister} onChange={event => setForm({ ...form, tradeRegister: event.target.value })} /></label></div>
      <div className="field-row"><label className="field"><span>État</span><select value={form.condition} onChange={event => setForm({ ...form, condition: event.target.value })}><option>À confirmer</option><option>En service</option><option>En maintenance</option><option>Immobilisé</option><option>Réformé</option></select></label><label className="field"><span>Couleur</span><input value={form.color} onChange={event => setForm({ ...form, color: event.target.value })} /></label></div>
      <label className="field"><span>Observations</span><textarea rows={3} value={form.observation} onChange={event => setForm({ ...form, observation: event.target.value })} /></label>
      {form.controlExpiry && <div className="control-computed"><BellRing size={17} /><span>Jours restants CT : <strong>{daysUntil(form.controlExpiry)}</strong> · Statut : <strong>{controlState(form.controlExpiry)}</strong></span></div>}
      {notice && <div className="form-error">{notice}</div>}<button className="primary-button" disabled={create.isPending || update.isPending}><Plus size={16} />{t("حفظ السجل", "Enregistrer le véhicule")}</button>
    </form></Modal>}
  </div>;
}
