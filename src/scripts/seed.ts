#!/usr/bin/env tsx
/**
 * Seeds the CRM with entirely fictional demo data.
 * No real people, customers, emails or payments are used.
 *
 * Demo accounts (password for all: password123):
 *   admin@demo.com    - Admin
 *   manager@demo.com  - Manager (owns the two reps)
 *   rep1@demo.com     - Sales rep
 *   rep2@demo.com     - Sales rep
 */
import { closeDb, getDb, run } from '../lib/db'
import { hashPassword, newId, nowIso } from '../lib/crypto'
import { SCHEMA_STATEMENTS } from '../lib/sql'

const db = getDb()
for (const stmt of SCHEMA_STATEMENTS) db.exec(stmt)

const ts = nowIso()
const daysFromNow = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString()
const hash = hashPassword('password123')

const users = [
  { id: 'usr_admin', email: 'admin@demo.com', name: 'Avery Admin', role: 'ADMIN', managerId: null },
  { id: 'usr_manager', email: 'manager@demo.com', name: 'Morgan Manager', role: 'MANAGER', managerId: 'usr_admin' },
  { id: 'usr_rep1', email: 'rep1@demo.com', name: 'Riley Rep', role: 'SALES_REP', managerId: 'usr_manager' },
  { id: 'usr_rep2', email: 'rep2@demo.com', name: 'Sam Seller', role: 'SALES_REP', managerId: 'usr_manager' },
]

const companies = [
  { id: 'cmp_1', name: 'Northwind Traders', domain: 'northwind.example', industry: 'Retail', size: '100+', city: 'Leeds', country: 'UK' },
  { id: 'cmp_2', name: 'Acme Robotics', domain: 'acme-robotics.example', industry: 'Manufacturing', size: '1000+', city: 'Detroit', country: 'US' },
  { id: 'cmp_3', name: 'Bluebird Health', domain: 'bluebird-health.example', industry: 'Healthcare', size: '50+', city: 'Pune', country: 'IN' },
  { id: 'cmp_4', name: 'Cobalt Studio', domain: 'cobalt-studio.example', industry: 'Design', size: '10+', city: 'Berlin', country: 'DE' },
]

const leads = [
  ['led_1', 'Priya', 'Sharma', 'priya.sharma@northwind.example', '+44 20 7946 0011', 'Head of Operations', 'QUALIFIED', 'REFERRAL', 'usr_rep1', 'cmp_1', 72, '["hot","enterprise"]'],
  ['led_2', 'Diego', 'Alvarez', 'diego.alvarez@acme-robotics.example', '+1 313 555 0142', 'VP Engineering', 'CONTACTED', 'WEBSITE', 'usr_rep1', 'cmp_2', 65, '["enterprise"]'],
  ['led_3', 'Anna', 'Kowalski', 'anna.kowalski@bluebird-health.example', '+91 20 5555 0199', 'Purchasing Lead', 'NEW', 'META_ADS', 'usr_rep2', 'cmp_3', 48, '["inbound"]'],
  ['led_4', 'Tom', 'Becker', 'tom.becker@cobalt-studio.example', '+49 30 5555 0123', 'Founder', 'NEW', 'COLD_OUTREACH', 'usr_rep2', 'cmp_4', 40, '[]'],
  ['led_5', 'Grace', 'Okafor', 'grace.okafor@northwind.example', '+44 20 7946 0044', 'CFO', 'CONVERTED', 'EVENT', 'usr_rep1', 'cmp_1', 80, '["converted"]'],
  ['led_6', 'Hiro', 'Tanaka', 'hiro.tanaka@acme-robotics.example', '+1 313 555 0177', 'Director of IT', 'UNQUALIFIED', 'COLD_OUTREACH', 'usr_rep2', 'cmp_2', 22, '[]'],
]

const contacts = [
  ['con_1', 'Grace', 'Okafor', 'grace.okafor@northwind.example', '+44 20 7946 0044', 'CFO', 'usr_rep1', 'cmp_1', 'led_5', 1],
  ['con_2', 'Priya', 'Sharma', 'priya.sharma@northwind.example', '+44 20 7946 0011', 'Head of Operations', 'usr_rep1', 'cmp_1', 'led_1', 0],
  ['con_3', 'Lena', 'Fischer', 'lena.fischer@cobalt-studio.example', '+49 30 5555 0188', 'Studio Manager', 'usr_rep2', 'cmp_4', null, 0],
]

const deals = [
  ['deal_1', 'Northwind - annual licence', 24000, 'QUALIFIED', 'usr_rep1', 'cmp_1', 'led_1', 'con_2', daysFromNow(20)],
  ['deal_2', 'Acme - pilot programme', 48000, 'PROPOSAL', 'usr_rep1', 'cmp_2', 'led_2', null, daysFromNow(35)],
  ['deal_3', 'Bluebird - starter plan', 6000, 'CONTACTED', 'usr_rep2', 'cmp_3', 'led_3', null, daysFromNow(14)],
  ['deal_4', 'Cobalt - design retainer', 12000, 'WON', 'usr_rep2', 'cmp_4', 'led_4', 'con_3', daysFromNow(-5)],
  ['deal_5', 'Acme - hardware bundle', 9000, 'LOST', 'usr_rep2', 'cmp_2', null, null, daysFromNow(-10)],
]

const tasks = [
  ['tsk_1', 'Call Priya about licence tiers', 'PENDING', 'HIGH', daysFromNow(1), 'usr_rep1', 'usr_rep1', 'led_1', 'deal_1'],
  ['tsk_2', 'Send proposal to Acme', 'IN_PROGRESS', 'HIGH', daysFromNow(-2), 'usr_rep1', 'usr_manager', 'led_2', 'deal_2'],
  ['tsk_3', 'Follow up with Bluebird procurement', 'PENDING', 'MEDIUM', daysFromNow(3), 'usr_rep2', 'usr_rep2', 'led_3', 'deal_3'],
  ['tsk_4', 'Collect testimonial from Cobalt', 'DONE', 'LOW', daysFromNow(-6), 'usr_rep2', 'usr_rep2', null, 'deal_4'],
  ['tsk_5', 'Quarterly pipeline review', 'PENDING', 'MEDIUM', daysFromNow(7), 'usr_manager', 'usr_admin', null, null],
]

const activities = [
  ['act_1', 'CALL', 'Discovery call completed', 'Discussed licence tiers and rollout timeline.', 'usr_rep1', 'led_1'],
  ['act_2', 'EMAIL', 'Proposal sent', 'Sent the Acme pilot proposal as a PDF.', 'usr_rep1', 'led_2'],
  ['act_3', 'NOTE', 'Budget confirmed', 'Procurement confirmed budget for Q1.', 'usr_rep2', 'led_3'],
  ['act_4', 'MEETING', 'Kick-off meeting', 'Went through design retainer scope.', 'usr_rep2', null],
]

function reset() {
  const tables = ['Activity', 'Task', 'DealStageChange', 'Deal', 'Contact', 'Lead', 'Company', 'MetaLeadAd', 'ConsentRecord', 'AuditLog', 'User']
  db.exec('PRAGMA foreign_keys = OFF;')
  for (const t of tables) db.exec(`DELETE FROM ${t};`)
  db.exec('PRAGMA foreign_keys = ON;')
}

reset()

for (const u of users) {
  run(
    'INSERT INTO User (id, email, passwordHash, name, role, isActive, timezone, currency, managerId, createdAt, updatedAt) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
    [u.id, u.email, hash, u.name, u.role, 1, 'UTC', 'USD', u.managerId, ts, ts]
  )
}

for (const c of companies) {
  run(
    'INSERT INTO Company (id, name, domain, industry, size, city, country, createdAt, updatedAt) VALUES (?,?,?,?,?,?,?,?,?)',
    [c.id, c.name, c.domain, c.industry, c.size, c.city, c.country, ts, ts]
  )
}

for (const l of leads) {
  run(
    `INSERT INTO Lead (id, firstName, lastName, email, phone, jobTitle, status, source, ownerId, companyId, score, tags, createdAt, updatedAt)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [...l, ts, ts]
  )
}

for (const c of contacts) {
  run(
    `INSERT INTO Contact (id, firstName, lastName, email, phone, jobTitle, ownerId, companyId, leadId, isPrimary, createdAt, updatedAt)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
    [...c, ts, ts]
  )
}

for (const d of deals) {
  run(
    `INSERT INTO Deal (id, title, value, stage, ownerId, companyId, leadId, contactId, expectedCloseDate, createdAt, updatedAt)
     VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
    [...d, ts, ts]
  )
}

for (const t of tasks) {
  run(
    `INSERT INTO Task (id, title, status, priority, dueDate, assigneeId, creatorId, leadId, dealId, createdAt, updatedAt)
     VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
    [...t, ts, ts]
  )
}

for (const a of activities) {
  run(
    `INSERT INTO Activity (id, type, title, body, userId, leadId, createdAt) VALUES (?,?,?,?,?,?,?)`,
    [...a, ts]
  )
}

const counts = db
  .prepare("SELECT 'users' as t, COUNT(*) c FROM User UNION ALL SELECT 'leads', COUNT(*) FROM Lead UNION ALL SELECT 'contacts', COUNT(*) FROM Contact UNION ALL SELECT 'deals', COUNT(*) FROM Deal UNION ALL SELECT 'tasks', COUNT(*) FROM Task")
  .all()
console.log('Seed complete:', JSON.stringify(counts))
closeDb()
