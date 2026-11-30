import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, BellRing, Boxes, Command, Search } from "lucide-react";
import { NAVIGATION, MODULES } from "@contracts/modules";
import type { ViewState } from "@contracts/session";
import { trpc } from "@/providers/trpc";
import { usePreferences } from "@/lib/preferences";
import { AppIcon } from "@/lib/icons";
import { Modal } from "@/components/Modal";

export function CommandPalette({
  open,
  onClose,
  navigate,
}: {
  open: boolean;
  onClose: () => void;
  navigate: (view: ViewState) => void;
}) {
  const { t } = usePreferences();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const remote = trpc.workspace.search.useQuery(
    { query },
    { enabled: open && query.trim().length > 1 }
  );
  useEffect(() => {
    if (open) {
      setQuery("");
      setSelected(0);
    }
  }, [open]);
  const results = useMemo(() => {
    const q = query.toLowerCase();
    const modules = MODULES.filter(module =>
      `${module.ar} ${module.fr} ${module.id}`.toLowerCase().includes(q)
    )
      .slice(0, query ? 8 : 6)
      .map(module => ({
        id: `module-${module.id}`,
        title: t(module.ar, module.fr),
        subtitle: t(module.descriptionAr, module.descriptionFr),
        icon: module.icon,
        destinations: [] as Array<{ label: string; target: string }>,
        view: {
          kind: module.kind,
          target: module.target,
          parent: module.id,
        } as ViewState,
      }));
    const shortcuts = NAVIGATION.filter(option =>
      `${option.ar} ${option.fr}`.toLowerCase().includes(q)
    )
      .slice(0, query ? 6 : 3)
      .map(option => ({
        id: `shortcut-${option.id}`,
        title: t(option.ar, option.fr),
        subtitle: "TORA NATIVE",
        icon: option.icon,
        destinations: [] as Array<{ label: string; target: string }>,
        view: {
          kind: "native",
          target: option.target,
          parent: option.id,
        } as ViewState,
      }));
    const data = (remote.data || []).map(item => ({
      id: item.id,
      title: item.title,
      subtitle: item.subtitle,
      icon:
        item.type === "person"
          ? "Users"
          : item.type === "workflow"
            ? "Workflow"
            : item.type === "stock"
              ? "PackageSearch"
              : item.type === "resource"
                ? "Truck"
                : "Files",
      view: { kind: item.kind, target: item.target } as ViewState,
      destinations: (item.destinations || []).filter(
        destination => destination.target !== item.target
      ),
    }));
    return [...data, ...modules, ...shortcuts].slice(0, 14);
  }, [query, remote.data, t]);
  useEffect(() => setSelected(0), [query]);
  if (!open) return null;
  function choose(index: number) {
    const result = results[index];
    if (result) {
      navigate(result.view);
      onClose();
    }
  }
  return (
    <Modal
      title={t("البحث الشامل", "Recherche universelle")}
      onClose={onClose}
      className="command-modal"
    >
      <div className="command-input">
        <Search size={21} />
        <input
          autoFocus
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={e => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setSelected(value => Math.min(results.length - 1, value + 1));
            }
            if (e.key === "ArrowUp") {
              e.preventDefault();
              setSelected(value => Math.max(0, value - 1));
            }
            if (e.key === "Enter") {
              e.preventDefault();
              choose(selected);
            }
          }}
          placeholder={t(
            "وحدة، صنف، موظف، مهمة، مرجع…",
            "Module, article, personne, tâche, référence…"
          )}
        />
        <kbd>ESC</kbd>
      </div>
      <div className="command-context">
        <span>
          {query.length > 1
            ? t("نتائج من كل محركات TORA", "Résultats de tous les moteurs TORA")
            : t("انتقال سريع", "Navigation rapide")}
        </span>
        {remote.isFetching && <span>{t("جارٍ البحث…", "Recherche…")}</span>}
      </div>
      <div className="command-results">
        {results.map((result, index) => (
          <button
            key={result.id}
            className={selected === index ? "selected" : ""}
            onMouseEnter={() => setSelected(index)}
            onClick={() => choose(index)}
          >
            <span className="command-result-icon">
              <AppIcon name={result.icon} />
            </span>
            <span>
              <strong>{result.title}</strong>
              <small>{result.subtitle}</small>
              {!!result.destinations.length && (
                <span className="destination-chips">
                  {result.destinations.map(destination => (
                    <span
                      key={destination.target}
                      className="destination-chip"
                      role="button"
                      tabIndex={-1}
                      onClick={event => {
                        event.stopPropagation();
                        navigate({ kind: "native", target: destination.target });
                        onClose();
                      }}
                    >
                      {destination.label}
                      <ArrowUpRight size={11} />
                    </span>
                  ))}
                </span>
              )}
            </span>
            <ArrowUpRight size={16} />
          </button>
        ))}
        {!results.length && (
          <div className="empty-state">
            <Boxes size={28} />
            <strong>{t("لا توجد نتائج", "Aucun résultat")}</strong>
          </div>
        )}
      </div>
      <footer className="command-footer">
        <span>
          <kbd>↑↓</kbd>
          {t("للتنقل", "naviguer")}
        </span>
        <span>
          <kbd>↵</kbd>
          {t("للفتح", "ouvrir")}
        </span>
        <span>
          <Command size={12} /> K
        </span>
      </footer>
    </Modal>
  );
}

export function NotificationsDrawer({
  open,
  onClose,
  navigate,
}: {
  open: boolean;
  onClose: () => void;
  navigate: (view: ViewState) => void;
}) {
  const { t } = usePreferences();
  const summary = trpc.workspace.summary.useQuery(undefined, { enabled: open });
  useEffect(() => {
    if (!open) return;
    const listener = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", listener);
    return () => document.removeEventListener("keydown", listener);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div
      className="drawer-backdrop"
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <aside className="notification-drawer">
        <header>
          <div>
            <span className="system-kicker">TORA LIVE</span>
            <h2>{t("مركز التنبيهات", "Centre de notifications")}</h2>
          </div>
          <button className="icon-button" onClick={onClose}>
            ×
          </button>
        </header>
        <section>
          <h3>
            <BellRing size={15} />
            {t("تنبيهات المخزون", "Alertes de stock")}
            <b>{summary.data?.lowStock.length || 0}</b>
          </h3>
          {summary.data?.lowStock.map(item => (
            <button
              className="notification-item warning"
              key={item.id}
              onClick={() => {
                navigate({ kind: "native", target: "stock" });
                onClose();
              }}
            >
              <span />
              <div>
                <strong>{item.designation}</strong>
                <p>
                  {t(
                    `الرصيد ${item.quantity} ${item.unit} · الحد الأدنى ${item.minStock}`,
                    `Solde ${item.quantity} ${item.unit} · seuil ${item.minStock}`,
                    `Balance ${item.quantity} ${item.unit} · minimum ${item.minStock}`,
                    `Amezruy ${item.quantity} ${item.unit} · talast ${item.minStock}`
                  )}
                </p>
                <small>{item.site}</small>
              </div>
            </button>
          ))}
          {!summary.data?.lowStock.length && (
            <p className="empty-compact">
              {t("لا توجد تنبيهات مخزون.", "Aucune alerte de stock.")}
            </p>
          )}
        </section>
        <section>
          <h3>{t("آخر الأحداث", "Événements récents")}</h3>
          {summary.data?.recentEvents.map(event => (
            <button
              className="notification-item"
              key={event.id}
              onClick={() => {
                navigate({ kind: "native", target: "events" });
                onClose();
              }}
            >
              <span />
              <div>
                <strong>{event.message}</strong>
                <p>
                  {event.actor || "TORA"} · {event.category}
                </p>
              </div>
            </button>
          ))}
        </section>
        <footer>
          <button
            className="secondary-button"
            onClick={() => {
              navigate({ kind: "native", target: "events" });
              onClose();
            }}
          >
            {t("فتح السجل الكامل", "Ouvrir tout le journal")}
            <ArrowUpRight size={15} />
          </button>
        </footer>
      </aside>
    </div>
  );
}
