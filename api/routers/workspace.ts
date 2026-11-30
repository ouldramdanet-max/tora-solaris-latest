import { and, count, desc, eq, isNull, like, lte, or } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { createRouter } from "../middleware";
import { protectedQuery as publicQuery } from "../access";
import { getDb } from "../queries/connection";
import { getNativeReference } from "../native-references";
import {
  dashboardConfigs,
  employees,
  equipmentAssignments,
  equipmentResources,
  events,
  moduleRecords,
  organizations,
  ownerReferences,
  cameraRegistry,
  productionBatches,
  productionPlants,
  stockItems,
  stockMovements,
  users,
  workflows,
} from "@db/schema";
import { requireAdmin, requireAuth } from "../local-auth";
import { recordEvent } from "../audit";
import { PROFESSIONAL_DOMAINS, professionalDomainFor } from "@contracts/professional-domains";
import { professionalDomainIdFor } from "@contracts/access-control";

/** Audit-event categories visible to each professional specialty. */
const EVENT_CATEGORIES_BY_DOMAIN: Record<string, string[]> = {
  restaurant: ["resto", "rh"],
  accounting: ["compta", "bons", "finance"],
  fleet: ["parc", "controle", "gps", "maint", "stock", "bons"],
  maintenance: ["maint", "stock", "bons", "equipment"],
  stock: ["stock", "bons", "inventaire", "references"],
  production: ["production", "mp", "police"],
  administration: ["rh", "people", "users", "inventaire_admin", "references"],
  direction: [],
  commercial: ["commercial", "bons"],
  operations: ["epi", "operations", "equipment"],
  unassigned: [],
};
import {
  canAccessModuleRecord,
  canAccessTarget,
  moduleRecordTarget,
} from "@contracts/access-control";
import type { AuthSession } from "../local-auth";
import {
  attachWorkspaceState,
  readWorkspaceState,
  WORKSPACE_CONFIG_KEY,
} from "../workspaces";

function assertModuleAccess(session: AuthSession, module: string, data: unknown = {}) {
  if (!canAccessModuleRecord(session, module, data)) {
    throw new TRPCError({ code: "FORBIDDEN", message: "Accès refusé pour cette spécialité." });
  }
}

async function requireRecordAccess(session: AuthSession, id: number) {
  const [record] = await getDb().select().from(moduleRecords).where(
    and(eq(moduleRecords.id, id), eq(moduleRecords.orgId, session.orgId)),
  ).limit(1);
  if (!record) throw new TRPCError({ code: "NOT_FOUND", message: "Enregistrement introuvable." });
  assertModuleAccess(session, record.module, record.data);
  return record;
}

async function total(table: any, orgId: number) {
  const rows = await getDb()
    .select({ value: count() })
    .from(table)
    .where(eq(table.orgId, orgId));
  return Number(rows[0]?.value ?? 0);
}

function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function stringField(data: Record<string, unknown>, key: string): string {
  const value = data[key];
  return typeof value === "string" ? value : "";
}

function collectStrings(value: unknown, out: string[], depth = 0): string[] {
  if (depth > 4 || out.length > 80) return out;
  if (typeof value === "string") {
    if (value.trim()) out.push(value);
  } else if (Array.isArray(value)) {
    for (const entry of value.slice(0, 20)) collectStrings(entry, out, depth + 1);
  } else if (value && typeof value === "object") {
    for (const entry of Object.values(value as Record<string, unknown>).slice(0, 20)) {
      collectStrings(entry, out, depth + 1);
    }
  }
  return out;
}

/** Structured JSON fields that intelligent search indexes per native module. */
function collectSearchFields(module: string, data: Record<string, unknown>): string[] {
  const fields: string[] = [];
  if (module === "controle") {
    fields.push(
      stringField(data, "code"),
      stringField(data, "registration"),
      stringField(data, "driverOrLocation"),
      stringField(data, "assignedTo"),
      stringField(data, "site"),
      stringField(data, "storageLocation"),
      stringField(data, "brand"),
      stringField(data, "model"),
    );
  } else if (module === "epi") {
    fields.push(
      stringField(data, "employeeName"),
      stringField(data, "employeeNo"),
      stringField(data, "jobTitle"),
      stringField(data, "site"),
      stringField(data, "notes"),
    );
  } else if (module === "inventaire_admin" || module === "inventaire_magasin") {
    fields.push(
      stringField(data, "designation"),
      stringField(data, "reference"),
      stringField(data, "location"),
      stringField(data, "observation"),
      stringField(data, "category"),
      stringField(data, "manager"),
    );
  } else if (module === "bons") {
    fields.push(
      stringField(data, "requester"),
      stringField(data, "supplier"),
      stringField(data, "supplierName"),
      stringField(data, "resourceCode"),
      stringField(data, "internalRef"),
      stringField(data, "notes"),
      stringField(data, "sourceFile"),
    );
    const maintenance = data.maintenance;
    if (maintenance && typeof maintenance === "object") {
      const m = maintenance as Record<string, unknown>;
      fields.push(stringField(m, "workOrder"), stringField(m, "resourceCode"), stringField(m, "site"));
    }
  } else if (module === "resto") {
    fields.push(
      stringField(data, "employeeName"),
      stringField(data, "jobTitle"),
      stringField(data, "specialty"),
      stringField(data, "notes"),
    );
  } else if (module === "maintenance") {
    fields.push(
      stringField(data, "resourceCode"),
      stringField(data, "resource"),
      stringField(data, "workOrder"),
      stringField(data, "site"),
      stringField(data, "requester"),
    );
  } else if (module === "parc") {
    fields.push(
      stringField(data, "code"),
      stringField(data, "registration"),
      stringField(data, "driver"),
      stringField(data, "driverOrLocation"),
      stringField(data, "assignedTo"),
      stringField(data, "site"),
      stringField(data, "storageLocation"),
      stringField(data, "brand"),
      stringField(data, "model"),
    );
  } else if (module === "police_pesee") {
    fields.push(
      stringField(data, "ticketNo"),
      stringField(data, "rdd"),
      stringField(data, "vehicle"),
      stringField(data, "driver"),
      stringField(data, "supplier"),
      stringField(data, "company"),
      stringField(data, "site"),
      stringField(data, "sector"),
      stringField(data, "country"),
      stringField(data, "region"),
    );
    if (Array.isArray(data.materials)) {
      for (const material of data.materials.slice(0, 10)) {
        if (material && typeof material === "object") {
          const m = material as Record<string, unknown>;
          fields.push(stringField(m, "name"), stringField(m, "reference"), stringField(m, "destination"));
        }
      }
    }
  } else if (module === "police_geo") {
    fields.push(stringField(data, "type"), stringField(data, "value"));
  }
  if (fields.every(field => !field)) collectStrings(data, fields);
  return fields;
}

/** Human label describing what matched, shown in search subtitles. */
function fieldLabelFor(module: string, data: Record<string, unknown>): string {
  if (module === "controle" || module === "parc") {
    return [stringField(data, "driverOrLocation"), stringField(data, "site") || stringField(data, "storageLocation")]
      .filter(Boolean)
      .join(" · ") || "Parc";
  }
  if (module === "epi") return stringField(data, "employeeName") || "EPI";
  if (module === "bons") {
    const maintenance = data.maintenance as Record<string, unknown> | undefined;
    const workOrder = maintenance && typeof maintenance === "object" ? stringField(maintenance, "workOrder") : "";
    return [workOrder, stringField(data, "requester") || stringField(data, "supplier") || stringField(data, "supplierName")]
      .filter(Boolean)
      .join(" · ") || "Document";
  }
  if (module === "resto") return stringField(data, "jobTitle") || "Restaurant";
  if (module === "police_pesee") {
    return [stringField(data, "vehicle"), stringField(data, "driver")].filter(Boolean).join(" · ") || "Poste de police";
  }
  if (module === "maintenance") return stringField(data, "workOrder") || "Maintenance";
  if (module === "inventaire_admin") return "Actifs administratifs";
  if (module === "inventaire_magasin") return "Magasin Tabainet";
  return module;
}

/** Permission-checked related destinations forming the relational web. */
function relatedDestinations(
  module: string,
  data: Record<string, unknown>,
): Array<{ label: string; target: string }> {
  const related: Array<{ label: string; target: string }> = [];
  const push = (label: string, target: string) => related.push({ label, target });
  if (module === "controle" || module === "parc") {
    push("Contrôle technique", "controle:registry");
    push("Maintenance", "maint:interventions");
    push("Parc & équipements", "equipment");
    const driver = stringField(data, "driverOrLocation") || stringField(data, "assignedTo");
    if (driver) push("Affectations & conducteurs", "parc:affectations");
  } else if (module === "epi") {
    push("EPI & décharges", "epi:history");
    const employee = stringField(data, "employeeName");
    if (employee) push("Dossier personnel", "people");
    push("Stock EPI", "stock");
  } else if (module === "bons") {
    const documentType = stringField(data, "documentType") || "all";
    push("Documents & bons", `bons:${documentType}`);
    if (stringField(data, "resourceCode")) push("Ressource liée", "equipment");
    const maintenance = data.maintenance as Record<string, unknown> | undefined;
    if (maintenance && typeof maintenance === "object" && stringField(maintenance, "workOrder")) {
      push("Ordre de travail", "maint:interventions");
    }
    push("Articles & stock", "stock");
  } else if (module === "inventaire_admin") {
    push("Inventaire administratif", "inventaire:assets");
  } else if (module === "inventaire_magasin") {
    push("Magasin Tabainet", "inventaire:magasin");
    push("Stock", "stock");
  } else if (module === "resto") {
    push("Équipe & cuisiniers", "resto:team");
  } else if (module === "maintenance") {
    push("Maintenance", "maint:interventions");
    if (stringField(data, "resourceCode")) push("Ressource liée", "equipment");
    push("Bons de sortie", "bons:sortie");
  } else if (module === "inventaire") {
    push("Inventaire physique", "inventaire:count");
  } else if (module === "police_pesee") {
    push("Poste de police", "police:weighbridge");
    push("Réception des camions", "police:reception");
    push("Production", "production");
    if (stringField(data, "vehicle")) push("Parc & équipements", "equipment");
    push("Stock & matières", "stock");
  }
  return related;
}

type WorkspaceGraphNode = {
  id: string;
  kind: "domain" | "person" | "resource" | "document" | "article";
  label: string;
  subtitle: string;
  icon: string;
  target: string;
  destinations?: Array<{ label: string; target: string }>;
  group: "domains" | "people" | "equipment" | "documents" | "stock";
  status: string;
};
type WorkspaceGraphEdge = {
  id: string;
  from: string;
  to: string;
  kind: "professional_domain" | "active_assignment" | "resource_domain" | "document_module" | "document_requester" | "document_resource" | "document_article";
};

export const workspaceRouter = createRouter({
  summary: publicQuery.query(async ({ ctx }) => {
    const session = await requireAuth(ctx.req);
    const db = getDb();
    const [items, people, openWorkflows, unreadEvents, lowStock, recentEvents] =
      await Promise.all([
        total(stockItems, session.orgId),
        total(employees, session.orgId),
        total(workflows, session.orgId),
        total(events, session.orgId),
        db
          .select()
          .from(stockItems)
          .where(
            and(
              eq(stockItems.orgId, session.orgId),
              eq(stockItems.stockTracked, true),
              lte(stockItems.quantity, stockItems.minStock)
            )
          )
          .limit(8),
        db
          .select({ event: events, actor: users.name })
          .from(events)
          .leftJoin(users, eq(users.id, events.userId))
          .where(eq(events.orgId, session.orgId))
          .orderBy(desc(events.createdAt))
          .limit(8),
      ]);
    const myDomain = professionalDomainIdFor(session);
    const visibleLowStock =
      session.role === "owner" || ["stock", "maintenance"].includes(myDomain) ? lowStock : [];
    const eventCategories = EVENT_CATEGORIES_BY_DOMAIN[myDomain] || [];
    const visibleEvents =
      session.role === "owner" || myDomain === "direction"
        ? recentEvents
        : recentEvents.filter(row => eventCategories.includes(row.event.category));
    return {
      organization: session.organization,
      user: session,
      stats: {
        items,
        people,
        workflows: openWorkflows,
        events: unreadEvents,
        lowStock: visibleLowStock.length,
      },
      lowStock: visibleLowStock,
      recentEvents: visibleEvents.map(row => ({
        ...row.event,
        actor: row.actor,
      })),
      generatedAt: new Date(),
    };
  }),

  events: publicQuery
    .input(z.object({ limit: z.number().int().min(1).max(100).default(50) }))
    .query(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      const rows = await getDb()
        .select({ event: events, actor: users.name })
        .from(events)
        .leftJoin(users, eq(users.id, events.userId))
        .where(eq(events.orgId, session.orgId))
        .orderBy(desc(events.createdAt))
        .limit(input.limit);
      return rows.map(row => ({ ...row.event, actor: row.actor }));
    }),

  getDashboard: publicQuery.query(async ({ ctx }) => {
    const session = await requireAuth(ctx.req);
    const rows = await getDb()
      .select()
      .from(dashboardConfigs)
      .where(eq(dashboardConfigs.userId, session.id))
      .limit(1);
    const config = rows[0]?.config as Record<string, unknown> | undefined;
    if (!config) return null;
    // Memberships are server-side state, never part of the tile configuration.
    const { [WORKSPACE_CONFIG_KEY]: _reserved, ...dashboard } = config;
    return dashboard;
  }),

  saveDashboard: publicQuery
    .input(
      z.object({
        order: z.array(z.string().max(100)).max(100),
        hidden: z.array(z.string().max(100)).max(100),
        custom: z
          .array(
            z.object({
              id: z.string(),
              title: z.string().min(1).max(140),
              description: z.string().max(300),
              icon: z.string().max(60),
              tone: z.enum([
                "cyan",
                "blue",
                "mint",
                "amber",
                "rose",
                "magenta",
              ]),
              target: z.string().max(100),
              kind: z.literal("native"),
            })
          )
          .max(40),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      const state = await readWorkspaceState(session.id);
      const config = attachWorkspaceState(input, state);
      await getDb()
        .insert(dashboardConfigs)
        .values({ userId: session.id, config })
        .onDuplicateKeyUpdate({
          set: { config, updatedAt: new Date() },
        });
      return { ok: true, savedAt: new Date() };
    }),

  search: publicQuery
    .input(z.object({ query: z.string().trim().min(1).max(100) }))
    .query(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      const rawQuery = input.query;
      const needle = normalizeSearchText(rawQuery);
      const q = `%${rawQuery.replaceAll("%", "\\%").replaceAll("_", "\\_")}%`;
      const db = getDb();
      const [items, people, tasks, resources, records] = await Promise.all([
        db
          .select()
          .from(stockItems)
          .where(
            and(
              eq(stockItems.orgId, session.orgId),
              or(
                like(stockItems.designation, q),
                like(stockItems.reference, q),
                like(stockItems.barcode, q),
                like(stockItems.category, q),
                like(stockItems.subcategory, q)
              )
            )
          )
          .limit(10),
        db
          .select()
          .from(employees)
          .where(
            and(
              eq(employees.orgId, session.orgId),
              or(
                like(employees.name, q),
                like(employees.jobTitle, q),
                like(employees.employeeNo, q),
                like(employees.site, q),
                like(employees.company, q)
              )
            )
          )
          .limit(10),
        db
          .select()
          .from(workflows)
          .where(
            and(eq(workflows.orgId, session.orgId), like(workflows.title, q))
          )
          .limit(8),
        db
          .select()
          .from(equipmentResources)
          .where(
            and(
              eq(equipmentResources.orgId, session.orgId),
              or(
                like(equipmentResources.name, q),
                like(equipmentResources.resourceNo, q),
                like(equipmentResources.site, q)
              )
            )
          )
          .limit(8),
        db
          .select()
          .from(moduleRecords)
          .where(eq(moduleRecords.orgId, session.orgId))
          .orderBy(desc(moduleRecords.createdAt))
          .limit(4000),
      ]);

      const destination = (
        label: string,
        target: string,
      ): { label: string; target: string } | null =>
        canAccessTarget(session, target) ? { label, target } : null;

      const destinations = (
        entries: Array<{ label: string; target: string } | null>,
      ) => {
        const seen = new Set<string>();
        const list: Array<{ label: string; target: string }> = [];
        for (const entry of entries) {
          if (!entry || seen.has(entry.target)) continue;
          seen.add(entry.target);
          list.push(entry);
        }
        return list;
      };

      type SearchResult = {
        id: string;
        type: string;
        title: string;
        subtitle: string;
        target: string;
        destinations?: Array<{ label: string; target: string }>;
        kind: "native";
      };
      const results: Array<{ score: number; value: SearchResult }> = [];
      const pushResult = (score: number, value: SearchResult) => {
        results.push({ score, value });
      };
      /** Prefix matches (codes, plates, names that START WITH the query) rank first. */
      const prefixScore = (...values: Array<string | null | undefined>) => {
        let score = 0;
        for (const value of values) {
          if (!value) continue;
          const normalized = normalizeSearchText(value);
          if (normalized.startsWith(needle)) score = Math.max(score, 3);
          else if (normalized.split(" ").some(part => part.startsWith(needle))) score = Math.max(score, 2);
          else if (normalized.includes(needle)) score = Math.max(score, 1);
        }
        return score;
      };

      for (const item of items) {
        const score = prefixScore(item.reference, item.barcode, item.designation);
        if (!score) continue;
        pushResult(score, {
          id: `stock-${item.id}`,
          type: "stock",
          title: item.designation,
          subtitle: `${item.reference} · ${item.quantity} ${item.unit} · ${item.site}`,
          target: "stock",
          destinations: destinations([
            destination("Stock", "stock"),
            destination("Références d'achats", "stock"),
            destination("Bons de sortie", "bons:sortie"),
            destination("Bons d'achat", "bons:achat"),
          ]),
          kind: "native",
        });
      }

      for (const person of people) {
        const domain = professionalDomainFor(person.jobTitle, person.department);
        const score = prefixScore(person.name, person.employeeNo);
        if (!score) continue;
        pushResult(score, {
          id: `person-${person.id}`,
          type: "person",
          title: person.name,
          subtitle: `${person.jobTitle || domain.fr} · ${person.site || person.company || "—"}`,
          target: canAccessTarget(session, domain.target)
            ? domain.target
            : canAccessTarget(session, "people")
              ? "people"
              : domain.target,
          destinations: destinations([
            destination(domain.fr, domain.target),
            destination("Équipe & cuisiniers", "resto:team"),
            destination("Personnel", "people"),
            destination("EPI & décharges", "epi:history"),
            destination("Utilisateurs & rôles", "users"),
          ]),
          kind: "native",
        });
      }

      for (const task of tasks) {
        const score = prefixScore(task.title);
        if (!score) continue;
        pushResult(score, {
          id: `workflow-${task.id}`,
          type: "workflow",
          title: task.title,
          subtitle: `${task.module} · ${task.status}`,
          target: "workflow",
          destinations: destinations([destination("Workflows", "workflow")]),
          kind: "native",
        });
      }

      for (const resource of resources) {
        const score = prefixScore(resource.resourceNo, resource.name);
        if (!score) continue;
        pushResult(score, {
          id: `resource-${resource.id}`,
          type: "resource",
          title: `${resource.resourceNo} · ${resource.name}`,
          subtitle: `${resource.kind} · ${resource.site}`,
          target: "equipment",
          destinations: destinations([
            destination("Parc & équipements", "equipment"),
            destination("Contrôle technique", "controle:registry"),
            destination("Maintenance", "maint:interventions"),
          ]),
          kind: "native",
        });
      }

      for (const record of records) {
        const data = (record.data || {}) as Record<string, unknown>;
        const fields = collectSearchFields(record.module, data);
        const haystackValues = [record.title, record.reference, ...fields]
          .filter((value): value is string => typeof value === "string" && value.length > 0)
          .map(normalizeSearchText);
        const score = Math.max(
          prefixScore(record.title, record.reference),
          ...haystackValues.map(value =>
            value.startsWith(needle) ? 2 : value.includes(needle) ? 1 : 0,
          ),
        );
        if (!score) continue;
        if (!canAccessModuleRecord(session, record.module, data)) continue;
        const target = moduleRecordTarget(record.module, data);
        const matchedField = fieldLabelFor(record.module, data);
        const related = relatedDestinations(record.module, data);
        pushResult(score, {
          id: `record-${record.id}`,
          type: "record",
          title: record.title,
          subtitle: `${record.reference || record.module} · ${matchedField} · ${record.status}`,
          target,
          destinations: destinations(related.map(entry => destination(entry.label, entry.target))),
          kind: "native",
        });
        if (results.length >= 60) break;
      }

      results.sort((a, b) => b.score - a.score);
      return results.slice(0, 40).map(entry => entry.value);
    }),

  graph: publicQuery.query(async ({ ctx }) => {
    const session = await requireAuth(ctx.req);
    const db = getDb();
    const [people, resources, assignments, documents, articles] = await Promise.all([
      db.select().from(employees).where(eq(employees.orgId, session.orgId)).orderBy(employees.name).limit(1000),
      db.select().from(equipmentResources).where(eq(equipmentResources.orgId, session.orgId)).orderBy(equipmentResources.name).limit(1000),
      db.select().from(equipmentAssignments).where(and(eq(equipmentAssignments.orgId, session.orgId), isNull(equipmentAssignments.endedAt))).limit(1000),
      db.select().from(moduleRecords).where(and(eq(moduleRecords.orgId, session.orgId), eq(moduleRecords.module, "bons"))).orderBy(desc(moduleRecords.createdAt)).limit(1000),
      db.select({ id: stockItems.id, reference: stockItems.reference, designation: stockItems.designation, stockTracked: stockItems.stockTracked }).from(stockItems).where(eq(stockItems.orgId, session.orgId)).limit(10000),
    ]);
    const nodes: WorkspaceGraphNode[] = Object.values(PROFESSIONAL_DOMAINS).map(domain => ({
      id: `domain:${domain.id}`,
      kind: "domain",
      label: domain.fr,
      subtitle: "Domaine professionnel",
      icon: domain.icon,
      target: domain.target,
      group: "domains",
      status: "active",
    }));
    const edges: WorkspaceGraphEdge[] = [];
    const edgeKeys = new Set<string>();
    const addEdge = (from: string, to: string, kind: WorkspaceGraphEdge["kind"]) => {
      const key = `${from}|${to}|${kind}`;
      if (edgeKeys.has(key)) return;
      edgeKeys.add(key);
      edges.push({ id: `edge:${edges.length + 1}`, from, to, kind });
    };
    const peopleById = new Map(people.map(person => [person.id, person]));
    const resourcesById = new Map(resources.map(resource => [resource.id, resource]));
    const articlesById = new Map(articles.map(article => [article.id, article]));
    for (const person of people) {
      const domain = professionalDomainFor(person.jobTitle, person.department);
      nodes.push({
        id: `person:${person.id}`,
        kind: "person",
        label: person.name,
        subtitle: `${person.jobTitle} · ${person.employeeNo}`,
        icon: domain.icon,
        target: canAccessTarget(session, "people") ? "people" : domain.target,
        group: "people",
        status: person.status,
      });
      addEdge(`person:${person.id}`, `domain:${domain.id}`, "professional_domain");
    }
    for (const resource of resources) {
      nodes.push({
        id: `resource:${resource.id}`,
        kind: "resource",
        label: `${resource.resourceNo} · ${resource.name}`,
        subtitle: `${resource.kind} · ${resource.site}`,
        icon: resource.kind === "site" ? "MapPinned" : "Truck",
        target: "equipment",
        group: "equipment",
        status: resource.active ? "active" : "inactive",
      });
      addEdge(`resource:${resource.id}`, resource.kind === "site" ? "domain:operations" : "domain:fleet", "resource_domain");
    }
    for (const assignment of assignments) {
      if (peopleById.has(assignment.employeeId) && resourcesById.has(assignment.resourceId)) {
        addEdge(`person:${assignment.employeeId}`, `resource:${assignment.resourceId}`, "active_assignment");
      }
    }
    const linkedArticleIds = new Set<number>();
    const allowedDocumentSections = new Set(["demande", "achat", "commande", "reception", "sortie", "transfert", "livraison", "custom"]);
    for (const document of documents) {
      const data = (document.data && typeof document.data === "object" ? document.data : {}) as Record<string, unknown>;
      if (!canAccessModuleRecord(session, "bons", data)) continue;
      const documentType = typeof data.documentType === "string" && allowedDocumentSections.has(data.documentType) ? data.documentType : "all";
      const documentNodeId = `document:${document.id}`;
      nodes.push({
        id: documentNodeId,
        kind: "document",
        label: document.reference || document.title,
        subtitle: `${document.title} · ${document.status}`,
        icon: "FileText",
        target: `bons:${documentType}`,
        group: "documents",
        status: document.status,
      });
      addEdge(documentNodeId, "domain:stock", "document_module");
      const requesterId = Number(data.requesterId);
      if (Number.isInteger(requesterId) && peopleById.has(requesterId)) {
        addEdge(documentNodeId, `person:${requesterId}`, "document_requester");
      }
      const lines = Array.isArray(data.lines) ? data.lines : [];
      for (const rawLine of lines) {
        if (!rawLine || typeof rawLine !== "object") continue;
        const line = rawLine as Record<string, unknown>;
        const resourceId = Number(line.resourceId);
        if (Number.isInteger(resourceId) && resourcesById.has(resourceId)) {
          addEdge(documentNodeId, `resource:${resourceId}`, "document_resource");
        }
        const stockItemId = Number(line.stockItemId);
        if (Number.isInteger(stockItemId) && articlesById.has(stockItemId)) {
          linkedArticleIds.add(stockItemId);
          addEdge(documentNodeId, `article:${stockItemId}`, "document_article");
        }
      }
    }
    for (const articleId of linkedArticleIds) {
      const article = articlesById.get(articleId);
      if (!article) continue;
      nodes.push({
        id: `article:${article.id}`,
        kind: "article",
        label: article.designation,
        subtitle: `${article.reference} · ${article.stockTracked ? "Stock inventorié" : "Stock à confirmer"}`,
        icon: "PackageSearch",
        target: "stock",
        group: "stock",
        status: article.stockTracked ? "tracked" : "needs_review",
      });
    }
    // Permission filter: keep only nodes reachable in the user's specialty web.
    const visibleNodes = nodes.filter(node => canAccessTarget(session, node.target));
    const visibleIds = new Set(visibleNodes.map(node => node.id));
    const visibleEdges = edges.filter(
      edge => visibleIds.has(edge.from) && visibleIds.has(edge.to)
    );
    return {
      nodes: visibleNodes,
      edges: visibleEdges,
      totals: {
        people: visibleNodes.filter(node => node.kind === "person").length,
        resources: visibleNodes.filter(node => node.kind === "resource").length,
        assignments: visibleEdges.filter(edge => edge.kind === "active_assignment").length,
        documents: visibleNodes.filter(node => node.kind === "document").length,
        linkedArticles: linkedArticleIds.size,
      },
      generatedAt: new Date(),
    };
  }),

  records: publicQuery
    .input(z.object({ module: z.string().min(1).max(80) }))
    .query(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      assertModuleAccess(session, input.module);
      return getDb()
        .select()
        .from(moduleRecords)
        .where(
          and(
            eq(moduleRecords.orgId, session.orgId),
            eq(moduleRecords.module, input.module)
          )
        )
        .orderBy(desc(moduleRecords.createdAt))
        .limit(5000);
    }),

  importProvidedReference: publicQuery
    .input(z.object({ kind: z.enum(["articles", "controls"]) }))
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      requireAdmin(session);
      const db = getDb();
      const module = input.kind === "articles" ? "catalogue_achats" : "controle";
      assertModuleAccess(session, module);
      const existing = await db
        .select({ id: moduleRecords.id })
        .from(moduleRecords)
        .where(and(eq(moduleRecords.orgId, session.orgId), eq(moduleRecords.module, module)))
        .limit(1);
      if (existing.length) {
        throw new TRPCError({
          code: "CONFLICT",
          message: input.kind === "articles"
            ? "Le journal des achats reclassés est déjà importé dans cette organisation."
            : "Le registre de contrôle contient déjà des données. L’import groupé est bloqué pour éviter les doublons.",
        });
      }

      const filename = input.kind === "articles" ? "articles-reclasses.json" : "controle-technique.json";
      const rows = z.array(z.record(z.string(), z.unknown())).parse(getNativeReference(filename));
      const expectedCount = input.kind === "articles" ? 2660 : 66;
      if (rows.length !== expectedCount) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Le référentiel fourni est incomplet." });
      }

      const values = rows.map((data, index) => {
        if (input.kind === "articles") {
          const sourceRow = Number(data.sourceRow || index + 2);
          return {
            orgId: session.orgId,
            module,
            title: String(data.designation || `Article ${sourceRow}`),
            reference: `AR-${String(sourceRow - 1).padStart(4, "0")}`,
            status: "validated",
            data,
            createdBy: session.id,
          };
        }
        const expiry = String(data.controlExpiry || "");
        const days = expiry ? Math.ceil((new Date(`${expiry}T23:59:59`).getTime() - Date.now()) / 86400000) : null;
        const status = days === null ? "unknown" : days < 0 ? "expired" : days <= 30 ? "warning" : "valid";
        return {
          orgId: session.orgId,
          module,
          title: `${String(data.vehicle || "À confirmer")} · ${String(data.registration || data.newCode || data.oldCode || "À confirmer")}`,
          reference: String(data.newCode || data.oldCode || `CT-${String(data.sourceNumber || index + 1)}`),
          status,
          data,
          createdBy: session.id,
        };
      });

      await db.transaction(async tx => {
        for (let offset = 0; offset < values.length; offset += 100) {
          await tx.insert(moduleRecords).values(values.slice(offset, offset + 100));
        }
      });
      await recordEvent({
        orgId: session.orgId,
        userId: session.id,
        category: "references",
        action: "PROVIDED_REFERENCE_IMPORTED",
        entity: module,
        message: `${values.length} enregistrements natifs importés depuis le référentiel fourni.`,
        metadata: { kind: input.kind, count: values.length },
      });
      return { ok: true, count: values.length, module };
    }),

  createRecord: publicQuery
    .input(
      z.object({
        module: z.string().min(1).max(80),
        title: z.string().trim().min(2).max(240),
        reference: z.string().trim().max(100).optional(),
        status: z.string().max(60).default("pending"),
        data: z.record(z.string(), z.unknown()).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      assertModuleAccess(session, input.module, input.data);
      const [created] = await getDb()
        .insert(moduleRecords)
        .values({ ...input, orgId: session.orgId, createdBy: session.id })
        .$returningId();
      await recordEvent({
        orgId: session.orgId,
        userId: session.id,
        category: input.module,
        action: "RECORD_CREATED",
        entity: input.module,
        entityId: created.id,
        message: `${input.title} · ${input.reference || "sans référence"}`,
      });
      return { id: created.id };
    }),

  updateRecord: publicQuery
    .input(
      z.object({
        id: z.number().int().positive(),
        title: z.string().trim().min(2).max(240),
        reference: z.string().trim().max(100).optional(),
        status: z.string().max(60).default("pending"),
        data: z.record(z.string(), z.unknown()).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      const { id, ...values } = input;
      const record = await requireRecordAccess(session, id);
      assertModuleAccess(session, record.module, input.data ?? record.data);
      await getDb()
        .update(moduleRecords)
        .set(values)
        .where(
          and(
            eq(moduleRecords.id, id),
            eq(moduleRecords.orgId, session.orgId)
          )
        );
      await recordEvent({
        orgId: session.orgId,
        userId: session.id,
        category: "records",
        action: "RECORD_UPDATED",
        entity: "record",
        entityId: id,
        message: `${input.title} · ${input.reference || `#${id}`} · ${input.status}`,
      });
      return { ok: true };
    }),

  updateRecordStatus: publicQuery
    .input(
      z.object({
        id: z.number().int().positive(),
        status: z.string().min(1).max(60),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      await requireRecordAccess(session, input.id);
      await getDb()
        .update(moduleRecords)
        .set({ status: input.status })
        .where(
          and(
            eq(moduleRecords.id, input.id),
            eq(moduleRecords.orgId, session.orgId)
          )
        );
      await recordEvent({
        orgId: session.orgId,
        userId: session.id,
        category: "workflow",
        action: "STATUS_UPDATED",
        entity: "record",
        entityId: input.id,
        message: `Enregistrement #${input.id} → ${input.status}`,
      });
      return { ok: true };
    }),

  deleteRecord: publicQuery
    .input(z.object({ id: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      await requireRecordAccess(session, input.id);
      await getDb()
        .delete(moduleRecords)
        .where(
          and(
            eq(moduleRecords.id, input.id),
            eq(moduleRecords.orgId, session.orgId)
          )
        );
      await recordEvent({
        orgId: session.orgId,
        userId: session.id,
        category: "system",
        action: "RECORD_DELETED",
        entity: "record",
        entityId: input.id,
        message: `Enregistrement #${input.id} supprimé.`,
      });
      return { ok: true };
    }),

  updateOrganization: publicQuery
    .input(
      z.object({
        name: z.string().trim().min(2).max(160),
        activity: z.string().trim().max(160).optional(),
        country: z.string().trim().min(2).max(80),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      requireAdmin(session);
      await getDb()
        .update(organizations)
        .set(input)
        .where(eq(organizations.id, session.orgId));
      await recordEvent({
        orgId: session.orgId,
        userId: session.id,
        category: "system",
        action: "ORGANIZATION_UPDATED",
        entity: "organization",
        entityId: session.orgId,
        message: "Paramètres de l’organisation mis à jour.",
      });
      return { ok: true };
    }),

  backup: publicQuery.query(async ({ ctx }) => {
    const session = await requireAuth(ctx.req);
    const db = getDb();
    const [
      items,
      movements,
      people,
      tasks,
      records,
      plants,
      batches,
      resources,
      assignments,
      owners,
      cameras,
      audit,
    ] = await Promise.all([
      db.select().from(stockItems).where(eq(stockItems.orgId, session.orgId)),
      db
        .select()
        .from(stockMovements)
        .where(eq(stockMovements.orgId, session.orgId)),
      db.select().from(employees).where(eq(employees.orgId, session.orgId)),
      db.select().from(workflows).where(eq(workflows.orgId, session.orgId)),
      db
        .select()
        .from(moduleRecords)
        .where(eq(moduleRecords.orgId, session.orgId)),
      db
        .select()
        .from(productionPlants)
        .where(eq(productionPlants.orgId, session.orgId)),
      db
        .select()
        .from(productionBatches)
        .where(eq(productionBatches.orgId, session.orgId)),
      db
        .select()
        .from(equipmentResources)
        .where(eq(equipmentResources.orgId, session.orgId)),
      db
        .select()
        .from(equipmentAssignments)
        .where(eq(equipmentAssignments.orgId, session.orgId)),
      db
        .select()
        .from(ownerReferences)
        .where(eq(ownerReferences.orgId, session.orgId)),
      db
        .select()
        .from(cameraRegistry)
        .where(eq(cameraRegistry.orgId, session.orgId)),
      db
        .select()
        .from(events)
        .where(eq(events.orgId, session.orgId))
        .orderBy(desc(events.createdAt))
        .limit(500),
    ]);
    return {
      schema: "TORA_NEXUS_BACKUP",
      version: 2,
      exportedAt: new Date(),
      organization: session.organization,
      data: {
        items,
        movements,
        people,
        tasks,
        records,
        plants,
        batches,
        resources,
        assignments,
        owners,
        cameras,
        audit,
      },
    };
  }),
});
