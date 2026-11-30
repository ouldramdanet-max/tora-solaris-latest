import { and, asc, desc, eq, gt, inArray, ne, sql } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { createRouter } from "../middleware";
import { protectedQuery as publicQuery } from "../access";
import { getDb } from "../queries/connection";
import { callSignals, channelMembers, channels, employees, messages, messageReads, socialLinks, users } from "@db/schema";
import { requireAuth } from "../local-auth";
import { recordEvent } from "../audit";
import { PROFESSIONAL_DOMAINS, professionalDomainFor, type ProfessionalDomainId } from "@contracts/professional-domains";

const attachmentSchema = z.object({
  name: z.string().trim().min(1).max(120),
  mime: z.string().trim().min(1).max(80),
  size: z.number().int().min(1).max(2_000_000),
  dataUrl: z.string().max(2_800_000),
});

async function assertChannelAccess(session: { orgId: number; id: number; role: string }, channelId: number, manage = false) {
  const db = getDb();
  const [channel] = await db.select().from(channels).where(and(eq(channels.id, channelId), eq(channels.orgId, session.orgId))).limit(1);
  if (!channel) throw new TRPCError({ code: "NOT_FOUND", message: "Groupe introuvable." });
  if (channel.archived && !manage) throw new TRPCError({ code: "FORBIDDEN", message: "Groupe archivé." });
  const [membership] = await db.select().from(channelMembers).where(and(eq(channelMembers.orgId, session.orgId), eq(channelMembers.channelId, channelId), eq(channelMembers.userId, session.id))).limit(1);
  const legacyOpen = channel.kind !== "direct"; // canaux historiques sans membres : visibles à toute l'org
  const isMember = !!membership || (legacyOpen && session.role === "owner");
  if (!isMember) {
    const [anyMember] = await db.select({ id: channelMembers.id }).from(channelMembers).where(and(eq(channelMembers.orgId, session.orgId), eq(channelMembers.channelId, channelId))).limit(1);
    if (anyMember || channel.kind === "direct") throw new TRPCError({ code: "FORBIDDEN", message: "Vous n'êtes pas membre de ce groupe." });
  }
  if (manage) {
    const canManage = session.role === "owner" || session.role === "admin" || membership?.role === "admin" || channel.adminId === session.id;
    if (!canManage) throw new TRPCError({ code: "FORBIDDEN", message: "Seul l'administrateur du groupe peut modifier ses paramètres." });
  }
  return { channel, membership };
}

export const connectRouter = createRouter({
  channels: publicQuery.query(async ({ ctx }) => {
    const session = await requireAuth(ctx.req);
    const db = getDb();
    const rows = await db
      .select({ channel: channels, memberRole: channelMembers.role })
      .from(channels)
      .leftJoin(channelMembers, and(eq(channelMembers.channelId, channels.id), eq(channelMembers.userId, session.id)))
      .where(and(eq(channels.orgId, session.orgId), eq(channels.archived, false)))
      .orderBy(asc(channels.createdAt));
    const visible = rows.filter(row => session.role === "owner" || row.memberRole || row.channel.kind !== "direct");
    const ids = visible.map(row => row.channel.id);
    const lastMessages = ids.length
      ? await db.select({ message: messages, sender: users.name })
          .from(messages)
          .innerJoin(users, eq(users.id, messages.senderId))
          .where(and(eq(messages.orgId, session.orgId), inArray(messages.channelId, ids)))
          .orderBy(desc(messages.createdAt))
          .limit(500)
      : [];
    const lastByChannel = new Map<number, { body: string; sender: string; createdAt: Date }>();
    for (const row of lastMessages) {
      if (!lastByChannel.has(row.message.channelId)) lastByChannel.set(row.message.channelId, { body: row.message.body, sender: row.sender, createdAt: row.message.createdAt });
    }
    const unreadRows = ids.length
      ? await db.select({ channelId: messages.channelId, total: sql<number>`COUNT(*)` })
          .from(messages)
          .leftJoin(messageReads, and(eq(messageReads.messageId, messages.id), eq(messageReads.userId, session.id)))
          .where(and(eq(messages.orgId, session.orgId), inArray(messages.channelId, ids), ne(messages.senderId, session.id), sql`${messageReads.id} IS NULL`))
          .groupBy(messages.channelId)
      : [];
    const unreadMap = new Map<number, number>(unreadRows.map(row => [row.channelId, Number(row.total)]));
    const memberCounts = ids.length
      ? await db.select({ channelId: channelMembers.channelId, total: sql<number>`COUNT(*)` }).from(channelMembers).where(inArray(channelMembers.channelId, ids)).groupBy(channelMembers.channelId)
      : [];
    const memberMap = new Map(memberCounts.map(row => [row.channelId, Number(row.total)]));
    const members = ids.length
      ? await db.select({ channelId: channelMembers.channelId, userId: channelMembers.userId, name: users.name, role: channelMembers.role })
          .from(channelMembers)
          .innerJoin(users, eq(users.id, channelMembers.userId))
          .where(inArray(channelMembers.channelId, ids))
      : [];
    const memberMapByChannel = new Map<number, { userId: number; name: string; role: string }[]>();
    for (const member of members) {
      const list = memberMapByChannel.get(member.channelId) || [];
      list.push({ userId: member.userId, name: member.name, role: member.role });
      memberMapByChannel.set(member.channelId, list);
    }
    return visible.map(row => ({
      ...row.channel,
      myRole: row.memberRole || (session.role === "owner" ? "admin" : null),
      unread: unreadMap.get(row.channel.id) || 0,
      memberCount: memberMap.get(row.channel.id) || 0,
      members: memberMapByChannel.get(row.channel.id) || [],
      lastMessage: lastByChannel.get(row.channel.id) || null,
    }));
  }),

  contacts: publicQuery.query(async ({ ctx }) => {
    const session = await requireAuth(ctx.req);
    return getDb()
      .select({ id: users.id, name: users.name, email: users.email, jobTitle: users.jobTitle, role: users.role, lastLoginAt: users.lastLoginAt })
      .from(users)
      .where(and(eq(users.orgId, session.orgId), eq(users.active, true)))
      .orderBy(asc(users.name));
  }),

  createChannel: publicQuery
    .input(z.object({ name: z.string().trim().min(2).max(120), kind: z.enum(["department", "project"]) }))
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      const db = getDb();
      const [created] = await db.insert(channels).values({ ...input, orgId: session.orgId, adminId: session.id }).$returningId();
      await db.insert(channelMembers).values({ orgId: session.orgId, channelId: created.id, userId: session.id, role: "admin" });
      await recordEvent({ orgId: session.orgId, userId: session.id, category: "connect", action: "GROUP_CREATED", entity: "channel", entityId: created.id, message: `Groupe ${input.name} créé.` });
      return { id: created.id };
    }),

  createGroup: publicQuery
    .input(z.object({
      name: z.string().trim().min(2).max(120),
      description: z.string().trim().max(500).optional(),
      icon: z.string().trim().max(80).optional(),
      memberIds: z.array(z.number().int().positive()).max(200).default([]),
      adminId: z.number().int().positive().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      const db = getDb();
      if (session.role === "member") throw new TRPCError({ code: "FORBIDDEN", message: "La création de groupes est réservée aux rôles owner, admin et manager." });
      const uniqueMembers = [...new Set(input.memberIds.filter(id => id !== session.id))];
      if (uniqueMembers.length) {
        const valid = await db.select({ id: users.id }).from(users).where(and(eq(users.orgId, session.orgId), inArray(users.id, uniqueMembers), eq(users.active, true)));
        if (valid.length !== uniqueMembers.length) throw new TRPCError({ code: "BAD_REQUEST", message: "Certains membres sont invalides." });
      }
      const [created] = await db.insert(channels).values({ orgId: session.orgId, name: input.name, kind: "project", description: input.description, icon: input.icon, adminId: input.adminId || session.id }).$returningId();
      await db.insert(channelMembers).values([
        { orgId: session.orgId, channelId: created.id, userId: session.id, role: "admin" as const },
        ...uniqueMembers.map(userId => ({ orgId: session.orgId, channelId: created.id, userId, role: "member" as const })),
      ]);
      if (input.adminId && input.adminId !== session.id) {
        await db.update(channelMembers).set({ role: "admin" }).where(and(eq(channelMembers.orgId, session.orgId), eq(channelMembers.channelId, created.id), eq(channelMembers.userId, input.adminId)));
      }
      await recordEvent({ orgId: session.orgId, userId: session.id, category: "connect", action: "GROUP_CREATED", entity: "channel", entityId: created.id, message: `Groupe ${input.name} · ${uniqueMembers.length + 1} membres.` });
      return { id: created.id };
    }),

  updateGroup: publicQuery
    .input(z.object({
      id: z.number().int().positive(),
      name: z.string().trim().min(2).max(120).optional(),
      description: z.string().trim().max(500).nullable().optional(),
      icon: z.string().trim().max(80).nullable().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      const { id, ...values } = input;
      await assertChannelAccess(session, id, true);
      await getDb().update(channels).set(values).where(and(eq(channels.id, id), eq(channels.orgId, session.orgId)));
      await recordEvent({ orgId: session.orgId, userId: session.id, category: "connect", action: "GROUP_UPDATED", entity: "channel", entityId: id, message: values.name || `Groupe #${id}` });
      return { ok: true };
    }),

  addMembers: publicQuery
    .input(z.object({ id: z.number().int().positive(), userIds: z.array(z.number().int().positive()).min(1).max(100) }))
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      await assertChannelAccess(session, input.id, true);
      const db = getDb();
      const valid = await db.select({ id: users.id }).from(users).where(and(eq(users.orgId, session.orgId), inArray(users.id, input.userIds), eq(users.active, true)));
      const existing = await db.select({ userId: channelMembers.userId }).from(channelMembers).where(and(eq(channelMembers.orgId, session.orgId), eq(channelMembers.channelId, input.id)));
      const existingSet = new Set(existing.map(row => row.userId));
      const fresh = valid.filter(row => !existingSet.has(row.id));
      if (fresh.length) await db.insert(channelMembers).values(fresh.map(row => ({ orgId: session.orgId, channelId: input.id, userId: row.id, role: "member" as const })));
      await recordEvent({ orgId: session.orgId, userId: session.id, category: "connect", action: "MEMBERS_ADDED", entity: "channel", entityId: input.id, message: `${fresh.length} membre(s) ajouté(s).` });
      return { added: fresh.length };
    }),

  removeMember: publicQuery
    .input(z.object({ id: z.number().int().positive(), userId: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      if (input.userId !== session.id) await assertChannelAccess(session, input.id, true);
      await getDb().delete(channelMembers).where(and(eq(channelMembers.orgId, session.orgId), eq(channelMembers.channelId, input.id), eq(channelMembers.userId, input.userId)));
      await recordEvent({ orgId: session.orgId, userId: session.id, category: "connect", action: "MEMBER_REMOVED", entity: "channel", entityId: input.id, message: `Membre #${input.userId} retiré.` });
      return { ok: true };
    }),

  setMemberRole: publicQuery
    .input(z.object({ id: z.number().int().positive(), userId: z.number().int().positive(), role: z.enum(["member", "admin"]) }))
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      const { channel } = await assertChannelAccess(session, input.id, true);
      if (input.role === "admin" && channel.adminId !== session.id && session.role !== "owner" && session.role !== "admin")
        throw new TRPCError({ code: "FORBIDDEN", message: "Seul le créateur du groupe peut nommer un administrateur." });
      const [membership] = await getDb().select().from(channelMembers).where(and(eq(channelMembers.orgId, session.orgId), eq(channelMembers.channelId, input.id), eq(channelMembers.userId, input.userId))).limit(1);
      if (!membership) throw new TRPCError({ code: "NOT_FOUND", message: "Membre introuvable." });
      await getDb().update(channelMembers).set({ role: input.role }).where(and(eq(channelMembers.orgId, session.orgId), eq(channelMembers.channelId, input.id), eq(channelMembers.userId, input.userId)));
      if (input.role === "admin") await getDb().update(channels).set({ adminId: input.userId }).where(and(eq(channels.id, input.id), eq(channels.orgId, session.orgId)));
      await recordEvent({ orgId: session.orgId, userId: session.id, category: "connect", action: "MEMBER_ROLE_CHANGED", entity: "channel", entityId: input.id, message: `Membre #${input.userId} → ${input.role}.` });
      return { ok: true };
    }),

  archiveGroup: publicQuery
    .input(z.object({ id: z.number().int().positive(), archived: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      await assertChannelAccess(session, input.id, true);
      await getDb().update(channels).set({ archived: input.archived }).where(and(eq(channels.id, input.id), eq(channels.orgId, session.orgId)));
      await recordEvent({ orgId: session.orgId, userId: session.id, category: "connect", action: input.archived ? "GROUP_ARCHIVED" : "GROUP_RESTORED", entity: "channel", entityId: input.id, message: `Groupe #${input.id} ${input.archived ? "archivé" : "restauré"}.` });
      return { ok: true };
    }),

  openDirect: publicQuery
    .input(z.object({ userId: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      const db = getDb();
      if (input.userId === session.id) throw new TRPCError({ code: "BAD_REQUEST", message: "Discussion individuelle avec soi-même impossible." });
      const [peer] = await db.select({ id: users.id, name: users.name }).from(users).where(and(eq(users.id, input.userId), eq(users.orgId, session.orgId), eq(users.active, true))).limit(1);
      if (!peer) throw new TRPCError({ code: "NOT_FOUND", message: "Collaborateur introuvable." });
      const directKey = [Math.min(session.id, input.userId), Math.max(session.id, input.userId)].join("-");
      const [existing] = await db.select().from(channels).where(and(eq(channels.orgId, session.orgId), eq(channels.directKey, directKey))).limit(1);
      if (existing) {
        const [membership] = await db.select().from(channelMembers).where(and(eq(channelMembers.orgId, session.orgId), eq(channelMembers.channelId, existing.id), eq(channelMembers.userId, session.id))).limit(1);
        if (!membership) await db.insert(channelMembers).values({ orgId: session.orgId, channelId: existing.id, userId: session.id, role: "member" }).onDuplicateKeyUpdate({ set: {} });
        return { id: existing.id };
      }
      const [created] = await db.insert(channels).values({ orgId: session.orgId, name: `Direct · ${peer.name}`, kind: "direct", directKey }).$returningId();
      await db.insert(channelMembers).values([
        { orgId: session.orgId, channelId: created.id, userId: session.id, role: "member" as const },
        { orgId: session.orgId, channelId: created.id, userId: input.userId, role: "member" as const },
      ]);
      return { id: created.id };
    }),

  suggestedGroups: publicQuery.query(async ({ ctx }) => {
    const session = await requireAuth(ctx.req);
    if (session.role === "member") return [];
    const db = getDb();
    const staff = await db.select({ id: employees.id, name: employees.name, jobTitle: employees.jobTitle, department: employees.department }).from(employees).where(and(eq(employees.orgId, session.orgId), eq(employees.status, "active")));
    const byDomain = new Map<string, { id: number; name: string; jobTitle: string }[]>();
    for (const person of staff) {
      const domain = professionalDomainFor(person.jobTitle, person.department);
      if (domain.id === "unassigned") continue;
      const list = byDomain.get(domain.id) || [];
      list.push({ id: person.id, name: person.name, jobTitle: person.jobTitle });
      byDomain.set(domain.id, list);
    }
    const existing = await db.select({ autoDomain: channels.autoDomain }).from(channels).where(and(eq(channels.orgId, session.orgId), sql`${channels.autoDomain} IS NOT NULL`));
    const existingDomains = new Set(existing.map(row => row.autoDomain));
    const suggestions: { domain: ProfessionalDomainId; label: string; members: { id: number; name: string; jobTitle: string }[] }[] = [];
    for (const [domain, members] of byDomain) {
      if (members.length < 2 || existingDomains.has(domain)) continue;
      suggestions.push({ domain: domain as ProfessionalDomainId, label: PROFESSIONAL_DOMAINS[domain as ProfessionalDomainId]?.fr || domain, members: members.slice(0, 200) });
    }
    return suggestions.sort((a, b) => b.members.length - a.members.length);
  }),

  createSuggestedGroup: publicQuery
    .input(z.object({ domain: z.string().trim().min(2).max(60) }))
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      if (session.role === "member") throw new TRPCError({ code: "FORBIDDEN", message: "Action réservée au owner/admin/manager." });
      const db = getDb();
      const domainId = Object.keys(PROFESSIONAL_DOMAINS).find(key => key === input.domain);
      if (!domainId) throw new TRPCError({ code: "BAD_REQUEST", message: "Domaine inconnu." });
      const staff = await db.select({ id: users.id, name: users.name, jobTitle: users.jobTitle }).from(users).where(and(eq(users.orgId, session.orgId), eq(users.active, true)));
      const matched = staff.filter(person => professionalDomainFor(person.jobTitle || "").id === domainId);
      if (matched.length < 2) throw new TRPCError({ code: "BAD_REQUEST", message: "Moins de 2 collaborateurs dans ce domaine." });
      const domain = PROFESSIONAL_DOMAINS[domainId as ProfessionalDomainId];
      const [created] = await db.insert(channels).values({ orgId: session.orgId, name: `Groupe ${domain.fr}`, kind: "department", description: `Groupe suggéré par l'intelligence organisationnelle · ${matched.length} membres`, icon: domain.icon, adminId: session.id, autoDomain: domainId }).$returningId();
      await db.insert(channelMembers).values([
        { orgId: session.orgId, channelId: created.id, userId: session.id, role: "admin" as const },
        ...matched.filter(person => person.id !== session.id).map(person => ({ orgId: session.orgId, channelId: created.id, userId: person.id, role: "member" as const })),
      ]);
      await recordEvent({ orgId: session.orgId, userId: session.id, category: "connect", action: "SUGGESTED_GROUP_CREATED", entity: "channel", entityId: created.id, message: `Groupe ${domain.fr} · ${matched.length} membres.` });
      return { id: created.id, members: matched.length };
    }),

  messages: publicQuery
    .input(z.object({ channelId: z.number().int().positive(), limit: z.number().int().min(1).max(200).default(100) }))
    .query(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      await assertChannelAccess(session, input.channelId);
      const db = getDb();
      const rows = await db
        .select({ message: messages, sender: users.name })
        .from(messages)
        .innerJoin(users, eq(users.id, messages.senderId))
        .where(and(eq(messages.channelId, input.channelId), eq(messages.orgId, session.orgId)))
        .orderBy(desc(messages.createdAt))
        .limit(input.limit);
      const reversed = rows.reverse();
      const ids = reversed.map(row => row.message.id);
      const reads = ids.length ? await db.select({ messageId: messageReads.messageId, userId: messageReads.userId }).from(messageReads).where(and(eq(messageReads.orgId, session.orgId), inArray(messageReads.messageId, ids))) : [];
      const readMap = new Map<number, number[]>();
      for (const read of reads) {
        const list = readMap.get(read.messageId) || [];
        list.push(read.userId);
        readMap.set(read.messageId, list);
      }
      const replyIds = reversed.map(row => row.message.replyToId).filter((id): id is number => !!id);
      const replies = replyIds.length ? await db.select({ id: messages.id, body: messages.body, sender: users.name }).from(messages).innerJoin(users, eq(users.id, messages.senderId)).where(inArray(messages.id, replyIds)) : [];
      const replyMap = new Map(replies.map(row => [row.id, row]));
      return reversed.map(row => ({
        ...row.message,
        sender: row.sender,
        readBy: (readMap.get(row.message.id) || []).filter(id => id !== row.message.senderId),
        replyTo: row.message.replyToId ? (replyMap.get(row.message.replyToId) || null) : null,
      }));
    }),

  sendMessage: publicQuery
    .input(z.object({
      channelId: z.number().int().positive(),
      body: z.string().trim().min(1).max(5000),
      replyToId: z.number().int().positive().optional(),
      mentions: z.array(z.number().int().positive()).max(50).default([]),
      attachment: attachmentSchema.optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      const db = getDb();
      await assertChannelAccess(session, input.channelId);
      if (input.replyToId) {
        const [reply] = await db.select({ id: messages.id }).from(messages).where(and(eq(messages.id, input.replyToId), eq(messages.orgId, session.orgId))).limit(1);
        if (!reply) throw new TRPCError({ code: "BAD_REQUEST", message: "Message de réponse introuvable." });
      }
      const [created] = await db.insert(messages).values({
        orgId: session.orgId,
        channelId: input.channelId,
        senderId: session.id,
        body: input.body,
        replyToId: input.replyToId,
        mentions: input.mentions.length ? input.mentions : null,
        attachment: input.attachment || null,
      }).$returningId();
      await recordEvent({ orgId: session.orgId, userId: session.id, category: "connect", action: "MESSAGE_SENT", entity: "message", entityId: created.id, message: `Message #${created.id} · canal #${input.channelId}` });
      return { id: created.id };
    }),

  markRead: publicQuery
    .input(z.object({ channelId: z.number().int().positive(), beforeId: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      await assertChannelAccess(session, input.channelId);
      const db = getDb();
      const unread = await db.select({ id: messages.id }).from(messages)
        .where(and(eq(messages.orgId, session.orgId), eq(messages.channelId, input.channelId), gt(messages.id, 0), ne(messages.senderId, session.id), sql`id <= ${input.beforeId}`));
      if (unread.length) {
        await db.insert(messageReads).values(unread.map(row => ({ orgId: session.orgId, messageId: row.id, channelId: input.channelId, userId: session.id }))).onDuplicateKeyUpdate({ set: {} });
      }
      return { marked: unread.length };
    }),

  togglePin: publicQuery
    .input(z.object({ messageId: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      const db = getDb();
      const [message] = await db.select().from(messages).where(and(eq(messages.id, input.messageId), eq(messages.orgId, session.orgId))).limit(1);
      if (!message) throw new TRPCError({ code: "NOT_FOUND", message: "Message introuvable." });
      const { channel } = await assertChannelAccess(session, message.channelId, true);
      await db.update(messages).set({ pinned: !message.pinned }).where(and(eq(messages.id, input.messageId), eq(messages.orgId, session.orgId)));
      await recordEvent({ orgId: session.orgId, userId: session.id, category: "connect", action: message.pinned ? "MESSAGE_UNPINNED" : "MESSAGE_PINNED", entity: "message", entityId: input.messageId, message: `Canal ${channel.name}` });
      return { pinned: !message.pinned };
    }),

  socialLinks: publicQuery.query(async ({ ctx }) => {
    const session = await requireAuth(ctx.req);
    return getDb().select().from(socialLinks).where(eq(socialLinks.orgId, session.orgId)).orderBy(asc(socialLinks.position));
  }),

  saveSocialLink: publicQuery
    .input(z.object({ provider: z.string().trim().min(2).max(40), url: z.string().trim().url().max(300), enabled: z.boolean().default(true), position: z.number().int().min(0).max(99).default(0) }))
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      if (session.role !== "owner" && session.role !== "admin") throw new TRPCError({ code: "FORBIDDEN", message: "Réservé au owner/admin." });
      await getDb().insert(socialLinks).values({ orgId: session.orgId, ...input }).onDuplicateKeyUpdate({ set: { url: input.url, enabled: input.enabled, position: input.position } });
      await recordEvent({ orgId: session.orgId, userId: session.id, category: "connect", action: "SOCIAL_LINK_SAVED", entity: "social", entityId: 0, message: `${input.provider} → ${input.url}` });
      return { ok: true };
    }),

  sendSignal: publicQuery
    .input(z.object({
      recipientId: z.number().int().positive(),
      kind: z.enum(["invite", "accept", "decline", "offer", "answer", "ice", "end"]),
      payload: z.unknown().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      const recipient = await getDb().select({ id: users.id }).from(users).where(and(eq(users.id, input.recipientId), eq(users.orgId, session.orgId), eq(users.active, true))).limit(1);
      if (!recipient.length) throw new TRPCError({ code: "NOT_FOUND", message: "Collaborateur introuvable." });
      const [signal] = await getDb().insert(callSignals).values({ orgId: session.orgId, senderId: session.id, recipientId: input.recipientId, kind: input.kind, payload: input.payload as never }).$returningId();
      return { id: signal.id };
    }),

  signals: publicQuery
    .input(z.object({ afterId: z.number().int().min(0).default(0) }))
    .query(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      return getDb()
        .select({ signal: callSignals, sender: users.name })
        .from(callSignals)
        .innerJoin(users, eq(users.id, callSignals.senderId))
        .where(and(eq(callSignals.orgId, session.orgId), eq(callSignals.recipientId, session.id), gt(callSignals.id, input.afterId)))
        .orderBy(asc(callSignals.id))
        .limit(100);
    }),
});
