import { useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  ChevronLeft,
  CircleAlert,
  Download,
  Eye,
  EyeOff,
  FileUp,
  GripVertical,
  Plus,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import {
  DEFAULT_TILE_ORDER,
  EMPTY_DASHBOARD_CONFIG,
  MODULES,
  normalizeNativeTarget,
  type DashboardConfig,
  type ModuleDefinition,
  type ModuleTone,
} from "@contracts/modules";
import type { Session, ViewState } from "@contracts/session";
import { AppIcon } from "@/lib/icons";
import { usePreferences } from "@/lib/preferences";
import { trpc } from "@/providers/trpc";
import { Modal } from "@/components/Modal";
import { canAccessTarget } from "@contracts/access-control";
import { industryForOrganization } from "@contracts/industries";

const toneChoices: ModuleTone[] = [
  "cyan",
  "blue",
  "mint",
  "amber",
  "rose",
  "magenta",
];
const iconChoices = [
  "Boxes",
  "PackageSearch",
  "Files",
  "Users",
  "Workflow",
  "Wrench",
  "Calculator",
  "Scale",
  "Network",
  "Settings2",
];

function localeFor(language: string) {
  return (
    { ar: "ar-DZ", fr: "fr-FR", kab: "kab-DZ", en: "en-GB" }[language] ||
    "fr-FR"
  );
}

function eventTime(date: Date | string, language: string) {
  return new Intl.DateTimeFormat(localeFor(language), {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
}

export default function Dashboard({
  session,
  navigate,
}: {
  session: Session;
  navigate: (view: ViewState) => void;
}) {
  const { language, t } = usePreferences();
  const summary = trpc.workspace.summary.useQuery(undefined, {
    refetchInterval: 30000,
  });
  const savedConfig = trpc.workspace.getDashboard.useQuery();
  const save = trpc.workspace.saveDashboard.useMutation();
  const [config, setConfig] = useState<DashboardConfig>(EMPTY_DASHBOARD_CONFIG);
  const [organize, setOrganize] = useState(false);
  const [selectedModule, setSelectedModule] = useState<ModuleDefinition | null>(
    null
  );
  const [showAdd, setShowAdd] = useState(false);
  const [showHidden, setShowHidden] = useState(false);
  const [newTile, setNewTile] = useState({
    title: "",
    description: "",
    icon: "Boxes",
    tone: "cyan" as ModuleTone,
    target: "dashboard",
    kind: "native" as const,
  });
  const dragId = useRef<string | null>(null);
  const importInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (savedConfig.data) {
      const value = savedConfig.data as unknown as DashboardConfig;
      setConfig({
        order: value.order?.length ? value.order : DEFAULT_TILE_ORDER,
        hidden: value.hidden || [],
        custom: (value.custom || []).map(tile => ({
          ...tile,
          kind: "native" as const,
          target: normalizeNativeTarget(tile.target),
        })),
      });
    }
  }, [savedConfig.data]);

  const customModules = useMemo<ModuleDefinition[]>(
    () =>
      config.custom.map(tile => ({
        id: tile.id,
        ar: tile.title,
        fr: tile.title,
        descriptionAr: tile.description,
        descriptionFr: tile.description,
        icon: tile.icon,
        tone: tile.tone,
        group: "intelligence",
        kind: tile.kind,
        target: tile.target,
      })),
    [config.custom]
  );
  const industry = industryForOrganization(
    session.organization.name,
    session.organization.activity
  );
  const allModules = useMemo(
    () =>
      [...MODULES, ...customModules]
        .filter(module => !industry.hiddenModules.includes(module.id))
        .filter(module =>
          canAccessTarget(session, module.target) ||
          module.actions?.some(action => canAccessTarget(session, action.target))
        )
        .map(module => {
          // Dynamic Module Engine + terminology adaptation for this industry.
          const term =
            industry.terms[module.id] ||
            (module.id === "maint" ? industry.terms.maintenance : undefined) ||
            (module.id === "mp" ? industry.terms.catalogue : undefined);
          return term ? { ...module, ar: term.ar, fr: term.fr } : module;
        }),
    [customModules, session, industry]
  );
  const orderedModules = useMemo(() => {
    const map = new Map(allModules.map(module => [module.id, module]));
    const ordered = config.order
      .map(id => map.get(id))
      .filter(Boolean) as ModuleDefinition[];
    const missing = allModules.filter(
      module => !config.order.includes(module.id)
    );
    return [...ordered, ...missing].filter(
      module => !config.hidden.includes(module.id)
    );
  }, [allModules, config.order, config.hidden]);

  function updateConfig(next: DashboardConfig) {
    setConfig(next);
    save.mutate(next, { onError: () => savedConfig.refetch() });
  }

  function openTile(module: ModuleDefinition) {
    if (organize) return;
    const actions = module.actions?.filter(action => canAccessTarget(session, action.target)) || [];
    if (actions.length > 1) setSelectedModule(module);
    else {
      const target = actions[0]?.target || module.target;
      if (!canAccessTarget(session, target)) return;
      navigate({
        kind: actions[0]?.kind || module.kind,
        target,
        parent: module.id,
      });
    }
  }

  function reorder(targetId: string) {
    if (!dragId.current || dragId.current === targetId) return;
    const visibleIds = orderedModules.map(module => module.id);
    const from = visibleIds.indexOf(dragId.current);
    const to = visibleIds.indexOf(targetId);
    if (from < 0 || to < 0) return;
    visibleIds.splice(to, 0, visibleIds.splice(from, 1)[0]);
    const fullOrder = [
      ...visibleIds,
      ...config.order.filter(id => !visibleIds.includes(id)),
    ];
    setConfig({ ...config, order: fullOrder });
  }

  function finishDrag() {
    dragId.current = null;
    save.mutate(config);
  }

  function hideTile(id: string) {
    updateConfig({ ...config, hidden: [...config.hidden, id] });
  }
  function restoreTile(id: string) {
    updateConfig({
      ...config,
      hidden: config.hidden.filter(item => item !== id),
    });
  }

  function exportConfig() {
    const blob = new Blob(
      [
        JSON.stringify(
          { schema: "TORA_NEXUS_TILES", version: 1, ...config },
          null,
          2
        ),
      ],
      { type: "application/json" }
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "TORA_NEXUS_ACCUEIL.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function importConfig(file: File) {
    try {
      const parsed = JSON.parse(await file.text());
      if (!["TORA_NEXUS_TILES", "TSP_TILES"].includes(parsed.schema))
        throw new Error("schema");
      const next: DashboardConfig = {
        order: Array.isArray(parsed.order) ? parsed.order : DEFAULT_TILE_ORDER,
        hidden: Array.isArray(parsed.hidden) ? parsed.hidden : [],
        custom: Array.isArray(parsed.custom)
          ? parsed.custom.map((tile: any, index: number) => ({
              id: tile.id || `import-${index}`,
              title:
                tile.title ||
                tile.t ||
                t("وظيفة مخصصة", "Fonction personnalisée"),
              description: tile.description || tile.d || "",
              icon: iconChoices.includes(tile.icon) ? tile.icon : "Boxes",
              tone: toneChoices.includes(tile.tone) ? tile.tone : "cyan",
              target: normalizeNativeTarget(tile.target || tile.go?.[0]?.[1] || "dashboard"),
              kind: "native" as const,
            }))
          : [],
      };
      updateConfig(next);
    } catch {
      window.alert(
        t("ملف التخصيص غير صالح.", "Fichier de personnalisation invalide.")
      );
    }
  }

  function addTile() {
    if (!newTile.title.trim()) return;
    const custom = {
      id: `custom-${Date.now()}`,
      title: newTile.title.trim(),
      description:
        newTile.description.trim() ||
        t("اختصار مخصص", "Raccourci personnalisé"),
      icon: newTile.icon,
      tone: newTile.tone,
      target: newTile.target,
      kind: newTile.kind,
    };
    updateConfig({
      ...config,
      order: [...config.order, custom.id],
      custom: [...config.custom, custom],
    });
    setNewTile({
      title: "",
      description: "",
      icon: "Boxes",
      tone: "cyan",
      target: "dashboard",
      kind: "native",
    });
    setShowAdd(false);
  }

  const stats = summary.data?.stats;
  const moduleCount = (id: string) => {
    if (!stats) return null;
    if (id === "mp" || id === "catsite") return stats.items;
    if (id === "rh") return stats.people;
    if (id === "workflow") return stats.workflows;
    if (id === "histo") return stats.events;
    if (id === "recap") return stats.lowStock;
    return null;
  };

  return (
    <div className="dashboard-page page-enter">
      <section className="command-heading">
        <div>
          <span className="system-kicker">
            <span className="live-dot" />{" "}
            {t("غرفة العمليات", "MISSION CONTROL")} ·{" "}
            {new Intl.DateTimeFormat(localeFor(language), {
              weekday: "long",
              day: "2-digit",
              month: "long",
            }).format(new Date())}
          </span>
          <h1>
            {t(
              `صباح الإنجاز، ${session.name.split(" ")[0]}`,
              `Bonjour, ${session.name.split(" ")[0]}`,
              `Welcome, ${session.name.split(" ")[0]}`,
              `Anṣuf yis-ik, ${session.name.split(" ")[0]}`
            )}
          </h1>
          <p>
            {t(
              "كل الوحدات تتحدث الآن لغة واحدة. هذه صورة مؤسستك في هذه اللحظة.",
              "Tous vos modules parlent enfin le même langage. Voici votre entreprise, maintenant."
            )}
          </p>
        </div>
        <button
          className="secondary-button"
          onClick={() => navigate({ kind: "native", target: "workflow" })}
        >
          <Plus size={17} />
          {t("مهمة مترابطة", "Tâche interconnectée")}
        </button>
      </section>

      <section
        className="metric-strip"
        aria-label={t("مؤشرات المؤسسة", "Indicateurs de l’entreprise")}
      >
        {[
          {
            label: t("أصناف المخزون", "Articles en stock"),
            value: stats?.items,
            icon: "PackageSearch",
            tone: "cyan",
            delta: t("محين عبر TORA", "Synchronisé TORA"),
            target: "stock",
          },
          {
            label: t("الموظفون", "Collaborateurs"),
            value: stats?.people,
            icon: "Users",
            tone: "mint",
            delta: t("دليل RH الموحّد", "Annuaire RH unifié"),
            target: "people",
          },
          {
            label: t("مسارات العمل", "Workflows actifs"),
            value: stats?.workflows,
            icon: "Workflow",
            tone: "blue",
            delta: t("مترابطة بالوحدات", "Liés aux modules"),
            target: "workflow",
          },
          {
            label: t("تنبيهات الحد الأدنى", "Alertes de seuil"),
            value: stats?.lowStock,
            icon: "BellRing",
            tone: "amber",
            delta: t("تحتاج متابعة", "À surveiller"),
            target: "stock",
          },
        ].map(metric => (
          <button
            type="button"
            className="metric metric-link"
            key={metric.label}
            onClick={() => navigate({ kind: "native", target: metric.target })}
            title={t("اضغط للانتقال والبحث الذكي", "Cliquer pour ouvrir la recherche intelligente")}
          >
            <span className={`metric-icon tone-${metric.tone}`}>
              <AppIcon name={metric.icon} size={19} />
            </span>
            <div>
              <span>{metric.label}</span>
              <strong>{metric.value ?? "—"}</strong>
              <small>{metric.delta}</small>
            </div>
          </button>
        ))}
      </section>

      <div className="dashboard-layout">
        <div className="dashboard-primary">
          <section className={`tiles-section ${organize ? "organizing" : ""}`}>
            <div className="section-heading">
              <div>
                <span className="section-index">01</span>
                <h2>{t("مساحة العمل", "Votre espace de travail")}</h2>
                <small>
                  {orderedModules.length} / {allModules.length}{" "}
                  {t("وحدة ظاهرة", "modules visibles")}
                </small>
              </div>
              <button
                className={`organize-button ${organize ? "active" : ""}`}
                onClick={() => setOrganize(value => !value)}
              >
                <GripVertical size={16} />
                {organize
                  ? t("حفظ الترتيب", "Terminer l’organisation")
                  : t("تنظيم المربعات", "Organiser les tuiles")}
              </button>
            </div>
            <div className="tile-toolbar">
              <span>
                <Sparkles size={14} />
                {organize
                  ? t(
                      "اسحب لإعادة الترتيب، أو أخفِ ما لا تحتاجه",
                      "Glissez pour réordonner ou masquer une tuile"
                    )
                  : t(
                      "مربعات قابلة للتنظيم، وكل وظيفة تفتح مساحة TORA أصلية",
                      "Des tuiles organisables, chaque fonction ouvre un espace TORA natif"
                    )}
              </span>
              <div>
                <button onClick={() => setShowAdd(true)}>
                  <Plus size={14} />
                  {t("إضافة", "Ajouter")}
                </button>
                <button onClick={() => setShowHidden(true)}>
                  <Eye size={14} />
                  {t("المخفي", "Masquées")}{" "}
                  {config.hidden.length ? `(${config.hidden.length})` : ""}
                </button>
                <button onClick={exportConfig}>
                  <Download size={14} />
                  {t("تصدير", "Exporter")}
                </button>
                <button onClick={() => importInput.current?.click()}>
                  <FileUp size={14} />
                  {t("استيراد", "Importer")}
                </button>
                <button
                  onClick={() => {
                    if (
                      window.confirm(
                        t(
                          "إعادة ضبط كل تخصيص الواجهة؟",
                          "Réinitialiser toute la personnalisation ?"
                        )
                      )
                    )
                      updateConfig(EMPTY_DASHBOARD_CONFIG);
                  }}
                >
                  <RotateCcw size={14} />
                  {t("ضبط", "Réinitialiser")}
                </button>
              </div>
              <input
                ref={importInput}
                type="file"
                accept="application/json"
                hidden
                onChange={event => {
                  const file = event.target.files?.[0];
                  if (file) void importConfig(file);
                  event.target.value = "";
                }}
              />
            </div>
            <div className="tile-grid">
              {orderedModules.map(module => {
                const count = moduleCount(module.id);
                return (
                  <div
                    key={module.id}
                    className={`module-tile tone-${module.tone} ${dragId.current === module.id ? "dragging" : ""}`}
                    draggable={organize}
                    onDragStart={(event: DragEvent) => {
                      dragId.current = module.id;
                      event.dataTransfer.effectAllowed = "move";
                    }}
                    onDragOver={event => {
                      if (organize) {
                        event.preventDefault();
                        reorder(module.id);
                      }
                    }}
                    onDragEnd={finishDrag}
                  >
                    <button
                      className="tile-main"
                      onClick={() => openTile(module)}
                      disabled={organize}
                    >
                      <span className="tile-top">
                        <span className="tile-icon">
                          <AppIcon name={module.icon} size={23} />
                        </span>
                        {organize ? (
                          <GripVertical className="tile-grip" size={18} />
                        ) : (
                          <ChevronLeft className="tile-arrow" size={17} />
                        )}
                      </span>
                      <strong>{t(module.ar, module.fr)}</strong>
                      <small>
                        {t(module.descriptionAr, module.descriptionFr)}
                      </small>
                      <span className="tile-footer">
                        <span>TORA NATIVE</span>
                        {count !== null && <b>{count}</b>}
                      </span>
                    </button>
                    {organize && (
                      <button
                        className="tile-hide"
                        onClick={() => hideTile(module.id)}
                        aria-label={t("إخفاء", "Masquer")}
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            {save.isPending && (
              <span className="save-indicator">
                {t("جارٍ حفظ التخصيص…", "Enregistrement…")}
              </span>
            )}
          </section>
        </div>

        <aside className="live-rail">
          <section className="rail-section network-preview">
            <div className="rail-heading">
              <span>{t("نبض الشبكة", "POULS DU RÉSEAU")}</span>
              <button
                onClick={() => navigate({ kind: "native", target: "network" })}
              >
                {t("فتح", "Ouvrir")}
                <ArrowUpRight size={13} />
              </button>
            </div>
            <button
              className="network-mini"
              onClick={() => navigate({ kind: "native", target: "network" })}
              aria-label={t("فتح خريطة الترابط", "Ouvrir la carte du réseau")}
            >
              <svg viewBox="0 0 300 190" aria-hidden="true">
                {[
                  [45, 45],
                  [240, 34],
                  [258, 136],
                  [120, 158],
                  [32, 128],
                ].map(([x, y], index) => (
                  <g key={index}>
                    <line
                      x1="150"
                      y1="94"
                      x2={x}
                      y2={y}
                      className="network-link"
                    />
                    <circle cx={x} cy={y} r="5" className="mini-node" />
                  </g>
                ))}
                <circle cx="150" cy="94" r="28" className="mini-core" />
                <text x="150" y="98" textAnchor="middle">
                  TORA
                </text>
              </svg>
              <span>
                <strong>6</strong>{" "}
                {t("محركات تتبادل الأحداث", "moteurs échangent des événements")}
              </span>
            </button>
          </section>
          <section className="rail-section">
            <div className="rail-heading">
              <span>{t("النشاط المباشر", "ACTIVITÉ EN DIRECT")}</span>
              <Activity size={14} />
            </div>
            <div className="activity-list">
              {summary.data?.recentEvents.slice(0, 6).map(event => (
                <button
                  key={event.id}
                  onClick={() => navigate({ kind: "native", target: "events" })}
                >
                  <span
                    className={`activity-node category-${event.category}`}
                  />
                  <div>
                    <strong>{event.message}</strong>
                    <small>
                      {event.actor || "TORA"} ·{" "}
                      {eventTime(event.createdAt, language)}
                    </small>
                  </div>
                </button>
              ))}
              {!summary.data?.recentEvents.length && (
                <div className="empty-compact">
                  {t("لا توجد أحداث بعد.", "Aucun événement pour le moment.")}
                </div>
              )}
            </div>
          </section>
          <section className="rail-section">
            <div className="rail-heading">
              <span>{t("مراقبة المخزون", "VEILLE STOCK")}</span>
              <button
                onClick={() => navigate({ kind: "native", target: "stock" })}
              >
                {t("الكل", "Tout")}
                <ArrowUpRight size={13} />
              </button>
            </div>
            <div className="stock-watch">
              {summary.data?.lowStock.slice(0, 4).map(item => (
                <button
                  key={item.id}
                  onClick={() => navigate({ kind: "native", target: "stock" })}
                >
                  <CircleAlert size={15} />
                  <div>
                    <strong>{item.designation}</strong>
                    <small>{item.site}</small>
                  </div>
                  <span>
                    {item.quantity} {item.unit}
                  </span>
                </button>
              ))}
              {!summary.data?.lowStock.length && (
                <div className="empty-compact success">
                  <CheckCircle2 size={16} />
                  {t("كل المستويات آمنة", "Tous les niveaux sont sûrs")}
                </div>
              )}
            </div>
          </section>
        </aside>
      </div>

      {selectedModule && (
        <Modal
          title={t(selectedModule.ar, selectedModule.fr)}
          onClose={() => setSelectedModule(null)}
          className="module-action-modal"
        >
          <p className="modal-intro">
            {t(selectedModule.descriptionAr, selectedModule.descriptionFr)}
          </p>
          <div className="module-action-list">
            {selectedModule.actions?.filter(action => canAccessTarget(session, action.target)).map(action => (
              <button
                key={action.id}
                onClick={() => {
                  navigate({
                    kind: action.kind,
                    target: action.target,
                    parent: selectedModule.id,
                  });
                  setSelectedModule(null);
                }}
              >
                <span>
                  <AppIcon name={selectedModule.icon} />
                  <span>
                    <strong>{t(action.ar, action.fr)}</strong>
                    <small>TORA NATIVE</small>
                  </span>
                </span>
                <ArrowUpRight size={17} />
              </button>
            ))}
          </div>
        </Modal>
      )}

      {showAdd && (
        <Modal
          title={t(
            "إضافة وظيفة إلى الرئيسية",
            "Ajouter une fonction à l’accueil"
          )}
          onClose={() => setShowAdd(false)}
        >
          <div className="form-stack">
            <label className="field">
              <span>{t("عنوان المربع", "Titre de la tuile")}</span>
              <input
                value={newTile.title}
                onChange={event =>
                  setNewTile({ ...newTile, title: event.target.value })
                }
                autoFocus
              />
            </label>
            <label className="field">
              <span>{t("الوصف", "Description")}</span>
              <input
                value={newTile.description}
                onChange={event =>
                  setNewTile({ ...newTile, description: event.target.value })
                }
              />
            </label>
            <div className="field-row">
              <label className="field">
                <span>{t("الوظيفة", "Fonction cible")}</span>
                <select
                  value={newTile.target}
                  onChange={event => setNewTile({ ...newTile, target: event.target.value, kind: "native" })}
                >
                  {MODULES.map(module => (
                    <option key={module.id} value={module.target}>
                      {t(module.ar, module.fr)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>{t("اللون", "Couleur")}</span>
                <select
                  value={newTile.tone}
                  onChange={event =>
                    setNewTile({
                      ...newTile,
                      tone: event.target.value as ModuleTone,
                    })
                  }
                >
                  {toneChoices.map(tone => (
                    <option key={tone}>{tone}</option>
                  ))}
                </select>
              </label>
            </div>
            <label className="field">
              <span>{t("الأيقونة", "Icône")}</span>
              <select
                value={newTile.icon}
                onChange={event =>
                  setNewTile({ ...newTile, icon: event.target.value })
                }
              >
                {iconChoices.map(icon => (
                  <option key={icon}>{icon}</option>
                ))}
              </select>
            </label>
            <button
              className="primary-button"
              onClick={addTile}
              disabled={!newTile.title.trim()}
            >
              <Plus size={16} />
              {t("إنشاء المربع", "Créer la tuile")}
            </button>
          </div>
        </Modal>
      )}

      {showHidden && (
        <Modal
          title={t("المربعات المخفية", "Tuiles masquées")}
          onClose={() => setShowHidden(false)}
        >
          <div className="hidden-list">
            {allModules
              .filter(module => config.hidden.includes(module.id))
              .map(module => (
                <div key={module.id}>
                  <span>
                    <AppIcon name={module.icon} />
                    {t(module.ar, module.fr)}
                  </span>
                  <button
                    className="secondary-button"
                    onClick={() => restoreTile(module.id)}
                  >
                    <EyeOff size={15} />
                    {t("إظهار", "Afficher")}
                  </button>
                </div>
              ))}
            {!config.hidden.length && (
              <div className="empty-state">
                <Eye size={28} />
                <strong>
                  {t("لا توجد مربعات مخفية", "Aucune tuile masquée")}
                </strong>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
