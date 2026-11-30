import {
  mysqlTable,
  mysqlEnum,
  serial,
  varchar,
  text,
  timestamp,
  bigint,
  int,
  json,
  boolean,
  double,
  uniqueIndex,
  index,
} from "drizzle-orm/mysql-core";

const orgId = () =>
  bigint("org_id", { mode: "number", unsigned: true }).notNull();
const userId = (name = "user_id") =>
  bigint(name, { mode: "number", unsigned: true }).notNull();

export const organizations = mysqlTable("nexus_organizations", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 160 }).notNull(),
  slug: varchar("slug", { length: 80 }).notNull().unique(),
  activity: varchar("activity", { length: 160 }),
  country: varchar("country", { length: 80 }).default("DZ").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const users = mysqlTable(
  "nexus_users",
  {
    id: serial("id").primaryKey(),
    orgId: orgId(),
    name: varchar("name", { length: 140 }).notNull(),
    universalId: varchar("universal_id", { length: 36 }).unique(),
    email: varchar("email", { length: 320 }).notNull().unique(),
    phone: varchar("phone", { length: 40 }),
    passwordHash: text("password_hash").notNull(),
    role: mysqlEnum("role", ["owner", "admin", "manager", "member"])
      .default("member")
      .notNull(),
    jobTitle: varchar("job_title", { length: 140 }),
    active: boolean("active").default(true).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    lastLoginAt: timestamp("last_login_at"),
  },
  table => [index("nexus_users_org_idx").on(table.orgId)]
);

export const sessions = mysqlTable("nexus_sessions", {
  tokenHash: varchar("token_hash", { length: 64 }).primaryKey(),
  userId: userId(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const dashboardConfigs = mysqlTable("nexus_dashboard_configs", {
  userId: userId().primaryKey(),
  config: json("config").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const stockItems = mysqlTable(
  "nexus_stock_items",
  {
    id: serial("id").primaryKey(),
    orgId: orgId(),
    reference: varchar("reference", { length: 100 }).notNull(),
    designation: varchar("designation", { length: 240 }).notNull(),
    category: varchar("category", { length: 100 }).default("Général").notNull(),
    subcategory: varchar("subcategory", { length: 160 }),
    barcode: varchar("barcode", { length: 60 }),
    unit: varchar("unit", { length: 24 }).default("U").notNull(),
    quantity: int("quantity").default(0).notNull(),
    minStock: int("min_stock").default(0).notNull(),
    stockTracked: boolean("stock_tracked").default(true).notNull(),
    catalogStatus: mysqlEnum("catalog_status", [
      "native",
      "historical",
      "needs_review",
    ])
      .default("native")
      .notNull(),
    sourceData: json("source_data"),
    site: varchar("site", { length: 120 }).default("Magasin central").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  table => [
    uniqueIndex("nexus_stock_org_barcode_idx").on(table.orgId, table.barcode),
    index("nexus_stock_org_ref_idx").on(table.orgId, table.reference),
    index("nexus_stock_org_idx").on(table.orgId),
  ]
);

export const stockMovements = mysqlTable(
  "nexus_stock_movements",
  {
    id: serial("id").primaryKey(),
    orgId: orgId(),
    itemId: bigint("item_id", { mode: "number", unsigned: true }).notNull(),
    type: mysqlEnum("type", [
      "entry",
      "exit",
      "transfer",
      "adjustment",
    ]).notNull(),
    quantity: int("quantity").notNull(),
    fromSite: varchar("from_site", { length: 120 }),
    toSite: varchar("to_site", { length: 120 }),
    note: varchar("note", { length: 500 }),
    actorId: userId("actor_id"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  table => [index("nexus_movements_org_idx").on(table.orgId, table.createdAt)]
);

export const employees = mysqlTable(
  "nexus_employees",
  {
    id: serial("id").primaryKey(),
    orgId: orgId(),
    employeeUuid: varchar("employee_uuid", { length: 36 }).unique(),
    matricule: varchar("matricule", { length: 40 }),
    employeeNo: varchar("employee_no", { length: 60 }).notNull(),
    phone: varchar("phone", { length: 40 }),
    sourceId: varchar("source_id", { length: 80 }),
    name: varchar("name", { length: 160 }).notNull(),
    jobTitle: varchar("job_title", { length: 140 }).notNull(),
    department: varchar("department", { length: 140 }).notNull(),
    company: varchar("company", { length: 100 }).default("BETOBAG").notNull(),
    site: varchar("site", { length: 120 }).default("Siège").notNull(),
    email: varchar("email", { length: 320 }),
    verificationStatus: mysqlEnum("verification_status", [
      "verified",
      "needs_review",
    ])
      .default("verified")
      .notNull(),
    source: varchar("source", { length: 240 }),
    status: mysqlEnum("status", ["active", "dual_department", "supervisor", "on_leave", "suspended", "exited", "rehired", "inactive"])
      .default("active")
      .notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  table => [
    uniqueIndex("nexus_employee_org_matricule_idx").on(table.orgId, table.matricule),
    uniqueIndex("nexus_employee_org_no_idx").on(table.orgId, table.employeeNo),
    uniqueIndex("nexus_employee_org_source_idx").on(table.orgId, table.sourceId),
    index("nexus_employee_org_idx").on(table.orgId),
  ]
);

export const workflows = mysqlTable(
  "nexus_workflows",
  {
    id: serial("id").primaryKey(),
    orgId: orgId(),
    title: varchar("title", { length: 240 }).notNull(),
    module: varchar("module", { length: 80 }).notNull(),
    priority: mysqlEnum("priority", ["low", "medium", "high", "critical"])
      .default("medium")
      .notNull(),
    status: mysqlEnum("status", ["pending", "in_progress", "done", "cancelled"])
      .default("pending")
      .notNull(),
    assignee: varchar("assignee", { length: 140 }),
    dueDate: varchar("due_date", { length: 10 }),
    createdBy: userId("created_by"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  table => [index("nexus_workflows_org_idx").on(table.orgId, table.status)]
);

export const events = mysqlTable(
  "nexus_events",
  {
    id: serial("id").primaryKey(),
    orgId: orgId(),
    userId: bigint("user_id", { mode: "number", unsigned: true }),
    category: varchar("category", { length: 80 }).notNull(),
    action: varchar("action", { length: 100 }).notNull(),
    entity: varchar("entity", { length: 80 }).notNull(),
    entityId: varchar("entity_id", { length: 80 }),
    message: varchar("message", { length: 500 }).notNull(),
    metadata: json("metadata"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  table => [index("nexus_events_org_idx").on(table.orgId, table.createdAt)]
);

export const moduleRecords = mysqlTable(
  "nexus_module_records",
  {
    id: serial("id").primaryKey(),
    orgId: orgId(),
    module: varchar("module", { length: 80 }).notNull(),
    title: varchar("title", { length: 240 }).notNull(),
    reference: varchar("reference", { length: 100 }),
    status: varchar("status", { length: 60 }).default("pending").notNull(),
    data: json("data"),
    createdBy: userId("created_by"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  table => [index("nexus_records_org_module_idx").on(table.orgId, table.module)]
);

export const channels = mysqlTable(
  "nexus_channels",
  {
    id: serial("id").primaryKey(),
    orgId: orgId(),
    name: varchar("name", { length: 120 }).notNull(),
    kind: mysqlEnum("kind", ["department", "direct", "project"])
      .default("department")
      .notNull(),
    description: text("description"),
    icon: varchar("icon", { length: 80 }),
    adminId: bigint("admin_id", { mode: "number", unsigned: true }),
    archived: boolean("archived").notNull().default(false),
    autoDomain: varchar("auto_domain", { length: 60 }),
    directKey: varchar("direct_key", { length: 160 }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  table => [
    uniqueIndex("nexus_channels_org_name_idx").on(table.orgId, table.name),
    uniqueIndex("nexus_channels_direct_key_idx").on(table.orgId, table.directKey),
    index("nexus_channels_org_idx").on(table.orgId),
  ]
);

export const channelMembers = mysqlTable(
  "nexus_channel_members",
  {
    id: serial("id").primaryKey(),
    orgId: orgId(),
    channelId: bigint("channel_id", { mode: "number", unsigned: true }).notNull(),
    userId: userId("user_id"),
    role: mysqlEnum("role", ["member", "admin"]).notNull().default("member"),
    joinedAt: timestamp("joined_at").defaultNow().notNull(),
  },
  table => [
    uniqueIndex("nexus_channel_members_uni_idx").on(table.orgId, table.channelId, table.userId),
    index("nexus_channel_members_user_idx").on(table.orgId, table.userId),
  ]
);

export const messages = mysqlTable(
  "nexus_messages",
  {
    id: serial("id").primaryKey(),
    orgId: orgId(),
    channelId: bigint("channel_id", {
      mode: "number",
      unsigned: true,
    }).notNull(),
    senderId: userId("sender_id"),
    body: text("body").notNull(),
    replyToId: bigint("reply_to_id", { mode: "number", unsigned: true }),
    mentions: json("mentions"),
    attachment: json("attachment"),
    pinned: boolean("pinned").notNull().default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    editedAt: timestamp("edited_at"),
  },
  table => [
    index("nexus_messages_channel_idx").on(table.channelId, table.createdAt),
  ]
);

export const messageReads = mysqlTable(
  "nexus_message_reads",
  {
    id: serial("id").primaryKey(),
    orgId: orgId(),
    messageId: bigint("message_id", { mode: "number", unsigned: true }).notNull(),
    channelId: bigint("channel_id", { mode: "number", unsigned: true }).notNull(),
    userId: userId("user_id"),
    readAt: timestamp("read_at").defaultNow().notNull(),
  },
  table => [
    uniqueIndex("nexus_message_reads_uni_idx").on(table.orgId, table.messageId, table.userId),
    index("nexus_message_reads_channel_idx").on(table.orgId, table.channelId, table.userId),
  ]
);

export const socialLinks = mysqlTable(
  "nexus_social_links",
  {
    id: serial("id").primaryKey(),
    orgId: orgId(),
    provider: varchar("provider", { length: 40 }).notNull(),
    url: varchar("url", { length: 300 }).notNull(),
    enabled: boolean("enabled").notNull().default(true),
    position: int("position").notNull().default(0),
  },
  table => [uniqueIndex("nexus_social_org_provider_idx").on(table.orgId, table.provider)],
);

export const callSignals = mysqlTable(
  "nexus_call_signals",
  {
    id: serial("id").primaryKey(),
    orgId: orgId(),
    senderId: userId("sender_id"),
    recipientId: userId("recipient_id"),
    kind: varchar("kind", { length: 40 }).notNull(),
    payload: json("payload"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  table => [
    index("nexus_signals_recipient_idx").on(table.recipientId, table.id),
  ]
);

export const productionPlants = mysqlTable(
  "nexus_production_plants",
  {
    id: serial("id").primaryKey(),
    orgId: orgId(),
    plantKey: varchar("plant_key", { length: 60 }).notNull(),
    label: varchar("label", { length: 160 }).notNull(),
    site: varchar("site", { length: 120 }).notNull(),
    brand: varchar("brand", { length: 120 }).default("À confirmer").notNull(),
    active: boolean("active").default(false).notNull(),
    source: varchar("source", { length: 240 }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  table => [
    uniqueIndex("nexus_plants_org_key_idx").on(table.orgId, table.plantKey),
    index("nexus_plants_org_idx").on(table.orgId),
  ]
);

export const productionBatches = mysqlTable(
  "nexus_production_batches",
  {
    id: serial("id").primaryKey(),
    orgId: orgId(),
    plantId: bigint("plant_id", { mode: "number", unsigned: true }).notNull(),
    productionDate: varchar("production_date", { length: 10 }).notNull(),
    formulaCode: varchar("formula_code", { length: 60 }).notNull(),
    volumeM3: double("volume_m3").notNull(),
    cementKg: double("cement_kg").default(0).notNull(),
    sandKg: double("sand_kg").default(0).notNull(),
    gravelKg: double("gravel_kg").default(0).notNull(),
    waterL: double("water_l").default(0).notNull(),
    additivesL: double("additives_l").default(0).notNull(),
    clientName: varchar("client_name", { length: 120 }),
    orderRef: varchar("order_ref", { length: 120 }),
    operatorName: varchar("operator_name", { length: 120 }),
    deliveryRef: varchar("delivery_ref", { length: 120 }),
    note: text("note"),
    sourceType: varchar("source_type", { length: 40 }).default("manual").notNull(),
    createdBy: userId("created_by"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  table => [
    index("nexus_batches_org_date_idx").on(table.orgId, table.productionDate),
    index("nexus_batches_plant_idx").on(table.plantId),
  ]
);

export const equipmentResources = mysqlTable(
  "nexus_equipment_resources",
  {
    id: serial("id").primaryKey(),
    orgId: orgId(),
    resourceNo: varchar("resource_no", { length: 80 }).notNull(),
    name: varchar("name", { length: 180 }).notNull(),
    kind: mysqlEnum("kind", ["equipment", "site"])
      .default("equipment")
      .notNull(),
    site: varchar("site", { length: 120 }).notNull(),
    active: boolean("active").default(true).notNull(),
    metadata: json("metadata"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  table => [
    uniqueIndex("nexus_resources_org_no_idx").on(table.orgId, table.resourceNo),
    index("nexus_resources_org_idx").on(table.orgId),
  ]
);

export const equipmentAssignments = mysqlTable(
  "nexus_equipment_assignments",
  {
    id: serial("id").primaryKey(),
    orgId: orgId(),
    employeeId: bigint("employee_id", { mode: "number", unsigned: true }).notNull(),
    resourceId: bigint("resource_id", { mode: "number", unsigned: true }).notNull(),
    role: mysqlEnum("role", [
      "operator",
      "mechanic",
      "technician",
      "manager",
      "assigned",
      "member",
    ]).notNull(),
    startedAt: timestamp("started_at").defaultNow().notNull(),
    endedAt: timestamp("ended_at"),
    createdBy: userId("created_by"),
  },
  table => [
    index("nexus_assignments_employee_idx").on(table.employeeId, table.endedAt),
    index("nexus_assignments_resource_idx").on(table.resourceId, table.endedAt),
    index("nexus_assignments_org_idx").on(table.orgId),
  ]
);

export const ownerReferences = mysqlTable(
  "nexus_owner_references",
  {
    id: serial("id").primaryKey(),
    orgId: orgId(),
    sourceId: varchar("source_id", { length: 100 }).notNull(),
    company: varchar("company", { length: 100 }).notNull(),
    displayName: varchar("display_name", { length: 160 }).notNull(),
    relation: varchar("relation", { length: 140 }).notNull(),
    sharePercent: double("share_percent"),
    verificationStatus: mysqlEnum("verification_status", [
      "verified",
      "needs_review",
    ])
      .default("needs_review")
      .notNull(),
    source: varchar("source", { length: 240 }),
    adminAccess: boolean("admin_access").default(false).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  table => [
    uniqueIndex("nexus_owners_org_source_idx").on(table.orgId, table.sourceId),
    index("nexus_owners_org_idx").on(table.orgId),
  ]
);

export const cameraRegistry = mysqlTable(
  "nexus_camera_registry",
  {
    id: serial("id").primaryKey(),
    orgId: orgId(),
    company: varchar("company", { length: 100 }).default("BETOBAG").notNull(),
    site: varchar("site", { length: 120 }).notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    kind: varchar("kind", { length: 60 }).notNull(),
    zone: varchar("zone", { length: 160 }).notNull(),
    note: varchar("note", { length: 500 }),
    status: mysqlEnum("status", ["planned", "active", "inactive"])
      .default("planned")
      .notNull(),
    createdBy: userId("created_by"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  table => [index("nexus_cameras_org_idx").on(table.orgId, table.company)]
);

export type User = typeof users.$inferSelect;
export type Organization = typeof organizations.$inferSelect;
export type StockItem = typeof stockItems.$inferSelect;
export type Employee = typeof employees.$inferSelect;
export type Workflow = typeof workflows.$inferSelect;
export type EventRecord = typeof events.$inferSelect;

export const userMemberships = mysqlTable(
  "nexus_user_memberships",
  {
    id: serial("id").primaryKey(),
    userId: userId("user_id"),
    orgId: orgId(),
    employeeId: bigint("employee_id", { mode: "number", unsigned: true }),
    matricule: varchar("matricule", { length: 40 }),
    role: mysqlEnum("role", ["owner", "admin", "manager", "member"])
      .default("member")
      .notNull(),
    allowedDepartments: json("allowed_departments"),
    active: boolean("active").default(true).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  table => [
    uniqueIndex("nexus_membership_user_org_idx").on(table.userId, table.orgId),
    index("nexus_membership_org_idx").on(table.orgId),
  ]
);

export const departmentAccessRequests = mysqlTable(
  "nexus_department_access_requests",
  {
    id: serial("id").primaryKey(),
    orgId: orgId(),
    requesterUserId: userId("requester_user_id"),
    employeeId: bigint("employee_id", { mode: "number", unsigned: true }).notNull(),
    matricule: varchar("matricule", { length: 40 }).notNull(),
    fromDepartment: varchar("from_department", { length: 120 }).notNull(),
    targetDepartment: varchar("target_department", { length: 120 }).notNull(),
    reason: text("reason").notNull(),
    accessType: mysqlEnum("access_type", ["temporary", "permanent"])
      .default("permanent")
      .notNull(),
    status: mysqlEnum("status", ["pending", "approved", "rejected", "info_requested"])
      .default("pending")
      .notNull(),
    reviewedBy: bigint("reviewed_by", { mode: "number", unsigned: true }),
    reviewNote: text("review_note"),
    expiresAt: timestamp("expires_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  table => [
    index("nexus_dept_req_org_status_idx").on(table.orgId, table.status),
    index("nexus_dept_req_employee_idx").on(table.employeeId),
  ]
);

export type UserMembership = typeof userMemberships.$inferSelect;
export type DepartmentAccessRequest = typeof departmentAccessRequests.$inferSelect;
