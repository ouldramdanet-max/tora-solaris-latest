export type ProfessionalDomainId =
  | "fleet"
  | "production"
  | "maintenance"
  | "stock"
  | "accounting"
  | "administration"
  | "direction"
  | "commercial"
  | "operations"
  | "restaurant"
  | "unassigned";

export type ProfessionalDomain = {
  id: ProfessionalDomainId;
  ar: string;
  fr: string;
  icon: string;
  target: string;
};

export const PROFESSIONAL_DOMAINS: Record<ProfessionalDomainId, ProfessionalDomain> = {
  fleet: { id: "fleet", ar: "الأسطول والمعدات", fr: "Parc & équipements", icon: "Truck", target: "equipment" },
  production: { id: "production", ar: "الإنتاج والمحطات", fr: "Production & centrales", icon: "Factory", target: "production" },
  maintenance: { id: "maintenance", ar: "الصيانة والورشة", fr: "Maintenance & atelier", icon: "Wrench", target: "maint:interventions" },
  stock: { id: "stock", ar: "المخزن والمشتريات", fr: "Magasin & achats", icon: "PackageSearch", target: "stock" },
  accounting: { id: "accounting", ar: "المحاسبة والمالية", fr: "Comptabilité & finance", icon: "Calculator", target: "compta:journal" },
  administration: { id: "administration", ar: "الإدارة والموارد البشرية", fr: "Administration & RH", icon: "Users", target: "people" },
  direction: { id: "direction", ar: "الإدارة والتنسيق", fr: "Direction & coordination", icon: "BriefcaseBusiness", target: "direction:dashboard" },
  commercial: { id: "commercial", ar: "التجارة والوساطة", fr: "Commercial & démarche", icon: "Handshake", target: "compta:thirdparties" },
  operations: { id: "operations", ar: "العمليات الميدانية", fr: "Opérations terrain", icon: "HardHat", target: "equipment" },
  restaurant: { id: "restaurant", ar: "المطعم والطبخ", fr: "Restaurant & cuisine", icon: "UtensilsCrossed", target: "resto:team" },
  unassigned: { id: "unassigned", ar: "المجال يحتاج مراجعة", fr: "Domaine à confirmer", icon: "ShieldQuestion", target: "people" },
};

function normalized(value: string) {
  return value
    .replace(/Œ/g, "OE")
    .replace(/œ/g, "oe")
    .replace(/Æ/g, "AE")
    .replace(/æ/g, "ae")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleUpperCase("fr-FR")
    .replace(/[^A-Z0-9]+/g, " ")
    .trim();
}

/** Deterministic professional routing; unknown jobs remain explicitly unassigned. */
export function professionalDomainFor(jobTitle: string, department = ""): ProfessionalDomain {
  const text = normalized(`${jobTitle} ${department}`);
  if (!text || /A CONFIRMER|FONCTION A DEFINIR|NON RENSEIGNE/.test(text)) return PROFESSIONAL_DOMAINS.unassigned;
  if (/CUISINIER|CUISINE|CHEF CUISINIER/.test(text)) return PROFESSIONAL_DOMAINS.restaurant;
  if (/RESPONSABLE COMPTE|RESPONSSABLE CONTABLE|COMPTABLE|COMTABLE|CONTABLE|FINANCIER|FINANCE|COMPTABILITE|COMTABILITE|TRESORIER|CAISSIER|CAJERO/.test(text)) return PROFESSIONAL_DOMAINS.accounting;
  if (/MAGASINIER|MAGASIN|APPROVISIONNEMENT|ACHAT|CONTROLEUR.*STOCK|CONTROLE.*STOCK/.test(text)) return PROFESSIONAL_DOMAINS.stock;
  if (/MECANICIEN|MECANIQUE|ELECTRICIEN|SOUDEUR|SOUDDEUR|SOUDURE|CARROSSIER|TOLIER|LAVEUR GRAISSEUR|GRAISSEUR|MAINTENANCE/.test(text)) return PROFESSIONAL_DOMAINS.maintenance;
  if (/OPERATEUR CENTRALE|CENTRALE|PRODUCTION|PRODICTION|BETONNIERE/.test(text)) return PROFESSIONAL_DOMAINS.production;
  if (/AGENT POLYVALENT|AGENT DE PESAGE|PESAGE|POSTE POLICE|AGENT DE RECEPTION|RECEPTEUR|RECEPTIONNAIRE/.test(text)) return PROFESSIONAL_DOMAINS.production;
  if (/CHAUFFEUR|CONDUCTEUR|OPERA?TTEU?R.*POMPE|POMPE|CHARGEUR|ENGIN/.test(text)) return PROFESSIONAL_DOMAINS.fleet;
  if (/DEMARCHEUR|COMMERCIAL|VENTE/.test(text)) return PROFESSIONAL_DOMAINS.commercial;
  if (/DIRECTEUR|DERECTEUR|DIRECTION|COORDINATEUR|CORDINATEUR|COORDINATION|RESPONSABLE|RESPONSSABLE/.test(text)) return PROFESSIONAL_DOMAINS.direction;
  if (/CADRE ADMINISTRATIF|ADMINISTRATIF|RESSOURCES HUMAINES|RH|SECRETAIRE/.test(text)) return PROFESSIONAL_DOMAINS.administration;
  if (/MANOEUVRE|MANOEVEUVRE|AGENT|OUVRIER|MENAGE/.test(text)) return PROFESSIONAL_DOMAINS.operations;
  return PROFESSIONAL_DOMAINS.unassigned;
}
