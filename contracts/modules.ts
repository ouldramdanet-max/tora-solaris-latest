export type ModuleTone = "cyan" | "blue" | "mint" | "amber" | "rose" | "magenta";
export type ModuleKind = "native";

export type ModuleAction = {
  id: string;
  ar: string;
  fr: string;
  target: string;
  kind: ModuleKind;
};

export type ModuleDefinition = {
  id: string;
  ar: string;
  fr: string;
  descriptionAr: string;
  descriptionFr: string;
  icon: string;
  tone: ModuleTone;
  group: "operations" | "administration" | "intelligence" | "system";
  kind: ModuleKind;
  target: string;
  actions?: ModuleAction[];
};

const action = (
  module: string,
  id: string,
  ar: string,
  fr: string,
  target = `${module}:${id}`
): ModuleAction => ({ id, ar, fr, target, kind: "native" });

/** The original functional order, rebuilt as native TORA NEXUS destinations. */
export const MODULES: ModuleDefinition[] = [
  {
    id: "param-general", ar: "الإعدادات العامة", fr: "PARAMÈTRES GÉNÉRAUX",
    descriptionAr: "الإعدادات والصلاحيات وتخصيص القوائم", descriptionFr: "Réglages, autorisations et personnalisation des menus",
    icon: "Settings2", tone: "blue", group: "system", kind: "native", target: "settings",
    actions: [
      action("param-general", "general", "الإعدادات العامة", "Paramètres généraux", "settings"),
      action("param-general", "interface", "تخصيص الواجهة", "Personnalisation de l’interface", "dashboard"),
      action("param-general", "identity", "هوية المؤسسة", "Identité de l’entreprise", "settings"),
      action("param-general", "permissions", "المستخدمون والصلاحيات", "Utilisateurs et permissions", "users"),
    ],
  },
  {
    id: "ai", ar: "الذكاء الاصطناعي", fr: "INTELLIGENCE ARTIFICIELLE",
    descriptionAr: "البحث والحساب والوظائف الذكية", descriptionFr: "Recherche, calcul et fonctions intelligentes",
    icon: "Bot", tone: "blue", group: "intelligence", kind: "native", target: "assistant",
    actions: [
      action("ai", "search", "البحث الموحّد", "Recherche unifiée", "assistant"),
      action("ai", "quality", "جودة البيانات", "Qualité des données", "audit"),
      action("ai", "reports", "التحليلات", "Analyses", "reports"),
    ],
  },
  {
    id: "erp", ar: "TORA ERP", fr: "ERP SUITE",
    descriptionAr: "مركز القيادة والإدارة المتكاملة", descriptionFr: "Tableau de bord et gestion intégrée",
    icon: "LayoutDashboard", tone: "blue", group: "intelligence", kind: "native", target: "dashboard",
    actions: [
      action("erp", "dashboard", "لوحة قيادة TORA", "Tableau de bord TORA", "dashboard"),
      action("erp", "network", "خريطة الترابط", "Carte du réseau", "network"),
      action("erp", "workflow", "سير العمل", "Workflows", "workflow"),
    ],
  },
  {
    id: "bons", ar: "الوثائق والمشتريات", fr: "LES BONS",
    descriptionAr: "طلب، شراء، أمر، استلام، إخراج، تحويل وتسليم", descriptionFr: "Demande, achat, commande, réception, sortie, transfert et livraison",
    icon: "Files", tone: "mint", group: "operations", kind: "native", target: "bons:all",
    actions: [
      action("bons", "all", "جميع الوثائق", "Tous les bons"),
      action("bons", "demande", "طلب شراء", "Demande d’achat"),
      action("bons", "achat", "وصل شراء", "Bon d’achat"),
      action("bons", "commande", "أمر شراء", "Bon de commande"),
      action("bons", "reception", "وصل استلام", "Bon de réception"),
      action("bons", "sortie", "وصل إخراج", "Bon de sortie"),
      action("bons", "transfert", "تحويل بين المواقع", "Transfert inter-sites"),
      action("bons", "livraison", "وصل تسليم", "Bon de livraison"),
      action("bons", "recap", "ملخصات الوثائق", "Récapitulatifs des bons"),
      action("bons", "custom", "الوثائق المخصصة", "Bons personnalisés"),
    ],
  },
  {
    id: "parc", ar: "أسطول المركبات", fr: "PARC VÉHICULES",
    descriptionAr: "المركبات والسائقون والمعدات والاستهلاك", descriptionFr: "Véhicules, chauffeurs, équipements et consommations",
    icon: "Truck", tone: "blue", group: "operations", kind: "native", target: "parc:registry",
    actions: [
      action("parc", "registry", "سجل المركبات", "Registre des véhicules"),
      action("parc", "drivers", "السائقون والتخصيصات", "Chauffeurs et affectations"),
      action("parc", "fuel", "الوقود والاستهلاك", "Carburant et consommations"),
      action("parc", "control", "المراقبة التقنية", "Contrôle technique", "controle:registry"),
      action("parc", "equipment", "تخصيص المعدات", "Affectation au matériel", "equipment"),
      action("parc", "gps", "أجهزة التتبع", "Appareils de suivi", "gps:devices"),
    ],
  },
  {
    id: "rh", ar: "الإدارة والموارد البشرية", fr: "ADMINISTRATION ET RH",
    descriptionAr: "العمال والملفات والإجازات والبحث والروابط", descriptionFr: "Personnel, dossiers, congés, recherche et réseaux RH",
    icon: "Users", tone: "amber", group: "administration", kind: "native", target: "people",
    actions: [
      action("rh", "people", "دليل الموظفين", "Annuaire du personnel", "people"),
      action("rh", "leaves", "الإجازات والغيابات", "Congés et absences", "rh:leaves"),
      action("rh", "assignments", "التخصيصات", "Affectations", "equipment"),
      action("rh", "identity", "هوية المؤسسة", "Identité de l’entreprise", "settings"),
    ],
  },
  {
    id: "compta", ar: "المحاسبة", fr: "COMPTABILITÉ",
    descriptionAr: "الحسابات والإدارة المالية", descriptionFr: "Comptes et gestion financière",
    icon: "Calculator", tone: "magenta", group: "administration", kind: "native", target: "compta:journal",
    actions: [
      action("compta", "journal", "دفتر القيود", "Journal comptable"),
      action("compta", "thirdparties", "العملاء والموردون", "Clients et fournisseurs"),
      action("compta", "treasury", "الخزينة", "Trésorerie"),
    ],
  },
  {
    id: "users", ar: "المستخدمون والصلاحيات", fr: "UTILISATEURS ET PERMISSIONS",
    descriptionAr: "الحسابات والأدوار والوصول", descriptionFr: "Comptes, rôles et accès",
    icon: "ShieldCheck", tone: "cyan", group: "system", kind: "native", target: "users",
    actions: [
      action("users", "accounts", "الحسابات والأدوار", "Comptes et rôles", "users"),
      action("users", "audit", "تتبع الوصول", "Traçabilité des accès", "events"),
    ],
  },
  {
    id: "maint", ar: "الصيانة والورشات", fr: "MAINTENANCE ET ATELIERS",
    descriptionAr: "الورشات والتدخلات والوقاية وقطع الغيار", descriptionFr: "Ateliers, interventions, préventif et pièces",
    icon: "Wrench", tone: "rose", group: "operations", kind: "native", target: "maint:home",
    actions: [
      action("maint", "home", "بوابة الصيانة والورشات", "Maintenance & Ateliers"),
      action("maint", "breakdown", "بطاقة العطل", "Fiche de panne"),
      action("maint", "workorder", "أمر العمل", "Ordre de travail"),
      action("maint", "diagnostic", "التشخيص الميكانيكي", "Diagnostic mécanique"),
      action("maint", "welding", "ورشة اللحام", "Atelier de soudure"),
      action("maint", "cycle", "دورة الصيانة المترابطة", "Cycle maintenance lié"),
      action("maint", "interventions", "التدخلات", "Interventions"),
      action("maint", "planning", "الصيانة الوقائية", "Maintenance préventive"),
      action("maint", "store", "مخزن الصيانة وقطع الغيار", "Magasin maintenance et pièces", "stock"),
      action("maint", "equipment", "المعدات والتخصيصات", "Équipements et affectations", "equipment"),
    ],
  },
  {
    id: "histo", ar: "السجل والتتبع", fr: "HISTORIQUE ET TRAÇABILITÉ",
    descriptionAr: "دفتر كل العمليات والأحداث", descriptionFr: "Journal de toutes les opérations et événements",
    icon: "History", tone: "blue", group: "system", kind: "native", target: "events",
    actions: [action("histo", "events", "الأحداث المشتركة", "Événements partagés", "events")],
  },
  {
    id: "resto", ar: "المطعم والمخزن الغذائي", fr: "RESTAURATION ET MAGASIN ALIMENTAIRE",
    descriptionAr: "القوائم والمخزون الغذائي وكل أقسام المطعم", descriptionFr: "Menus, stocks alimentaires et tous les espaces du restaurant",
    icon: "Utensils", tone: "amber", group: "operations", kind: "native", target: "resto:dashboard",
    actions: [
      action("resto", "dashboard", "لوحة المطعم", "Tableau de bord du restaurant"),
      action("resto", "team", "الطباخون وفريق المطعم", "Équipe & cuisiniers"),
      action("resto", "store", "المخزن الغذائي", "Magasin alimentaire"),
      action("resto", "receipts", "استلام البضائع", "Réception des marchandises"),
      action("resto", "kitchen", "الإخراج إلى المطبخ", "Sortie vers cuisine"),
      action("resto", "meals", "إدارة الوجبات", "Gestion des repas"),
      action("resto", "menus", "القوائم", "Menus"),
      action("resto", "purchases", "المشتريات", "Achats"),
      action("resto", "expiry", "تواريخ الانتهاء", "Péremption"),
      action("resto", "inventory", "الجرد والتقارير", "Inventaire et rapports"),
      action("resto", "workflow", "الدورة المتكاملة والتتبع", "Circuit intégré et traçabilité"),
    ],
  },
  {
    id: "backup", ar: "النسخ والاستعادة", fr: "SAUVEGARDE ET RESTAURATION",
    descriptionAr: "حماية البيانات والتصدير والاستيراد", descriptionFr: "Protection, export et restauration des données",
    icon: "DatabaseBackup", tone: "magenta", group: "system", kind: "native", target: "backup",
    actions: [action("backup", "native", "النسخة المركزية", "Sauvegarde centrale", "backup")],
  },
  {
    id: "param", ar: "الإعدادات", fr: "PARAMÈTRES",
    descriptionAr: "المؤسسة واللغة والمظهر والتخصيص", descriptionFr: "Organisation, langue, apparence et personnalisation",
    icon: "Settings2", tone: "blue", group: "system", kind: "native", target: "settings",
    actions: [
      action("param", "general", "إعدادات المؤسسة", "Paramètres de l’organisation", "settings"),
      action("param", "tiles", "تنظيم المربعات", "Organisation des tuiles", "dashboard"),
    ],
  },
  {
    id: "mp", ar: "المواد الأولية", fr: "CATALOGUE DE MATIÈRES PREMIÈRES",
    descriptionAr: "ستة قطاعات للمواد مع البحث والسجلات", descriptionFr: "Six secteurs de matières avec recherche et registres",
    icon: "PackageSearch", tone: "cyan", group: "operations", kind: "native", target: "mp:sectors",
    actions: [
      action("mp", "sectors", "قطاعات المواد الأولية", "Secteurs de matières premières"),
      action("mp", "stock", "المخزون الموحّد", "Stock unifié", "stock"),
      action("mp", "catalogue", "الكتالوج والباركود", "Catalogue et codes-barres", "stock"),
    ],
  },
  {
    id: "police", ar: "محطة الميزان والاستلام", fr: "POSTE DE POLICE",
    descriptionAr: "الوزن واستلام الشاحنات", descriptionFr: "Pesée et réception des camions",
    icon: "Scale", tone: "mint", group: "operations", kind: "native", target: "police:weighbridge",
    actions: [
      action("police", "weighbridge", "تذاكر الوزن", "Tickets de pesée"),
      action("police", "reception", "استلام الشاحنات", "Réception des camions"),
    ],
  },
  {
    id: "controle", ar: "المراقبة التقنية", fr: "CONTRÔLE TECHNIQUE",
    descriptionAr: "كل الشاحنات والمعدات والتأمينات والمواعيد", descriptionFr: "Tous les camions, équipements, assurances et échéances",
    icon: "CarFront", tone: "rose", group: "operations", kind: "native", target: "controle:registry",
    actions: [
      action("controle", "registry", "الشاحنات والمعدات والمواعيد", "Camions, équipements et échéances"),
      action("controle", "parc", "الأسطول والسائقون", "Parc et chauffeurs", "parc:registry"),
    ],
  },
  {
    id: "inventaire", ar: "الجرد الفعلي", fr: "INVENTAIRE PHYSIQUE",
    descriptionAr: "العد والتحقق وتسوية المخزون", descriptionFr: "Comptage, vérification et régularisation du stock",
    icon: "ClipboardCheck", tone: "mint", group: "operations", kind: "native", target: "inventaire:count",
    actions: [
      action("inventaire", "count", "جلسة جرد", "Session d’inventaire"),
      action("inventaire", "assets", "جرد الأصول الإدارية", "Inventaire des actifs administratifs"),
      action("inventaire", "magasin", "مرجع جرد مخزن تبينت", "Référence magasin Tabainet"),
      action("inventaire", "alerts", "تنبيهات المخزون", "Alertes de stock", "stock"),
    ],
  },
  {
    id: "recap", ar: "التقارير والتحليلات", fr: "RÉCAPITULATIF ET RAPPORTS",
    descriptionAr: "المؤشرات والتحليلات العامة والمخططات", descriptionFr: "Synthèses, analyses globales et statistiques",
    icon: "ChartNoAxesCombined", tone: "blue", group: "intelligence", kind: "native", target: "reports",
    actions: [
      action("recap", "reports", "التحليلات العامة", "Analyses globales", "reports"),
      action("recap", "events", "تتبع العمليات", "Traçabilité des opérations", "events"),
    ],
  },
  {
    id: "epi", ar: "معدات الوقاية والدِّشارج", fr: "EPI ET DÉCHARGES",
    descriptionAr: "العمال حسب الموقع والمعدات والتوزيع والسجل", descriptionFr: "Employés par site, équipements, dotations et historique",
    icon: "HardHat", tone: "amber", group: "operations", kind: "native", target: "epi:issue",
    actions: [
      action("epi", "issue", "إنشاء دِّشارج", "Créer une décharge"),
      action("epi", "history", "سجل التوزيع", "Historique des dotations"),
      action("epi", "people", "دليل العمال", "Annuaire du personnel", "people"),
    ],
  },
  {
    id: "excel", ar: "Excel الاحترافي", fr: "EXCEL PROFESSIONNEL",
    descriptionAr: "جداول المنظمة والبحث والتصدير", descriptionFr: "Tableurs de l’organisation, recherche et exports",
    icon: "Sheet", tone: "mint", group: "operations", kind: "native", target: "excel:workbook",
    actions: [
      action("excel", "workbook", "مصنف البيانات", "Classeur de données"),
      action("excel", "catalogue", "كتالوج قطع الغيار", "Catalogue des pièces", "stock"),
      action("excel", "rh", "تصدير الموارد البشرية", "Export des ressources humaines", "people"),
    ],
  },
  {
    id: "core", ar: "TORA CORE", fr: "TORA CORE",
    descriptionAr: "المرجع الشامل وربط الوحدات", descriptionFr: "Référentiel universel et liaison des modules",
    icon: "Network", tone: "blue", group: "system", kind: "native", target: "network",
    actions: [
      action("core", "network", "خريطة TORA", "Réseau TORA", "network"),
      action("core", "audit", "جودة البيانات", "Qualité des données", "audit"),
      action("core", "workflow", "سير العمل", "Workflows", "workflow"),
    ],
  },
  {
    id: "geo", ar: "الموقع والخرائط", fr: "LOCALISATION & CARTOGRAPHIE",
    descriptionAr: "العناوين والإحداثيات والمواقع", descriptionFr: "Adresses, coordonnées et sites",
    icon: "MapPinned", tone: "cyan", group: "operations", kind: "native", target: "geo:sites",
    actions: [action("geo", "sites", "المواقع والإحداثيات", "Sites et coordonnées")],
  },
  {
    id: "gps", ar: "GPS وتتبع المركبات", fr: "GPS & SUIVI DES VÉHICULES",
    descriptionAr: "الأجهزة والموردون وسجل التتبع", descriptionFr: "Appareils, fournisseurs et registre de suivi",
    icon: "Truck", tone: "blue", group: "operations", kind: "native", target: "gps:devices",
    actions: [
      action("gps", "devices", "الأجهزة والمركبات", "Appareils et véhicules"),
      action("gps", "positions", "سجل المواضع", "Registre des positions"),
      action("gps", "parc", "الأسطول", "Parc véhicules", "parc:registry"),
    ],
  },
  {
    id: "world", ar: "المرجع العالمي", fr: "RÉFÉRENTIEL MONDIAL",
    descriptionAr: "الدول والمناطق ودليل المؤسسات", descriptionFr: "Pays, régions et annuaire d’entreprises",
    icon: "Globe2", tone: "cyan", group: "system", kind: "native", target: "world:directory",
    actions: [
      action("world", "directory", "دليل المؤسسات", "Annuaire des entreprises"),
      action("world", "countries", "الدول والمناطق", "Pays et régions"),
    ],
  },
  {
    id: "superintelligence", ar: "الذكاء الفائق", fr: "SUPERINTELLIGENCE",
    descriptionAr: "المساعد وتنظيم الأيقونات والبحث عن الوظائف", descriptionFr: "Assistant, organisation des icônes et recherche de fonctions",
    icon: "Bot", tone: "magenta", group: "intelligence", kind: "native", target: "assistant",
    actions: [
      action("superintelligence", "search", "البحث الموحّد", "Recherche unifiée", "assistant"),
      action("superintelligence", "organize", "تنظيم الوظائف", "Organisation des fonctions", "dashboard"),
      action("superintelligence", "quality", "مراجعة البيانات", "Revue des données", "audit"),
    ],
  },
  {
    id: "admin-general", ar: "الإدارة العامة", fr: "ADMINISTRATION GÉNÉRALE",
    descriptionAr: "الهوية العامة وتعدد المؤسسات", descriptionFr: "Identité globale et multi-entreprises",
    icon: "Landmark", tone: "magenta", group: "administration", kind: "native", target: "owners",
    actions: [
      action("admin-general", "owners", "الحوكمة", "Gouvernance", "owners"),
      action("admin-general", "users", "المستخدمون والصلاحيات", "Utilisateurs et permissions", "users"),
      action("admin-general", "identity", "هوية المؤسسة", "Identité de l’entreprise", "settings"),
    ],
  },
  {
    id: "custom-bons", ar: "الوثائق المخصصة", fr: "BONS PERSONNALISÉS",
    descriptionAr: "إنشاء الوثائق والنماذج المحفوظة", descriptionFr: "Création de bons et modèles enregistrés",
    icon: "FileText", tone: "blue", group: "operations", kind: "native", target: "bons:custom",
    actions: [
      action("custom-bons", "editor", "محرر الوثائق", "Éditeur de bons", "bons:custom"),
      action("custom-bons", "all", "جميع الوثائق", "Tous les bons", "bons:all"),
    ],
  },
  {
    id: "direction", ar: "الإدارة العليا", fr: "DIRECTION GÉNÉRALE",
    descriptionAr: "الوصول الخاص والتحقق والحوكمة", descriptionFr: "Accès réservé, vérification et gouvernance",
    icon: "Landmark", tone: "magenta", group: "administration", kind: "native", target: "owners",
    actions: [
      action("direction", "owners", "المالكون والحوكمة", "Propriétaires et gouvernance", "owners"),
      action("direction", "reports", "تقارير الإدارة", "Rapports de direction", "reports"),
    ],
  },
  {
    id: "surveillance", ar: "المراقبة بالكاميرات", fr: "VIDÉOSURVEILLANCE",
    descriptionAr: "سجل الكاميرات والمواقع والمناطق", descriptionFr: "Registre des caméras, sites et zones",
    icon: "Camera", tone: "amber", group: "system", kind: "native", target: "cameras",
    actions: [action("surveillance", "registry", "سجل الكاميرات", "Registre des caméras", "cameras")],
  },
  {
    id: "manual", ar: "الدليل الرسمي والموسوعة", fr: "MANUEL OFFICIEL & ENCYCLOPÉDIE",
    descriptionAr: "الدليل الكامل والبحث والإضافة والطباعة", descriptionFr: "Guide complet, recherche, ajout et impression",
    icon: "BookOpen", tone: "blue", group: "system", kind: "native", target: "manual:guide",
    actions: [
      action("manual", "guide", "دليل الاستخدام", "Guide d’utilisation"),
      action("manual", "articles", "مقالات المؤسسة", "Articles de l’entreprise"),
    ],
  },
  {
    id: "connect", ar: "TORA CONNECT", fr: "TORA CONNECT",
    descriptionAr: "الرسائل والفرق والمكالمات الصوتية والمرئية", descriptionFr: "Messages, équipes et appels audio/vidéo",
    icon: "MessagesSquare", tone: "mint", group: "intelligence", kind: "native", target: "connect",
    actions: [action("connect", "native", "الرسائل والفرق", "Messages et équipes", "connect")],
  },
  {
    id: "production", ar: "إنتاج الخرسانة", fr: "PRODUCTION CENTRALES À BÉTON",
    descriptionAr: "الإنتاج في تباينت والرويبة والخلطات", descriptionFr: "Production de Tabainet et Rouiba, lots et formules",
    icon: "Factory", tone: "rose", group: "operations", kind: "native", target: "production",
    actions: [action("production", "native", "سجل الإنتاج المركزي", "Registre central de production", "production")],
  },
];

export const NAVIGATION = [
  { id: "catalogue", ar: "الكتالوج والمخزون", fr: "Catalogue et stock", icon: "Package", target: "stock" },
  { id: "bons", ar: "الوثائق", fr: "Les bons", icon: "Files", target: "bons:all" },
  { id: "livraison", ar: "وصل تسليم", fr: "Bon de livraison", icon: "PackageCheck", target: "bons:livraison" },
  { id: "restaurant", ar: "المطعم والمخزن الغذائي", fr: "Restauration et magasin", icon: "Utensils", target: "resto:dashboard" },
  { id: "maintenance", ar: "الصيانة والورشات", fr: "Maintenance et ateliers", icon: "Wrench", target: "maint:home" },
  { id: "controle", ar: "المراقبة التقنية", fr: "Contrôle technique", icon: "CarFront", target: "controle:registry" },
  { id: "epi", ar: "EPI والدِّشارج", fr: "EPI et décharges", icon: "HardHat", target: "epi:issue" },
  { id: "inventory", ar: "الجرد الفعلي", fr: "Inventaire physique", icon: "ClipboardCheck", target: "inventaire:count" },
  { id: "parc", ar: "الأسطول", fr: "Parc véhicules", icon: "Truck", target: "parc:registry" },
  { id: "police", ar: "محطة الميزان", fr: "Poste de police", icon: "Scale", target: "police:weighbridge" },
  { id: "accounting", ar: "المحاسبة", fr: "Comptabilité", icon: "Calculator", target: "compta:journal" },
  { id: "geo", ar: "المواقع", fr: "Sites et cartographie", icon: "MapPinned", target: "geo:sites" },
  { id: "manual", ar: "الدليل", fr: "Manuel", icon: "BookOpen", target: "manual:guide" },
  {
    id: "governance",
    ar: "حوكمة الهوية والصلاحيات",
    fr: "Gouvernance des identités",
    en: "Identity Governance",
    kab: "Tanbadt n tmagit",
    descriptionAr: "إدارة الهويات المهنية والأدوار وطلبات الانضمام بين الأقسام.",
    descriptionFr: "Gérez les identités, les rôles et les accès par organisation.",
    descriptionEn: "Manage professional identities, roles, and cross-department access.",
    descriptionKab: "Sefrek timussniwin, tiwuriwin d unekcum s tkebbanit.",
    icon: "ShieldCheck",
    tone: "blue",
    group: "administration",
    kind: "native",
    target: "governance",
  },
  {
    id: "cameras",
    ar: "سجل المراقبة بالفيديو",
    fr: "Registre de vidéosurveillance",
    en: "Video Surveillance Registry",
    kab: "Aɣmis n tkamirat",
    descriptionAr: "سجل الكاميرات والمواقع والحالات المسجلة للمؤسسة.",
    descriptionFr: "Registre des caméras, sites et états enregistrés de l'entreprise.",
    descriptionEn: "Registry of enterprise cameras, sites, and recorded states.",
    descriptionKab: "Aɣmis n tkamirat, idgan d waddaden n tkebbanit.",
    icon: "Cctv",
    tone: "amber",
    group: "operations",
    kind: "native",
    target: "cameras",
  },
  {
    id: "studio_excel",
    ar: "استوديو الجداول والتحكم",
    fr: "Core & Control Studio",
    en: "Core & Control Studio",
    kab: "Asudyu n uselkem",
    descriptionAr: "دفاتر الجداول والمطابقة والتحكم التشغيلي للمؤسسة.",
    descriptionFr: "Classeurs de contrôle, exports et suivi opérationnel.",
    descriptionEn: "Operational control workbooks and enterprise exports.",
    descriptionKab: "Imedlis n uselkem d usenqed n tkebbanit.",
    icon: "FileSpreadsheet",
    tone: "cyan",
    group: "intelligence",
    kind: "native",
    target: "excel:workbook",
  },
];

const legacyViewMap: Record<string, string> = {
  "view:home": "dashboard", "view:catalogue": "stock", "view:excel-source": "stock", "subview:catalogue": "stock", "subview:extension": "stock",
  "view:demande": "bons:demande", "view:achat": "bons:achat", "view:commande": "bons:commande", "view:reception": "bons:reception",
  "view:sortie": "bons:sortie", "view:transfert": "bons:transfert", "view:livraison": "bons:livraison", "view:recap": "reports",
  "view:tsp152-bons": "bons:all", "view:tsp152-maintenance": "maint:home", "view:tsp157-personnel": "people", "subview:workers": "people",
  "view:controle": "controle:registry", "view:decharge": "epi:issue", "view:materiel": "equipment", "view:mouvements": "stock",
  "view:fournisseurs": "compta:thirdparties", "view:inventaire": "inventaire:count", "view:alertes": "stock", "view:rapports": "reports",
  "view:excel": "excel:workbook", "view:agregats": "mp:sectors", "view:historique": "events", "view:comptabilite": "compta:journal",
  "view:utilisateurs": "users", "view:backup": "backup", "view:parametres": "settings", "action:identite": "settings",
  "view:t156-architecture": "network", backup: "backup",
};

/** Normalizes old bookmarks without ever loading an embedded or static page. */
export function normalizeNativeTarget(target: string): string {
  const tile = /^tile:(\d+)$/.exec(target);
  if (tile) return MODULES[Number(tile[1]) - 1]?.target || "dashboard";
  const restaurant = /^resto:(\d+|workflow)$/.exec(target);
  if (restaurant) {
    const sections = ["dashboard", "store", "receipts", "kitchen", "meals", "menus", "purchases", "expiry", "inventory", "workflow"];
    return `resto:${restaurant[1] === "workflow" ? "workflow" : sections[Number(restaurant[1])] || "dashboard"}`;
  }
  return legacyViewMap[target] || target;
}

export const DEFAULT_TILE_ORDER = MODULES.map(module => module.id);

export type DashboardConfig = {
  order: string[];
  hidden: string[];
  custom: Array<{
    id: string;
    title: string;
    description: string;
    icon: string;
    tone: ModuleTone;
    target: string;
    kind: ModuleKind;
  }>;
};

export const EMPTY_DASHBOARD_CONFIG: DashboardConfig = {
  order: DEFAULT_TILE_ORDER,
  hidden: [],
  custom: [],
};
