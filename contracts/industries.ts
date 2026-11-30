/**
 * TORA UNIVERSAL — Industry Intelligence + Adaptive UI Engine.
 * Deterministic industry profiles: terminology, modules, colours and scope.
 * The shared TORA core never changes; only the per-enterprise adaptation layer.
 */
export type IndustryId =
  | "services"
  | "construction"
  | "automotive"
  | "beverage"
  | "food"
  | "pharma"
  | "technology"
  | "energy"
  | "aviation"
  | "banking"
  | "telecom"
  | "retail"
  | "logistics"
  | "steel"
  | "chemical"
  | "agriculture"
  | "hospitality";

export type IndustryProfile = {
  id: IndustryId;
  ar: string;
  fr: string;
  icon: string;
  /** Adaptive UI palette (oklch), applied on the shell only — never on data. */
  accent?: string;
  accentStrong?: string;
  accentInk?: string;
  /** Terminology overrides keyed by navigation/module id. */
  terms: Record<string, { ar: string; fr: string }>;
  /** Navigation ids hidden for this industry (Adaptive Module Engine). */
  hiddenNavigation: string[];
  /** Dashboard module ids hidden for this industry. */
  hiddenModules: string[];
};

const profile = (
  value: Partial<IndustryProfile> & { id: IndustryId; ar: string; fr: string; icon: string }
): IndustryProfile => ({
  terms: {},
  hiddenNavigation: [],
  hiddenModules: [],
  ...value,
});

export const INDUSTRIES: IndustryProfile[] = [
  profile({ id: "services", ar: "خدمات وأعمال", fr: "Services & affaires", icon: "Briefcase" }),
  profile({
    id: "construction", ar: "الخرسانة والبناء والأشغال", fr: "Béton, construction & BTP", icon: "HardHat",
    terms: {
      catalogue: { ar: "الكتالوج والمخزون", fr: "Catalogue et stock" },
      production: { ar: "إنتاج الخرسانة", fr: "Production centrales à béton" },
    },
  }),
  profile({
    id: "automotive", ar: "صناعة السيارات", fr: "Industrie automobile", icon: "CarFront",
    accent: "oklch(0.72 0.19 25)", accentStrong: "oklch(0.64 0.20 25)", accentInk: "oklch(0.99 0 0)",
    terms: {
      catalogue: { ar: "قطع غيار السيارات والمخزون", fr: "Pièces détachées & stock" },
      parc: { ar: "المركبات والنماذج", fr: "Véhicules & modèles" },
      production: { ar: "خطوط التجميع", fr: "Lignes d’assemblage" },
      police: { ar: "استلام ووزن الشاحنات", fr: "Réception & pesée" },
      maintenance: { ar: "صيانة خطوط الإنتاج", fr: "Maintenance des lignes" },
    },
  }),
  profile({
    id: "beverage", ar: "المشروبات والتعبئة", fr: "Boissons & embouteillage", icon: "CupSoda",
    accent: "oklch(0.76 0.16 165)", accentStrong: "oklch(0.68 0.17 165)", accentInk: "oklch(0.16 0.03 165)",
    terms: {
      catalogue: { ar: "المواد الأولية ومواد التعبئة", fr: "Matières premières & emballages" },
      production: { ar: "خطوط التعبئة", fr: "Lignes de remplissage" },
      parc: { ar: "أسطول التوزيع", fr: "Flotte de distribution" },
      police: { ar: "استلام ووزن الشاحنات", fr: "Réception & pesée" },
      resto: { ar: "المطعم والمخزن الغذائي", fr: "Restauration & magasin" },
    },
  }),
  profile({
    id: "food", ar: "الصناعات الغذائية", fr: "Agroalimentaire", icon: "Wheat",
    accent: "oklch(0.80 0.15 95)", accentStrong: "oklch(0.72 0.16 95)", accentInk: "oklch(0.20 0.04 95)",
    terms: {
      catalogue: { ar: "المواد الغذائية والمخزون", fr: "Denrées & stock" },
      production: { ar: "خطوط الإنتاج الغذائي", fr: "Lignes agroalimentaires" },
      parc: { ar: "أسطول التوزيع", fr: "Flotte de distribution" },
    },
  }),
  profile({
    id: "pharma", ar: "الصناعات الصيدلانية", fr: "Industrie pharmaceutique", icon: "Pill",
    accent: "oklch(0.78 0.13 200)", accentStrong: "oklch(0.70 0.14 200)", accentInk: "oklch(0.16 0.03 200)",
    terms: {
      catalogue: { ar: "الأدوية والمواد الصيدلانية", fr: "Médicaments & intrants" },
      production: { ar: "وحدات التصنيع الصيدلاني", fr: "Unités de production pharma" },
      inventory: { ar: "جرد وتتبع الدفعات", fr: "Inventaire & lots" },
    },
  }),
  profile({
    id: "technology", ar: "التكنولوجيا والإلكترونيك", fr: "Technologies & électronique", icon: "Cpu",
    accent: "oklch(0.74 0.16 300)", accentStrong: "oklch(0.66 0.17 300)", accentInk: "oklch(0.99 0 0)",
    terms: {
      catalogue: { ar: "المعدات والمكونات", fr: "Équipements & composants" },
      parc: { ar: "مركبات الخدمة", fr: "Véhicules de service" },
    },
    hiddenNavigation: ["police"],
    hiddenModules: ["police", "production", "mp"],
  }),
  profile({
    id: "energy", ar: "الطاقة والمحروقات", fr: "Énergie & hydrocarbures", icon: "Zap",
    accent: "oklch(0.82 0.17 80)", accentStrong: "oklch(0.74 0.18 80)", accentInk: "oklch(0.20 0.05 80)",
    terms: {
      catalogue: { ar: "معدات وقطع غيار الطاقة", fr: "Équipements & pièces énergie" },
      production: { ar: "وحدات الإنتاج والضخ", fr: "Unités de production & pompage" },
      parc: { ar: "الصهاريج والآليات", fr: "Camions-citernes & engins" },
    },
  }),
  profile({
    id: "aviation", ar: "الطيران والنقل الجوي", fr: "Aviation & transport aérien", icon: "Plane",
    accent: "oklch(0.78 0.12 230)", accentStrong: "oklch(0.70 0.13 230)", accentInk: "oklch(0.15 0.03 230)",
    terms: {
      catalogue: { ar: "قطع غيار الطائرات والمخزون", fr: "Pièces aéronautiques & stock" },
      parc: { ar: "الأسطول والمعدات الأرضية", fr: "Flotte & équipements au sol" },
      maintenance: { ar: "الصيانة الفنية", fr: "Maintenance technique" },
    },
    hiddenNavigation: ["police"],
    hiddenModules: ["police", "production"],
  }),
  profile({
    id: "banking", ar: "البنوك والتأمين", fr: "Banque & assurance", icon: "Landmark",
    accent: "oklch(0.76 0.13 150)", accentStrong: "oklch(0.68 0.14 150)", accentInk: "oklch(0.15 0.03 150)",
    terms: {
      catalogue: { ar: "المستهلكات والتجهيزات", fr: "Fournitures & équipements" },
      parc: { ar: "مركبات الإدارة", fr: "Véhicules administratifs" },
    },
    hiddenNavigation: ["police", "maintenance", "controle"],
    hiddenModules: ["police", "production", "mp", "maint", "controle"],
  }),
  profile({
    id: "telecom", ar: "الاتصالات", fr: "Télécommunications", icon: "RadioTower",
    accent: "oklch(0.74 0.17 265)", accentStrong: "oklch(0.66 0.18 265)", accentInk: "oklch(0.99 0 0)",
    terms: {
      catalogue: { ar: "معدات الشبكات والمخزون", fr: "Équipements réseau & stock" },
      maintenance: { ar: "صيانة المواقع والشبكات", fr: "Maintenance sites & réseaux" },
      parc: { ar: "مركبات التدخل", fr: "Véhicules d’intervention" },
    },
    hiddenNavigation: ["police"],
    hiddenModules: ["police", "production", "mp"],
  }),
  profile({
    id: "retail", ar: "التجارة والتوزيع", fr: "Commerce & distribution", icon: "ShoppingCart",
    accent: "oklch(0.78 0.16 55)", accentStrong: "oklch(0.70 0.17 55)", accentInk: "oklch(0.20 0.04 55)",
    terms: {
      catalogue: { ar: "السلع والمخزون التجاري", fr: "Articles & stock commercial" },
      parc: { ar: "أسطول التوصيل", fr: "Flotte de livraison" },
    },
    hiddenNavigation: ["police"],
    hiddenModules: ["police", "production", "mp"],
  }),
  profile({
    id: "logistics", ar: "النقل والخدمات اللوجستية", fr: "Transport & logistique", icon: "Ship",
    accent: "oklch(0.75 0.14 210)", accentStrong: "oklch(0.67 0.15 210)", accentInk: "oklch(0.99 0 0)",
    terms: {
      catalogue: { ar: "قطع الغيار والمستهلكات", fr: "Pièces & consommables" },
      parc: { ar: "الشاحنات والمقطورات", fr: "Camions & remorques" },
      police: { ar: "محطة وزن البضائع", fr: "Pesée des marchandises" },
    },
    hiddenModules: ["production"],
  }),
  profile({
    id: "steel", ar: "الحديد والصلب والمعادن", fr: "Sidérurgie & métaux", icon: "Anvil",
    accent: "oklch(0.74 0.06 250)", accentStrong: "oklch(0.66 0.07 250)", accentInk: "oklch(0.99 0 0)",
    terms: {
      catalogue: { ar: "المعادن وقطع الغيار", fr: "Métaux & pièces" },
      production: { ar: "المصاهر وخطوط الدرفلة", fr: "Fonderies & laminoirs" },
    },
  }),
  profile({
    id: "chemical", ar: "الصناعات الكيميائية", fr: "Industrie chimique", icon: "FlaskConical",
    accent: "oklch(0.78 0.15 130)", accentStrong: "oklch(0.70 0.16 130)", accentInk: "oklch(0.16 0.04 130)",
    terms: {
      catalogue: { ar: "المواد الكيميائية والمخزون", fr: "Produits chimiques & stock" },
      production: { ar: "وحدات الإنتاج الكيميائي", fr: "Unités de production chimique" },
    },
  }),
  profile({
    id: "agriculture", ar: "الفلاحة والإنتاج الزراعي", fr: "Agriculture & élevage", icon: "Tractor",
    accent: "oklch(0.78 0.16 140)", accentStrong: "oklch(0.70 0.17 140)", accentInk: "oklch(0.17 0.04 140)",
    terms: {
      catalogue: { ar: "المدخلات الزراعية والمخزون", fr: "Intrants agricoles & stock" },
      parc: { ar: "الجرارات والآلات الزراعية", fr: "Tracteurs & machines" },
      production: { ar: "وحدات الإنتاج الزراعي", fr: "Unités de production agricole" },
    },
  }),
  profile({
    id: "hospitality", ar: "الفندقة والسياحة", fr: "Hôtellerie & tourisme", icon: "Hotel",
    accent: "oklch(0.78 0.13 340)", accentStrong: "oklch(0.70 0.14 340)", accentInk: "oklch(0.99 0 0)",
    terms: {
      catalogue: { ar: "التجهيزات والمستهلكات", fr: "Équipements & fournitures" },
      resto: { ar: "المطاعم والمؤونة", fr: "Restauration & approvisionnement" },
      parc: { ar: "مركبات الاستقبال", fr: "Véhicules d’accueil" },
    },
    hiddenNavigation: ["police", "controle"],
    hiddenModules: ["police", "production", "mp", "controle"],
  }),
];

export function industryProfile(id: string | null | undefined): IndustryProfile {
  return INDUSTRIES.find(item => item.id === id) || INDUSTRIES[0];
}

export function normalizeIndustryText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase();
}

const INDUSTRY_KEYWORDS: Array<[IndustryId, RegExp]> = [
  ["construction", /BETOBAG|BETON|CONCRET|CIMENT|CEMENT|GRANULAT|CONSTRUCT|\bBTP\b|BATIMENT/],
  ["automotive", /AUTOMOBIL|AUTOMOTIVE|\bCAR\b|VEHICULES? DE TOURISME/],
  ["beverage", /BOISSON|BEVERAGE|BOTTL|SODA|JUS DE|DRINK/],
  ["food", /AGROALIMENT|FOOD|ALIMENTAIRE|DENREES/],
  ["pharma", /PHARMA|MEDICAMENT/],
  ["technology", /TECHNOLOG|SOFTWARE|INFORMATI|DIGITAL|ELECTRONI|SEMICONDUCT/],
  ["energy", /ENERGI|ENERGY|PETROL|HYDROCARB|\bOIL\b|\bGAS\b|\bGAZ\b|POWER/],
  ["aviation", /AVIATION|AIRLINE|AERONAUT|AERIEN/],
  ["banking", /BANQUE|\bBANK\b|ASSURANCE|INSURANCE/],
  ["telecom", /TELECOM/],
  ["retail", /RETAIL|COMMERCE|DISTRIBUTION|SUPERMARCHE/],
  ["logistics", /LOGISTI|TRANSPORT|SHIPPING|FREIGHT/],
  ["steel", /SIDERURG|STEEL|ACIER|METALLURG/],
  ["chemical", /CHIMI|CHEMIC|PLASTI/],
  ["agriculture", /AGRICUL|ELEVAGE|FARMING/],
  ["hospitality", /HOTEL|HOSPITALIT|TOURISM/],
];

/** Enterprise Intelligence — resolves the industry from public identity only. */
export function industryForOrganization(name: string, activity?: string | null): IndustryProfile {
  const haystack = normalizeIndustryText(`${name} ${activity || ""}`);
  for (const [id, pattern] of INDUSTRY_KEYWORDS) {
    if (pattern.test(haystack)) return industryProfile(id);
  }
  return industryProfile("services");
}
