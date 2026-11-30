import { normalizeNativeTarget } from "./modules";
import {
  professionalDomainFor,
  type ProfessionalDomainId,
} from "./professional-domains";

export type SessionAccess = {
  role: "owner" | "admin" | "manager" | "member";
  jobTitle: string | null;
};

export const COMMON_TARGETS = new Set([
  "gateway",
  "civilization",
  "dashboard",
  "settings",
  "connect",
  "studio",
  "trust",
  "manual",
]);

const ALL_ASSIGNED = new Set<ProfessionalDomainId>([
  "fleet", "production", "maintenance", "stock", "accounting",
  "administration", "direction", "commercial", "operations", "restaurant",
]);

const targetRules: Array<{
  test: (target: string) => boolean;
  domains: ProfessionalDomainId[];
}> = [
  { test: target => target.startsWith("resto:"), domains: ["restaurant"] },
  { test: target => target.startsWith("compta:"), domains: ["accounting"] },
  { test: target => target.startsWith("maint:"), domains: ["maintenance"] },
  { test: target => target.startsWith("parc:"), domains: ["fleet"] },
  { test: target => target.startsWith("controle:"), domains: ["fleet", "maintenance"] },
  { test: target => target.startsWith("inventaire:assets"), domains: ["administration", "direction"] },
  { test: target => target.startsWith("inventaire:"), domains: ["stock", "maintenance"] },
  { test: target => target.startsWith("epi:"), domains: ["stock", "administration", "operations", "direction"] },
  { test: target => target.startsWith("bons:"), domains: ["stock", "maintenance", "accounting"] },
  { test: target => target.startsWith("direction:"), domains: ["direction"] },
  { test: target => target === "stock", domains: ["stock", "maintenance"] },
  { test: target => target === "equipment", domains: ["fleet", "maintenance", "operations"] },
  { test: target => target === "production", domains: ["production"] },
  { test: target => target === "people" || target.startsWith("rh:"), domains: ["administration", "direction"] },
  { test: target => target === "users", domains: ["administration", "direction"] },
  { test: target => ["governance", "owners", "cameras", "events", "audit", "reports"].includes(target), domains: ["direction"] },
  { test: target => target.startsWith("gps:"), domains: ["fleet"] },
  { test: target => target.startsWith("geo:"), domains: ["fleet", "operations", "direction"] },
  { test: target => target.startsWith("mp:"), domains: ["stock", "production"] },
  { test: target => target.startsWith("police:"), domains: ["production", "fleet"] },
  { test: target => target.startsWith("world:"), domains: ["administration", "direction"] },
  { test: target => target.startsWith("excel:"), domains: ["stock", "administration", "direction"] },
  { test: target => target === "backup", domains: [] },
  { test: target => target === "workflow", domains: [...ALL_ASSIGNED] },
  { test: target => target === "assistant" || target === "network", domains: [...ALL_ASSIGNED] },
];

export function professionalDomainIdFor(session: SessionAccess): ProfessionalDomainId {
  return professionalDomainFor(session.jobTitle || "").id;
}

/** The owner is the only role with unconditional access to every specialty. */
export function canAccessTarget(session: SessionAccess, rawTarget: string): boolean {
  if (session.role === "owner") return true;
  const target = normalizeNativeTarget(rawTarget);
  if (COMMON_TARGETS.has(target) || target.startsWith("manual:")) return true;
  if (target === "backup") return false;
  // A specialty manager may open the (domain-scoped) user list to lock/unlock
  // accounts of their own specialty only.
  if (target === "users" && session.role === "manager") return true;
  const domain = professionalDomainIdFor(session);
  if (domain === "unassigned") return false;
  return targetRules.some(rule => rule.test(target) && rule.domains.includes(domain));
}

export function moduleRecordTarget(module: string, data: unknown): string {
  const value = (data || {}) as Record<string, unknown>;
  const section = typeof value.section === "string" ? value.section : "dashboard";
  const documentType = typeof value.documentType === "string" ? value.documentType : "all";
  if (module === "resto") return `resto:${section}`;
  if (module === "bons") return `bons:${documentType}`;
  if (module === "controle") return "controle:registry";
  if (module === "epi") return "epi:history";
  if (module === "inventaire_admin") return "inventaire:assets";
  if (module === "inventaire_magasin") return "inventaire:magasin";
  if (module === "inventaire") return "inventaire:count";
  if (module === "maintenance" || module === "maint") return "maint:interventions";
  if (module === "parc") return "parc:registry";
  if (module === "gps") return "gps:positions";
  if (module === "geo") return "geo:sites";
  if (module === "world") return "world:directory";
  if (module === "mp") return "mp:sectors";
  if (module === "rh") return "rh:leaves";
  if (module === "production") return "production";
  if (module === "compta") return "compta:journal";
  if (module === "catalogue_achats") return "stock";
  if (module === "police_pesee" || module === "police_geo" || module === "police") return "police:weighbridge";
  return module;
}

export function canAccessModuleRecord(
  session: SessionAccess,
  module: string,
  data: unknown,
): boolean {
  return canAccessTarget(session, moduleRecordTarget(module, data));
}

/**
 * Coarse server guard. Record-level procedures additionally check the actual
 * module and JSON payload, and list procedures filter their returned rows.
 */
export function canAccessProcedure(session: SessionAccess, path: string): boolean {
  if (session.role === "owner") return true;
  if (["ping", "auth.me", "auth.login", "auth.register", "auth.logout", "identity.discoverCompanies", "identity.identifyProfessional"].includes(path)) return true;
  if (path.startsWith("identity.")) return true;
  if (path.startsWith("connect.")) return canAccessTarget(session, "connect");
  if (path === "people.list") return professionalDomainIdFor(session) !== "unassigned";
  if (path.startsWith("people.")) return canAccessTarget(session, "people");
  if (path.startsWith("workflow.")) return canAccessTarget(session, "workflow");
  if (path.startsWith("stock.")) return canAccessTarget(session, "stock");
  if (path.startsWith("production.")) return canAccessTarget(session, "production");
  if (path.startsWith("governance.")) return canAccessTarget(session, "governance");
  if (path.startsWith("intelligence.")) return canAccessTarget(session, "assistant");
  if (path === "resources.overview") {
    return ["fleet", "maintenance", "operations", "stock"].includes(professionalDomainIdFor(session));
  }
  if (path.startsWith("resources.")) return canAccessTarget(session, "equipment");
  if (path === "auth.users" || path === "auth.setActive") {
    return ["owner", "admin", "manager"].includes(session.role);
  }
  if (path.startsWith("auth.")) return canAccessTarget(session, "users");
  if (path === "workspace.updateOrganization") return canAccessTarget(session, "users");
  if (path === "workspace.backup") return false;
  if (path === "referenceImports.import") return professionalDomainIdFor(session) !== "unassigned";
  if (path.startsWith("workspace.")) return professionalDomainIdFor(session) !== "unassigned";
  return false;
}

