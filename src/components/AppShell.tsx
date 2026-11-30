import { useState, type CSSProperties, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Bell,
  ChevronDown,
  Command,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  Search,
  Settings2,
  Sun,
  X,
} from "lucide-react";
import { NAVIGATION, MODULES } from "@contracts/modules";
import type { Session, ViewState } from "@contracts/session";
import { AppIcon } from "@/lib/icons";
import { usePreferences } from "@/lib/preferences";
import { Brand } from "@/components/Brand";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { trpc } from "@/providers/trpc";
import { canAccessTarget } from "@contracts/access-control";
import {
  CIVILIZATION_WORLDS,
  civilizationWorldForTarget,
} from "@contracts/civilization";
import { professionalDomainFor } from "@contracts/professional-domains";
import { industryForOrganization } from "@contracts/industries";
import { TORA_INVENTOR, TORA_RIGHTS } from "@contracts/brand";
import { OrgSwitcher } from "@/components/OrgSwitcher";

export function AppShell({
  session,
  current,
  navigate,
  onBack,
  canGoBack,
  onOpenSearch,
  onOpenNotifications,
  notificationCount,
  children,
}: {
  session: Session;
  current: ViewState;
  navigate: (view: ViewState) => void;
  onBack: () => void;
  canGoBack: boolean;
  onOpenSearch: () => void;
  onOpenNotifications: () => void;
  notificationCount: number;
  children: ReactNode;
}) {
  const { theme, toggleTheme, t } = usePreferences();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenu, setUserMenu] = useState(false);
  const utils = trpc.useUtils();
  const queryClient = useQueryClient();
  const logout = trpc.auth.logout.useMutation({
    onSuccess: async () => {
      await queryClient.cancelQueries();
      queryClient.removeQueries({
        predicate: query => {
          const path = query.queryKey[0];
          return !Array.isArray(path) || path[0] !== "auth" || path[1] !== "me";
        },
      });
      queryClient.getMutationCache().clear();
      utils.auth.me.setData(undefined, null);
    },
  });
  const domain = professionalDomainFor(session.jobTitle || "");
  // Adaptive UI Engine — the shell re-skins itself for the active industry.
  const industry = industryForOrganization(
    session.organization.name,
    session.organization.activity
  );
  const industryStyle = industry.accent
    ? ({
        "--accent": industry.accent,
        "--accent-strong": industry.accentStrong,
        "--accent-ink": industry.accentInk,
      } as CSSProperties)
    : undefined;
  const industryLabel = (id: string, fallback: { ar: string; fr: string }) =>
    industry.terms[id] || fallback;
  const domainLabel = session.role === "owner"
    ? t("المالك · كل الاختصاصات", "Propriétaire · toutes les spécialités")
    : domain.id === "unassigned"
      ? t("الاختصاص يحتاج مراجعة", "Spécialité à confirmer")
      : t(domain.ar, domain.fr);
  const currentModule = MODULES.find(
    module => module.target === current.target || module.id === current.parent || module.actions?.some(action => action.target === current.target)
  );
  const currentAction = currentModule?.actions?.find(action => action.target === current.target);
  const currentNavigation = NAVIGATION.find(option => option.target === current.target);
  const currentWorld = CIVILIZATION_WORLDS.find(
    world => world.id === civilizationWorldForTarget(current.target)
  );
  const pageTitle = current.target === "civilization"
    ? t("البوابة الجامعة", "Passerelle universelle")
    : current.target === "studio" || current.target === "trust"
      ? currentWorld ? t(currentWorld.ar, currentWorld.fr, currentWorld.en, currentWorld.kab) : current.target
      : currentAction
        ? t(currentAction.ar, currentAction.fr)
        : currentModule
          ? t(industryLabel(currentModule.id, currentModule).ar, industryLabel(currentModule.id, currentModule).fr)
          : currentNavigation
            ? t(industryLabel(currentNavigation.id, currentNavigation).ar, industryLabel(currentNavigation.id, currentNavigation).fr)
            : current.target;

  function go(view: ViewState) {
    navigate(view);
    setMobileOpen(false);
    setUserMenu(false);
  }
  function isActive(target: string) {
    return current.target === target;
  }

  return (
    <div
      className={`app-shell ${collapsed ? "sidebar-collapsed" : ""} ${current.target === "civilization" ? "civilization-active" : ""}`}
      style={industryStyle}
      data-industry={industry.id}
    >
      {mobileOpen && (
        <button
          className="mobile-scrim"
          onClick={() => setMobileOpen(false)}
          aria-label={t("إغلاق القائمة", "Fermer le menu")}
        />
      )}
      <aside className={`sidebar ${mobileOpen ? "mobile-open" : ""}`}>
        <div className="sidebar-head">
          <Brand compact={collapsed} />
          <button
            className="icon-button desktop-collapse"
            onClick={() => setCollapsed(value => !value)}
            aria-label={t("طي القائمة", "Réduire le menu")}
          >
            <PanelLeftClose size={18} />
          </button>
          <button
            className="icon-button mobile-close"
            onClick={() => setMobileOpen(false)}
            aria-label="Fermer"
          >
            <X size={19} />
          </button>
        </div>
        <OrgSwitcher session={session} />
        <div className={`professional-context ${domain.id === "unassigned" && session.role !== "owner" ? "needs-review" : ""}`}>
          <AppIcon name={session.role === "owner" ? "ShieldCheck" : domain.icon} size={15} />
          <span>{domainLabel}</span>
        </div>
        <nav
          className="sidebar-nav"
          aria-label={t("التنقل الرئيسي", "Navigation principale")}
        >
          <div className="nav-group">
            <span className="nav-label">{t("القيادة", "PILOTAGE")}</span>
            {[
              {
                target: "gateway",
                icon: "House",
                ar: "البوابة الزرقاء الجامعة",
                fr: "Passerelle universelle bleue",
              },
              {
                target: "dashboard",
                icon: "LayoutDashboard",
                ar: "مركز قيادة Nexus",
                fr: "Centre de commande Nexus",
              },
              {
                target: "network",
                icon: "Network",
                ar: "خريطة الترابط",
                fr: "Carte du réseau",
              },
              {
                target: "reports",
                icon: "ChartNoAxesCombined",
                ar: "التحليلات",
                fr: "Analytique",
              },
            ].filter(item => canAccessTarget(session, item.target)).map(item => (
              <button
                key={item.target}
                className={`nav-item ${current.kind === "native" && current.target === item.target ? "active" : ""}`}
                onClick={() => go({ kind: "native", target: item.target })}
                title={t(item.ar, item.fr)}
              >
                <AppIcon name={item.icon} />
                <span>{t(item.ar, item.fr)}</span>
              </button>
            ))}
          </div>
          <div className="nav-group">
            <span className="nav-label">
              TORA · {t("الوظائف المهنية", "FONCTIONS MÉTIER")}
            </span>
            {NAVIGATION.filter(
              item => !industry.hiddenNavigation.includes(item.id) && canAccessTarget(session, item.target)
            ).map(item => (
              <button
                key={item.id}
                className={`nav-item ${isActive(item.target) ? "active" : ""}`}
                onClick={() => go({ kind: "native", target: item.target, parent: item.id })}
                title={t(item.ar, item.fr)}
              >
                <AppIcon name={item.icon} />
                <span>{t(industryLabel(item.id, item).ar, industryLabel(item.id, item).fr)}</span>
              </button>
            ))}
          </div>
          <div className="nav-group">
            <span className="nav-label">TORA · {t("الخدمات", "SERVICES")}</span>
            {[
              {
                target: "stock",
                icon: "PackageSearch",
                ar: "المخزون الموحّد",
                fr: "Stock unifié",
              },
              {
                target: "people",
                icon: "Users",
                ar: "الموارد البشرية",
                fr: "Ressources humaines",
              },
              {
                target: "workflow",
                icon: "Workflow",
                ar: "سير العمل",
                fr: "Workflows",
              },
              {
                target: "connect",
                icon: "MessagesSquare",
                ar: "CONNECT",
                fr: "CONNECT",
              },
            ].filter(item => canAccessTarget(session, item.target)).map(item => (
              <button
                key={item.target}
                className={`nav-item ${current.kind === "native" && current.target === item.target ? "active" : ""}`}
                onClick={() => go({ kind: "native", target: item.target })}
                title={t(item.ar, item.fr)}
              >
                <AppIcon name={item.icon} />
                <span>{t(item.ar, item.fr)}</span>
              </button>
            ))}
          </div>
        </nav>
        <div className="sidebar-foot">
          <span className="status-led" />
          <span>{t("النظام متصل", "Système connecté")}</span>
          <small className="mono">V29 · UNIVERSAL</small>
        </div>
      </aside>

      <div className="workspace-shell">
        <header className="topbar">
          <div className="topbar-title">
            <button
              className="icon-button mobile-menu"
              onClick={() => setMobileOpen(true)}
              aria-label={t("فتح القائمة", "Ouvrir le menu")}
            >
              <Menu size={20} />
            </button>
            <button
              className="back-button"
              onClick={onBack}
              disabled={!canGoBack}
              title={t("رجوع — صفحة صفحة", "Retour — page par page")}
              aria-label={t("رجوع", "Retour")}
            >
              <ArrowLeft size={15} />
              {t("رجوع", "Retour")}
            </button>
            <div>
              <span>
                {current.target === "civilization"
                  ? "TORA / UNIVERSAL LIVING CIVILIZATION"
                  : `TORA / ${currentWorld?.fr || "NEXUS"}`}
              </span>
              <strong>{pageTitle}</strong>
            </div>
          </div>
          <button className="global-search" onClick={onOpenSearch}>
            <Search size={17} />
            <span>
              {t("ابحث في كل المؤسسة…", "Rechercher dans toute l’entreprise…")}
            </span>
            <kbd>
              <Command size={12} /> K
            </kbd>
          </button>
          <div className="topbar-actions">
            <span className="sync-state">
              <span className="live-dot" />
              {t("مباشر", "LIVE")}
            </span>
            <LanguageSwitcher compact />
            <button
              className="icon-button"
              onClick={toggleTheme}
              aria-label={t("تغيير المظهر", "Changer le thème")}
            >
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button
              className="icon-button notification-button"
              onClick={onOpenNotifications}
              aria-label={t("التنبيهات", "Notifications")}
            >
              <Bell size={18} />
              {notificationCount > 0 && (
                <span>{notificationCount > 9 ? "9+" : notificationCount}</span>
              )}
            </button>
            <div className="user-menu-wrap">
              <button
                className="user-button"
                onClick={() => setUserMenu(value => !value)}
                aria-expanded={userMenu}
              >
                <span className="avatar">
                  {session.name
                    .split(" ")
                    .map(part => part[0])
                    .slice(0, 2)
                    .join("")}
                </span>
                <span className="user-button-copy">
                  <strong>{session.name}</strong>
                  <small>{session.role}</small>
                </span>
                <ChevronDown size={14} />
              </button>
              {userMenu && (
                <div className="user-dropdown">
                  <button
                    onClick={() => go({ kind: "native", target: "settings" })}
                  >
                    <Settings2 size={16} />
                    {t("إعدادات الحساب", "Paramètres du compte")}
                  </button>
                  <button
                    onClick={() => logout.mutate()}
                    disabled={logout.isPending}
                  >
                    <LogOut size={16} />
                    {t("تسجيل الخروج", "Se déconnecter")}
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="workspace-main" id="main-content">
          {children}
        </main>
        <footer className="rights-notice tora-inventor-footer">
          <span className="tora-inventor-logo"><AppIcon name="Network" size={13} /> TORA</span>
          <span className="tora-inventor-names">{t(TORA_INVENTOR.ar, TORA_INVENTOR.fr)}</span>
          <span className="tora-inventor-rights">{TORA_RIGHTS}</span>
        </footer>
      </div>
    </div>
  );
}
