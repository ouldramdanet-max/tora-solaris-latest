import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { getDb } from "./queries/connection";
import { organizations, sessions, users } from "@db/schema";
import { readWorkspaceState } from "./workspaces";

export const SESSION_COOKIE = "tora_nexus_session";
const SESSION_SECONDS = 60 * 60 * 24 * 14;

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password: string, stored: string) {
  const [scheme, salt, expected] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !expected) return false;
  const actual = scryptSync(password, salt, 64);
  const expectedBuffer = Buffer.from(expected, "hex");
  return expectedBuffer.length === actual.length && timingSafeEqual(actual, expectedBuffer);
}

function parseCookies(header: string | null) {
  const result: Record<string, string> = {};
  for (const part of header?.split(";") ?? []) {
    const index = part.indexOf("=");
    if (index > 0) result[part.slice(0, index).trim()] = decodeURIComponent(part.slice(index + 1).trim());
  }
  return result;
}

function digest(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export type AuthSession = {
  id: number;
  orgId: number;
  name: string;
  email: string;
  role: "owner" | "admin" | "manager" | "member";
  jobTitle: string | null;
  organization: {
    id: number;
    name: string;
    slug: string;
    activity: string | null;
    country: string;
  };
};

type HomeSessionRow = {
  user: typeof users.$inferSelect;
  organization: typeof organizations.$inferSelect;
};

/**
 * Resolves the active TORA UNIVERSAL workspace. The home organization is the
 * default; another organization is used only when the user holds an explicit
 * membership for it. All downstream queries stay isolated by this orgId.
 */
async function resolveWorkspace(row: HomeSessionRow): Promise<AuthSession> {
  const base: AuthSession = {
    id: row.user.id,
    orgId: row.user.orgId,
    name: row.user.name,
    email: row.user.email,
    role: row.user.role,
    jobTitle: row.user.jobTitle,
    organization: row.organization,
  };
  const state = await readWorkspaceState(row.user.id);
  if (!state.activeOrgId || state.activeOrgId === row.user.orgId) return base;
  const membership = state.memberships.find(entry => entry.orgId === state.activeOrgId);
  if (!membership) return base;
  const orgRows = await getDb()
    .select()
    .from(organizations)
    .where(eq(organizations.id, membership.orgId))
    .limit(1);
  const organization = orgRows[0];
  if (!organization) return base;
  return { ...base, orgId: organization.id, role: membership.role, organization };
}

export async function getSession(req: Request): Promise<AuthSession | null> {
  const token = parseCookies(req.headers.get("cookie"))[SESSION_COOKIE];
  if (!token) return null;
  const db = getDb();
  const rows = await db.select({ user: users, organization: organizations })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .innerJoin(organizations, eq(organizations.id, users.orgId))
    .where(and(eq(sessions.tokenHash, digest(token)), gt(sessions.expiresAt, new Date()), eq(users.active, true)))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  return resolveWorkspace(row);
}

export async function getSessionForUser(userIdValue: number): Promise<AuthSession | null> {
  const rows = await getDb().select({ user: users, organization: organizations })
    .from(users)
    .innerJoin(organizations, eq(organizations.id, users.orgId))
    .where(and(eq(users.id, userIdValue), eq(users.active, true)))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  return resolveWorkspace(row);
}

export async function requireAuth(req: Request) {
  const session = await getSession(req);
  if (!session) throw new TRPCError({ code: "UNAUTHORIZED", message: "Session expirée. Connectez-vous à nouveau." });
  return session;
}

function isSecureRequest(req: Request) {
  const forwardedProto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  return forwardedProto === "https" || new URL(req.url).protocol === "https:";
}

function sessionCookieAttributes(req: Request) {
  // The app can run inside the cross-site preview iframe. Lax cookies are then
  // withheld, so a successful login appears to do nothing. None + Secure allows
  // the embedded session; Partitioned also supports browsers that block legacy
  // third-party cookies. Plain local HTTP development keeps the stricter default.
  return isSecureRequest(req)
    ? "SameSite=None; Secure; Partitioned"
    : "SameSite=Lax";
}

export async function createSession(userIdValue: number, req: Request, resHeaders: Headers) {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_SECONDS * 1000);
  await getDb().insert(sessions).values({ tokenHash: digest(token), userId: userIdValue, expiresAt });
  resHeaders.set("Set-Cookie", `${SESSION_COOKIE}=${token}; HttpOnly; Path=/; ${sessionCookieAttributes(req)}; Max-Age=${SESSION_SECONDS}`);
}

export async function destroySession(req: Request, resHeaders: Headers) {
  const token = parseCookies(req.headers.get("cookie"))[SESSION_COOKIE];
  if (token) await getDb().delete(sessions).where(eq(sessions.tokenHash, digest(token)));
  resHeaders.set("Set-Cookie", `${SESSION_COOKIE}=; HttpOnly; Path=/; ${sessionCookieAttributes(req)}; Max-Age=0`);
}

export function requireAdmin(session: AuthSession) {
  if (!["owner", "admin"].includes(session.role)) {
    throw new TRPCError({ code: "FORBIDDEN", message: "Cette action est réservée aux administrateurs." });
  }
}


export async function createFounderSession(req: Request, resHeaders: Headers): Promise<AuthSession | null> {
  const db = getDb();
  const ownerRows = await db.select({ user: users, organization: organizations })
    .from(users)
    .innerJoin(organizations, eq(organizations.id, users.orgId))
    .where(and(eq(users.role, "owner"), eq(users.active, true)))
    .limit(1);
  const row = ownerRows[0];
  if (!row) return null;
  await createSession(row.user.id, req, resHeaders);
  return resolveWorkspace(row);
}
