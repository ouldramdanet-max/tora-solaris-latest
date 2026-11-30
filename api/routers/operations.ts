import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { createRouter } from "../middleware";
import { protectedQuery as publicQuery } from "../access";
import { getDb } from "../queries/connection";
import { randomUUID } from "node:crypto";
import { employees, organizations, workflows } from "@db/schema";
import { generateNextMatricule } from "./identity-engine";
import { requireAdmin, requireAuth } from "../local-auth";
import { recordEvent } from "../audit";
import {
  professionalDomainFor,
} from "@contracts/professional-domains";
import { professionalDomainIdFor } from "@contracts/access-control";

export const peopleRouter = createRouter({
  list: publicQuery.query(async ({ ctx }) => {
    const session = await requireAuth(ctx.req);
    const rows = await getDb()
      .select()
      .from(employees)
      .where(eq(employees.orgId, session.orgId))
      .orderBy(employees.name)
      .limit(1000);
    if (session.role === "owner") return rows;
    const myDomain = professionalDomainIdFor(session);
    // EPI-capable specialties manage equipment attribution across teams.
    const broadAccess = ["stock", "administration", "operations", "direction"].includes(myDomain);
    if (broadAccess) return rows;
    return rows.filter(
      person => professionalDomainFor(person.jobTitle, person.department).id === myDomain
    );
  }),
  create: publicQuery
    .input(
      z.object({
        employeeNo: z.string().trim().max(60).optional(),
        phone: z.string().trim().max(40).optional(),
        name: z.string().trim().min(2).max(160),
        jobTitle: z.string().trim().min(2).max(140),
        department: z.string().trim().min(2).max(140),
        company: z.string().trim().min(2).max(100).default("BETOBAG"),
        site: z.string().trim().min(2).max(120),
        email: z.string().trim().email().optional().or(z.literal("")),
        status: z.enum(["active", "dual_department", "supervisor", "on_leave", "suspended", "exited", "rehired", "inactive"]).default("active"),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      const db = getDb();
      const [org] = await db.select({ name: organizations.name }).from(organizations).where(eq(organizations.id, session.orgId)).limit(1);
      const matricule = await generateNextMatricule(session.orgId, org?.name || input.company || "TOR");
      const [created] = await db
        .insert(employees)
        .values({
          ...input,
          employeeUuid: randomUUID(),
          matricule,
          employeeNo: input.employeeNo?.trim() || matricule,
          phone: input.phone || null,
          email: input.email || null,
          orgId: session.orgId,
          verificationStatus: "verified",
        })
        .$returningId();
      await recordEvent({
        orgId: session.orgId,
        userId: session.id,
        category: "rh",
        action: "EMPLOYEE_CREATED",
        entity: "employee",
        entityId: created.id,
        message: `${input.name} · ${input.jobTitle} · ${input.site}`,
      });
      return { id: created.id };
    }),
  updateStatus: publicQuery
    .input(
      z.object({
        id: z.number().int().positive(),
        status: z.enum(["active", "dual_department", "supervisor", "on_leave", "suspended", "exited", "rehired", "inactive"]),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      await getDb()
        .update(employees)
        .set({ status: input.status })
        .where(
          and(eq(employees.id, input.id), eq(employees.orgId, session.orgId))
        );
      await recordEvent({
        orgId: session.orgId,
        userId: session.id,
        category: "rh",
        action: "EMPLOYEE_STATUS",
        entity: "employee",
        entityId: input.id,
        message: `Statut collaborateur #${input.id} → ${input.status}`,
      });
      return { ok: true };
    }),
  updateVerification: publicQuery
    .input(
      z.object({
        id: z.number().int().positive(),
        verificationStatus: z.enum(["verified", "needs_review"]),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      requireAdmin(session);
      await getDb()
        .update(employees)
        .set({ verificationStatus: input.verificationStatus })
        .where(
          and(eq(employees.id, input.id), eq(employees.orgId, session.orgId))
        );
      await recordEvent({
        orgId: session.orgId,
        userId: session.id,
        category: "rh",
        action: "EMPLOYEE_VERIFICATION",
        entity: "employee",
        entityId: input.id,
        message: `Vérification RH #${input.id} → ${input.verificationStatus}`,
      });
      return { ok: true };
    }),
});

export const workflowRouter = createRouter({
  list: publicQuery.query(async ({ ctx }) => {
    const session = await requireAuth(ctx.req);
    return getDb()
      .select()
      .from(workflows)
      .where(eq(workflows.orgId, session.orgId))
      .orderBy(desc(workflows.createdAt))
      .limit(300);
  }),
  create: publicQuery
    .input(
      z.object({
        title: z.string().trim().min(3).max(240),
        module: z.string().trim().min(1).max(80),
        priority: z.enum(["low", "medium", "high", "critical"]),
        assignee: z.string().trim().max(140).optional(),
        dueDate: z.string().max(10).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      const [created] = await getDb()
        .insert(workflows)
        .values({ ...input, orgId: session.orgId, createdBy: session.id })
        .$returningId();
      await recordEvent({
        orgId: session.orgId,
        userId: session.id,
        category: input.module,
        action: "WORKFLOW_CREATED",
        entity: "workflow",
        entityId: created.id,
        message: `${input.title} · ${input.priority}`,
      });
      return { id: created.id };
    }),
  updateStatus: publicQuery
    .input(
      z.object({
        id: z.number().int().positive(),
        status: z.enum(["pending", "in_progress", "done", "cancelled"]),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const session = await requireAuth(ctx.req);
      await getDb()
        .update(workflows)
        .set({ status: input.status, updatedAt: new Date() })
        .where(
          and(eq(workflows.id, input.id), eq(workflows.orgId, session.orgId))
        );
      await recordEvent({
        orgId: session.orgId,
        userId: session.id,
        category: "workflow",
        action: "WORKFLOW_STATUS",
        entity: "workflow",
        entityId: input.id,
        message: `Workflow #${input.id} → ${input.status}`,
      });
      return { ok: true };
    }),
});

