import { Hono } from "hono";
import { and, asc, desc, eq, gt, gte, inArray, like, lte } from "drizzle-orm";
import type { Context } from "hono";
import { z } from "zod";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { getDb } from "../queries/connection";
import { createSession, destroySession, getSession, hashPassword, verifyPassword, type AuthSession } from "../local-auth";
import { recordEvent } from "../audit";
import { callSignals, channels, employees, events, messages, moduleRecords, ownerReferences, productionBatches, productionPlants, users } from "@db/schema";

/** V366 compatibility backed by the authenticated TORA organization. */
export const v366Routes = new Hono();

v366Routes.get("/health", c => c.json({
  status: "ok",
  service: "TORA NEXUS",
  v366Runtime: true,
  v366LocalDataSynchronized: false,
}));

// The submitted LAB has no modules or publication. Compatibility CRUD below is
// stored in the authenticated organization's MySQL space, not presented as a
// migration of empty LAB tables.

const dateInput = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const quantity = z.coerce.number().finite().min(0).max(100000000);
const batchInput = z.object({
  central_id: z.coerce.number().int().positive(),
  production_date: dateInput,
  formula_code: z.string().trim().min(1).max(60),
  volume_m3: z.coerce.number().finite().positive().max(10000),
  cement_kg: quantity.default(0),
  sand_kg: quantity.default(0),
  gravel_kg: quantity.default(0),
  water_l: quantity.default(0),
  additives_l: quantity.default(0),
  client_name: z.string().trim().max(120).optional().default(""),
  order_ref: z.string().trim().max(120).optional().default(""),
  operator_name: z.string().trim().max(120).optional().default(""),
  delivery_ref: z.string().trim().max(120).optional().default(""),
  note: z.string().trim().max(2000).optional().default(""),
});

v366Routes.get("/lab/production/centrales", async c => {
  const session = await getSession(c.req.raw);
  if (!session) return c.json({ error: "Session TORA requise." }, 401);
  const rows = await getDb().select().from(productionPlants)
    .where(eq(productionPlants.orgId, session.orgId))
    .orderBy(productionPlants.site, productionPlants.label);
  return c.json({ centrales: rows.map(row => ({
    id: String(row.id),
    site_key: row.site,
    label: row.label,
    brand: row.brand,
    active: row.active,
  })) });
});

v366Routes.get("/lab/production/batches", async c => {
  const session = await getSession(c.req.raw);
  if (!session) return c.json({ error: "Session TORA requise." }, 401);
  const parsed = z.object({ from: dateInput.optional(), to: dateInput.optional() }).safeParse(c.req.query());
  if (!parsed.success) return c.json({ error: "Période de production invalide." }, 400);
  const filters = [eq(productionBatches.orgId, session.orgId)];
  if (parsed.data.from) filters.push(gte(productionBatches.productionDate, parsed.data.from));
  if (parsed.data.to) filters.push(lte(productionBatches.productionDate, parsed.data.to));
  const rows = await getDb().select({ batch: productionBatches, centrale: productionPlants.label })
    .from(productionBatches)
    .innerJoin(productionPlants, eq(productionPlants.id, productionBatches.plantId))
    .where(and(...filters))
    .orderBy(desc(productionBatches.productionDate), desc(productionBatches.id))
    .limit(500);
  return c.json({
    records: rows.map(({ batch, centrale }) => ({
      id: String(batch.id),
      production_date: batch.productionDate,
      centrale,
      formula_code: batch.formulaCode,
      volume_m3: batch.volumeM3,
      cement_kg: batch.cementKg,
      sand_kg: batch.sandKg,
      gravel_kg: batch.gravelKg,
      water_l: batch.waterL,
      additives_l: batch.additivesL,
      client_name: batch.clientName,
      order_ref: batch.orderRef,
      operator_name: batch.operatorName,
      delivery_ref: batch.deliveryRef,
      note: batch.note,
      source_type: batch.sourceType,
    })),
    totals: {
      batches: rows.length,
      volume_m3: rows.reduce((sum, row) => sum + row.batch.volumeM3, 0),
      cement_kg: rows.reduce((sum, row) => sum + row.batch.cementKg, 0),
    },
  });
});

v366Routes.post("/lab/production/batches", async c => {
  const session = await getSession(c.req.raw);
  if (!session) return c.json({ error: "Session TORA requise." }, 401);
  const parsed = batchInput.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Données du lot invalides." }, 400);
  const input = parsed.data;
  const db = getDb();
  const plants = await db.select().from(productionPlants).where(and(
    eq(productionPlants.id, input.central_id),
    eq(productionPlants.orgId, session.orgId),
  )).limit(1);
  if (!plants[0]) return c.json({ error: "Centrale introuvable." }, 404);
  if (!plants[0].active) return c.json({ error: "Activez la centrale après vérification avant d’enregistrer un lot." }, 400);
  const [created] = await db.insert(productionBatches).values({
    orgId: session.orgId,
    plantId: input.central_id,
    productionDate: input.production_date,
    formulaCode: input.formula_code,
    volumeM3: input.volume_m3,
    cementKg: input.cement_kg,
    sandKg: input.sand_kg,
    gravelKg: input.gravel_kg,
    waterL: input.water_l,
    additivesL: input.additives_l,
    clientName: input.client_name || null,
    orderRef: input.order_ref || null,
    operatorName: input.operator_name || null,
    deliveryRef: input.delivery_ref || null,
    note: input.note || null,
    sourceType: "manual",
    createdBy: session.id,
  }).$returningId();
  await recordEvent({
    orgId: session.orgId,
    userId: session.id,
    category: "production",
    action: "BATCH_CREATED",
    entity: "production_batch",
    entityId: created.id,
    message: `${plants[0].label} · ${input.formula_code} · ${input.volume_m3} m³`,
    metadata: { productionDate: input.production_date, interface: "V366" },
  });
  return c.json({ id: `TORA-${created.id}` }, 201);
});

const FRIEND = "v366_connect_friend";
const DIRECT = "v366_connect_direct";
const GROUP = "v366_connect_group";
const MEMBER = "v366_connect_group_member";
const NOTIFICATION = "v366_connect_notification";

type UserRow = typeof users.$inferSelect;
type RecordRow = typeof moduleRecords.$inferSelect;
type FriendData = { fromId: number; toId: number };
type DirectData = { channelId: number; memberIds: number[] };
type GroupData = { channelId: number; description: string; createdBy: number };
type MemberData = { channelId: number; accountId: number; role: "creator" | "approver" | "member" };
type NotificationData = { recipientId: number; body: string };

function data<T>(row: RecordRow) {
  return (row.data || {}) as T;
}

function copyCookie(c: Context, headers: Headers) {
  const cookie = headers.get("set-cookie");
  if (cookie) c.header("Set-Cookie", cookie);
}

async function notify(session: AuthSession, recipientId: number, title: string, body: string) {
  await getDb().insert(moduleRecords).values({
    orgId: session.orgId,
    module: NOTIFICATION,
    title,
    status: "unread",
    data: { recipientId, body } satisfies NotificationData,
    createdBy: session.id,
  });
}

async function records(orgId: number, module: string) {
  return getDb().select().from(moduleRecords)
    .where(and(eq(moduleRecords.orgId, orgId), eq(moduleRecords.module, module)))
    .orderBy(desc(moduleRecords.id));
}

async function activeUsers(orgId: number) {
  return getDb().select().from(users).where(eq(users.orgId, orgId)).orderBy(asc(users.name));
}

function otherUser(row: RecordRow, userId: number) {
  const value = data<FriendData>(row);
  return value.fromId === userId ? value.toId : value.fromId;
}

function involves(row: RecordRow, userId: number) {
  const value = data<FriendData>(row);
  return value.fromId === userId || value.toId === userId;
}

async function friendship(orgId: number, first: number, second: number) {
  const rows = await records(orgId, FRIEND);
  return rows.find(row => row.status === "accepted" && involves(row, first) && involves(row, second) && first !== second);
}

const v366ConnectRoutes = new Hono<{ Variables: { session: AuthSession } }>();

v366ConnectRoutes.post("/login", async c => {
  const parsed = z.object({
    username: z.string().trim().email().max(320),
    password: z.string().min(1).max(128),
  }).safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Utilisez l’adresse e-mail et le mot de passe du compte TORA." }, 400);
  const email = parsed.data.username.toLowerCase();
  const found = await getDb().select().from(users).where(eq(users.email, email)).limit(1);
  const user = found[0];
  if (!user || !user.active || !verifyPassword(parsed.data.password, user.passwordHash)) {
    return c.json({ error: "E-mail ou mot de passe incorrect." }, 401);
  }
  const headers = new Headers();
  await createSession(user.id, c.req.raw, headers);
  copyCookie(c, headers);
  return c.json({ ok: true });
});

v366ConnectRoutes.use("*", async (c, next) => {
  const session = await getSession(c.req.raw);
  if (!session) return c.json({ error: "Session TORA requise." }, 401);
  c.set("session", session);
  await next();
});

v366ConnectRoutes.post("/logout", async c => {
  const headers = new Headers();
  await destroySession(c.req.raw, headers);
  copyCookie(c, headers);
  return c.json({ ok: true });
});

v366ConnectRoutes.get("/me", async c => {
  const session = c.get("session");
  const rh = await getDb().select().from(employees).where(and(
    eq(employees.orgId, session.orgId),
    eq(employees.name, session.name),
  )).limit(1);
  return c.json({
    account_id: session.id,
    username: session.email,
    organization: session.organization.name,
    contact: {
      name: session.name,
      job: session.jobTitle || rh[0]?.jobTitle || null,
      site: rh[0]?.site || null,
    },
  });
});

v366ConnectRoutes.get("/people", async c => {
  const session = c.get("session");
  const q = (c.req.query("q") || "").trim().toLocaleLowerCase();
  if (q.length < 2) return c.json({ people: [] });
  const [rhRows, accountRows] = await Promise.all([
    getDb().select().from(employees).where(eq(employees.orgId, session.orgId)),
    activeUsers(session.orgId),
  ]);
  const usedAccounts = new Set<number>();
  type ConnectPerson = {
    id: string;
    contact_id: string;
    name: string;
    job: string;
    site: string | null;
    rh_status: string;
    account_status: "ACTIVE" | "INACTIVE" | "NOT_CREATED";
    account_id: number | null;
    username: string | null;
  };
  const people: ConnectPerson[] = rhRows.filter(person => [person.name, person.jobTitle, person.department, person.site, person.company]
    .some(value => value?.toLocaleLowerCase().includes(q))).map(person => {
    const matches = accountRows.filter(account =>
      (person.email && account.email.toLowerCase() === person.email.toLowerCase()) ||
      (!person.email && account.name === person.name));
    const account = matches.length === 1 ? matches[0] : undefined;
    if (account) usedAccounts.add(account.id);
    return {
      id: `RH-${person.id}`,
      contact_id: person.sourceId || `RH-${person.id}`,
      name: person.name,
      job: person.jobTitle,
      site: person.site,
      rh_status: person.verificationStatus,
      account_status: account ? (account.active ? "ACTIVE" : "INACTIVE") : "NOT_CREATED",
      account_id: account?.id || null,
      username: account?.email || null,
    };
  });
  for (const account of accountRows) {
    if (usedAccounts.has(account.id) || ![account.name, account.email, account.jobTitle || ""]
      .some(value => value.toLocaleLowerCase().includes(q))) continue;
    people.push({
      id: `TORA-${account.id}`,
      contact_id: `TORA-${account.id}`,
      name: account.name,
      job: account.jobTitle || "Compte TORA",
      site: null,
      rh_status: "NOT_LINKED",
      account_status: account.active ? "ACTIVE" : "INACTIVE",
      account_id: account.id,
      username: account.email,
    });
  }
  return c.json({ people: people.slice(0, 60) });
});

v366ConnectRoutes.post("/friends/request", async c => {
  const session = c.get("session");
  const parsed = z.object({ account_id: z.coerce.number().int().positive() }).safeParse(await c.req.json().catch(() => null));
  if (!parsed.success || parsed.data.account_id === session.id) return c.json({ error: "Collaborateur invalide." }, 400);
  const targetId = parsed.data.account_id;
  const accounts = await activeUsers(session.orgId);
  const target = accounts.find(account => account.id === targetId && account.active);
  if (!target) return c.json({ error: "Compte CONNECT actif introuvable." }, 404);
  const existing = (await records(session.orgId, FRIEND)).find(row => involves(row, session.id) && involves(row, targetId));
  if (existing && ["pending", "accepted"].includes(existing.status)) {
    return c.json({ error: existing.status === "accepted" ? "Ce contact est déjà accepté." : "Une demande est déjà en attente." }, 409);
  }
  const [created] = await getDb().insert(moduleRecords).values({
    orgId: session.orgId,
    module: FRIEND,
    title: `${session.name} → ${target.name}`,
    status: "pending",
    data: { fromId: session.id, toId: targetId } satisfies FriendData,
    createdBy: session.id,
  }).$returningId();
  await notify(session, targetId, "Demande de contact", `${session.name} souhaite vous ajouter à ses contacts.`);
  return c.json({ request_id: created.id }, 201);
});

v366ConnectRoutes.get("/friends", async c => {
  const session = c.get("session");
  const [requestRows, accountRows] = await Promise.all([records(session.orgId, FRIEND), activeUsers(session.orgId)]);
  const mine = requestRows.filter(row => involves(row, session.id));
  const account = (id: number) => accountRows.find(row => row.id === id);
  const incoming = mine.filter(row => row.status === "pending" && data<FriendData>(row).toId === session.id).map(row => {
    const person = account(data<FriendData>(row).fromId);
    return {
      request_id: row.id,
      account_id: person?.id,
      name: person?.name || "Compte supprimé",
      job: person?.jobTitle || "",
      site: "",
    };
  });
  const friends = mine.filter(row => row.status === "accepted").map(row => {
    const person = account(otherUser(row, session.id));
    return person ? {
      account_id: person.id,
      username: person.email,
      name: person.name,
      job: person.jobTitle || "",
      site: "",
    } : null;
  }).filter(Boolean);
  return c.json({ incoming, friends });
});

v366ConnectRoutes.post("/friends/decision", async c => {
  const session = c.get("session");
  const parsed = z.object({
    request_id: z.coerce.number().int().positive(),
    decision: z.enum(["accept", "reject"]),
  }).safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Décision invalide." }, 400);
  const found = await getDb().select().from(moduleRecords).where(and(
    eq(moduleRecords.id, parsed.data.request_id),
    eq(moduleRecords.orgId, session.orgId),
    eq(moduleRecords.module, FRIEND),
  )).limit(1);
  const request = found[0];
  if (!request || request.status !== "pending" || data<FriendData>(request).toId !== session.id) {
    return c.json({ error: "Demande de contact introuvable." }, 404);
  }
  const status = parsed.data.decision === "accept" ? "accepted" : "rejected";
  await getDb().update(moduleRecords).set({ status }).where(and(
    eq(moduleRecords.id, request.id), eq(moduleRecords.orgId, session.orgId)));
  await notify(session, data<FriendData>(request).fromId, "Réponse à la demande de contact",
    `${session.name} a ${status === "accepted" ? "accepté" : "refusé"} votre demande.`);
  return c.json({ ok: true, status });
});

async function directAccess(session: AuthSession, channelId: number) {
  const rows = await records(session.orgId, DIRECT);
  const link = rows.find(row => data<DirectData>(row).channelId === channelId && data<DirectData>(row).memberIds.includes(session.id));
  if (!link) return null;
  const memberIds = data<DirectData>(link).memberIds;
  const accountRows = await activeUsers(session.orgId);
  return { link, memberIds, accounts: accountRows.filter(account => memberIds.includes(account.id)) };
}

v366ConnectRoutes.get("/threads", async c => {
  const session = c.get("session");
  const [links, accountRows] = await Promise.all([records(session.orgId, DIRECT), activeUsers(session.orgId)]);
  const threads = links.filter(row => data<DirectData>(row).memberIds.includes(session.id)).map(row => {
    const value = data<DirectData>(row);
    const other = accountRows.find(account => value.memberIds.includes(account.id) && account.id !== session.id);
    return other ? {
      id: value.channelId,
      other: { account_id: other.id, name: other.name, username: other.email },
    } : null;
  }).filter(Boolean);
  return c.json({ threads });
});

v366ConnectRoutes.post("/threads", async c => {
  const session = c.get("session");
  const parsed = z.object({ username: z.string().trim().email() }).safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Identifiant TORA invalide." }, 400);
  const accountRows = await activeUsers(session.orgId);
  const target = accountRows.find(account => account.email.toLowerCase() === parsed.data.username.toLowerCase() && account.active);
  if (!target || target.id === session.id || !(await friendship(session.orgId, session.id, target.id))) {
    return c.json({ error: "Un contact accepté est nécessaire." }, 403);
  }
  const links = await records(session.orgId, DIRECT);
  const existing = links.find(row => {
    const ids = data<DirectData>(row).memberIds;
    return ids.includes(session.id) && ids.includes(target.id);
  });
  if (existing) return c.json({ thread_id: data<DirectData>(existing).channelId });
  const pair = [session.id, target.id].sort((a, b) => a - b);
  const created = await getDb().transaction(async tx => {
    const [channel] = await tx.insert(channels).values({
      orgId: session.orgId,
      name: `Message direct ${pair[0]}-${pair[1]}`,
      kind: "direct",
    }).$returningId();
    await tx.insert(moduleRecords).values({
      orgId: session.orgId,
      module: DIRECT,
      title: `${session.name} ↔ ${target.name}`,
      status: "active",
      data: { channelId: channel.id, memberIds: pair } satisfies DirectData,
      createdBy: session.id,
    });
    return channel;
  });
  return c.json({ thread_id: created.id }, 201);
});

v366ConnectRoutes.get("/messages", async c => {
  const session = c.get("session");
  const parsed = z.object({ thread_id: z.coerce.number().int().positive(), after: z.coerce.number().int().min(0).default(0) })
    .safeParse(c.req.query());
  if (!parsed.success) return c.json({ error: "Conversation invalide." }, 400);
  const access = await directAccess(session, parsed.data.thread_id);
  if (!access) return c.json({ error: "Conversation privée inaccessible." }, 403);
  const rows = await getDb().select().from(messages).where(and(
    eq(messages.orgId, session.orgId),
    eq(messages.channelId, parsed.data.thread_id),
    gt(messages.id, parsed.data.after),
  )).orderBy(asc(messages.id)).limit(200);
  return c.json({ messages: rows.map(row => ({
    id: row.id,
    cursor: row.id,
    message: row.body,
    mine: row.senderId === session.id,
    read: false,
    created_at: row.createdAt,
  })) });
});

v366ConnectRoutes.post("/messages", async c => {
  const session = c.get("session");
  const parsed = z.object({
    thread_id: z.coerce.number().int().positive(),
    message: z.string().trim().min(1).max(2000),
  }).safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Message invalide." }, 400);
  const access = await directAccess(session, parsed.data.thread_id);
  if (!access) return c.json({ error: "Conversation privée inaccessible." }, 403);
  const [created] = await getDb().insert(messages).values({
    orgId: session.orgId,
    channelId: parsed.data.thread_id,
    senderId: session.id,
    body: parsed.data.message,
  }).$returningId();
  for (const account of access.accounts.filter(row => row.id !== session.id)) {
    await notify(session, account.id, "Nouveau message privé", `${session.name} vous a envoyé un message.`);
  }
  return c.json({ id: created.id, cursor: created.id }, 201);
});

async function groupState(session: AuthSession) {
  const [groupRows, memberRows, channelRows, accountRows] = await Promise.all([
    records(session.orgId, GROUP),
    records(session.orgId, MEMBER),
    getDb().select().from(channels).where(eq(channels.orgId, session.orgId)),
    activeUsers(session.orgId),
  ]);
  return { groupRows, memberRows, channelRows, accountRows };
}

function canApprove(memberRows: RecordRow[], channelId: number, accountId: number) {
  return memberRows.some(row => row.status === "active" && data<MemberData>(row).channelId === channelId &&
    data<MemberData>(row).accountId === accountId && ["creator", "approver"].includes(data<MemberData>(row).role));
}

v366ConnectRoutes.post("/groups", async c => {
  const session = c.get("session");
  const parsed = z.object({
    title: z.string().trim().min(2).max(80),
    description: z.string().trim().max(500).optional().default(""),
  }).safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Nom ou description de groupe invalide." }, 400);
  const duplicate = await getDb().select({ id: channels.id }).from(channels).where(and(
    eq(channels.orgId, session.orgId), eq(channels.name, parsed.data.title))).limit(1);
  if (duplicate.length) return c.json({ error: "Un canal porte déjà ce nom." }, 409);
  const created = await getDb().transaction(async tx => {
    const [channel] = await tx.insert(channels).values({ orgId: session.orgId, name: parsed.data.title, kind: "project" }).$returningId();
    await tx.insert(moduleRecords).values([{
      orgId: session.orgId,
      module: GROUP,
      title: parsed.data.title,
      status: "active",
      data: { channelId: channel.id, description: parsed.data.description, createdBy: session.id } satisfies GroupData,
      createdBy: session.id,
    }, {
      orgId: session.orgId,
      module: MEMBER,
      title: `${parsed.data.title} · ${session.name}`,
      status: "active",
      data: { channelId: channel.id, accountId: session.id, role: "creator" } satisfies MemberData,
      createdBy: session.id,
    }]);
    return channel;
  });
  return c.json({ group_id: created.id }, 201);
});

v366ConnectRoutes.get("/groups", async c => {
  const session = c.get("session");
  const state = await groupState(session);
  const groups = state.groupRows.map(group => {
    const value = data<GroupData>(group);
    const members = state.memberRows.filter(row => data<MemberData>(row).channelId === value.channelId);
    const mine = members.find(row => data<MemberData>(row).accountId === session.id);
    const approver = canApprove(state.memberRows, value.channelId, session.id);
    return {
      id: value.channelId,
      title: group.title,
      description: value.description,
      member_count: members.filter(row => row.status === "active").length,
      my_status: mine?.status || null,
      pending_count: approver ? members.filter(row => row.status === "pending").length : 0,
      is_creator: value.createdBy === session.id ? 1 : 0,
      can_approve: approver ? 1 : 0,
    };
  });
  return c.json({ groups });
});

v366ConnectRoutes.post("/groups/join", async c => {
  const session = c.get("session");
  const parsed = z.object({ group_id: z.coerce.number().int().positive() }).safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Groupe invalide." }, 400);
  const state = await groupState(session);
  const group = state.groupRows.find(row => data<GroupData>(row).channelId === parsed.data.group_id);
  if (!group) return c.json({ error: "Groupe introuvable." }, 404);
  const existing = state.memberRows.find(row => data<MemberData>(row).channelId === parsed.data.group_id && data<MemberData>(row).accountId === session.id);
  if (existing && existing.status !== "rejected") return c.json({ error: "Une adhésion existe déjà." }, 409);
  if (existing) {
    await getDb().update(moduleRecords).set({ status: "pending" }).where(and(eq(moduleRecords.id, existing.id), eq(moduleRecords.orgId, session.orgId)));
  } else {
    await getDb().insert(moduleRecords).values({
      orgId: session.orgId,
      module: MEMBER,
      title: `${group.title} · ${session.name}`,
      status: "pending",
      data: { channelId: parsed.data.group_id, accountId: session.id, role: "member" } satisfies MemberData,
      createdBy: session.id,
    });
  }
  const approvers = state.memberRows.filter(row => row.status === "active" && data<MemberData>(row).channelId === parsed.data.group_id &&
    ["creator", "approver"].includes(data<MemberData>(row).role));
  for (const member of approvers) await notify(session, data<MemberData>(member).accountId, "Demande d’adhésion", `${session.name} demande à rejoindre ${group.title}.`);
  return c.json({ ok: true });
});

v366ConnectRoutes.get("/groups/requests", async c => {
  const session = c.get("session");
  const groupId = Number(c.req.query("group_id"));
  if (!Number.isInteger(groupId) || groupId <= 0) return c.json({ error: "Groupe invalide." }, 400);
  const state = await groupState(session);
  if (!canApprove(state.memberRows, groupId, session.id)) return c.json({ error: "Approbation non autorisée." }, 403);
  const requests = state.memberRows.filter(row => row.status === "pending" && data<MemberData>(row).channelId === groupId).map(row => {
    const account = state.accountRows.find(item => item.id === data<MemberData>(row).accountId);
    return { request_id: row.id, account_id: data<MemberData>(row).accountId, username: account?.email || "Compte supprimé" };
  });
  return c.json({ requests });
});

v366ConnectRoutes.post("/groups/decision", async c => {
  const session = c.get("session");
  const parsed = z.object({
    group_id: z.coerce.number().int().positive(),
    decision: z.enum(["approve", "reject", "appoint"]),
    account_id: z.coerce.number().int().positive().optional(),
    username: z.string().trim().email().optional(),
  }).safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Décision de groupe invalide." }, 400);
  const input = parsed.data;
  const state = await groupState(session);
  const group = state.groupRows.find(row => data<GroupData>(row).channelId === input.group_id);
  if (!group) return c.json({ error: "Groupe introuvable." }, 404);
  if (!canApprove(state.memberRows, input.group_id, session.id)) return c.json({ error: "Approbation non autorisée." }, 403);
  if (input.decision === "appoint") {
    if (data<GroupData>(group).createdBy !== session.id) return c.json({ error: "Seul le créateur peut désigner un approbateur." }, 403);
    const account = state.accountRows.find(row => row.email.toLowerCase() === input.username?.toLowerCase());
    const membership = state.memberRows.find(row => row.status === "active" && data<MemberData>(row).channelId === input.group_id && data<MemberData>(row).accountId === account?.id);
    if (!account || !membership) return c.json({ error: "Le membre actif est introuvable." }, 404);
    await getDb().update(moduleRecords).set({ data: { ...data<MemberData>(membership), role: "approver" } satisfies MemberData })
      .where(and(eq(moduleRecords.id, membership.id), eq(moduleRecords.orgId, session.orgId)));
    await notify(session, account.id, "Nouveau rôle de groupe", `Vous êtes approbateur du groupe ${group.title}.`);
    return c.json({ ok: true });
  }
  const membership = state.memberRows.find(row => row.status === "pending" && data<MemberData>(row).channelId === input.group_id && data<MemberData>(row).accountId === input.account_id);
  if (!membership) return c.json({ error: "Demande d’adhésion introuvable." }, 404);
  const status = input.decision === "approve" ? "active" : "rejected";
  await getDb().update(moduleRecords).set({ status }).where(and(eq(moduleRecords.id, membership.id), eq(moduleRecords.orgId, session.orgId)));
  await notify(session, data<MemberData>(membership).accountId, "Réponse d’adhésion", `Votre demande pour ${group.title} a été ${status === "active" ? "acceptée" : "refusée"}.`);
  return c.json({ ok: true, status });
});

async function groupAccess(session: AuthSession, channelId: number) {
  const state = await groupState(session);
  const group = state.groupRows.find(row => data<GroupData>(row).channelId === channelId);
  const membership = state.memberRows.find(row => row.status === "active" && data<MemberData>(row).channelId === channelId && data<MemberData>(row).accountId === session.id);
  return group && membership ? { group, members: state.memberRows.filter(row => row.status === "active" && data<MemberData>(row).channelId === channelId) } : null;
}

v366ConnectRoutes.get("/groups/messages", async c => {
  const session = c.get("session");
  const parsed = z.object({ group_id: z.coerce.number().int().positive(), after: z.coerce.number().int().min(0).default(0) }).safeParse(c.req.query());
  if (!parsed.success) return c.json({ error: "Groupe invalide." }, 400);
  const access = await groupAccess(session, parsed.data.group_id);
  if (!access) return c.json({ error: "Groupe inaccessible." }, 403);
  const rows = await getDb().select().from(messages).where(and(
    eq(messages.orgId, session.orgId), eq(messages.channelId, parsed.data.group_id), gt(messages.id, parsed.data.after),
  )).orderBy(asc(messages.id)).limit(200);
  return c.json({ messages: rows.map(row => ({ id: row.id, cursor: row.id, message: row.body, mine: row.senderId === session.id, read: false, created_at: row.createdAt })) });
});

v366ConnectRoutes.post("/groups/messages", async c => {
  const session = c.get("session");
  const parsed = z.object({ group_id: z.coerce.number().int().positive(), message: z.string().trim().min(1).max(2000) }).safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Message de groupe invalide." }, 400);
  const access = await groupAccess(session, parsed.data.group_id);
  if (!access) return c.json({ error: "Groupe inaccessible." }, 403);
  const [created] = await getDb().insert(messages).values({ orgId: session.orgId, channelId: parsed.data.group_id, senderId: session.id, body: parsed.data.message }).$returningId();
  for (const member of access.members) {
    const recipient = data<MemberData>(member).accountId;
    if (recipient !== session.id) await notify(session, recipient, "Nouveau message de groupe", `${session.name} · ${access.group.title}`);
  }
  return c.json({ id: created.id, cursor: created.id }, 201);
});

v366ConnectRoutes.get("/notifications", async c => {
  const session = c.get("session");
  const rows = (await records(session.orgId, NOTIFICATION)).filter(row => data<NotificationData>(row).recipientId === session.id).slice(0, 100);
  return c.json({
    unread: rows.filter(row => row.status === "unread").length,
    notifications: rows.map(row => ({
      id: row.id,
      title: row.title,
      body: data<NotificationData>(row).body,
      read_at: row.status === "read" ? row.createdAt : null,
    })),
  });
});

v366ConnectRoutes.post("/notifications/read", async c => {
  const session = c.get("session");
  const parsed = z.object({ id: z.coerce.number().int().positive().optional() }).safeParse(await c.req.json().catch(() => ({})));
  if (!parsed.success) return c.json({ error: "Notification invalide." }, 400);
  const rows = (await records(session.orgId, NOTIFICATION)).filter(row => data<NotificationData>(row).recipientId === session.id && row.status === "unread" && (!parsed.data.id || row.id === parsed.data.id));
  for (const row of rows) {
    await getDb().update(moduleRecords).set({ status: "read" }).where(and(
      eq(moduleRecords.id, row.id), eq(moduleRecords.orgId, session.orgId), eq(moduleRecords.module, NOTIFICATION)));
  }
  return c.json({ ok: true, updated: rows.length });
});

v366ConnectRoutes.get("/search", async c => {
  const session = c.get("session");
  const q = (c.req.query("q") || "").trim();
  if (q.length < 2) return c.json({ results: [] });
  const [directRows, groupRows, memberRows] = await Promise.all([
    records(session.orgId, DIRECT), records(session.orgId, GROUP), records(session.orgId, MEMBER),
  ]);
  const directIds = directRows.filter(row => data<DirectData>(row).memberIds.includes(session.id)).map(row => data<DirectData>(row).channelId);
  const groupIds = groupRows.map(row => data<GroupData>(row).channelId).filter(id => memberRows.some(row => row.status === "active" && data<MemberData>(row).channelId === id && data<MemberData>(row).accountId === session.id));
  const allowed = [...directIds, ...groupIds];
  if (!allowed.length) return c.json({ results: [] });
  const rows = await getDb().select().from(messages).where(and(
    eq(messages.orgId, session.orgId), inArray(messages.channelId, allowed), like(messages.body, `%${q}%`),
  )).orderBy(desc(messages.id)).limit(100);
  return c.json({ results: rows.map(row => ({
    scope: groupIds.includes(row.channelId) ? "group" : "direct",
    target_id: row.channelId,
    message: row.body,
    cursor: row.id,
  })) });
});

v366ConnectRoutes.post("/calls/signal", async c => {
  const session = c.get("session");
  const parsed = z.object({
    to_account_id: z.coerce.number().int().positive(),
    call_id: z.string().trim().min(1).max(100),
    signal_type: z.enum(["invite", "offer", "answer", "ice", "end", "reject"]),
    payload: z.record(z.string(), z.unknown()).default({}),
  }).safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Signal d’appel invalide." }, 400);
  const input = parsed.data;
  const accounts = await activeUsers(session.orgId);
  const recipient = accounts.find(account => account.id === input.to_account_id && account.active);
  if (!recipient || !(await friendship(session.orgId, session.id, recipient.id))) {
    return c.json({ error: "Les appels sont limités aux contacts acceptés." }, 403);
  }
  const [created] = await getDb().insert(callSignals).values({
    orgId: session.orgId,
    senderId: session.id,
    recipientId: recipient.id,
    kind: input.signal_type,
    payload: { callId: input.call_id, data: input.payload },
  }).$returningId();
  return c.json({ id: created.id }, 201);
});

v366ConnectRoutes.get("/calls/signals", async c => {
  const session = c.get("session");
  const after = Number(c.req.query("after") || 0);
  if (!Number.isInteger(after) || after < 0) return c.json({ error: "Curseur d’appel invalide." }, 400);
  const rows = await getDb().select({ signal: callSignals, sender: users }).from(callSignals)
    .innerJoin(users, eq(users.id, callSignals.senderId))
    .where(and(
      eq(callSignals.orgId, session.orgId),
      eq(callSignals.recipientId, session.id),
      gt(callSignals.id, after),
    )).orderBy(asc(callSignals.id)).limit(100);
  return c.json({ signals: rows.map(({ signal, sender }) => {
    const envelope = (signal.payload || {}) as { callId?: string; data?: Record<string, unknown> };
    return {
      id: signal.id,
      call_id: envelope.callId || "",
      signal_type: signal.kind,
      payload: envelope.data || {},
      from_account_id: sender.id,
      from_username: sender.email,
      from_name: sender.name,
    };
  }) });
});

v366Routes.route("/connect", v366ConnectRoutes);
