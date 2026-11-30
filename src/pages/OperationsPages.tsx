import { useMemo, useState, type FormEvent } from "react";
import {
  Building2,
  Check,
  Download,
  Factory,
  Link2,
  Pencil,
  Plus,
  ShieldAlert,
  Truck,
  UserCheck,
  X,
} from "lucide-react";
import type { Session } from "@contracts/session";
import { trpc } from "@/providers/trpc";
import { SmartSearchBox } from "@/components/SmartSearchBox";
import { usePreferences } from "@/lib/preferences";
import { Modal } from "@/components/Modal";

function csvDownload(rows: unknown[][], name: string) {
  const escape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;
  const url = URL.createObjectURL(new Blob(["\ufeff" + rows.map(row => row.map(escape).join(";")).join("\n")], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const emptyBatch = {
  plantId: 0,
  productionDate: new Date().toISOString().slice(0, 10),
  formulaCode: "",
  volumeM3: 0,
  cementKg: 0,
  sandKg: 0,
  gravelKg: 0,
  waterL: 0,
  additivesL: 0,
  clientName: "",
  orderRef: "",
  operatorName: "",
  deliveryRef: "",
  note: "",
};

export function ProductionPage({ session }: { session: Session }) {
  const { t } = usePreferences();
  const utils = trpc.useUtils();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const overview = trpc.production.overview.useQuery({ from: from || undefined, to: to || undefined });
  const [showBatch, setShowBatch] = useState(false);
  const [showPlant, setShowPlant] = useState(false);
  const [batch, setBatch] = useState(emptyBatch);
  const [plant, setPlant] = useState({ id: 0, label: "", site: "", brand: "À confirmer", active: false });
  const isAdmin = ["owner", "admin"].includes(session.role);
  const plants = overview.data?.plants || [];
  const batches = overview.data?.batches || [];
  async function refresh() {
    await Promise.all([utils.production.overview.invalidate(), utils.workspace.events.invalidate(), utils.governance.dataQuality.invalidate()]);
  }
  const createBatch = trpc.production.createBatch.useMutation({ onSuccess: async () => { setShowBatch(false); setBatch(emptyBatch); await refresh(); } });
  const createPlant = trpc.production.createPlant.useMutation({ onSuccess: async () => { setShowPlant(false); await refresh(); } });
  const updatePlant = trpc.production.updatePlant.useMutation({ onSuccess: async () => { setShowPlant(false); await refresh(); } });
  function openPlant(plantRow?: { id: number; label: string; site: string; brand: string; active: boolean }) {
    setPlant(plantRow ? { ...plantRow } : { id: 0, label: "", site: "", brand: "À confirmer", active: false });
    setShowPlant(true);
  }
  function submitBatch(event: FormEvent) {
    event.preventDefault();
    createBatch.mutate({ ...batch, volumeM3: Number(batch.volumeM3), cementKg: Number(batch.cementKg), sandKg: Number(batch.sandKg), gravelKg: Number(batch.gravelKg), waterL: Number(batch.waterL), additivesL: Number(batch.additivesL) });
  }
  function submitPlant(event: FormEvent) {
    event.preventDefault();
    if (plant.id) updatePlant.mutate({ id: plant.id, label: plant.label, brand: plant.brand, active: plant.active });
    else createPlant.mutate({ label: plant.label, site: plant.site, brand: plant.brand, active: plant.active });
  }
  function exportCsv() {
    csvDownload([
      ["Date", "Centrale", "Site", "Formule", "Volume_m3", "Ciment_kg", "Sable_kg", "Gravier_kg", "Eau_L", "Adjuvants_L", "Client", "Commande", "Operateur", "BL", "Source"],
      ...batches.map(row => [row.productionDate, row.plant, row.site, row.formulaCode, row.volumeM3, row.cementKg, row.sandKg, row.gravelKg, row.waterL, row.additivesL, row.clientName, row.orderRef, row.operatorName, row.deliveryRef, row.sourceType]),
    ], "TORA_PRODUCTION.csv");
  }
  const activePlants = plants.filter(row => row.active);
  return <div className="native-page page-enter">
    <div className="page-heading"><div><span className="system-kicker">TORA / PRODUCTION V359</span><h1>{t("إنتاج الخرسانة", "Production centrales à béton", "Concrete production", "Asufeɣ n béton")}</h1><p>{t("سجّل كل خلطة وموادها وكمياتها ووثائقها في سجل تشغيلي مؤسسي.", "Enregistrez chaque lot, ses constituants, volumes et documents dans un registre opérationnel partagé.", "Record every batch, its materials, volumes, and documents in a shared operational register.", "Aru yal taẓult s yiferdisen, ighlan d yisemliyen.")}</p></div><div className="heading-actions"><button className="secondary-button" onClick={exportCsv}><Download size={16} />CSV</button>{isAdmin && <button className="secondary-button" onClick={() => openPlant()}><Plus size={16} />{t("مركز", "Centrale", "Plant", "Asmel")}</button>}<button className="primary-button" onClick={() => { setBatch({ ...emptyBatch, plantId: activePlants[0]?.id || 0 }); setShowBatch(true); }}><Plus size={16} />{t("تسجيل خلطة", "Enregistrer un lot", "Record batch", "Aru taẓult")}</button></div></div>
    <div className="security-banner"><ShieldAlert size={22} /><div><strong>{t("إدخال يدوي — لا اتصال SCHWING", "Saisie manuelle — aucun connecteur SCHWING", "Manual entry — no SCHWING connector", "Asekcam s ufus — ulac SCHWING")}</strong><span>{t("المراكز الثلاثة من V359 مقترحة وغير مفعّلة. يجب تأكيد الماركة وتفعيل المركز قبل التسجيل؛ هذه السجلات ليست شهادات إنتاج آلية.", "Les trois centrales V359 sont proposées et inactives. Confirmez la marque et activez la centrale avant la saisie ; ces lots ne sont pas des certificats automatiques.", "The three V359 plants are proposed and inactive. Confirm the brand and activate a plant before entry; these are not automatic production certificates.", "Kraḍ n yismal V359 ur ttusentmem. Sentem tamarkant syen sermid asmel send asekcam.")}</span></div></div>
    <div className="inline-metrics"><div><span>{t("الخلطات", "Lots", "Batches", "Tiẓulin")}</span><strong>{overview.data?.totals.batches || 0}</strong></div><div><span>{t("الحجم", "Volume", "Volume", "Amasal")}</span><strong>{(overview.data?.totals.volumeM3 || 0).toLocaleString()} m³</strong></div><div><span>{t("الإسمنت", "Ciment", "Cement", "Siman")}</span><strong>{(overview.data?.totals.cementKg || 0).toLocaleString()} kg</strong></div><div><span>{t("الرمل", "Sable", "Sand", "Ilelliq")}</span><strong>{(overview.data?.totals.sandKg || 0).toLocaleString()} kg</strong></div><div><span>{t("الحصى", "Gravier", "Gravel", "Iqerracen")}</span><strong>{(overview.data?.totals.gravelKg || 0).toLocaleString()} kg</strong></div></div>
    <section className="plant-strip">{plants.map(row => <article key={row.id}><Factory size={22} /><div><span>{row.site}</span><strong>{row.label}</strong><small>{row.brand} · {row.active ? t("مفعّل", "Active", "Active", "Urmid") : t("غير مفعّل", "Inactive", "Inactive", "Ur urmid")}</small></div><span className={`status-badge ${row.active ? "success" : "warning"}`}>{row.active ? "ACTIVE" : "À CONFIRMER"}</span>{isAdmin && <button className="icon-button" onClick={() => openPlant(row)} title={t("تعديل", "Modifier", "Edit", "Beddel")}><Pencil size={16} /></button>}</article>)}</section>
    <div className="content-surface"><div className="surface-toolbar"><div><h2>{t("سجل الخلطات", "Journal des lots", "Batch register", "Aɣmis n tiẓulin")}</h2><span className="surface-caption">SOURCE = MANUELLE</span></div><div className="date-filters"><input type="date" value={from} onChange={event => setFrom(event.target.value)} /><input type="date" value={to} onChange={event => setTo(event.target.value)} /></div></div><div className="data-table-wrap"><table className="data-table"><thead><tr><th>{t("التاريخ", "Date")}</th><th>{t("المركز", "Centrale")}</th><th>{t("الخلطة", "Formule")}</th><th>m³</th><th>{t("المواد", "Constituants")}</th><th>{t("العميل / الطلب", "Client / commande")}</th><th>BL</th></tr></thead><tbody>{batches.map(row => <tr key={row.id}><td>{row.productionDate}</td><td><strong>{row.plant}</strong><small className="cell-subtitle">{row.site}</small></td><td className="mono">{row.formulaCode}</td><td><strong>{row.volumeM3}</strong></td><td><small>C {row.cementKg} kg · S {row.sandKg} kg · G {row.gravelKg} kg<br />E {row.waterL} L · A {row.additivesL} L</small></td><td>{row.clientName || "—"}<small className="cell-subtitle">{row.orderRef || "—"}</small></td><td className="mono">{row.deliveryRef || "—"}</td></tr>)}</tbody></table>{!batches.length && !overview.isLoading && <div className="empty-state"><Factory size={34} /><strong>{t("لا توجد خلطات في هذه الفترة", "Aucun lot sur cette période")}</strong></div>}</div></div>
    {showBatch && <Modal title={t("تسجيل خلطة خرسانة", "Enregistrer un lot de béton")} onClose={() => setShowBatch(false)}><form className="form-stack" onSubmit={submitBatch}>
      <label className="field"><span>{t("المركز المفعّل", "Centrale active")}</span><select required value={batch.plantId} onChange={event => setBatch({ ...batch, plantId: Number(event.target.value) })}><option value={0} disabled>{t("اختر مركزًا", "Sélectionner une centrale")}</option>{activePlants.map(row => <option key={row.id} value={row.id}>{row.label} · {row.brand}</option>)}</select></label>{!activePlants.length && <div className="form-error">{t("فعّل مركزًا بعد التحقق أولًا.", "Activez d’abord une centrale après vérification.")}</div>}
      <div className="field-row"><label className="field"><span>{t("التاريخ", "Date")}</span><input required type="date" value={batch.productionDate} onChange={event => setBatch({ ...batch, productionDate: event.target.value })} /></label><label className="field"><span>{t("الخلطة / الكود", "Formule / code")}</span><input required value={batch.formulaCode} onChange={event => setBatch({ ...batch, formulaCode: event.target.value })} placeholder="B25 / B30" /></label></div>
      <div className="field-row three"><label className="field"><span>m³</span><input required type="number" min="0.01" step="0.01" value={batch.volumeM3} onChange={event => setBatch({ ...batch, volumeM3: Number(event.target.value) })} /></label><label className="field"><span>{t("إسمنت kg", "Ciment kg")}</span><input type="number" min="0" step="0.01" value={batch.cementKg} onChange={event => setBatch({ ...batch, cementKg: Number(event.target.value) })} /></label><label className="field"><span>{t("رمل kg", "Sable kg")}</span><input type="number" min="0" step="0.01" value={batch.sandKg} onChange={event => setBatch({ ...batch, sandKg: Number(event.target.value) })} /></label></div>
      <div className="field-row three"><label className="field"><span>{t("حصى kg", "Gravier kg")}</span><input type="number" min="0" step="0.01" value={batch.gravelKg} onChange={event => setBatch({ ...batch, gravelKg: Number(event.target.value) })} /></label><label className="field"><span>{t("ماء L", "Eau L")}</span><input type="number" min="0" step="0.01" value={batch.waterL} onChange={event => setBatch({ ...batch, waterL: Number(event.target.value) })} /></label><label className="field"><span>{t("إضافات L", "Adjuvants L")}</span><input type="number" min="0" step="0.01" value={batch.additivesL} onChange={event => setBatch({ ...batch, additivesL: Number(event.target.value) })} /></label></div>
      <div className="field-row"><label className="field"><span>{t("العميل", "Client")}</span><input value={batch.clientName} onChange={event => setBatch({ ...batch, clientName: event.target.value })} /></label><label className="field"><span>{t("الطلب", "Commande")}</span><input value={batch.orderRef} onChange={event => setBatch({ ...batch, orderRef: event.target.value })} /></label></div><div className="field-row"><label className="field"><span>{t("المشغل", "Opérateur")}</span><input value={batch.operatorName} onChange={event => setBatch({ ...batch, operatorName: event.target.value })} /></label><label className="field"><span>BL</span><input value={batch.deliveryRef} onChange={event => setBatch({ ...batch, deliveryRef: event.target.value })} /></label></div><label className="field"><span>{t("ملاحظات", "Notes")}</span><textarea value={batch.note} onChange={event => setBatch({ ...batch, note: event.target.value })} /></label>
      {createBatch.error && <div className="form-error">{createBatch.error.message}</div>}<button className="primary-button" disabled={createBatch.isPending || !batch.plantId}><Check size={16} />{t("حفظ الخلطة", "Enregistrer le lot")}</button>
    </form></Modal>}
    {showPlant && <Modal title={plant.id ? t("تعديل المركز", "Modifier la centrale") : t("إضافة مركز", "Ajouter une centrale")} onClose={() => setShowPlant(false)}><form className="form-stack" onSubmit={submitPlant}><label className="field"><span>{t("التسمية", "Libellé")}</span><input required value={plant.label} onChange={event => setPlant({ ...plant, label: event.target.value })} /></label>{!plant.id && <label className="field"><span>{t("الموقع", "Site")}</span><input required value={plant.site} onChange={event => setPlant({ ...plant, site: event.target.value })} /></label>}<label className="field"><span>{t("الماركة", "Marque")}</span><input required value={plant.brand} onChange={event => setPlant({ ...plant, brand: event.target.value })} /></label><label className="check-field"><input type="checkbox" checked={plant.active} onChange={event => setPlant({ ...plant, active: event.target.checked })} /><span>{t("تم التحقق ميدانيًا وتفعيل المركز", "Centrale vérifiée sur site et activée")}</span></label>{(createPlant.error || updatePlant.error) && <div className="form-error">{createPlant.error?.message || updatePlant.error?.message}</div>}<button className="primary-button" disabled={createPlant.isPending || updatePlant.isPending}><Check size={16} />{t("حفظ", "Enregistrer")}</button></form></Modal>}
  </div>;
}

const emptyResource = { resourceNo: "", name: "", kind: "equipment" as "equipment" | "site", site: "", active: true };
export function EquipmentPage({ session }: { session: Session }) {
  const { t } = usePreferences();
  const utils = trpc.useUtils();
  const overview = trpc.resources.overview.useQuery();
  const [tab, setTab] = useState<"resources" | "assignments">("resources");
  const [query, setQuery] = useState("");
  const [showResource, setShowResource] = useState(false);
  const [showAssign, setShowAssign] = useState(false);
  const [resource, setResource] = useState(emptyResource);
  const [assignment, setAssignment] = useState({ employeeId: 0, resourceId: 0, role: "operator" as "operator" | "mechanic" | "technician" | "manager" | "assigned" | "member" });
  const resources = overview.data?.resources || [];
  const assignments = overview.data?.assignments || [];
  const selectedResource = resources.find(row => row.id === assignment.resourceId);
  const roles = selectedResource?.kind === "site" ? ["manager", "member", "assigned"] : ["operator", "mechanic", "technician", "manager", "assigned"];
  async function refresh() { await Promise.all([utils.resources.overview.invalidate(), utils.workspace.events.invalidate()]); }
  const createResource = trpc.resources.createResource.useMutation({ onSuccess: async () => { setShowResource(false); setResource(emptyResource); await refresh(); } });
  const updateResource = trpc.resources.updateResource.useMutation({ onSuccess: refresh });
  const assign = trpc.resources.assign.useMutation({ onSuccess: async () => { setShowAssign(false); setAssignment({ employeeId: 0, resourceId: 0, role: "operator" }); await refresh(); } });
  const endAssignment = trpc.resources.endAssignment.useMutation({ onSuccess: refresh });
  const filteredResources = useMemo(() => resources.filter(row => `${row.name} ${row.resourceNo} ${row.site} ${row.kind}`.toLowerCase().includes(query.toLowerCase())), [resources, query]);
  const filteredAssignments = useMemo(() => assignments.filter(row => `${row.employee} ${row.resource} ${row.role} ${row.resourceNo}`.toLowerCase().includes(query.toLowerCase())), [assignments, query]);
  function exportCsv() {
    csvDownload([["Type", "Ressource", "Site", "Collaborateur", "Role", "Debut", "Fin"], ...resources.map(row => ["Ressource", `${row.resourceNo} · ${row.name}`, row.site, "", "", "", ""]), ...assignments.map(row => ["Affectation", row.resource, "", row.employee, row.role, row.startedAt, row.endedAt])], "TORA_EQUIPEMENTS.csv");
  }
  return <div className="native-page page-enter"><div className="page-heading"><div><span className="system-kicker">TORA / RH ↔ ÉQUIPEMENT</span><h1>{t("المعدات والتخصيصات", "Équipements et affectations", "Equipment and assignments", "Allal d uḥuz")}</h1><p>{t("اربط العامل بمعدة أو موقع بدور محدد، وأنهِ التخصيص مع بقاء كامل السجل.", "Reliez une personne à un équipement ou site avec un rôle autorisé, puis clôturez sans perdre l’historique.", "Assign a person to equipment or a site with an allowed role, then close it while retaining history.", "Cuddu ameqdac ɣer allal neɣ asmel s wudem, syen fakk s uḥraz n uɣmis.")}</p></div><div className="heading-actions"><button className="secondary-button" onClick={exportCsv}><Download size={16} />CSV</button>{["owner", "admin"].includes(session.role) && <button className="secondary-button" onClick={() => setShowResource(true)}><Plus size={16} />{t("مورد", "Ressource")}</button>}<button className="primary-button" onClick={() => setShowAssign(true)}><Link2 size={16} />{t("تخصيص جديد", "Nouvelle affectation")}</button></div></div>
    <div className="inline-metrics"><div><span>{t("المعدات", "Équipements")}</span><strong>{resources.filter(row => row.kind === "equipment").length}</strong></div><div><span>{t("المواقع", "Sites")}</span><strong>{resources.filter(row => row.kind === "site").length}</strong></div><div><span>{t("تخصيصات نشطة", "Affectations actives")}</span><strong>{assignments.filter(row => !row.endedAt).length}</strong></div><div><span>{t("عمال مخصصون", "Personnes affectées")}</span><strong>{new Set(assignments.filter(row => !row.endedAt).map(row => row.employeeId)).size}</strong></div></div>
    <div className="content-surface"><div className="surface-toolbar"><div className="segmented-tabs"><button className={tab === "resources" ? "active" : ""} onClick={() => setTab("resources")}>{t("الموارد", "Ressources")}</button><button className={tab === "assignments" ? "active" : ""} onClick={() => setTab("assignments")}>{t("التخصيصات", "Affectations")}</button></div><SmartSearchBox value={query} onChange={setQuery} placeholder={t("اكتب حرفين — رقم مورد أو اسم…", "Deux lettres — n° de ressource ou nom…")} /></div>
      {tab === "resources" && <div className="resource-grid">{filteredResources.map(row => <article key={row.id}>{row.kind === "equipment" ? <Truck size={25} /> : <Building2 size={25} />}<span className={`status-badge ${row.active ? "success" : ""}`}>{row.kind}</span><h3>{row.name}</h3><strong className="mono">{row.resourceNo}</strong><p>{row.site}</p>{["owner", "admin"].includes(session.role) && <button className="secondary-button" onClick={() => updateResource.mutate({ id: row.id, name: row.name, site: row.site, active: !row.active })}>{row.active ? <X size={15} /> : <Check size={15} />}{row.active ? t("تعطيل", "Désactiver") : t("تفعيل", "Activer")}</button>}</article>)}{!filteredResources.length && !overview.isLoading && <div className="empty-state"><Truck size={34} /><strong>{t("لا توجد موارد بعد", "Aucune ressource enregistrée")}</strong></div>}</div>}
      {tab === "assignments" && <div className="data-table-wrap"><table className="data-table"><thead><tr><th>{t("العامل", "Collaborateur")}</th><th>{t("المورد", "Ressource")}</th><th>{t("الدور", "Rôle")}</th><th>{t("البداية", "Début")}</th><th>{t("الحالة", "Statut")}</th><th></th></tr></thead><tbody>{filteredAssignments.map(row => <tr key={row.id}><td><strong>{row.employee}</strong><small className="cell-subtitle mono">{row.employeeNo}</small></td><td>{row.resource}<small className="cell-subtitle mono">{row.resourceNo}</small></td><td><span className="status-badge">{row.role}</span></td><td>{new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(new Date(row.startedAt))}</td><td><span className={`status-badge ${row.endedAt ? "" : "success"}`}>{row.endedAt ? t("منتهٍ", "Clôturée") : t("نشط", "Active")}</span></td><td>{!row.endedAt && <button className="secondary-button" onClick={() => endAssignment.mutate({ id: row.id })}>{t("إنهاء", "Clôturer")}</button>}</td></tr>)}</tbody></table>{!filteredAssignments.length && !overview.isLoading && <div className="empty-state"><UserCheck size={34} /><strong>{t("لا توجد تخصيصات", "Aucune affectation")}</strong></div>}</div>}
    </div>
    {showResource && <Modal title={t("إضافة معدة أو موقع", "Ajouter un équipement ou site")} onClose={() => setShowResource(false)}><form className="form-stack" onSubmit={event => { event.preventDefault(); createResource.mutate(resource); }}><div className="field-row"><label className="field"><span>{t("الرقم", "Identifiant")}</span><input required value={resource.resourceNo} onChange={event => setResource({ ...resource, resourceNo: event.target.value })} /></label><label className="field"><span>{t("النوع", "Type")}</span><select value={resource.kind} onChange={event => setResource({ ...resource, kind: event.target.value as "equipment" | "site" })}><option value="equipment">{t("معدة", "Équipement")}</option><option value="site">Site</option></select></label></div><label className="field"><span>{t("التسمية", "Désignation")}</span><input required value={resource.name} onChange={event => setResource({ ...resource, name: event.target.value })} /></label><label className="field"><span>{t("الموقع", "Site")}</span><input required value={resource.site} onChange={event => setResource({ ...resource, site: event.target.value })} /></label>{createResource.error && <div className="form-error">{createResource.error.message}</div>}<button className="primary-button" disabled={createResource.isPending}><Plus size={16} />{t("حفظ", "Enregistrer")}</button></form></Modal>}
    {showAssign && <Modal title={t("ربط عامل بمورد", "Affecter une personne à une ressource")} onClose={() => setShowAssign(false)}><form className="form-stack" onSubmit={event => { event.preventDefault(); assign.mutate(assignment); }}><label className="field"><span>{t("العامل النشط", "Collaborateur actif")}</span><select required value={assignment.employeeId} onChange={event => setAssignment({ ...assignment, employeeId: Number(event.target.value) })}><option value={0} disabled>{t("اختر", "Sélectionner")}</option>{overview.data?.people.map(row => <option key={row.id} value={row.id}>{row.name} · {row.jobTitle}</option>)}</select></label><label className="field"><span>{t("المورد النشط", "Ressource active")}</span><select required value={assignment.resourceId} onChange={event => { const resourceId = Number(event.target.value); const next = resources.find(row => row.id === resourceId); setAssignment({ ...assignment, resourceId, role: next?.kind === "site" ? "assigned" : "operator" }); }}><option value={0} disabled>{t("اختر", "Sélectionner")}</option>{resources.filter(row => row.active).map(row => <option key={row.id} value={row.id}>{row.resourceNo} · {row.name} · {row.kind}</option>)}</select></label><label className="field"><span>{t("الدور المسموح", "Rôle autorisé")}</span><select value={assignment.role} onChange={event => setAssignment({ ...assignment, role: event.target.value as typeof assignment.role })}>{roles.map(role => <option key={role}>{role}</option>)}</select></label>{assign.error && <div className="form-error">{assign.error.message}</div>}<button className="primary-button" disabled={assign.isPending || !assignment.employeeId || !assignment.resourceId}><Link2 size={16} />{t("تأكيد التخصيص", "Créer l’affectation")}</button></form></Modal>}
  </div>;
}
