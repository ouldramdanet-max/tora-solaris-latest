import { randomUUID } from "node:crypto";
import { and, desc, eq, like, or, sql } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { createRouter, publicQuery } from "../middleware";
import { protectedQuery } from "../access";
import { getDb } from "../queries/connection";
import {
  departmentAccessRequests,
  employees,
  organizations,
  userMemberships,
  users,
} from "@db/schema";
import { requireAdmin, requireAuth } from "../local-auth";
import { recordEvent } from "../audit";
import { readWorkspaceState, writeWorkspaceState } from "../workspaces";

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06FF]+/g, " ")
    .trim();
}

export async function generateNextMatricule(orgId: number, companyName: string): Promise<string> {
  const db = getDb();
  const prefix = companyName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]/g, "")
    .toUpperCase()
    .slice(0, 3)
    .padEnd(3, "X");

  const rows = await db
    .select({ total: sql<number>`COUNT(*)` })
    .from(employees)
    .where(eq(employees.orgId, orgId));

  let seq = Number(rows[0]?.total ?? 0) + 1;
  while (true) {
    const candidate = `${prefix}-RH-${String(seq).padStart(6, "0")}`;
    const exists = await db
      .select({ id: employees.id })
      .from(employees)
      .where(and(eq(employees.orgId, orgId), eq(employees.matricule, candidate)))
      .limit(1);
    if (!exists.length) return candidate;
    seq += 1;
  }
}

export const identityRouter = createRouter({
  // المستوى الثاني: اكتشاف الشركات العام دون كشف البيانات الداخلية
  discoverCompanies: publicQuery
    .input(
      z.object({
        query: z.string().trim().max(120).optional().default(""),
        country: z.string().trim().max(10).optional(),
      })
    )
    .query(async ({ input }) => {
      const db = getDb();
      const filters = [];
      if (input.query.trim()) {
        const q = `%${input.query.trim().replaceAll("%", "\\%")}%`;
        filters.push(
          or(
            like(organizations.name, q),
            like(organizations.activity, q),
            like(organizations.country, q)
          )
        );
      }
      if (input.country?.trim()) {
        filters.push(eq(organizations.country, input.country.trim().toUpperCase()));
      }
      const rows = await db
        .select({
          id: organizations.id,
          name: organizations.name,
          slug: organizations.slug,
          activity: organizations.activity,
          country: organizations.country,
        })
        .from(organizations)
        .where(filters.length ? and(...filters) : undefined)
        .limit(50);

      // استبعاد المساحات الشخصية الفردية من الدليل المهني للشركات
      return rows.filter(org => !org.name.startsWith("Espace personnel"));
    }),

  // المستوى الثاني: التعرف على الهوية المهنية ومطابقتها مع سجل RH للشركة
  identifyProfessional: publicQuery
    .input(
      z.object({
        orgId: z.number().int().positive(),
        nom: z.string().trim().min(2).max(100),
        prenom: z.string().trim().min(2).max(100),
        fonction: z.string().trim().min(2).max(140),
        phone: z.string().trim().min(6).max(40),
        email: z.string().trim().email().max(320).optional().or(z.literal("")),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      const db = getDb();

      const [org] = await db
        .select()
        .from(organizations)
        .where(eq(organizations.id, input.orgId))
        .limit(1);
      if (!org) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Entreprise introuvable." });
      }

      const companyStaff = await db
        .select()
        .from(employees)
        .where(eq(employees.orgId, input.orgId));

      const fullA = normalizeText(`${input.nom} ${input.prenom}`);
      const fullB = normalizeText(`${input.prenom} ${input.nom}`);
      const cleanPhone = input.phone.replace(/\D+/g, "");

      const matched = companyStaff.find(emp => {
        const empName = normalizeText(emp.name);
        const nameMatch =
          empName === fullA ||
          empName === fullB ||
          (empName.includes(normalizeText(input.nom)) &&
            empName.includes(normalizeText(input.prenom)));
        if (!nameMatch) return false;
        if (emp.phone) {
          const empPhone = emp.phone.replace(/\D+/g, "");
          if (empPhone && cleanPhone && !empPhone.endsWith(cleanPhone.slice(-8))) {
            return false;
          }
        }
        return true;
      });

      // قاعدة الأمان: رفض أي شخص غير موجود في سجل الشركة دون كشف السجلات
      if (!matched) {
        await recordEvent({
          orgId: input.orgId,
          userId: session.id,
          category: "security",
          action: "PROFESSIONAL_IDENTITY_REJECTED",
          entity: "employee",
          message: `Tentative d'identification professionnelle rejetée pour ${input.nom} ${input.prenom}.`,
        });
        throw new TRPCError({
          code: "FORBIDDEN",
          message:
            "Identité professionnelle non reconnue dans le registre RH de cette entreprise.",
        });
      }

      if (["suspended", "exited", "inactive"].includes(matched.status)) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Votre dossier professionnel est actuellement suspendu ou inactif.",
        });
      }

      // تثبيت الهوية المزدوجة (UUID + Matricule) إن لم تكن مولّدة مسبقاً
      const employeeUuid = matched.employeeUuid || randomUUID();
      const matricule =
        matched.matricule || (await generateNextMatricule(input.orgId, org.name));

      await db
        .update(employees)
        .set({
          employeeUuid,
          matricule,
          phone: matched.phone || input.phone,
          email: matched.email || input.email || session.email,
        })
        .where(eq(employees.id, matched.id));

      // تسجيل العضوية المهنية المعزولة
      await db
        .insert(userMemberships)
        .values({
          userId: session.id,
          orgId: input.orgId,
          employeeId: matched.id,
          matricule,
          role: "member",
          allowedDepartments: [matched.department],
          active: true,
        })
        .onDuplicateKeyUpdate({
          set: {
            employeeId: matched.id,
            matricule,
            active: true,
          },
        });

      const state = await readWorkspaceState(session.id);
      const memberships = [
        ...state.memberships.filter(m => m.orgId !== input.orgId),
        { orgId: input.orgId, role: "member" as const },
      ];
      await writeWorkspaceState(session.id, {
        activeOrgId: input.orgId,
        memberships,
      });

      await recordEvent({
        orgId: input.orgId,
        userId: session.id,
        category: "rh",
        action: "PROFESSIONAL_IDENTITY_VERIFIED",
        entity: "employee",
        entityId: matched.id,
        message: `Identité professionnelle vérifiée : ${matched.name} (${matricule}) · ${matched.jobTitle}`,
      });

      return {
        verified: true,
        employeeId: matched.id,
        employeeUuid,
        matricule,
        name: matched.name,
        jobTitle: matched.jobTitle,
        department: matched.department,
        site: matched.site,
        organization: org.name,
      };
    }),

  // المستوى الثالث: طلب الانضمام إلى قسم آخر (Cross-Department Access Request)
  requestDepartmentAccess: protectedQuery
    .input(
      z.object({
        targetDepartment: z.string().trim().min(2).max(120),
        reason: z.string().trim().min(5).max(1000),
        accessType: z.enum(["temporary", "permanent"]).default("permanent"),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      const db = getDb();

      const [membership] = await db
        .select()
        .from(userMemberships)
        .where(
          and(
            eq(userMemberships.userId, session.id),
            eq(userMemberships.orgId, session.orgId)
          )
        )
        .limit(1);

      const [emp] = membership?.employeeId
        ? await db
            .select()
            .from(employees)
            .where(eq(employees.id, membership.employeeId))
            .limit(1)
        : await db
            .select()
            .from(employees)
            .where(
              and(
                eq(employees.orgId, session.orgId),
                eq(employees.name, session.name)
              )
            )
            .limit(1);

      if (!emp) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Aucun dossier employé RH lié à ce compte dans cette entreprise.",
        });
      }

      const matricule = emp.matricule || emp.employeeNo;
      const [created] = await db
        .insert(departmentAccessRequests)
        .values({
          orgId: session.orgId,
          requesterUserId: session.id,
          employeeId: emp.id,
          matricule,
          fromDepartment: emp.department,
          targetDepartment: input.targetDepartment,
          reason: input.reason,
          accessType: input.accessType,
          status: "pending",
        })
        .$returningId();

      await recordEvent({
        orgId: session.orgId,
        userId: session.id,
        category: "security",
        action: "DEPARTMENT_ACCESS_REQUESTED",
        entity: "department_access_request",
        entityId: created.id,
        message: `${emp.name} (${matricule}) demande l'accès au département ${input.targetDepartment}.`,
      });

      return { id: created.id, status: "pending" as const };
    }),

  listDepartmentRequests: protectedQuery.query(async ({ ctx }) => {
    const session = await requireAuth(ctx.req);
    const db = getDb();
    const isAdmin = ["owner", "admin", "manager"].includes(session.role);
    return db
      .select()
      .from(departmentAccessRequests)
      .where(
        isAdmin
          ? eq(departmentAccessRequests.orgId, session.orgId)
          : and(
              eq(departmentAccessRequests.orgId, session.orgId),
              eq(departmentAccessRequests.requesterUserId, session.id)
            )
      )
      .orderBy(desc(departmentAccessRequests.createdAt))
      .limit(200);
  }),

  reviewDepartmentRequest: protectedQuery
    .input(
      z.object({
        requestId: z.number().int().positive(),
        decision: z.enum(["approved", "rejected", "info_requested"]),
        reviewNote: z.string().trim().max(500).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      requireAdmin(session);
      const db = getDb();

      const [reqRow] = await db
        .select()
        .from(departmentAccessRequests)
        .where(
          and(
            eq(departmentAccessRequests.id, input.requestId),
            eq(departmentAccessRequests.orgId, session.orgId)
          )
        )
        .limit(1);

      if (!reqRow) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Demande introuvable." });
      }

      await db
        .update(departmentAccessRequests)
        .set({
          status: input.decision,
          reviewedBy: session.id,
          reviewNote: input.reviewNote || null,
          updatedAt: new Date(),
        })
        .where(eq(departmentAccessRequests.id, reqRow.id));

      if (input.decision === "approved") {
        const [mem] = await db
          .select()
          .from(userMemberships)
          .where(
            and(
              eq(userMemberships.userId, reqRow.requesterUserId),
              eq(userMemberships.orgId, session.orgId)
            )
          )
          .limit(1);
        const currentDepts = Array.isArray(mem?.allowedDepartments)
          ? (mem.allowedDepartments as string[])
          : [reqRow.fromDepartment];
        const nextDepts = Array.from(new Set([...currentDepts, reqRow.targetDepartment]));
        if (mem) {
          await db
            .update(userMemberships)
            .set({ allowedDepartments: nextDepts })
            .where(eq(userMemberships.id, mem.id));
        }
        await db
          .update(employees)
          .set({ status: "dual_department" })
          .where(eq(employees.id, reqRow.employeeId));
      }

      await recordEvent({
        orgId: session.orgId,
        userId: session.id,
        category: "security",
        action: `DEPARTMENT_ACCESS_${input.decision.toUpperCase()}`,
        entity: "department_access_request",
        entityId: reqRow.id,
        message: `Demande #${reqRow.id} (${reqRow.matricule} → ${reqRow.targetDepartment}) : ${input.decision}.`,
      });

      return { ok: true, status: input.decision };
    }),
});
