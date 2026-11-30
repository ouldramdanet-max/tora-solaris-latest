import { useState, type FormEvent } from "react";
import { FilePlus2, Plus, Search, Trash2 } from "lucide-react";
import { MODULES } from "@contracts/modules";
import { trpc } from "@/providers/trpc";
import { usePreferences } from "@/lib/preferences";
import { Modal } from "@/components/Modal";
import { AppIcon } from "@/lib/icons";

export default function RecordsPage({ moduleId }: { moduleId: string }) {
  const { t } = usePreferences();
  const module = MODULES.find(
    item => item.id === moduleId || item.target === moduleId
  );
  const utils = trpc.useUtils();
  const records = trpc.workspace.records.useQuery({ module: moduleId });
  const [query, setQuery] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    title: "",
    reference: "",
    status: "pending",
    details: "",
  });
  const create = trpc.workspace.createRecord.useMutation({
    onSuccess: async () => {
      setShowAdd(false);
      setForm({ title: "", reference: "", status: "pending", details: "" });
      await Promise.all([
        utils.workspace.records.invalidate(),
        utils.workspace.summary.invalidate(),
      ]);
    },
  });
  const update = trpc.workspace.updateRecordStatus.useMutation({
    onSuccess: () => utils.workspace.records.invalidate(),
  });
  const remove = trpc.workspace.deleteRecord.useMutation({
    onSuccess: () => utils.workspace.records.invalidate(),
  });
  const filtered = (records.data || []).filter(record =>
    `${record.title} ${record.reference} ${record.status}`
      .toLowerCase()
      .includes(query.toLowerCase())
  );
  function submit(event: FormEvent) {
    event.preventDefault();
    create.mutate({
      module: moduleId,
      title: form.title,
      reference: form.reference || undefined,
      status: form.status,
      data: form.details ? { details: form.details } : undefined,
    });
  }

  return (
    <div className="native-page page-enter">
      <div className="page-heading">
        <div>
          <span className="system-kicker">
            <AppIcon name={module?.icon || "Boxes"} size={15} /> TORA / UNIFIED
            RECORDS
          </span>
          <h1>{module ? t(module.ar, module.fr) : moduleId}</h1>
          <p>
            {module ? t(module.descriptionAr, module.descriptionFr) : ""} ·{" "}
            {t(
              "سجل تشغيلي مترابط مع البحث وسير العمل والتتبع.",
              "Registre opérationnel relié à la recherche, aux workflows et à la traçabilité."
            )}
          </p>
        </div>
        <button className="primary-button" onClick={() => setShowAdd(true)}>
          <Plus size={16} />
          {t("تسجيل جديد", "Nouvel enregistrement")}
        </button>
      </div>
      <div className="inline-metrics">
        <div>
          <span>{t("إجمالي السجلات", "Enregistrements")}</span>
          <strong>{records.data?.length || 0}</strong>
        </div>
        <div>
          <span>{t("قيد المعالجة", "En traitement")}</span>
          <strong>
            {records.data?.filter(record =>
              ["pending", "in_progress"].includes(record.status)
            ).length || 0}
          </strong>
        </div>
        <div>
          <span>{t("مكتملة", "Validés")}</span>
          <strong>
            {records.data?.filter(record =>
              ["done", "validated"].includes(record.status)
            ).length || 0}
          </strong>
        </div>
        <div>
          <span>{t("نسبة الإنجاز", "Taux de clôture")}</span>
          <strong>
            {records.data?.length
              ? Math.round(
                  (records.data.filter(record =>
                    ["done", "validated"].includes(record.status)
                  ).length /
                    records.data.length) *
                    100
                )
              : 0}
            %
          </strong>
        </div>
      </div>
      <div className="content-surface">
        <div className="surface-toolbar">
          <div>
            <h2>{t("سجل الوحدة", "Registre du module")}</h2>
            <span className="surface-caption">
              MODULE / {moduleId.toUpperCase()}
            </span>
          </div>
          <label className="table-search">
            <Search size={16} />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder={t(
                "بحث في السجلات…",
                "Rechercher dans les registres…"
              )}
            />
          </label>
        </div>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>{t("المرجع", "Référence")}</th>
                <th>{t("العنوان", "Intitulé")}</th>
                <th>{t("التفاصيل", "Détails")}</th>
                <th>{t("التاريخ", "Date")}</th>
                <th>{t("الحالة", "Statut")}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(record => (
                <tr key={record.id}>
                  <td className="mono">
                    {record.reference || `#${record.id}`}
                  </td>
                  <td>
                    <strong>{record.title}</strong>
                  </td>
                  <td>
                    {String(
                      (record.data as { details?: string } | null)?.details ||
                        "—"
                    )}
                  </td>
                  <td>
                    {new Intl.DateTimeFormat("fr-FR", {
                      dateStyle: "medium",
                    }).format(new Date(record.createdAt))}
                  </td>
                  <td>
                    <select
                      className="role-select"
                      value={record.status}
                      onChange={e =>
                        update.mutate({ id: record.id, status: e.target.value })
                      }
                    >
                      <option value="pending">pending</option>
                      <option value="in_progress">in_progress</option>
                      <option value="validated">validated</option>
                      <option value="done">done</option>
                      <option value="cancelled">cancelled</option>
                    </select>
                  </td>
                  <td>
                    <button
                      className="row-delete"
                      onClick={() => {
                        if (
                          window.confirm(
                            t(
                              "حذف هذا السجل؟",
                              "Supprimer cet enregistrement ?"
                            )
                          )
                        )
                          remove.mutate({ id: record.id });
                      }}
                      aria-label={t("حذف", "Supprimer")}
                    >
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!filtered.length && !records.isLoading && (
            <div className="empty-state">
              <FilePlus2 size={34} />
              <strong>
                {t(
                  "لا توجد سجلات مطابقة",
                  "Aucun enregistrement correspondant"
                )}
              </strong>
              <button
                className="secondary-button"
                onClick={() => setShowAdd(true)}
              >
                <Plus size={15} />
                {t("إنشاء أول سجل", "Créer un enregistrement")}
              </button>
            </div>
          )}
        </div>
      </div>
      {showAdd && (
        <Modal
          title={t("تسجيل عملية جديدة", "Nouvelle opération")}
          onClose={() => setShowAdd(false)}
        >
          <form className="form-stack" onSubmit={submit}>
            <label className="field">
              <span>{t("العنوان", "Intitulé")}</span>
              <input
                required
                value={form.title}
                onChange={e => setForm({ ...form, title: e.target.value })}
                autoFocus
              />
            </label>
            <div className="field-row">
              <label className="field">
                <span>{t("المرجع", "Référence")}</span>
                <input
                  value={form.reference}
                  onChange={e =>
                    setForm({ ...form, reference: e.target.value })
                  }
                />
              </label>
              <label className="field">
                <span>{t("الحالة", "Statut")}</span>
                <select
                  value={form.status}
                  onChange={e => setForm({ ...form, status: e.target.value })}
                >
                  <option value="pending">pending</option>
                  <option value="in_progress">in_progress</option>
                  <option value="validated">validated</option>
                  <option value="done">done</option>
                </select>
              </label>
            </div>
            <label className="field">
              <span>{t("تفاصيل العملية", "Détails de l’opération")}</span>
              <textarea
                rows={4}
                value={form.details}
                onChange={e => setForm({ ...form, details: e.target.value })}
                placeholder={
                  moduleId === "police"
                    ? t(
                        "الشاحنة، الوزن القائم والصافي، المورد…",
                        "Camion, poids brut/net, fournisseur…"
                      )
                    : t(
                        "البيانات التشغيلية والملاحظات…",
                        "Données opérationnelles et notes…"
                      )
                }
              />
            </label>
            {create.error && (
              <div className="form-error">{create.error.message}</div>
            )}
            <button className="primary-button" disabled={create.isPending}>
              <Plus size={16} />
              {t("حفظ ونشر الحدث", "Enregistrer et publier l’événement")}
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}
