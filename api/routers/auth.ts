import { randomBytes, randomUUID } from "node:crypto";
import { and, asc, eq, inArray } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { createRouter, publicQuery } from "../middleware";
import { protectedQuery } from "../access";
import { getDb } from "../queries/connection";
import {
  channels,
  employees,
  moduleRecords,
  organizations,
  stockItems,
  users,
  workflows,
} from "@db/schema";
import {
  createSession,
  destroySession,
  getSession,
  getSessionForUser,
  hashPassword,
  requireAdmin,
  requireAuth,
  verifyPassword,
} from "../local-auth";
import { recordEvent } from "../audit";
import { professionalDomainFor } from "@contracts/professional-domains";
import { professionalDomainIdFor } from "@contracts/access-control";
import { INDUSTRIES } from "@contracts/industries";
import { readWorkspaceState, writeWorkspaceState } from "../workspaces";
import { isBetobagOrganization, restoreBetobagCatalog } from "../canonical-catalog";

// ARCHITECT_SOVEREIGNTY_GUARD_V1
const ARCHITECT_EMAIL = "ouldramdanet@gmail.com";
function isArchitectUser(user: any): boolean {
  return String(user?.email || "").trim().toLowerCase() === ARCHITECT_EMAIL;
}

const credentials = z.object({
  email: z.string().trim().email("Adresse e-mail invalide").max(320),
  password: z.string().min(8, "8 caractères minimum").max(128),
});

async function seedOrganization(orgId: number, ownerId: number) {
  const db = getDb();
  await db.insert(stockItems).values([
    {
      orgId,
      reference: "CO0101010303001",
      designation: "Flexible 4M DN 125 double embout",
      category: "Consommables",
      unit: "U",
      quantity: 18,
      minStock: 6,
      site: "Magasin central",
    },
    {
      orgId,
      reference: "GRAN-0-15",
      designation: "Gravier concassé 0/15",
      category: "Granulats",
      unit: "T",
      quantity: 240,
      minStock: 80,
      site: "Centrale Tabainet",
    },
    {
      orgId,
      reference: "EPI-CASQUE-01",
      designation: "Casque de protection avec jugulaire",
      category: "EPI",
      unit: "U",
      quantity: 4,
      minStock: 12,
      site: "Magasin central",
    },
    {
      orgId,
      reference: "CIM-CPJ42.5",
      designation: "Ciment CPJ 42,5",
      category: "Liant",
      unit: "T",
      quantity: 64,
      minStock: 30,
      site: "Silo principal",
    },
  ]);
  await db.insert(employees).values([
    {
      orgId,
      employeeNo: "RH-0001",
      name: "Nacer Aït Menguellet",
      jobTitle: "Magasinier",
      department: "Magasin",
      site: "Tabainet",
      status: "active",
    },
    {
      orgId,
      employeeNo: "RH-0002",
      name: "Samira Benali",
      jobTitle: "Responsable administrative",
      department: "Administration",
      site: "Siège",
      status: "active",
    },
    {
      orgId,
      employeeNo: "RH-0003",
      name: "Yacine Mansouri",
      jobTitle: "Mécanicien",
      department: "Maintenance",
      site: "Atelier central",
      status: "on_leave",
    },
  ]);
  await db.insert(workflows).values([
    {
      orgId,
      title: "Valider le seuil de sécurité des EPI",
      module: "stock",
      priority: "high",
      status: "pending",
      assignee: "Responsable magasin",
      createdBy: ownerId,
    },
    {
      orgId,
      title: "Planifier la révision du camion benne 024",
      module: "maint",
      priority: "medium",
      status: "in_progress",
      assignee: "Yacine Mansouri",
      createdBy: ownerId,
    },
  ]);
  await db.insert(channels).values([
    { orgId, name: "Coordination générale", kind: "department" },
    { orgId, name: "Magasin & achats", kind: "department" },
    { orgId, name: "Projet Centrale Tabainet", kind: "project" },
  ]);
  await db.insert(moduleRecords).values([
    {
      orgId,
      module: "police",
      title: "Pesée camion — tournée initiale",
      reference: "PS-0001",
      status: "validated",
      createdBy: ownerId,
      data: { vehicle: "024-116-16", net: "28.4 T" },
    },
    {
      orgId,
      module: "maint",
      title: "Inspection préventive groupe électrogène",
      reference: "INT-0001",
      status: "in_progress",
      createdBy: ownerId,
    },
  ]);
  await recordEvent({
    orgId,
    userId: ownerId,
    category: "system",
    action: "ORGANIZATION_CREATED",
    entity: "organization",
    entityId: orgId,
    message: "Espace de travail initialisé avec les moteurs TORA.",
  });
}

export const authRouter = createRouter({
  me: publicQuery.query(async ({ ctx }) => getSession(ctx.req)),

  register: publicQuery
    .input(
      z.object({
        workspaceType: z.enum(["individual", "enterprise"]).default("enterprise"),
        organization: z.string().trim().max(160).optional(),
        activity: z.string().trim().max(160).optional(),
        name: z.string().trim().min(2).max(140),
        email: z.string().trim().email().max(320),
        password: z.string().min(8).max(128),
        jobTitle: z.string().trim().max(140).optional(),
      }).superRefine((input, context) => {
        if (input.workspaceType === "enterprise" && (input.organization?.length || 0) < 2) {
          context.addIssue({
            code: "custom",
            path: ["organization"],
            message: "Le nom de l’organisation est requis pour un espace entreprise.",
          });
        }
      })
    )
    .mutation(async ({ ctx, input }) => {
      const email = input.email.toLowerCase();
      const existing = await getDb()
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, email))
        .limit(1);
      if (existing.length)
        throw new TRPCError({
          code: "CONFLICT",
          message: "Un compte utilise déjà cet e-mail.",
        });
      const slug = `org-${randomBytes(5).toString("hex")}`;
      const organizationName = input.workspaceType === "individual"
        ? `Espace personnel · ${input.name}`
        : input.organization!.trim();
      const result = await getDb().transaction(async tx => {
        const [organization] = await tx
          .insert(organizations)
          .values({
            name: organizationName,
            slug,
            activity: input.workspaceType === "individual" ? "Espace personnel TORA" : input.activity,
          })
          .$returningId();
        const [owner] = await tx
          .insert(users)
          .values({
            orgId: organization.id,
            universalId: randomUUID(),
            name: input.name,
            email,
            passwordHash: hashPassword(input.password),
            role: "owner",
            jobTitle: input.jobTitle || (input.workspaceType === "individual" ? "Compte universel" : "Direction générale"),
            lastLoginAt: new Date(),
          })
          .$returningId();
        return { organizationId: organization.id, ownerId: owner.id };
      });
      if (input.workspaceType === "enterprise") {
        await seedOrganization(result.organizationId, result.ownerId);
        if (isBetobagOrganization(organizationName)) {
          await restoreBetobagCatalog(result.organizationId, result.ownerId);
        }
      } else {
        // A personal Universal account starts with an empty private container.
        // No ERP demonstration items or employees are fabricated for the user.
        await recordEvent({
          orgId: result.organizationId,
          userId: result.ownerId,
          category: "system",
          action: "UNIVERSAL_ACCOUNT_CREATED",
          entity: "user",
          entityId: result.ownerId,
          message: "Compte TORA Universal individuel créé avec un espace personnel vide.",
        });
      }
      await createSession(result.ownerId, ctx.req, ctx.resHeaders);
      return getSessionForUser(result.ownerId);
    }),

  login: publicQuery.input(credentials).mutation(async ({ ctx, input }) => {
    const email = input.email.toLowerCase();
    const rows = await getDb()
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    const user = rows[0];
    if (
      !user ||
      !user.active ||
      !verifyPassword(input.password, user.passwordHash)
    ) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "E-mail ou mot de passe incorrect.",
      });
    }
    await getDb()
      .update(users)
      .set({ lastLoginAt: new Date() })
      .where(eq(users.id, user.id));
    const session = await getSessionForUser(user.id);
    if (session && isBetobagOrganization(session.organization.name)) {
      await restoreBetobagCatalog(session.orgId, session.id);
    }
    await createSession(user.id, ctx.req, ctx.resHeaders);
    return session;
  }),

  logout: publicQuery.mutation(async ({ ctx }) => {
    const session = await getSession(ctx.req);
    if (session)
      await recordEvent({
        orgId: session.orgId,
        userId: session.id,
        category: "auth",
        action: "LOGOUT",
        entity: "user",
        entityId: session.id,
        message: `${session.name} a fermé sa session.`,
      });
    await destroySession(ctx.req, ctx.resHeaders);
    return { ok: true };
  }),

  users: protectedQuery.query(async ({ ctx }) => {
    const session = await requireAuth(ctx.req);
    const rows = await getDb()
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        jobTitle: users.jobTitle,
        active: users.active,
        lastLoginAt: users.lastLoginAt,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.orgId, session.orgId))
      .orderBy(asc(users.createdAt));
    // A specialty manager only sees (and can lock) accounts of their own domain.
    if (session.role === "manager") {
      const myDomain = professionalDomainIdFor(session);
      return rows.filter(
        row => row.id === session.id || professionalDomainFor(row.jobTitle || "").id === myDomain
      );
    }
    return rows;
  }),

  createUser: protectedQuery
    .input(
      z.object({
        name: z.string().trim().min(2).max(140),
        email: z.string().trim().email().max(320),
        role: z.enum(["admin", "manager", "member"]),
        jobTitle: z.string().trim().max(140).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      requireAdmin(session);
      const email = input.email.toLowerCase();
      const existing = await getDb()
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, email))
        .limit(1);
      if (existing.length)
        throw new TRPCError({
          code: "CONFLICT",
          message: "Cet e-mail existe déjà.",
        });
      const temporaryPassword = `Tora-${randomBytes(4).toString("hex")}!`;
      const [created] = await getDb()
        .insert(users)
        .values({
          orgId: session.orgId,
          name: input.name,
          email,
          role: input.role,
          jobTitle: input.jobTitle,
          passwordHash: hashPassword(temporaryPassword),
        })
        .$returningId();
      await recordEvent({
        orgId: session.orgId,
        userId: session.id,
        category: "security",
        action: "USER_CREATED",
        entity: "user",
        entityId: created.id,
        message: `${session.name} a créé le compte ${input.name} (${input.role}).`,
      });
      return { id: created.id, temporaryPassword };
    }),

  setActive: protectedQuery
    .input(
      z.object({
        userId: z.number().int().positive(),
        active: z.boolean(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      if (input.userId === session.id)
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Vous ne pouvez pas verrouiller votre propre compte.",
        });
      if (!["owner", "admin", "manager"].includes(session.role))
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Seuls le propriétaire, les administrateurs et les responsables de spécialité peuvent verrouiller des comptes.",
        });
      const [target] = await getDb()
        .select()
        .from(users)
        .where(and(eq(users.id, input.userId), eq(users.orgId, session.orgId)))
        .limit(1);
      if (!target)
        throw new TRPCError({ code: "NOT_FOUND", message: "Compte introuvable." });
      if (target.role === "owner")
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Le compte propriétaire ne peut pas être verrouillé.",
        });
      if (session.role === "manager") {
        if (target.role === "admin")
          throw new TRPCError({
            code: "FORBIDDEN",
            message: "Un responsable de spécialité ne peut pas verrouiller un administrateur.",
          });
        const myDomain = professionalDomainIdFor(session);
        const targetDomain = professionalDomainFor(target.jobTitle || "").id;
        if (targetDomain !== myDomain)
          throw new TRPCError({
            code: "FORBIDDEN",
            message: "Vous ne pouvez verrouiller que les comptes de votre propre spécialité.",
          });
      }
      await getDb()
        .update(users)
        .set({ active: input.active })
        .where(and(eq(users.id, input.userId), eq(users.orgId, session.orgId)));
      await recordEvent({
        orgId: session.orgId,
        userId: session.id,
        category: "security",
        action: input.active ? "USER_UNLOCKED" : "USER_LOCKED",
        entity: "user",
        entityId: input.userId,
        message: `${session.name} ${input.active ? "a déverrouillé" : "a verrouillé"} le compte ${target.name} (${target.email}).`,
      });
      return { ok: true };
    }),

  updateRole: protectedQuery
    .input(
      z.object({
        userId: z.number().int().positive(),
        role: z.enum(["admin", "manager", "member"]),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      requireAdmin(session);
      if (input.userId === session.id)
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Vous ne pouvez pas modifier votre propre rôle.",
        });
      await getDb()
        .update(users)
        .set({ role: input.role })
        .where(and(eq(users.id, input.userId), eq(users.orgId, session.orgId)));
      await recordEvent({
        orgId: session.orgId,
        userId: session.id,
        category: "security",
        action: "ROLE_UPDATED",
        entity: "user",
        entityId: input.userId,
        message: `Rôle utilisateur #${input.userId} modifié en ${input.role}.`,
      });
      return { ok: true };
    }),

  // TORA UNIVERSAL — Enterprise Intelligence selector.
  // Lists only the workspaces the user owns or belongs to; the global company
  // directory itself is public reference data searched on the client.
  workspaces: protectedQuery.query(async ({ ctx }) => {
    const session = await requireAuth(ctx.req);
    const state = await readWorkspaceState(session.id);
    const homeRows = await getDb()
      .select({ orgId: users.orgId, role: users.role })
      .from(users)
      .where(eq(users.id, session.id))
      .limit(1);
    const home = homeRows[0];
    if (!home) throw new TRPCError({ code: "UNAUTHORIZED", message: "Compte introuvable." });
    const entries = [
      { orgId: home.orgId, role: home.role },
      ...state.memberships.filter(entry => entry.orgId !== home.orgId),
    ];
    const orgRows = await getDb()
      .select()
      .from(organizations)
      .where(inArray(organizations.id, entries.map(entry => entry.orgId)));
    return entries.flatMap(entry => {
      const organization = orgRows.find(org => org.id === entry.orgId);
      if (!organization) return [];
      return [{
        orgId: entry.orgId,
        role: entry.role,
        active: entry.orgId === session.orgId,
        organization: {
          id: organization.id,
          name: organization.name,
          activity: organization.activity,
          country: organization.country,
        },
      }];
    });
  }),

  switchWorkspace: protectedQuery
    .input(z.object({ orgId: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      const homeRows = await getDb()
        .select({ orgId: users.orgId })
        .from(users)
        .where(eq(users.id, session.id))
        .limit(1);
      const state = await readWorkspaceState(session.id);
      const allowed =
        input.orgId === homeRows[0]?.orgId ||
        state.memberships.some(entry => entry.orgId === input.orgId);
      if (!allowed)
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Vous n'êtes pas membre de cet espace. Demandez une invitation à son responsable.",
        });
      await writeWorkspaceState(session.id, { ...state, activeOrgId: input.orgId });
      await recordEvent({
        orgId: input.orgId,
        userId: session.id,
        category: "auth",
        action: "WORKSPACE_SWITCHED",
        entity: "organization",
        entityId: input.orgId,
        message: `${session.name} a activé cet espace via le sélecteur TORA UNIVERSAL.`,
      });
      return getSession(ctx.req);
    }),

  createWorkspace: protectedQuery
    .input(
      z.object({
        name: z.string().trim().min(2).max(160),
        country: z.string().trim().min(2).max(80),
        industry: z.string().trim().max(40),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      const homeRows = await getDb()
        .select({ orgId: users.orgId, role: users.role })
        .from(users)
        .where(eq(users.id, session.id))
        .limit(1);
      if (homeRows[0]?.role !== "owner")
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "La création d'un espace entreprise est réservée au propriétaire.",
        });
      const profile = INDUSTRIES.find(item => item.id === input.industry);
      if (!profile)
        throw new TRPCError({ code: "BAD_REQUEST", message: "Secteur économique inconnu." });
      const existing = await getDb()
        .select({ id: organizations.id })
        .from(organizations)
        .where(eq(organizations.name, input.name))
        .limit(1);
      if (existing.length)
        throw new TRPCError({
          code: "CONFLICT",
          message: "Cette entreprise possède déjà un espace TORA isolé. Demandez une invitation à son responsable.",
        });
      const slug = `org-${randomBytes(5).toString("hex")}`;
      const [created] = await getDb()
        .insert(organizations)
        .values({ name: input.name, slug, activity: profile.fr, country: input.country.toUpperCase() })
        .$returningId();
      // New environments start empty: the company's own managers enter their data.
      const state = await readWorkspaceState(session.id);
      const memberships = [
        ...state.memberships.filter(entry => entry.orgId !== created.id),
        { orgId: created.id, role: "owner" as const },
      ];
      await writeWorkspaceState(session.id, { activeOrgId: created.id, memberships });
      await recordEvent({
        orgId: created.id,
        userId: session.id,
        category: "system",
        action: "ORGANIZATION_CREATED",
        entity: "organization",
        entityId: created.id,
        message: `Espace ${input.name} créé via le sélecteur TORA UNIVERSAL (${profile.fr}). Environnement vide et isolé.`,
      });
      return getSession(ctx.req);
    }),
  changePassword: protectedQuery
    .input(
      z.object({
        currentPassword: z.string().min(1, "Mot de passe actuel requis."),
        newPassword: z.string().min(8, "8 caractères minimum.").max(128, "128 caractères maximum."),
      })
    )
    .mutation(async (opts) => {
      const input = opts.input;
      const sess = opts.session ?? opts.ctx?.session ?? (opts.ctx?.req ? await getSession(opts.ctx.req) : null);
      const sessionUserId = sess?.id ?? sess?.userId;
      const sessionOrgId = sess?.orgId ?? sess?.activeOrgId;

      if (!sessionUserId) {
        throw new TRPCError({ code: "UNAUTHORIZED", message: "Session invalide." });
      }

      if (input.currentPassword === input.newPassword) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Le nouveau mot de passe doit être différent de l'ancien.",
        });
      }

      const db = getDb();
      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.id, sessionUserId));

      if (!user || !user.passwordHash || !verifyPassword(input.currentPassword, user.passwordHash)) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Le mot de passe actuel est incorrect.",
        });
      }

      const nextHash = hashPassword(input.newPassword);
      await db
        .update(users)
        .set({ passwordHash: nextHash })
        .where(eq(users.id, user.id));

      if (typeof recordEvent === "function") {
        await recordEvent({
          orgId: sessionOrgId ?? user.orgId,
          userId: user.id,
          category: "security",
          action: "PASSWORD_CHANGED",
          entity: "user",
          entityId: user.id,
          message: (user.name || user.email || "Utilisateur") + " a modifié son mot de passe depuis Paramètres.",
        });
      }

      return { ok: true };
    }),
});

