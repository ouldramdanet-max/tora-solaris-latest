import React from "react";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import type { Session, ViewState } from "@contracts/session";
import { MODULES, normalizeNativeTarget } from "@contracts/modules";
import { trpc } from "@/providers/trpc";
import { usePreferences } from "@/lib/preferences";
import { Brand } from "@/components/Brand";
import { AppShell } from "@/components/AppShell";
import {
  CommandPalette,
  NotificationsDrawer,
} from "@/components/GlobalOverlays";
import Gateway from "@/pages/Gateway";
import CivilizationHome from "@/pages/CivilizationHome";
import WorldPage from "@/pages/WorldPage";
import Dashboard from "@/pages/Dashboard";
import DocumentsPage from "@/pages/DocumentsPage";
import RestaurantPage from "@/pages/RestaurantPage";
import TechnicalControlPage from "@/pages/TechnicalControlPage";
import EpiPage from "@/pages/EpiPage";
import InventoryPage from "@/pages/InventoryPage";
import PolicePage from "@/pages/PolicePage";
import ExcelWorkbookPage from "@/pages/ExcelWorkbookPage";
import { MaintenanceHomePage } from "@/pages/MaintenancePage";
import MaintenanceCyclePage from "@/pages/MaintenanceCyclePage";
import { GenericModulePage, ManualPage } from "@/pages/NativeModulesPage";
import StockPage from "@/pages/StockPage";
import PeoplePage from "@/pages/PeoplePage";
import UsersPage from "@/pages/UsersPage";
import WorkflowPage from "@/pages/WorkflowPage";
import ConnectPage from "@/pages/ConnectPage";
import NetworkPage from "@/pages/NetworkPage";
import ReportsPage from "@/pages/ReportsPage";
import { ProductionPage, EquipmentPage } from "@/pages/OperationsPages";
import {
  OwnersPage,
  CamerasPage,
  DataQualityPage,
  IntelligencePage,
} from "@/pages/GovernancePages";
import { BackupPage, EventsPage, SettingsPage } from "@/pages/SystemPages";
import { canAccessTarget } from "@contracts/access-control";
import { navigationHash, parseNavigationHash } from "@contracts/navigation";

function parseHash(): ViewState {
  return parseNavigationHash(window.location.hash);
}

function LoadingScreen() {
  return (
    <div className="app-loading">
      <Brand />
      <div className="loading-core">
        <ShieldCheck size={28} />
        <span />
        <span />
        <span />
      </div>
      <p>TORA SECURE SESSION</p>
    </div>
  );
}

function Workspace({ session }: { session: Session }) {
  const { t } = usePreferences();
  const [current, setCurrent] = useState<ViewState>(parseHash);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const historyRef = useRef<ViewState[]>([]);
  const [canGoBack, setCanGoBack] = useState(false);
  const summary = trpc.workspace.summary.useQuery(undefined, {
    refetchInterval: 30000,
  });

  useEffect(() => {
    if (!window.location.hash)
      window.history.replaceState(null, "", navigationHash("gateway"));
    const listener = () => setCurrent(parseHash());
    window.addEventListener("hashchange", listener);
    return () => window.removeEventListener("hashchange", listener);
  }, []);

  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    document.addEventListener("keydown", listener);
    return () => document.removeEventListener("keydown", listener);
  }, []);

  function navigate(view: ViewState) {
    const normalized = { ...view, kind: "native" as const, target: normalizeNativeTarget(view.target) };
    if (normalized.target !== current.target) {
      historyRef.current.push(current);
      setCanGoBack(true);
    }
    const hash = navigationHash(normalized.target);
    if (window.location.hash === hash) setCurrent(normalized);
    else window.location.hash = hash;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function goBack() {
    const previous = historyRef.current.pop();
    setCanGoBack(historyRef.current.length > 0);
    if (!previous) return;
    const hash = navigationHash(previous.target);
    if (window.location.hash === hash) setCurrent(previous);
    else window.location.hash = hash;
    window.scrollTo({ top: 0 });
  }

  // The blue Universal Gateway is the authenticated home as well as the public
  // sign-in surface. Legacy civilization bookmarks open the same gateway so
  // users are never dropped into the retired white landing page.
  if (current.target === "gateway" || current.target === "civilization") {
    return (
      <Gateway
        session={session}
        navigate={target => navigate({ kind: "native", target })}
      />
    );
  }

  let content;
  if (!canAccessTarget(session, current.target))
    content = (
      <div className="empty-state access-denied-page">
        <ShieldCheck size={42} />
        <span className="eyebrow">TORA NEXUS · CONTRÔLE D’ACCÈS</span>
        <h1>{t("هذه الوظيفة خارج اختصاصك", "Cette fonction est hors de votre spécialité")}</h1>
        <p>{t("يمكن للمالك فتح كل الاختصاصات. أما بقية الحسابات فتدخل فقط إلى وظائف مهنتها، ويُطبَّق ذلك أيضًا على استعلامات الخادم.", "Seul le propriétaire ouvre toutes les spécialités. Les autres comptes accèdent uniquement à leurs fonctions professionnelles, y compris dans les requêtes serveur.")}</p>
        <button className="primary-button" onClick={() => navigate({ kind: "native", target: "dashboard" })}>
          <ArrowLeft size={16} />{t("العودة إلى وظائفي", "Retour à mes fonctions")}
        </button>
      </div>
    );
  else if (current.target.startsWith("bons:"))
    content = <DocumentsPage target={current.target} session={session} />;
  else if (current.target.startsWith("resto:"))
    content = <RestaurantPage target={current.target} session={session} />;
  else if (current.target.startsWith("controle:"))
    content = <TechnicalControlPage session={session} />;
  else if (current.target.startsWith("epi:"))
    content = <EpiPage target={current.target} session={session} />;
  else if (current.target.startsWith("inventaire:"))
    content = <InventoryPage target={current.target} session={session} />;
  else if (current.target.startsWith("police:"))
    content = <PolicePage target={current.target} session={session} />;
  else if (current.target.startsWith("excel:"))
    content = <ExcelWorkbookPage />;
  else if (current.target === "maint:home")
    content = <MaintenanceHomePage navigate={navigate} />;
  else if (current.target === "maint:cycle")
    content = <MaintenanceCyclePage />;
  else if (current.target.startsWith("manual:"))
    content = <ManualPage target={current.target} />;
  else {
    switch (current.target) {
      case "civilization":
        content = <CivilizationHome session={session} navigate={navigate} />;
        break;
      case "studio":
        content = <WorldPage worldId="studio" session={session} navigate={navigate} />;
        break;
      case "trust":
        content = <WorldPage worldId="trust" session={session} navigate={navigate} />;
        break;
      case "dashboard":
        content = <Dashboard session={session} navigate={navigate} />;
        break;
      case "stock":
        content = <StockPage session={session} />;
        break;
      case "people":
        content = <PeoplePage session={session} />;
        break;
      case "users":
        content = <UsersPage session={session} />;
        break;
      case "workflow":
        content = <WorkflowPage />;
        break;
      case "connect":
        content = <ConnectPage session={session} />;
        break;
      case "production":
        content = <ProductionPage session={session} />;
        break;
      case "equipment":
        content = <EquipmentPage session={session} />;
        break;
      case "owners":
        content = <OwnersPage session={session} />;
        break;
      case "cameras":
        content = <CamerasPage />;
        break;
      case "audit":
        content = <DataQualityPage navigate={navigate} />;
        break;
      case "assistant":
        content = <IntelligencePage navigate={navigate} />;
        break;
      case "network":
        content = <NetworkPage navigate={navigate} />;
        break;
      case "reports":
        content = <ReportsPage />;
        break;
      case "events":
        content = <EventsPage />;
        break;
      case "backup":
        content = <BackupPage />;
        break;
      case "settings":
        content = <SettingsPage session={session} />;
        break;
      default: {
        const known = MODULES.some(module => module.target === current.target || module.actions?.some(action => action.target === current.target));
        content = known ? <GenericModulePage target={current.target} /> : (
          <div className="empty-state page-not-found">
            <Brand />
            <h1>((typeof window !== "undefined" && (window.location.hash.includes("amazigh") || window.location.pathname.includes("amazigh"))) ? <ToraAmazighWorldPage /> : 404)</h1>
            <p>{t("هذه الوحدة غير موجودة في مساحة العمل.", "Ce module n’existe pas dans l’espace de travail.")}</p>
            <button className="primary-button" onClick={() => navigate({ kind: "native", target: "dashboard" })}>
              <ArrowLeft size={16} />
              {t("العودة إلى القيادة", "Retour au pilotage")}
            </button>
          </div>
        );
      }
    }
  }

  return (
    <AppShell
      session={session}
      current={current}
      navigate={navigate}
      onBack={goBack}
      canGoBack={canGoBack}
      onOpenSearch={() => setSearchOpen(true)}
      onOpenNotifications={() => setNotificationsOpen(true)}
      notificationCount={
        (summary.data?.stats.lowStock || 0) +
        Math.min(summary.data?.recentEvents.length || 0, 5)
      }
    >
      {content}
      <CommandPalette
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        navigate={navigate}
      />
      <NotificationsDrawer
        open={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        navigate={navigate}
      />
    </AppShell>
  );
}



export default function App() {
  const me = trpc.auth.me.useQuery(undefined, {
    retry: false,
    refetchOnWindowFocus: false,
  });
  if (me.isLoading) return <LoadingScreen />;
  if (!me.data) return <Gateway />;
  return <Workspace session={me.data as Session} />;
}
