import { and, eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { createRouter } from "../middleware";
import { protectedQuery } from "../access";
import { getDb } from "../queries/connection";
import { requireAdmin, requireAuth, type AuthSession } from "../local-auth";
import { recordEvent } from "../audit";
import { employees, equipmentResources, moduleRecords, stockItems } from "@db/schema";
import { canAccessTarget } from "@contracts/access-control";
import { professionalDomainFor } from "@contracts/professional-domains";
import { getNativeReference } from "../native-references";

type Row = Record<string, unknown>;
type Db = ReturnType<typeof getDb>;

const SOURCES = {
  epi: { file: "epi-decharges-2026.json", count: 98, target: "epi:history" },
  vehicles: { file: "vehicles-affectations-2026.json", count: 37, target: "controle:registry" },
  inventoryAdmin: { file: "inventory-administration-2022.json", count: 101, target: "inventaire:assets" },
  inventoryStore: { file: "inventory-magasin-tabainet-2026.json", count: 283, target: "inventaire:magasin" },
  personnel: { file: "personnel-betobag.json", count: 142, target: "people" },
  personnelRouiba: { file: "personnel-rouiba.json", count: 30, target: "people" },
  purchases: { file: "achats-2026.json", count: 1309, target: "bons:achat" },
  sorties: { file: "sorties-2026.json", count: 1581, target: "bons:sortie" },
} as const;

type ImportKind = keyof typeof SOURCES;
type ImportResult = { imported: number; skipped: number; [key: string]: unknown };
const text = (row: Row, key: string) => String(row[key] ?? "").trim();
const dataOf = (row: Row) => (row.data && typeof row.data === "object" ? row.data : row) as Row;
const sourceKeyOf = (row: Row) => text(dataOf(row), "sourceKey");

function normalizedName(value: unknown) {
  return String(value ?? "")
    .replace(/[Œœ]/g, "OE").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLocaleUpperCase("fr-FR").replace(/[^A-Z0-9]+/g, " ").trim();
}

async function loadRows(kind: ImportKind) {
  const source = SOURCES[kind];
  const rows = z.array(z.record(z.string(), z.unknown())).parse(getNativeReference(source.file));
  if (rows.length !== source.count) {
    throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Le référentiel fourni est incomplet." });
  }
  const keys = rows.map(sourceKeyOf);
  if (keys.some(key => !key) || new Set(keys).size !== rows.length) {
    throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Les clés de provenance doivent être uniques." });
  }
  return rows;
}

async function existingSourceKeys(db: Db, orgId: number, module: string, keys: string[]) {
  const requested = new Set(keys);
  const found = new Set<string>();
  const rows = await db.select({ data: moduleRecords.data }).from(moduleRecords).where(
    and(eq(moduleRecords.orgId, orgId), eq(moduleRecords.module, module)),
  );
  rows.forEach(row => {
    const key = sourceKeyOf((row.data || {}) as Row);
    if (requested.has(key)) found.add(key);
  });
  return found;
}

async function insertRecords(db: Db, values: Array<Record<string, unknown>>) {
  await db.transaction(async tx => {
    for (let offset = 0; offset < values.length; offset += 100) {
      if (values.slice(offset, offset + 100).length) {
        await tx.insert(moduleRecords).values(values.slice(offset, offset + 100) as never);
      }
    }
  });
}

async function importInventory(session: AuthSession, kind: "inventoryAdmin" | "inventoryStore"): Promise<ImportResult> {
  const rows = await loadRows(kind);
  const module = kind === "inventoryAdmin" ? "inventaire_admin" : "inventaire_magasin";
  const db = getDb();
  const existing = await existingSourceKeys(db, session.orgId, module, rows.map(sourceKeyOf));
  const pending = rows.filter(row => !existing.has(sourceKeyOf(row)));
  const values = pending.map(row => ({
    orgId: session.orgId,
    module,
    title: text(row, "designation") || `Référence · ligne ${text(row, "sourceRow")}`,
    reference: text(row, "code") || text(row, "internalReference") || sourceKeyOf(row),
    status: row.needsReview ? "review" : "reference",
    data: row,
    createdBy: session.id,
  }));
  await insertRecords(db, values);
  return { imported: values.length, skipped: rows.length - values.length, stockMovementsCreated: 0 };
}

async function importDocuments(session: AuthSession, kind: "purchases" | "sorties"): Promise<ImportResult> {
  const rows = await loadRows(kind);
  const db = getDb();
  const existing = await existingSourceKeys(db, session.orgId, "bons", rows.map(sourceKeyOf));
  const pending = rows.filter(row => !existing.has(sourceKeyOf(row)));
  const [people, resources, articles] = await Promise.all([
    db.select().from(employees).where(eq(employees.orgId, session.orgId)),
    db.select().from(equipmentResources).where(eq(equipmentResources.orgId, session.orgId)),
    db.select().from(stockItems).where(eq(stockItems.orgId, session.orgId)),
  ]);
  const uniqueMap = <T extends { id: number }>(list: T[], key: (row: T) => string) => {
    const grouped = new Map<string, T[]>();
    list.forEach(row => {
      const value = key(row);
      if (value) grouped.set(value, [...(grouped.get(value) || []), row]);
    });
    return new Map([...grouped].filter(([, matches]) => matches.length === 1).map(([key, matches]) => [key, matches[0].id]));
  };
  const peopleByName = uniqueMap(people, row => normalizedName(row.name));
  const resourcesByCode = uniqueMap(resources, row => normalizedName(row.resourceNo));
  const articlesByCode = uniqueMap(articles, row => normalizedName(row.reference));
  const values = pending.map(row => {
    const data = structuredClone(dataOf(row));
    const resourceCode = normalizedName(data.resourceCode);
    const resourceId = resourceCode ? resourcesByCode.get(resourceCode) ?? null : null;
    data.resourceId = resourceId;
    data.requesterId = peopleByName.get(normalizedName(data.requester)) ?? null;
    data.lines = Array.isArray(data.lines) ? (data.lines as Row[]).map(line => ({
      ...line,
      resourceId,
      stockItemId: articlesByCode.get(normalizedName(line.internalCode || line.reference)) ?? null,
    })) : [];
    return {
      orgId: session.orgId,
      module: "bons",
      title: text(row, "title"),
      reference: text(row, "reference"),
      status: data.needsReview ? "review" : text(row, "status") || "reference",
      data,
      createdBy: session.id,
    };
  });
  await insertRecords(db, values);
  return { imported: values.length, skipped: rows.length - values.length, stockMovementsCreated: 0, accountingEntriesCreated: 0 };
}

async function importEpi(session: AuthSession): Promise<ImportResult> {
  const rows = await loadRows("epi");
  const db = getDb();
  const existing = await existingSourceKeys(db, session.orgId, "epi", rows.map(sourceKeyOf));
  const currentPeople = await db.select().from(employees).where(eq(employees.orgId, session.orgId));
  const byName = new Map<string, typeof currentPeople>();
  currentPeople.forEach(person => {
    const key = normalizedName(person.name);
    if (key) byName.set(key, [...(byName.get(key) || []), person]);
  });
  let createdPeople = 0;
  let updatedPeople = 0;
  const values: Array<Record<string, unknown>> = [];
  for (const row of rows) {
    const alreadyImported = existing.has(sourceKeyOf(row));
    const key = normalizedName(row.employeeNameKey || row.employeeName);
    let matches = byName.get(key) || [];
    let needsReview = Boolean(row.needsReview);
    let reviewReason = text(row, "reviewReason");
    if (!matches.length && key) {
      const domain = professionalDomainFor(text(row, "jobTitle"));
      const [created] = await db.insert(employees).values({
        orgId: session.orgId,
        employeeNo: `EPI26-${text(row, "sourceRow")}`,
        sourceId: `EPI2026:${key}`.slice(0, 80),
        name: text(row, "employeeName"),
        jobTitle: text(row, "jobTitle") || "À confirmer",
        department: domain.fr,
        company: session.organization.name,
        site: "À vérifier",
        verificationStatus: "needs_review",
        source: text(row, "sourceFile"),
        status: "active",
      }).$returningId();
      const [person] = await db.select().from(employees).where(eq(employees.id, created.id)).limit(1);
      matches = person ? [person] : [];
      byName.set(key, matches);
      createdPeople += 1;
    }
    if (matches.length > 1) {
      needsReview = true;
      reviewReason = [reviewReason, "Homonymes exacts : association manuelle requise"].filter(Boolean).join(" · ");
    }
    const person = matches.length === 1 ? matches[0] : null;
    if (person && text(row, "jobTitle") && normalizedName(person.jobTitle) !== normalizedName(row.jobTitle)) {
      const personJob = normalizedName(person.jobTitle);
      const placeholder = !personJob || /A CONFIRMER/.test(personJob);
      if (placeholder) {
        const domain = professionalDomainFor(text(row, "jobTitle"));
        await db.update(employees).set({ jobTitle: text(row, "jobTitle"), department: domain.fr }).where(
          and(eq(employees.id, person.id), eq(employees.orgId, session.orgId)),
        );
        updatedPeople += 1;
      } else {
        needsReview = true;
        reviewReason = [reviewReason, "Fonction source différente de la fiche RH existante"].filter(Boolean).join(" · ");
      }
    }
    if (alreadyImported) continue;
    values.push({
      orgId: session.orgId,
      module: "epi",
      title: `Décharge · ${text(row, "employeeName")} · ${text(row, "distributionDate") || "date à confirmer"}`,
      reference: `EPI-2026-${text(row, "sourceRow")}`,
      status: needsReview ? "review" : "validated",
      data: {
        ...row,
        employeeId: person?.id ?? null,
        issueDate: text(row, "distributionDate"),
        legacyItems: {},
        needsReview,
        reviewReason,
      },
      createdBy: session.id,
    });
  }
  await insertRecords(db, values);
  return { imported: values.length, skipped: rows.length - values.length, createdPeople, updatedPeople, ambiguousPeopleLinked: 0 };
}

async function importPersonnel(session: AuthSession, kind: "personnel" | "personnelRouiba"): Promise<ImportResult> {
  const rows = await loadRows(kind);
  const db = getDb();
  const currentPeople = await db.select().from(employees).where(eq(employees.orgId, session.orgId));
  const byName = new Map<string, typeof currentPeople>();
  currentPeople.forEach(person => {
    const key = normalizedName(person.name);
    if (key) byName.set(key, [...(byName.get(key) || []), person]);
  });
  let created = 0, updated = 0, skipped = 0, conflicts = 0;
  for (const row of rows) {
    const key = normalizedName(row.employeeNameKey || row.employeeName);
    const jobTitle = text(row, "jobTitle");
    const matches = byName.get(key) || [];
    const person = matches.length === 1 ? matches[0] : null;
    if (!person) {
      if (matches.length > 1) { conflicts += 1; continue; }
      const domain = professionalDomainFor(jobTitle);
      const [createdRow] = await db.insert(employees).values({
        orgId: session.orgId,
        employeeNo: `RH-${text(row, "sourceRow")}`,
        sourceId: `BETOBAG-RH:${key}`.slice(0, 80),
        name: text(row, "employeeName"),
        jobTitle: jobTitle || "À confirmer",
        department: domain.fr,
        company: session.organization.name,
        site: text(row, "site") || "À vérifier",
        verificationStatus: "needs_review",
        source: text(row, "sourceFile"),
        status: "active",
      }).$returningId();
      const [fresh] = await db.select().from(employees).where(eq(employees.id, createdRow.id)).limit(1);
      if (fresh) byName.set(key, [fresh]);
      created += 1;
      continue;
    }
    const personJob = normalizedName(person.jobTitle);
    const rowSite = text(row, "site");
    const personSite = normalizedName(person.site);
    const sitePlaceholder = !personSite || /A VERIFIER/.test(personSite);
    if (jobTitle && (!personJob || /A CONFIRMER/.test(personJob))) {
      const domain = professionalDomainFor(jobTitle);
      await db.update(employees).set({
        jobTitle,
        department: domain.fr,
        ...(rowSite && sitePlaceholder ? { site: rowSite } : {}),
      }).where(
        and(eq(employees.id, person.id), eq(employees.orgId, session.orgId)),
      );
      updated += 1;
    } else if (jobTitle && personJob !== normalizedName(jobTitle)) {
      conflicts += 1;
    } else if (rowSite && sitePlaceholder) {
      await db.update(employees).set({ site: rowSite }).where(
        and(eq(employees.id, person.id), eq(employees.orgId, session.orgId)),
      );
      updated += 1;
    } else {
      skipped += 1;
    }
  }
  return { imported: created, updatedPeople: updated, skipped, conflicts };
}

const CONTROL_FIELDS = [
  "oldCode", "vehicle", "registration", "vehicleType", "serialNumber", "insuranceExpiry",
  "lastControl", "controlExpiry", "circulationPermit", "observation", "tradeRegister",
  "condition", "color", "driverOrLocation", "assignedTo", "site", "storageLocation",
] as const;

async function importVehicles(session: AuthSession): Promise<ImportResult> {
  const rows = await loadRows("vehicles");
  const db = getDb();
  const records = await db.select().from(moduleRecords).where(
    and(eq(moduleRecords.orgId, session.orgId), eq(moduleRecords.module, "controle")),
  );
  let imported = 0, updated = 0, skipped = 0, conflicts = 0;
  await db.transaction(async tx => {
    for (const row of rows) {
      const key = sourceKeyOf(row);
      const code = normalizedName(row.newCode);
      const candidates = records.filter(record => normalizedName((record.data as Row)?.newCode) === code);
      const already = candidates.find(record => {
        const data = record.data as Row;
        const sources = Array.isArray(data.affectationSources) ? data.affectationSources : [];
        return sources.includes(key) || sourceKeyOf((record.data || {}) as Row) === key;
      });
      if (already) { skipped += 1; continue; }
      if (candidates.length === 1) {
        const record = candidates[0];
        const current = { ...((record.data || {}) as Row) };
        const messages: string[] = [];
        CONTROL_FIELDS.forEach(field => {
          const before = text(current, field);
          const incoming = text(row, field);
          if (!before && incoming) current[field] = incoming;
          else if (before && incoming && normalizedName(before) !== normalizedName(incoming)) {
            messages.push(`${field}: valeur existante conservée`);
          }
        });
        current.affectationSources = [...(Array.isArray(current.affectationSources) ? current.affectationSources : []), key];
        current.needsReview = Boolean(current.needsReview || row.needsReview || messages.length);
        current.reviewReason = [text(current, "reviewReason"), ...messages].filter(Boolean).join(" · ");
        await tx.update(moduleRecords).set({ data: current }).where(
          and(eq(moduleRecords.id, record.id), eq(moduleRecords.orgId, session.orgId)),
        );
        record.data = current;
        updated += 1;
        conflicts += messages.length ? 1 : 0;
      } else {
        const data = {
          ...row,
          affectationSources: [key],
          needsReview: Boolean(row.needsReview || candidates.length > 1),
          reviewReason: candidates.length > 1 ? "Code dupliqué : fusion manuelle requise" : text(row, "reviewReason"),
        };
        await tx.insert(moduleRecords).values({
          orgId: session.orgId, module: "controle",
          title: `${text(row, "vehicle")} · ${text(row, "registration") || text(row, "newCode")}`,
          reference: text(row, "newCode") || key,
          status: "unknown", data, createdBy: session.id,
        });
        imported += 1;
      }
    }
  });
  return { imported, updated, skipped, conflicts };
}

export const referenceImportsRouter = createRouter({
  import: protectedQuery
    .input(z.object({ kind: z.enum(["epi", "vehicles", "inventoryAdmin", "inventoryStore", "purchases", "sorties", "personnel", "personnelRouiba"]) }))
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      requireAdmin(session);
      if (!canAccessTarget(session, SOURCES[input.kind].target)) {
        throw new TRPCError({ code: "FORBIDDEN", message: "Import refusé pour cette spécialité." });
      }
      let result: ImportResult;
      if (input.kind === "epi") result = await importEpi(session);
      else if (input.kind === "vehicles") result = await importVehicles(session);
      else if (input.kind === "inventoryAdmin" || input.kind === "inventoryStore") result = await importInventory(session, input.kind);
      else if (input.kind === "personnel" || input.kind === "personnelRouiba") result = await importPersonnel(session, input.kind);
      else result = await importDocuments(session, input.kind);
      await recordEvent({
        orgId: session.orgId, userId: session.id, category: "references",
        action: "OPERATIONAL_REFERENCE_IMPORTED", entity: input.kind,
        message: `Import explicite ${input.kind} · ${JSON.stringify(result)}`,
        metadata: { kind: input.kind, ...result },
      });
      return {
        ok: true,
        kind: input.kind,
        ...result,
      } as ImportResult & { ok: boolean; kind: typeof input.kind };
    }),
});
