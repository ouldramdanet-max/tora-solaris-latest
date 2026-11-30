import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { CheckCircle2, Download, FilePlus2, Pencil, Plus, Trash2 } from "lucide-react";
import { trpc } from "@/providers/trpc";
import { usePreferences } from "@/lib/preferences";
import { Modal } from "@/components/Modal";
import { SmartSearchBox } from "@/components/SmartSearchBox";

export type RegisterValues = Record<string, string | number>;
export type RegisterField = {
  name: string;
  ar: string;
  fr: string;
  type?: "text" | "number" | "date" | "textarea" | "select";
  options?: string[];
  required?: boolean;
  min?: number;
  step?: number;
  placeholder?: string;
};
export type RegisterColumn = { key: string; ar: string; fr: string; render?: (values: RegisterValues) => ReactNode };
type StoredRecord = { id: number; title: string; reference: string | null; status: string; data: unknown; createdAt: Date | string };

export function StructuredRegister({
  module,
  section,
  title,
  description,
  icon,
  fields,
  initialValues,
  titleField,
  referencePrefix,
  columns,
  beforeSave,
  banner,
}: {
  module: string;
  section: string;
  title: string;
  description: string;
  icon?: ReactNode;
  fields: RegisterField[];
  initialValues: RegisterValues;
  titleField: string;
  referencePrefix: string;
  columns?: RegisterColumn[];
  beforeSave?: (values: RegisterValues) => RegisterValues;
  banner?: ReactNode;
}) {
  const { t } = usePreferences();
  const utils = trpc.useUtils();
  const recordsQuery = trpc.workspace.records.useQuery({ module });
  const allRecords = (recordsQuery.data || []) as unknown as StoredRecord[];
  const records = useMemo(() => allRecords.filter(record => ((record.data || {}) as { section?: string }).section === section), [allRecords, section]);
  const [query, setQuery] = useState("");
  const [editor, setEditor] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [values, setValues] = useState<RegisterValues>(initialValues);
  const [status, setStatus] = useState("validated");
  const [reference, setReference] = useState("");
  const [notice, setNotice] = useState("");
  const create = trpc.workspace.createRecord.useMutation();
  const update = trpc.workspace.updateRecord.useMutation();
  const updateStatus = trpc.workspace.updateRecordStatus.useMutation({ onSuccess: () => utils.workspace.records.invalidate() });
  const remove = trpc.workspace.deleteRecord.useMutation({ onSuccess: () => utils.workspace.records.invalidate() });
  useEffect(() => { setValues(initialValues); setEditor(false); setEditingId(null); setQuery(""); }, [section]);
  const rows = useMemo(() => records.map(record => ({ record, values: { ...initialValues, ...((record.data || {}) as RegisterValues) } })).filter(({ record, values: data }) => {
    const needle = query.trim().toLowerCase();
    return !needle || `${record.reference} ${record.title} ${Object.values(data).join(" ")}`.toLowerCase().includes(needle);
  }), [records, query, initialValues]);
  const shownColumns: RegisterColumn[] = columns || fields.slice(0, 6).map(field => ({ key: field.name, ar: field.ar, fr: field.fr }));
  function nextReference() { return `${referencePrefix}-${new Date().toISOString().slice(2, 10).replaceAll("-", "")}-${String(allRecords.length + 1).padStart(4, "0")}`; }
  function openNew() { setValues({ ...initialValues }); setEditingId(null); setStatus("validated"); setReference(nextReference()); setNotice(""); setEditor(true); }
  function openEdit(record: StoredRecord) { setValues({ ...initialValues, ...((record.data || {}) as RegisterValues) }); setEditingId(record.id); setStatus(record.status); setReference(record.reference || nextReference()); setNotice(""); setEditor(true); }
  async function submit(event: FormEvent) {
    event.preventDefault();
    const normalized = beforeSave ? beforeSave(values) : values;
    const data = { ...normalized, section };
    const titleValue = String(normalized[titleField] || normalized[fields[0]?.name] || title);
    try {
      const input = { title: `${title} · ${titleValue}`, reference, status, data };
      if (editingId) await update.mutateAsync({ id: editingId, ...input }); else await create.mutateAsync({ module, ...input });
      await Promise.all([utils.workspace.records.invalidate(), utils.workspace.summary.invalidate()]); setEditor(false); setNotice(t("تم الحفظ في قاعدة بيانات المؤسسة.", "Enregistré dans la base de l’organisation."));
    } catch (error) { setNotice(error instanceof Error ? error.message : String(error)); }
  }
  function exportCsv() {
    const keys = Array.from(new Set([...fields.map(field => field.name), ...shownColumns.map(column => column.key)]));
    const escape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;
    const lines = ["Reference;Statut;" + keys.map(key => fields.find(field => field.name === key)?.fr || shownColumns.find(column => column.key === key)?.fr || key).join(";"), ...rows.map(({ record, values: data }) => [record.reference, record.status, ...keys.map(key => data[key])].map(escape).join(";"))];
    const url = URL.createObjectURL(new Blob(["\ufeff" + lines.join("\n")], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a"); link.href = url; link.download = `TORA_${module}_${section}.csv`; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <div className="structured-register">
    <div className="page-heading"><div><span className="system-kicker">{icon} TORA / REGISTRE NATIF</span><h1>{title}</h1><p>{description}</p></div><div className="heading-actions"><button className="secondary-button" onClick={exportCsv}><Download size={16} />CSV</button><button className="primary-button" onClick={openNew}><Plus size={16} />{t("تسجيل جديد", "Nouvel enregistrement")}</button></div></div>
    {banner}
    <div className="inline-metrics"><div><span>{t("السجلات", "Enregistrements")}</span><strong>{records.length}</strong></div><div><span>{t("معتمدة", "Validés")}</span><strong>{records.filter(record => record.status === "validated").length}</strong></div><div><span>{t("قيد المعالجة", "En cours")}</span><strong>{records.filter(record => ["draft", "pending", "in_progress"].includes(record.status)).length}</strong></div><div><span>{t("نتائج البحث", "Résultats affichés")}</span><strong>{rows.length}</strong></div></div>
    {notice && !editor && <div className="success-banner"><CheckCircle2 size={17} />{notice}</div>}
    <div className="content-surface"><div className="surface-toolbar"><div><h2>{title}</h2><span className="surface-caption">DONNÉES ORGANISATION · AUDIT INTÉGRÉ</span></div><SmartSearchBox value={query} onChange={setQuery} placeholder={t("اكتب حرفين للإكمال التلقائي…", "Tapez deux lettres pour l’auto-complétion…")} /></div><div className="data-table-wrap"><table className="data-table"><thead><tr><th>{t("المرجع", "Référence")}</th>{shownColumns.map(column => <th key={column.key}>{t(column.ar, column.fr)}</th>)}<th>{t("الحالة", "Statut")}</th><th></th></tr></thead><tbody>{rows.map(({ record, values: data }) => <tr key={record.id}><td className="mono">{record.reference}</td>{shownColumns.map(column => <td key={column.key}>{column.render ? column.render(data) : String(data[column.key] ?? "—")}</td>)}<td><select className="role-select" value={record.status} onChange={event => updateStatus.mutate({ id: record.id, status: event.target.value })}><option value="draft">draft</option><option value="pending">pending</option><option value="in_progress">in_progress</option><option value="validated">validated</option><option value="done">done</option><option value="cancelled">cancelled</option></select></td><td><div className="row-actions"><button type="button" className="icon-button" aria-label={t("تعديل السجل", "Modifier l’enregistrement")} title={t("تعديل", "Modifier")} onClick={() => openEdit(record)}><Pencil size={15} /></button><button type="button" className="row-delete" aria-label={t("حذف السجل", "Supprimer l’enregistrement")} title={t("حذف", "Supprimer")} onClick={() => { if (window.confirm(t("حذف هذا السجل؟", "Supprimer cet enregistrement ?"))) remove.mutate({ id: record.id }); }}><Trash2 size={15} /></button></div></td></tr>)}</tbody></table>{!rows.length && !recordsQuery.isLoading && <div className="empty-state"><FilePlus2 size={34} /><strong>{t("لا توجد سجلات في هذا القسم", "Aucun enregistrement dans cette section")}</strong><button className="primary-button" onClick={openNew}><Plus size={16} />{t("إنشاء أول سجل", "Créer un enregistrement")}</button></div>}</div></div>
    {editor && <Modal title={editingId ? t("تعديل السجل", "Modifier l’enregistrement") : title} onClose={() => setEditor(false)} className="wide-form-modal"><form className="form-stack" onSubmit={submit}><div className="field-row"><label className="field"><span>{t("المرجع", "Référence")}</span><input required value={reference} onChange={event => setReference(event.target.value)} /></label><label className="field"><span>{t("الحالة", "Statut")}</span><select value={status} onChange={event => setStatus(event.target.value)}><option value="draft">draft</option><option value="pending">pending</option><option value="in_progress">in_progress</option><option value="validated">validated</option><option value="done">done</option><option value="cancelled">cancelled</option></select></label></div><div className="structured-form-grid">{fields.map(field => <label className={`field ${field.type === "textarea" ? "full" : ""}`} key={field.name}><span>{t(field.ar, field.fr)}{field.required ? " *" : ""}</span>{field.type === "textarea" ? <textarea rows={3} required={field.required} placeholder={field.placeholder} value={values[field.name] ?? ""} onChange={event => setValues({ ...values, [field.name]: event.target.value })} /> : field.type === "select" ? <select required={field.required} value={values[field.name] ?? ""} onChange={event => setValues({ ...values, [field.name]: event.target.value })}><option value="">—</option>{field.options?.map(option => <option key={option}>{option}</option>)}</select> : <input type={field.type || "text"} required={field.required} min={field.min} step={field.step} placeholder={field.placeholder} value={values[field.name] ?? ""} onChange={event => setValues({ ...values, [field.name]: field.type === "number" ? Number(event.target.value) : event.target.value })} />}</label>)}</div>{notice && <div className="form-error">{notice}</div>}<button className="primary-button" disabled={create.isPending || update.isPending}><Plus size={16} />{t("حفظ السجل", "Enregistrer")}</button></form></Modal>}
  </div>;
}
