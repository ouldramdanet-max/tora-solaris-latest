import { useState } from "react";
import { ClipboardList, Flame, Gauge, Package, PlayCircle, Wrench, CalendarClock, FileStack, Truck, type LucideIcon } from "lucide-react";
import type { ViewState } from "@contracts/session";
import { usePreferences } from "@/lib/preferences";
import { TORA_PRINT_CREDIT } from "@contracts/brand";

type Area = {
  id: string;
  icon: LucideIcon;
  ar: string;
  fr: string;
  descAr: string;
  descFr: string;
  target: string;
  links: { ar: string; fr: string; target: string }[];
};

const AREAS: Area[] = [
  { id: "magasin", icon: Package, ar: "مخزن الصيانة", fr: "Magasin de maintenance", descAr: "كتالوج، مخزون، قطع غيار", descFr: "Catalogue, stock, pièces", target: "stock", links: [
    { ar: "الكتالوج والأكواد", fr: "Catalogue des pièces", target: "stock" },
    { ar: "سندات الدخول", fr: "Entrées", target: "bons:reception" },
    { ar: "سندات الخروج", fr: "Sorties", target: "bons:sortie" },
    { ar: "الجرد", fr: "Inventaire", target: "inventaire:count" },
  ] },
  { id: "mecanique", icon: Wrench, ar: "الورشة الميكانيكية", fr: "Atelier mécanique", descAr: "أعطال، تشخيصات، تدخلات", descFr: "Pannes, diagnostics, interventions", target: "maint:breakdown", links: [
    { ar: "المعدات المسجلة", fr: "Matériel existant", target: "equipment" },
    { ar: "بطاقة العطل", fr: "Fiche de panne", target: "maint:breakdown" },
    { ar: "أمر العمل", fr: "Ordre de travail", target: "maint:workorder" },
    { ar: "التشخيص الميكانيكي", fr: "Diagnostic mécanique", target: "maint:diagnostic" },
  ] },
  { id: "soudure", icon: Flame, ar: "ورشة اللحام", fr: "Atelier de soudure", descAr: "أعمال، مواد مستهلكة، متابعة", descFr: "Travaux, consommables, suivi", target: "maint:welding", links: [
    { ar: "المعدات المسجلة", fr: "Matériel existant", target: "equipment" },
    { ar: "سجل أعمال اللحام", fr: "Fiche intervention soudure", target: "maint:welding" },
    { ar: "سند صرف المواد", fr: "Bon de sortie", target: "bons:sortie" },
  ] },
  { id: "interventions", icon: PlayCircle, ar: "إدارة التدخلات", fr: "Gestion des interventions", descAr: "طلبات، أوامر، سجل", descFr: "Demandes, ordres, historique", target: "maint:interventions", links: [
    { ar: "سجل التدخلات", fr: "Historique", target: "maint:interventions" },
    { ar: "طلب الشراء", fr: "Demande d’achat", target: "bons:demande" },
    { ar: "أمر العمل", fr: "Ordre de travail", target: "maint:workorder" },
  ] },
  { id: "equipements", icon: Truck, ar: "المعدات والآليات", fr: "Équipements & matériels", descAr: "البطاقات والتخصيصات", descFr: "Fiches et affectations", target: "equipment", links: [
    { ar: "بطاقات المعدات", fr: "Matériel", target: "equipment" },
    { ar: "الفحص التقني", fr: "Contrôle technique", target: "controle:registry" },
  ] },
  { id: "preventif", icon: CalendarClock, ar: "الصيانة الوقائية", fr: "Maintenance préventive", descAr: "المواعيد والمراقبات", descFr: "Échéances et contrôles", target: "maint:planning", links: [
    { ar: "خطة الوقاية", fr: "Planning préventif", target: "maint:planning" },
    { ar: "الفحص التقني", fr: "Contrôle technique", target: "controle:registry" },
  ] },
  { id: "rapports", icon: Gauge, ar: "المتابعة والتقارير", fr: "Suivi & rapports", descAr: "التتبع والملخصات", descFr: "Traçabilité et synthèses", target: "reports", links: [
    { ar: "سجل الأحداث", fr: "Historique", target: "events" },
    { ar: "التقارير والملخصات", fr: "Récapitulatif", target: "reports" },
  ] },
  { id: "bons", icon: FileStack, ar: "السندات", fr: "Les Bons", descAr: "اختصارات الوثائق", descFr: "Raccourcis vers les documents", target: "bons:all", links: [
    { ar: "كل السندات", fr: "Tous les bons", target: "bons:all" },
    { ar: "سند جديد", fr: "Nouveau document", target: "bons:demande" },
  ] },
  { id: "cycle", icon: ClipboardList, ar: "دورة الصيانة المترابطة", fr: "Cycle maintenance lié", descAr: "طلب ← أمر عمل ← تدخل ← اعتماد ← أرشيف", descFr: "Demande → ordre → intervention → validation", target: "maint:cycle", links: [
    { ar: "فتح الدورة", fr: "Ouvrir le cycle", target: "maint:cycle" },
  ] },
];

export function MaintenanceHomePage({ navigate }: { navigate: (view: ViewState) => void }) {
  const { t } = usePreferences();
  const [openArea, setOpenArea] = useState<string | null>(null);
  return <div className="native-page page-enter maint-home">
    <div className="page-heading"><div>
      <span className="system-kicker"><Wrench size={15} /> TORA / MAINTENANCE ET ATELIERS</span>
      <h1>{t("الصيانة والورشات", "Maintenance & Ateliers")}</h1>
      <p>{t("اختر فضاءً مهنياً. الروابط التاريخية تبقى متاحة.", "Choisissez un espace métier. Les liens historiques restent disponibles.")}</p>
    </div></div>
    <div className="maint-area-grid">
      {AREAS.map(area => <article key={area.id} className={`maint-area-card ${openArea === area.id ? "open" : ""}`}>
        <button type="button" className="maint-area-head" onClick={() => setOpenArea(openArea === area.id ? null : area.id)}>
          <span className="maint-area-icon"><area.icon size={22} /></span>
          <span className="maint-area-text"><strong>{t(area.ar, area.fr)}</strong><small>{t(area.descAr, area.descFr)}</small></span>
        </button>
        <div className="maint-area-actions">
          {area.links.map(link => <button key={link.fr} type="button" onClick={() => navigate({ kind: "native", target: link.target })}>{t(link.ar, link.fr)}</button>)}
        </div>
      </article>)}
    </div>
    <footer className="print-footer">{TORA_PRINT_CREDIT}</footer>
  </div>;
}
