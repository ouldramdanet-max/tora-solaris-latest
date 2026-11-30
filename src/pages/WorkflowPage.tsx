import { useMemo, useState, type FormEvent } from "react";
import {
  CalendarDays,
  Circle,
  GripVertical,
  Plus,
  UserRound,
  Workflow,
} from "lucide-react";
import { trpc } from "@/providers/trpc";
import { usePreferences } from "@/lib/preferences";
import { Modal } from "@/components/Modal";

type Status = "pending" | "in_progress" | "done" | "cancelled";
const emptyTask = {
  title: "",
  module: "stock",
  priority: "medium" as "low" | "medium" | "high" | "critical",
  assignee: "",
  dueDate: "",
};

export default function WorkflowPage() {
  const { t } = usePreferences();
  const utils = trpc.useUtils();
  const tasks = trpc.workflow.list.useQuery();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState(emptyTask);
  const [filter, setFilter] = useState("all");
  const create = trpc.workflow.create.useMutation({
    onSuccess: async () => {
      setShowAdd(false);
      setForm(emptyTask);
      await Promise.all([
        utils.workflow.list.invalidate(),
        utils.workspace.summary.invalidate(),
      ]);
    },
  });
  const update = trpc.workflow.updateStatus.useMutation({
    onSuccess: () =>
      Promise.all([
        utils.workflow.list.invalidate(),
        utils.workspace.summary.invalidate(),
      ]),
  });
  const columns: { id: Status; ar: string; fr: string }[] = [
    { id: "pending", ar: "بانتظار البدء", fr: "À traiter" },
    { id: "in_progress", ar: "قيد التنفيذ", fr: "En cours" },
    { id: "done", ar: "مكتمل", fr: "Terminé" },
    { id: "cancelled", ar: "ملغى", fr: "Annulé" },
  ];
  const filtered = useMemo(
    () =>
      (tasks.data || []).filter(
        task => filter === "all" || task.priority === filter
      ),
    [tasks.data, filter]
  );
  function submit(event: FormEvent) {
    event.preventDefault();
    create.mutate({
      ...form,
      dueDate: form.dueDate || undefined,
      assignee: form.assignee || undefined,
    });
  }

  return (
    <div className="native-page page-enter">
      <div className="page-heading">
        <div>
          <span className="system-kicker">TORA / WORKFLOW + EVENT BUS</span>
          <h1>{t("سير العمل المترابط", "Workflow interconnecté")}</h1>
          <p>
            {t(
              "كل مهمة مرتبطة بوحدة، وكل تغيير يولّد حدثًا مرئيًا في المؤسسة.",
              "Chaque tâche est liée à un module et chaque changement produit un événement visible."
            )}
          </p>
        </div>
        <button className="primary-button" onClick={() => setShowAdd(true)}>
          <Plus size={16} />
          {t("مهمة جديدة", "Nouvelle tâche")}
        </button>
      </div>
      <div className="surface-toolbar workflow-toolbar">
        <div className="segmented-tabs">
          <button
            className={filter === "all" ? "active" : ""}
            onClick={() => setFilter("all")}
          >
            {t("الكل", "Toutes")}
          </button>
          {["critical", "high", "medium", "low"].map(priority => (
            <button
              key={priority}
              className={filter === priority ? "active" : ""}
              onClick={() => setFilter(priority)}
            >
              {priority}
            </button>
          ))}
        </div>
        <span className="drag-hint">
          <GripVertical size={15} />
          {t(
            "اسحب البطاقات بين المراحل",
            "Glissez les cartes entre les étapes"
          )}
        </span>
      </div>
      <div className="workflow-board">
        {columns.map(column => {
          const columnTasks = filtered.filter(
            task => task.status === column.id
          );
          return (
            <section
              className={`workflow-column status-${column.id}`}
              key={column.id}
              onDragOver={e => e.preventDefault()}
              onDrop={e => {
                const id = Number(e.dataTransfer.getData("text/workflow-id"));
                if (id) update.mutate({ id, status: column.id });
              }}
            >
              <header>
                <span>
                  <Circle size={9} fill="currentColor" />
                  {t(column.ar, column.fr)}
                </span>
                <b>{columnTasks.length}</b>
              </header>
              <div className="workflow-column-body">
                {columnTasks.map(task => (
                  <article
                    className="workflow-card"
                    key={task.id}
                    draggable
                    onDragStart={e => {
                      e.dataTransfer.setData(
                        "text/workflow-id",
                        String(task.id)
                      );
                      e.dataTransfer.effectAllowed = "move";
                    }}
                  >
                    <div className="workflow-card-top">
                      <span className={`priority priority-${task.priority}`}>
                        {task.priority}
                      </span>
                      <span className="mono">#{task.id}</span>
                    </div>
                    <h3>{task.title}</h3>
                    <span className="workflow-module">
                      <Workflow size={13} />
                      {task.module}
                    </span>
                    <div className="workflow-card-meta">
                      {task.assignee && (
                        <span>
                          <UserRound size={13} />
                          {task.assignee}
                        </span>
                      )}
                      {task.dueDate && (
                        <span>
                          <CalendarDays size={13} />
                          {task.dueDate}
                        </span>
                      )}
                    </div>
                    <select
                      aria-label={t("تغيير مرحلة المهمة", "Changer l’étape")}
                      value={task.status}
                      onChange={e =>
                        update.mutate({
                          id: task.id,
                          status: e.target.value as Status,
                        })
                      }
                    >
                      {columns.map(option => (
                        <option key={option.id} value={option.id}>
                          {t(option.ar, option.fr)}
                        </option>
                      ))}
                    </select>
                  </article>
                ))}
                {!columnTasks.length && (
                  <div className="column-empty">
                    {t("أفلت مهمة هنا", "Déposez une tâche ici")}
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>
      {showAdd && (
        <Modal
          title={t("إنشاء مهمة مترابطة", "Créer une tâche interconnectée")}
          onClose={() => setShowAdd(false)}
        >
          <form className="form-stack" onSubmit={submit}>
            <label className="field">
              <span>{t("عنوان المهمة", "Titre de la tâche")}</span>
              <input
                required
                minLength={3}
                value={form.title}
                onChange={e => setForm({ ...form, title: e.target.value })}
                autoFocus
              />
            </label>
            <div className="field-row">
              <label className="field">
                <span>{t("الوحدة المرتبطة", "Module lié")}</span>
                <select
                  value={form.module}
                  onChange={e => setForm({ ...form, module: e.target.value })}
                >
                  {[
                    "stock",
                    "maint",
                    "rh",
                    "compta",
                    "police",
                    "epi",
                    "controle",
                    "connect",
                  ].map(module => (
                    <option key={module}>{module}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>{t("الأولوية", "Priorité")}</span>
                <select
                  value={form.priority}
                  onChange={e =>
                    setForm({
                      ...form,
                      priority: e.target.value as typeof form.priority,
                    })
                  }
                >
                  {["low", "medium", "high", "critical"].map(priority => (
                    <option key={priority}>{priority}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="field-row">
              <label className="field">
                <span>{t("المسؤول", "Responsable")}</span>
                <input
                  value={form.assignee}
                  onChange={e => setForm({ ...form, assignee: e.target.value })}
                />
              </label>
              <label className="field">
                <span>{t("تاريخ الاستحقاق", "Échéance")}</span>
                <input
                  type="date"
                  value={form.dueDate}
                  onChange={e => setForm({ ...form, dueDate: e.target.value })}
                />
              </label>
            </div>
            {create.error && (
              <div className="form-error">{create.error.message}</div>
            )}
            <button className="primary-button" disabled={create.isPending}>
              <Plus size={16} />
              {t("إنشاء وربط الحدث", "Créer et publier l’événement")}
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}
