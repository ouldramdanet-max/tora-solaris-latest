import { canAccessTarget, type SessionAccess } from "./access-control";

export type CivilizationWorldId =
  | "nexus"
  | "intelligence"
  | "mesh"
  | "connect"
  | "studio"
  | "trust";

export type CivilizationItem = {
  id: string;
  target: string;
  icon: string;
  ar: string;
  fr: string;
  en: string;
  kab: string;
  descriptionAr: string;
  descriptionFr: string;
};

export type CivilizationWorld = {
  id: CivilizationWorldId;
  target: string;
  icon: string;
  ar: string;
  fr: string;
  en: string;
  kab: string;
  categoryAr: string;
  categoryFr: string;
  descriptionAr: string;
  descriptionFr: string;
  items: CivilizationItem[];
};

const item = (
  id: string,
  target: string,
  icon: string,
  ar: string,
  fr: string,
  en: string,
  kab: string,
  descriptionAr: string,
  descriptionFr: string,
): CivilizationItem => ({ id, target, icon, ar, fr, en, kab, descriptionAr, descriptionFr });

/**
 * The universal layer only names and organizes destinations that already exist.
 * It does not declare a new AI model, integration, or backend capability.
 */
export const CIVILIZATION_WORLDS: CivilizationWorld[] = [
  {
    id: "nexus",
    target: "dashboard",
    icon: "LayoutDashboard",
    ar: "تورا نكسس",
    fr: "TORA Nexus",
    en: "TORA Nexus",
    kab: "TORA Nexus",
    categoryAr: "عالم المؤسسات وERP",
    categoryFr: "MONDE ERP & ORGANISATIONS",
    descriptionAr: "إدارة المؤسسة والعمليات والوثائق والمخزون والموارد داخل عالم ERP مترابط.",
    descriptionFr: "Le monde ERP relie pilotage, opérations, documents, stocks et ressources de l’organisation.",
    items: [
      item("nexus-command", "dashboard", "LayoutDashboard", "مركز قيادة Nexus", "Commande Nexus", "Nexus command", "Amas n usenkid Nexus", "لوحة المؤسسة القابلة للتخصيص وكل وحدات ERP.", "Le tableau de bord personnalisable et les modules ERP."),
      item("nexus-stock", "stock", "PackageSearch", "المخزون الموحّد", "Stock unifié", "Unified stock", "Aɣmis unifiyé", "الأصناف والكميات والتنبيهات والمواقع.", "Articles, quantités, alertes et sites."),
      item("nexus-people", "people", "Users", "الموارد البشرية", "Ressources humaines", "People", "Medden", "دليل الموظفين وملفات المؤسسة.", "Annuaire et dossiers du personnel."),
      item("nexus-workflow", "workflow", "Workflow", "سير العمل", "Workflows", "Workflows", "Tineglisin", "المهام والحالات والأولويات المترابطة.", "Tâches, statuts et priorités reliés."),
      item("nexus-documents", "bons:all", "Files", "الوثائق والمشتريات", "Documents et achats", "Documents & purchasing", "Isefkan d yisɣi", "الطلبات والأوامر والاستلام والإخراج.", "Demandes, commandes, réceptions et sorties."),
      item("nexus-maintenance", "maint:home", "Wrench", "الصيانة والورشات", "Maintenance et ateliers", "Maintenance & workshops", "Tayuri d tixerṣi", "التدخلات والوقاية ودورة الصيانة.", "Interventions, prévention et cycle de maintenance."),
      item("nexus-production", "production", "Factory", "الإنتاج", "Production", "Production", "Asufeɣ", "متابعة الإنتاج والتشغيل.", "Suivi de la production et des opérations."),
      item("nexus-equipment", "equipment", "Truck", "المعدات والتخصيصات", "Équipements et affectations", "Equipment assignments", "Allal d tizerzin", "المعدات وتوزيعها على المواقع والأشخاص.", "Équipements et affectations aux sites et personnes."),
    ],
  },
  {
    id: "intelligence",
    target: "assistant",
    icon: "Bot",
    ar: "تورا إنتليجنس",
    fr: "TORA Intelligence",
    en: "TORA Intelligence",
    kab: "TORA Intelligence",
    categoryAr: "البحث والتحليل",
    categoryFr: "RECHERCHE & ANALYSE",
    descriptionAr: "بحث حتمي موحّد وتحليلات وجودة بيانات، دون ادعاء وجود نموذج توليدي خارجي.",
    descriptionFr: "Recherche déterministe, analyses et qualité des données, sans prétendre à un modèle génératif externe.",
    items: [
      item("intelligence-search", "assistant", "Bot", "المساعد والبحث الموحّد", "Assistant et recherche unifiée", "Assistant & unified search", "Amasihel d anadi", "بحث مباشر داخل بيانات المؤسسة وصلاحيات المستخدم.", "Recherche directe dans les données et permissions de l’organisation."),
      item("intelligence-reports", "reports", "ChartNoAxesCombined", "التحليلات والمؤشرات", "Analyses et indicateurs", "Analytics & indicators", "Tasleḍt d yizulen", "تقارير ومخططات مشتقة من بيانات العمل.", "Rapports et graphiques issus des données métier."),
      item("intelligence-quality", "audit", "ClipboardCheck", "جودة البيانات", "Qualité des données", "Data quality", "Tɣara n yisefka", "مؤشرات النواقص والتدقيق دون اختراع قيم.", "Lacunes et audits sans inventer de valeurs."),
    ],
  },
  {
    id: "mesh",
    target: "network",
    icon: "Network",
    ar: "تورا ليفينغ ميش",
    fr: "TORA Living Mesh",
    en: "TORA Living Mesh",
    kab: "TORA Living Mesh",
    categoryAr: "العلاقات والمعرفة",
    categoryFr: "RELATIONS & CONNAISSANCE",
    descriptionAr: "خريطة تفاعلية تجعل علاقات المؤسسة وشبكتها المرجعية قابلة للاستكشاف.",
    descriptionFr: "Une carte interactive pour explorer les relations de l’organisation et son référentiel.",
    items: [
      item("mesh-network", "network", "Network", "خريطة الترابط الحيّة", "Carte du réseau vivant", "Living network map", "Takarḍa n uẓeḍwa", "استكشاف العقد والعلاقات والأحداث المرتبطة.", "Explorer nœuds, relations et événements associés."),
      item("mesh-directory", "world:directory", "Globe2", "المرجع العالمي", "Référentiel mondial", "Global directory", "Aɣmis amaḍlan", "دليل مرجعي للشركات والعلاقات المسجلة.", "Répertoire des entreprises et relations enregistrées."),
    ],
  },
  {
    id: "connect",
    target: "connect",
    icon: "MessagesSquare",
    ar: "تورا كونكت",
    fr: "TORA Connect",
    en: "TORA Connect",
    kab: "TORA Connect",
    categoryAr: "الأشخاص والتواصل",
    categoryFr: "PERSONNES & COMMUNICATION",
    descriptionAr: "قنوات المؤسسة ورسائلها ومساحات التعاون داخل نفس الهوية والصلاحيات.",
    descriptionFr: "Canaux, messages et collaboration dans la même identité et les mêmes permissions.",
    items: [
      item("connect-hub", "connect", "MessagesSquare", "مركز التواصل", "Hub de communication", "Communication hub", "Amas n teyert", "فتح القنوات والمحادثات وجهات الاتصال الحقيقية.", "Ouvrir les canaux, conversations et contacts existants."),
    ],
  },
  {
    id: "studio",
    target: "studio",
    icon: "Settings2",
    ar: "تورا ستوديو",
    fr: "TORA Studio",
    en: "TORA Studio",
    kab: "TORA Studio",
    categoryAr: "التخصيص والإنشاء",
    categoryFr: "PERSONNALISATION & CRÉATION",
    descriptionAr: "تشكيل مساحة العمل والتعامل مع المصنفات باستخدام المحررات الحقيقية الموجودة.",
    descriptionFr: "Façonner l’espace de travail et les classeurs avec les éditeurs réellement disponibles.",
    items: [
      item("studio-dashboard", "dashboard", "LayoutDashboard", "استوديو لوحة القيادة", "Studio du tableau de bord", "Dashboard studio", "Amas n tfelwit", "ترتيب وإخفاء وإضافة واستيراد وتصدير مربعات Nexus.", "Organiser, masquer, ajouter, importer et exporter les tuiles Nexus."),
      item("studio-excel", "excel:workbook", "Sheet", "مصنف Excel الاحترافي", "Classeur Excel professionnel", "Professional Excel workbook", "Afaylu Excel", "فتح محرر المصنفات المحلي الموجود.", "Ouvrir l’éditeur de classeurs local existant."),
    ],
  },
  {
    id: "trust",
    target: "trust",
    icon: "ShieldCheck",
    ar: "تورا كور آند تراست",
    fr: "TORA Core & Trust",
    en: "TORA Core & Trust",
    kab: "TORA Core & Trust",
    categoryAr: "الهوية والثقة",
    categoryFr: "IDENTITÉ & CONFIANCE",
    descriptionAr: "الهوية والحسابات والتدقيق والحوكمة والنسخ الاحتياطي بحسب الدور والاختصاص.",
    descriptionFr: "Identité, comptes, audit, gouvernance et sauvegarde selon le rôle et la spécialité.",
    items: [
      item("trust-settings", "settings", "Settings2", "الهوية والإعدادات", "Identité et paramètres", "Identity & settings", "Tanutnim d yiɣewwaren", "الحساب والمؤسسة واللغة والمظهر.", "Compte, organisation, langue et apparence."),
      item("trust-users", "users", "Users", "المستخدمون والصلاحيات", "Utilisateurs et permissions", "Users & permissions", "Iseqdacen d tisura", "إدارة الحسابات والأدوار ضمن الاختصاص.", "Gérer comptes et rôles dans la spécialité autorisée."),
      item("trust-events", "events", "History", "سجل الأحداث", "Journal des événements", "Event history", "Aɣmis n yinegzumen", "تتبع العمليات والأحداث المشتركة.", "Tracer les opérations et événements partagés."),
      item("trust-owners", "owners", "Landmark", "المالكون والحوكمة", "Propriétaires et gouvernance", "Owners & governance", "Imal d tnezɣit", "مراجع تصريحية لا تمنح وصولًا تلقائيًا.", "Références déclaratives sans accès automatique."),
      item("trust-cameras", "cameras", "Camera", "سجل الكاميرات", "Registre des caméras", "Camera registry", "Aɣmis n tkamirat", "سجل تنظيمي فقط، دون بث أو اتصال بالأجهزة.", "Registre organisationnel uniquement, sans flux ni connexion."),
      item("trust-backup", "backup", "DatabaseBackup", "النسخ والاستعادة", "Sauvegarde et restauration", "Backup & restore", "Aḥraz d urarek", "تصدير واستعادة النسخة المركزية للمالك.", "Export et restauration centraux réservés au propriétaire."),
    ],
  },
];

export function accessibleCivilizationWorlds(session: SessionAccess): CivilizationWorld[] {
  return CIVILIZATION_WORLDS.map(world => ({
    ...world,
    items: world.items.filter(entry => canAccessTarget(session, entry.target)),
  })).filter(world => canAccessTarget(session, world.target) && world.items.length > 0);
}

export function civilizationWorldForTarget(target: string): CivilizationWorldId {
  if (target === "gateway" || target === "civilization") return "nexus";
  for (const world of CIVILIZATION_WORLDS) {
    if (world.target === target || world.items.some(entry => entry.target === target)) return world.id;
  }
  return "nexus";
}
