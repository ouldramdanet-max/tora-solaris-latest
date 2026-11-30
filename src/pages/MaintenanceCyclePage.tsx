import { useMemo, useState } from "react";
import { Archive, ClipboardList, Download, FileSignature, PlayCircle, Search, Wrench } from "lucide-react";
import { trpc } from "@/providers/trpc";
import { usePreferences } from "@/lib/preferences";
import { TORA_PRINT_CREDIT } from "@contracts/brand";

const STAGES = ["Demande", "Ordre de travail", "Intervention", "Validation", "Historique"] as const;
type Stage = (typeof STAGES)[number];
const STAGE_ICONS = [ClipboardList, FileSignature, Wrench, PlayCircle, Archive];

type CycleData = {
  section?: string;
  atelier?: string;
  site?: string;
  equipement?: string;
  responsable?: string;
  description?: string;
  events?: { stage: string; date: string; note?: string }[];
};

export default function MaintenanceCyclePage() {
  const { t } = usePreferences();
  const [query, setQuery] = useState("");
  const [form, setForm] = useState({ atelier: "Atelier mécanique", site: "Tabainet", equipement: "", responsable: "", description: "" });
  const utils = trpc.useUtils();
  const records = trpc.workspace.records.useQuery({ module: "maint" });
  const create = trpc.workspace.createRecord.useMutation({ onSuccess: async () => { await utils.workspace.records.invalidate(); } });
  const update = trpc.workspace.updateRecord.useMutation({ onSuccess: async () => { await utils.workspace.records.invalidate(); } });

  const cycles = useMemo(() => (records.data || [])
    .filter(record => ((record.data || {}) as CycleData).section === "cycle")
    .map(record => ({ record, data: (record.data || {}) as CycleData }))
    .filter(({ record, data }) => !query || `${data.equipement || ""} ${data.responsable || ""} ${data.site || ""} ${record.title} ${record.reference || ""}`.toLowerCase().includes(query.toLowerCase())), [records.data, query]);

  const createCycle = async () => {
    if (!form.equipement.trim() || !form.responsable.trim() || !form.description.trim()) return;
    await create.mutateAsync({
      module: "maint",
      title: `${form.equipement} · ${form.site}`,
      reference: `CYC-${Date.now().toString(36).toUpperCase()}`,
      status: STAGES[0],
      data: { ...form, section: "cycle", events: [{ stage: STAGES[0], date: new Date().toISOString() }] },
    });
    setForm({ ...form, equipement: "", responsable: "", description: "" });
  };

  const advanceCycle = async (record: { id: number; status: string; title: string; reference: string | null }, data: CycleData) => {
    const index = STAGES.indexOf(record.status as Stage);
    if (index < 0 || index >= STAGES.length - 1) return;
    const next = STAGES[index + 1];
    const events = [...(data.events || []), { stage: next, date: new Date().toISOString() }];
    await update.mutateAsync({ id: record.id, title: record.title, reference: record.reference ?? undefined, status: next, data: { ...data, events } });
  };

  const exportJson = () => {
    const payload = { format: "TSP-V159-NATIVE", exportedAt: new Date().toISOString(), cycles: cycles.map(({ record, data }) => ({ reference: record.reference, status: record.status, ...data })) };
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url; link.download = "TORA_V159_CYCLES.json"; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const stageIndex = (status: string) => { const i = STAGES.indexOf(status as Stage); return i < 0 ? 0 : i; };

  return <div className="native-page page-enter">
    <div className="page-heading"><div>
      <span className="system-kicker"><ClipboardList size={15} /> TORA / CYCLE DE MAINTENANCE LIÉ</span>
      <h1>{t("دورة الصيانة المترابطة", "Cycle maintenance lié")}</h1>
      <p>{t("خمس مراحل مترابطة على الخادم: طلب ← أمر عمل ← تدخل ← اعتماد ← أرشيف. كل اعتماد يُسجَّل.", "Cinq étapes liées côté serveur : demande → ordre → intervention → validation → archive. Chaque passage est tracé.")}</p>
    </div><button className="primary-button" onClick={exportJson}><Download size={16} />{t("تصدير JSON", "Exporter JSON")}</button></div>

    <div className="content-surface cycle-stages-bar">{STAGES.map((stage, index) => { const Icon = STAGE_ICONS[index]; return <div key={stage} className="cycle-stage"><span className="cycle-stage-num">{index + 1}</span><Icon size={16} /><strong>{stage}</strong></div>; })}</div>

    <div className="content-surface">
      <h2>{t("إنشاء طلب صيانة", "Créer une demande")}</h2>
      <div className="form-grid cycle-form">
        <label>{t("الورشة", "Atelier")}<select value={form.atelier} onChange={e => setForm({ ...form, atelier: e.target.value })}><option>Atelier mécanique</option><option>Atelier de soudure</option></select></label>
        <label>{t("الموقع", "Site")}<select value={form.site} onChange={e => setForm({ ...form, site: e.target.value })}><option>Tabainet</option><option>Rouiba</option></select></label>
        <label>{t("المعدة", "Équipement")}<input value={form.equipement} onChange={e => setForm({ ...form, equipement: e.target.value })} placeholder={t("مضخة باطون / خلاطة…", "Pompe à béton / malaxeur…")} required /></label>
        <label>{t("المسؤول", "Responsable")}<input value={form.responsable} onChange={e => setForm({ ...form, responsable: e.target.value })} required /></label>
        <label className="span-2">{t("وصف العطل / الطلب", "Description de panne / demande")}<textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} required /></label>
      </div>
      <button className="primary-button" disabled={create.isPending || !form.equipement.trim() || !form.responsable.trim() || !form.description.trim()} onClick={() => void createCycle()}>➕ {t("إنشاء طلب", "Créer une demande")}</button>
    </div>

    <div className="content-surface">
      <div className="surface-toolbar"><div><h2>{t("الدورات الجارية والمؤرشفة", "Cycles en cours et archivés")}</h2><span className="surface-caption">{cycles.length} CYCLES</span></div>
        <label className="table-search"><Search size={16} /><input value={query} onChange={e => setQuery(e.target.value)} placeholder={t("بحث: معدة، مسؤول، موقع…", "Référence, équipement, site…")} /></label></div>
      {!cycles.length && <div className="empty-state"><ClipboardList size={34} /><strong>{t("لا توجد دورات بعد", "Aucun cycle pour l’instant")}</strong></div>}
      <div className="cycle-list">{cycles.map(({ record, data }) => { const idx = stageIndex(record.status); const archived = idx >= STAGES.length - 1; return <article key={record.id} className="cycle-card">
        <header><span className="mono">{record.reference}</span><span className={`status-chip stage-${idx}`}>{record.status}</span></header>
        <div className="cycle-meta"><strong>{data.equipement}</strong><span>{data.atelier} · {data.site}</span><span>{t("المسؤول", "Responsable")} : {data.responsable}</span></div>
        <p className="cycle-desc">{data.description}</p>
        <ol className="cycle-progress">{STAGES.map((stage, i) => <li key={stage} className={i <= idx ? "done" : ""}>{stage}</li>)}</ol>
        <details><summary>{t("سجل المراحل", "Historique du cycle")} ({(data.events || []).length})</summary><ul className="cycle-events">{(data.events || []).map((event, i) => <li key={i}><strong>{event.stage}</strong> — {new Date(event.date).toLocaleString("fr-FR")}</li>)}</ul></details>
        {!archived && <button className="primary-button" disabled={update.isPending} onClick={() => void advanceCycle(record, data)}>✓ {t("اعتماد المرحلة التالية", "Valider étape suivante")} : {STAGES[idx + 1]}</button>}
      </article>; })}</div>
    </div>
    <footer className="print-footer">{TORA_PRINT_CREDIT}</footer>
  </div>;
}
