/**
 * Authoritative DDL for the CRM database (SQLite).
 * Kept in code (rather than only in prisma/schema.prisma) because the runtime
 * does not use Prisma - see src/lib/db.ts for the reasoning.
 * All statements are idempotent so migrate.ts can be run repeatedly.
 */
export const SCHEMA_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS User (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    passwordHash TEXT NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'SALES_REP',
    isActive INTEGER NOT NULL DEFAULT 1,
    timezone TEXT NOT NULL DEFAULT 'UTC',
    currency TEXT NOT NULL DEFAULT 'USD',
    managerId TEXT REFERENCES User(id) ON DELETE SET NULL,
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_user_role ON User(role)`,
  `CREATE INDEX IF NOT EXISTS idx_user_manager ON User(managerId)`,

  `CREATE TABLE IF NOT EXISTS Company (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    domain TEXT UNIQUE,
    industry TEXT,
    size TEXT,
    phone TEXT,
    website TEXT,
    city TEXT,
    country TEXT,
    notes TEXT,
    deletedAt TEXT,
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_company_name ON Company(name)`,
  `CREATE INDEX IF NOT EXISTS idx_company_deleted ON Company(deletedAt)`,

  `CREATE TABLE IF NOT EXISTS Lead (
    id TEXT PRIMARY KEY,
    firstName TEXT NOT NULL,
    lastName TEXT,
    email TEXT,
    phone TEXT,
    jobTitle TEXT,
    status TEXT NOT NULL DEFAULT 'NEW',
    source TEXT NOT NULL DEFAULT 'OTHER',
    score INTEGER,
    scoreReasons TEXT,
    notes TEXT,
    tags TEXT,
    customFields TEXT,
    ownerId TEXT NOT NULL REFERENCES User(id) ON DELETE RESTRICT,
    companyId TEXT REFERENCES Company(id) ON DELETE SET NULL,
    convertedContactId TEXT,
    convertedAt TEXT,
    deletedAt TEXT,
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_lead_owner ON Lead(ownerId)`,
  `CREATE INDEX IF NOT EXISTS idx_lead_status ON Lead(status)`,
  `CREATE INDEX IF NOT EXISTS idx_lead_source ON Lead(source)`,
  `CREATE INDEX IF NOT EXISTS idx_lead_email ON Lead(email)`,
  `CREATE INDEX IF NOT EXISTS idx_lead_deleted ON Lead(deletedAt)`,
  `CREATE INDEX IF NOT EXISTS idx_lead_created ON Lead(createdAt)`,

  `CREATE TABLE IF NOT EXISTS Contact (
    id TEXT PRIMARY KEY,
    firstName TEXT NOT NULL,
    lastName TEXT,
    email TEXT,
    phone TEXT,
    jobTitle TEXT,
    isPrimary INTEGER NOT NULL DEFAULT 0,
    notes TEXT,
    tags TEXT,
    ownerId TEXT NOT NULL REFERENCES User(id) ON DELETE RESTRICT,
    companyId TEXT REFERENCES Company(id) ON DELETE SET NULL,
    leadId TEXT REFERENCES Lead(id) ON DELETE SET NULL,
    deletedAt TEXT,
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_contact_owner ON Contact(ownerId)`,
  `CREATE INDEX IF NOT EXISTS idx_contact_company ON Contact(companyId)`,
  `CREATE INDEX IF NOT EXISTS idx_contact_email ON Contact(email)`,
  `CREATE INDEX IF NOT EXISTS idx_contact_deleted ON Contact(deletedAt)`,

  `CREATE TABLE IF NOT EXISTS Deal (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    value REAL NOT NULL DEFAULT 0,
    currency TEXT NOT NULL DEFAULT 'USD',
    probability INTEGER NOT NULL DEFAULT 0,
    stage TEXT NOT NULL DEFAULT 'NEW',
    position INTEGER NOT NULL DEFAULT 0,
    lostReason TEXT,
    expectedCloseDate TEXT,
    actualCloseDate TEXT,
    ownerId TEXT NOT NULL REFERENCES User(id) ON DELETE RESTRICT,
    companyId TEXT REFERENCES Company(id) ON DELETE SET NULL,
    leadId TEXT REFERENCES Lead(id) ON DELETE SET NULL,
    contactId TEXT REFERENCES Contact(id) ON DELETE SET NULL,
    deletedAt TEXT,
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_deal_owner ON Deal(ownerId)`,
  `CREATE INDEX IF NOT EXISTS idx_deal_stage ON Deal(stage)`,
  `CREATE INDEX IF NOT EXISTS idx_deal_company ON Deal(companyId)`,
  `CREATE INDEX IF NOT EXISTS idx_deal_deleted ON Deal(deletedAt)`,

  `CREATE TABLE IF NOT EXISTS DealStageChange (
    id TEXT PRIMARY KEY,
    dealId TEXT NOT NULL REFERENCES Deal(id) ON DELETE CASCADE,
    fromStage TEXT,
    toStage TEXT NOT NULL,
    changedById TEXT,
    changedAt TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_stagechange_deal ON DealStageChange(dealId)`,

  `CREATE TABLE IF NOT EXISTS Task (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'PENDING',
    priority TEXT NOT NULL DEFAULT 'MEDIUM',
    dueDate TEXT,
    assigneeId TEXT NOT NULL REFERENCES User(id) ON DELETE CASCADE,
    creatorId TEXT NOT NULL REFERENCES User(id) ON DELETE CASCADE,
    leadId TEXT REFERENCES Lead(id) ON DELETE CASCADE,
    contactId TEXT REFERENCES Contact(id) ON DELETE CASCADE,
    dealId TEXT REFERENCES Deal(id) ON DELETE CASCADE,
    companyId TEXT REFERENCES Company(id) ON DELETE CASCADE,
    completedAt TEXT,
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_task_assignee ON Task(assigneeId)`,
  `CREATE INDEX IF NOT EXISTS idx_task_status ON Task(status)`,
  `CREATE INDEX IF NOT EXISTS idx_task_due ON Task(dueDate)`,

  `CREATE TABLE IF NOT EXISTS Activity (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL DEFAULT 'NOTE',
    title TEXT NOT NULL,
    body TEXT,
    userId TEXT REFERENCES User(id) ON DELETE SET NULL,
    leadId TEXT REFERENCES Lead(id) ON DELETE CASCADE,
    contactId TEXT REFERENCES Contact(id) ON DELETE CASCADE,
    dealId TEXT REFERENCES Deal(id) ON DELETE CASCADE,
    createdAt TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_activity_lead ON Activity(leadId)`,
  `CREATE INDEX IF NOT EXISTS idx_activity_contact ON Activity(contactId)`,
  `CREATE INDEX IF NOT EXISTS idx_activity_deal ON Activity(dealId)`,
  `CREATE INDEX IF NOT EXISTS idx_activity_created ON Activity(createdAt)`,

  `CREATE TABLE IF NOT EXISTS MetaLeadAd (
    id TEXT PRIMARY KEY,
    leadgenId TEXT NOT NULL UNIQUE,
    formId TEXT,
    campaignId TEXT,
    adsetId TEXT,
    adId TEXT,
    rawPayload TEXT,
    leadId TEXT NOT NULL UNIQUE REFERENCES Lead(id) ON DELETE CASCADE,
    capiSynced INTEGER NOT NULL DEFAULT 0,
    capiSyncedAt TEXT,
    createdAt TEXT NOT NULL
  )`,

  `CREATE TABLE IF NOT EXISTS ConsentRecord (
    id TEXT PRIMARY KEY,
    leadId TEXT NOT NULL,
    granted INTEGER NOT NULL,
    source TEXT,
    createdAt TEXT NOT NULL
  )`,

  `CREATE TABLE IF NOT EXISTS AuditLog (
    id TEXT PRIMARY KEY,
    userId TEXT REFERENCES User(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    entityType TEXT NOT NULL,
    entityId TEXT,
    metadata TEXT,
    ip TEXT,
    createdAt TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_audit_user ON AuditLog(userId)`,
  `CREATE INDEX IF NOT EXISTS idx_audit_entity ON AuditLog(entityType)`,
  `CREATE INDEX IF NOT EXISTS idx_audit_created ON AuditLog(createdAt)`,

  `CREATE TABLE IF NOT EXISTS SchemaMeta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  )`,
]
