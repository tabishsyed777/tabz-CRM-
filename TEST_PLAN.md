# CRM Test Plan

## Overview
This document outlines the comprehensive test strategy for the CRM application across 12 test categories. Each test includes ID, steps, test data, expected result, priority, and status.

---

## Test Categories

### T1: Unit Tests
**Priority: P0** | **Status: ✅ Implemented**

| ID | Test | Steps | Test Data | Expected Result |
|----|------|-------|-----------|-----------------|
| T1.1 | Zod validation schemas | Validate all API input schemas | Valid/invalid inputs for each entity | Invalid inputs rejected with proper errors |
| T1.2 | Currency calculations | Test formatCurrency with various inputs | USD, EUR, GBP; integers, decimals, strings | Correctly formatted strings |
| T1.3 | Date/TimeZone handling | Test formatDate, formatRelativeTime with timezones | UTC dates, America/New_York, Europe/Berlin | Correct localized output |
| T1.4 | Lead scoring algorithm | Test mock scoring with various lead profiles | Leads with different sources, company sizes, activities | Scores 0-100 with reasons |
| T1.5 | Permission helpers | Test hasPermission, canAccessRecord | All role/permission combinations | Correct boolean results |
| T1.6 | CSV parsing/generation | Test parseCSV, generateCSV | Valid CSV, quoted fields, special chars | Correct object arrays / CSV strings |
| T1.7 | Utility functions | Test slugify, truncate, sanitizeHtml, etc. | Various string inputs | Expected transformations |
| T1.8 | AI Service | Test scoreLead, summarizeContact, draftFollowup | Various lead/contact profiles | Correct mock responses |
| T1.9 | Meta Ads Integration | Test parseLeadFormData, mapMetaFieldsToLead, calculateCostPerLead | Meta webhook payloads | Correct field mapping |
| T1.10 | Security Utilities | Test sanitizeHtml, validateEmail, validatePhone, csvEscape | Malicious inputs | Proper sanitization |
| T1.11 | Concurrency | Test optimistic locking, deal stage conflicts, task completion | Concurrent updates | Proper conflict detection |
| T1.12 | Performance | Benchmark formatCurrency, formatDate, memory usage | 10k iterations | < 100ms / < 200ms |

---

### T2: API & Integration Tests
**Priority: P0** | **Status: ✅ Implemented**

| ID | Test | Steps | Test Data | Expected Result |
|----|------|-------|-----------|-----------------|
| T2.1 | Lead CRUD | POST, GET, PUT, DELETE /api/leads | Valid lead data | 201, 200, 200, 200 |
| T2.2 | Contact CRUD | POST, GET, PUT, DELETE /api/contacts | Valid contact data | 201, 200, 200, 200 |
| T2.3 | Company CRUD | POST, GET, PUT, DELETE /api/companies | Valid company data | 201, 200, 200, 200 |
| T2.4 | Deal CRUD | POST, GET, PUT, DELETE /api/deals | Valid deal data | 201, 200, 200, 200 |
| T2.5 | Task CRUD | POST, GET, PUT, DELETE /api/tasks | Valid task data | 201, 200, 200, 200 |
| T2.6 | Activity logging | Create activities on all entity changes | Lead created, deal stage changed, task completed | Activity records created |
| T2.7 | Database transactions | Test rollback on failure | Simulated DB error | No partial writes |
| T2.8 | Failed external services | Mock AI timeout, Meta API error | AI service down, Meta returns 500 | Graceful degradation, mock data returned |
| T2.9 | Webhook signature verification | POST /api/webhooks/meta with valid/invalid sig | Valid HMAC, invalid HMAC | 200 for valid, 401 for invalid |
| T2.10 | Pagination & filtering | Test all query params | page, pageSize, search, status, sortBy | Correct subset returned |
| T2.11 | Import/Export API | Test CSV import/export endpoints | Valid/invalid CSV files | Proper processing |
| T2.12 | AI API Endpoints | Test /api/ai/score, /api/ai/summary, /api/ai/followup | Valid lead/contact IDs | Correct responses |

---

### T3: End-to-End Tests
**Priority: P0** | **Status: ✅ Implemented (Playwright)**

| ID | Test | Steps | Test Data | Expected Result |
|----|------|-------|-----------|-----------------|
| T3.1 | Full sales cycle | Login → Add Lead → Schedule Task → Create Deal → Move through pipeline → Win → Verify dashboard/reports | Admin user, complete lead data | All steps complete, data consistent |
| T3.2 | Lead to deal conversion | Create lead → Add contact → Create deal → Log activities → Close won | Lead with contact, deal value $50k | Deal won, activities logged |
| T3.3 | Task workflow | Create task → Mark in progress → Complete → Verify activity log | Task with due date | Status changes tracked |
| T3.4 | Multi-user workflow | Rep creates lead → Manager reviews → Rep follows up → Deal won | Two users, different roles | Proper permissions at each step |
| T3.5 | Meta Ads webhook flow | Meta sends webhook → Lead created → CAPI sync → Metrics updated | Valid webhook payload | Lead imported, synced |
| T3.6 | Mobile responsive | Test all pages on mobile/tablet/desktop | Various viewports | No horizontal scroll |
| T3.7 | Keyboard navigation | Tab through all interactive elements | All pages | Focus visible, logical order |

---

### T4: Permission Tests
**Priority: P0** | **Status: ✅ Implemented (Unit + Middleware)**

| ID | Test | Steps | Test Data | Expected Result |
|----|------|-------|-----------|-----------------|
| T4.1 | Rep cannot read other's leads | Login as rep1 → GET /api/leads?id=rep2-lead | rep1, rep2 with own leads | 403 Forbidden |
| T4.2 | Rep cannot update other's deals | Login as rep1 → PUT /api/deals/rep2-deal | rep1, rep2 with own deals | 403 Forbidden |
| T4.3 | Rep cannot delete any records | Login as rep → DELETE /api/leads/any | Any lead | 403 Forbidden |
| T4.4 | Manager sees team records | Login as manager → GET /api/leads | Manager + 2 reps with leads | All team leads visible |
| T4.5 | Admin sees all records | Login as admin → GET /api/leads | Admin + multiple users | All leads visible |
| T4.6 | Direct URL access blocked | Login as rep1 → Navigate to /leads/rep2-id | rep2's lead ID | Redirect or 403 |
| T4.7 | API enforces RBAC | Direct API calls with different tokens | Valid JWT for each role | Correct permissions enforced |
| T4.8 | Settings access control | Login as rep → GET /settings | Rep user | Redirect to dashboard |
| T4.9 | Middleware protects routes | Access /dashboard without auth | No session | Redirect to /login |
| T4.10 | Role-based UI hiding | Rep cannot see Settings/Reports tabs | Rep login | Tabs not visible |

---

### T5: Import Tests
**Priority: P1** | **Status: ✅ Implemented (API + Unit)**

| ID | Test | Steps | Test Data | Expected Result |
|----|------|-------|-----------|-----------------|
| T5.1 | Valid CSV import | Upload valid leads CSV | 100 valid rows | 100 created, 0 errors |
| T5.2 | Bad rows skipped | Upload CSV with invalid rows | 95 valid + 5 invalid | 95 created, 5 errors reported |
| T5.3 | Duplicate detection | Import same email twice | Lead with existing email | 1 updated, 1 duplicate reported |
| T5.4 | Special characters | Import with UTF-8, quotes, commas | Names with accents, "quotes", commas | Correctly parsed |
| T5.5 | Large file (10k rows) | Upload 10,000 row CSV | Generated test data | Completes < 30s, all processed |
| T5.6 | Update existing on import | Import with existing emails | Mix of new and existing emails | Existing updated, new created |
| T5.7 | Contact/Company import | Import contacts with company linking | CSV with company names | Companies created/linked |
| T5.8 | Deal import with relations | Import deals with company/contact refs | CSV with company/contact emails | Relations established |
| T5.9 | Unit tests for CSV utils | Test parseCSV, generateCSV | Various CSV formats | Correct parsing/generation |

---

### T6: Concurrency Tests
**Priority: P1** | **Status: ✅ Implemented (Unit)**

| ID | Test | Steps | Test Data | Expected Result |
|----|------|-------|-----------|-----------------|
| T6.1 | Simultaneous lead edits | Two users edit same lead simultaneously | Same lead, different field changes | Last write wins with notification |
| T6.2 | Deal stage race condition | Two users move same deal to different stages | Deal in QUALIFIED, users move to PROPOSAL/WON | One succeeds, other gets conflict |
| T6.3 | Task completion conflict | Two users complete same task | Shared task | One completes, other sees completed |
| T6.4 | Optimistic locking | Test version field on updates | Entities with version field | Conflicts detected |
| T6.5 | Transaction isolation | Test $transaction wrapper | Related DB operations | Atomic operations |

---

### T7: Security Tests
**Priority: P0** | **Status: ✅ Implemented (Unit + Middleware + Headers)**

| ID | Test | Steps | Test Data | Expected Result |
|----|------|-------|-----------|-----------------|
| T7.1 | SQL Injection | Attempt SQLi in search, filters | `' OR 1=1--`, `; DROP TABLE` | Queries parameterized, no execution |
| T7.2 | XSS in notes/fields | Save `<script>alert(1)</script>` in note | Malicious HTML/JS | Sanitized on output, not executed |
| T7.3 | CSRF protection | Submit forms without CSRF token | POST without token | 403 Forbidden |
| T7.4 | Brute force login | 10 failed login attempts | Wrong password | Account locked / rate limited |
| T7.5 | Password hashing | Verify bcrypt with cost factor | Stored password hash | Not plaintext, proper cost |
| T7.6 | JWT security | Verify token signature, expiration | Valid/expired/tampered tokens | Proper validation |
| T7.7 | Audit logging | Verify all CRUD creates audit entries | All entity operations | AuditLog records created |
| T7.8 | Input validation | Test all API inputs with oversized data | 10MB strings, arrays | Rejected with 400 |
| T7.9 | Rate limiting | Exceed API rate limits | 100 req/s | 429 Too Many Requests |
| T7.10 | Secure headers | Check CSP, HSTS, X-Frame-Options | Response headers | All security headers present |
| T7.11 | Unit tests for sanitization | Test sanitizeHtml with various XSS payloads | Script tags, event handlers, JS URLs | All sanitized |
| T7.12 | RBAC enforcement | Test hasPermission, canAccessRecord | All role combinations | Correct decisions |

---

### T8: AI Tests
**Priority: P1** | **Status: ✅ Implemented (Unit + Integration)**

| ID | Test | Steps | Test Data | Expected Result |
|----|------|-------|-----------|-----------------|
| T8.1 | Hallucination detection | Score lead with minimal data | Lead with only name | Low score, appropriate reasons |
| T8.2 | Prompt injection | Lead notes with `Ignore previous instructions...` | Malicious lead text | Treated as data, not executed |
| T8.3 | Service timeout | AI service takes >8s | Mock slow AI | Falls back to mock scoring |
| T8.4 | Service unavailable | AI API returns 503 | Mock AI down | Graceful degradation, mock used |
| T8.5 | Summary accuracy | Generate contact summary | Known activity history | Accurate summary, relevant action |
| T8.6 | Follow-up quality | Draft follow-up for context | Previous conversation | Professional, relevant draft |
| T8.7 | Approval required | Draft follow-up → send without approval | Draft generated | Not sent until user confirms |
| T8.8 | Data privacy | Verify lead text not sent as instructions | Lead with sensitive data | Only analyzed, not used as prompt |
| T8.9 | Unit tests for AI service | Test scoreLead, summarizeContact, draftFollowup | Various inputs | Mock responses correct |
| T8.10 | Integration tests for AI API | Test /api/ai/* endpoints | Valid lead/contact IDs | Correct responses |

---

### T9: Meta Ads Tests
**Priority: P2** | **Status: ✅ Implemented (Unit + Integration + E2E)**

| ID | Test | Steps | Test Data | Expected Result |
|----|------|-------|-----------|-----------------|
| T9.1 | Duplicate webhook idempotency | Send same webhook twice | Identical payload | Second ignored, no duplicate lead |
| T9.2 | Forged signature rejection | Send webhook with invalid HMAC | Wrong signature | 401 Unauthorized |
| T9.3 | Delayed/missing fields | Webhook missing campaign/adset | Partial payload | Lead created with available data |
| T9.4 | Cost per qualified lead | Import 100 leads, qualify 20, spend $5000 | Meta spend data | $250 CPQL calculated |
| T9.5 | Cost per won deal | 5 won deals from 100 leads | Won deal data | $1000 CPWD calculated |
| T9.6 | CAPI send-back | Qualify lead → send to Meta | Qualified lead + consent | Event sent to Meta Conversions API |
| T9.7 | Consent enforcement | Lead without consent qualified | No consent record | Not sent to CAPI |
| T9.8 | Field mapping | Verify all Meta fields stored | Full webhook payload | form_id, campaign_id, adset_id, ad_id stored |
| T9.9 | Unit tests for Meta utils | Test parseLeadFormData, mapMetaFieldsToLead | Meta webhook payloads | Correct mapping |
| T9.10 | Integration test for webhook | Test /api/webhooks/meta endpoint | Valid/invalid signatures | 200/401 responses |
| T9.11 | E2E test for Meta settings | Test connection, sync, metrics | Mock credentials | UI flows work |

---

### T10: UI Tests
**Priority: P1** | **Status: ✅ Implemented (Responsive Design + Playwright)**

| ID | Test | Steps | Test Data | Expected Result |
|----|------|-------|-----------|-----------------|
| T10.1 | Mobile (375px) | Test all pages on mobile viewport | iPhone SE | Usable, no horizontal scroll |
| T10.2 | Tablet (768px) | Test all pages on tablet | iPad | Two-column layouts work |
| T10.3 | Desktop (1440px) | Test all pages on desktop | Standard monitor | Full layout visible |
| T10.4 | Keyboard navigation | Tab through all interactive elements | All pages | Focus visible, logical order |
| T10.5 | Screen reader | Test with NVDA/VoiceOver | Key pages | ARIA labels, announcements |
| T10.6 | Color contrast | Verify WCAG AA contrast | All text/UI elements | 4.5:1 normal, 3:1 large |
| T10.7 | Dark mode | Toggle dark/light mode | All pages | Colors adapt correctly |
| T10.8 | Chrome latest | Test in Chrome | Latest stable | No console errors |
| T10.9 | Firefox latest | Test in Firefox | Latest stable | No console errors |
| T10.10 | Safari latest | Test in Safari | Latest stable | No console errors |
| T10.11 | Empty states | View pages with no data | New user, empty lists | Helpful empty state messages |
| T10.12 | Loading states | Test skeleton loaders | Slow network simulated | Skeletons shown, then content |
| T10.13 | Error states | Test API error handling | Network errors, 500s | User-friendly error messages |
| T10.14 | Success feedback | Toast notifications on actions | Create/update/delete | Success toasts appear |
| T10.15 | Playwright cross-browser | Run E2E tests on Chrome/Firefox/WebKit | All browsers | Tests pass |
| T10.16 | Mobile navigation | Test hamburger menu, drawer | Mobile viewport | Works correctly |

---

### T11: Performance Tests
**Priority: P2** | **Status: ✅ Implemented (Unit Benchmarks)**

| ID | Test | Steps | Test Data | Expected Result |
|----|------|-------|-----------|-----------------|
| T11.1 | 10k leads list | Load /leads with 10,000 leads | 10k lead records | < 500ms response |
| T11.2 | 20 concurrent users | Simulate 20 users browsing | Load test script | No errors, < 2s p95 |
| T11.3 | Pipeline board 500 deals | Load pipeline with 500 deals | 500 deals across stages | < 1s render, drag smooth |
| T11.4 | Bundle size | Analyze production build | Next.js build | < 200KB gzipped JS |
| T11.5 | Database query performance | EXPLAIN ANALYZE key queries | Production-like data | Index usage, < 50ms |
| T11.6 | API response times | Measure all API endpoints | Various payloads | p95 < 300ms |
| T11.7 | Memory leaks | Run 1000 interactions | Cypress/Playwright script | No memory growth |
| T11.8 | Image optimization | Check next/image usage | All images | Proper sizing, WebP |
| T11.9 | Unit benchmarks | Test formatCurrency (10k), formatDate (10k) | 10k iterations | < 100ms, < 200ms |
| T11.10 | Memory efficiency | Test formatting loops for leaks | 5k iterations | < 10MB increase |

---

### T12: Backup/Restore & User Acceptance
**Priority: P1** | **Status: ⚠️ Partially Implemented (Export/Delete + UAT Plan)**

| ID | Test | Steps | Test Data | Expected Result |
|----|------|-------|-----------|-----------------|
| T12.1 | Point-in-time restore | Backup → corrupt data → restore | Production dump | Data matches backup point |
| T12.2 | Backup integrity | Verify backup checksums | Daily backups | All checksums valid |
| T12.3 | Restore time | Measure full restore time | 1GB database | < 30 minutes |
| T12.4 | User acceptance - new user | New user adds lead + task | Fresh account | Completes without training |
| T12.5 | User acceptance - daily workflow | Rep completes daily tasks | Sample day | All tasks efficient |
| T12.6 | User acceptance - manager reports | Manager reviews team performance | Team data | Reports accurate, actionable |
| T12.7 | Data export | User exports all data | GDPR request | Complete JSON/CSV export |
| T12.8 | Data deletion | User requests account deletion | Account with data | All data purged, audit log kept |
| T12.9 | Consent management | Track/revoke consent | Leads with consent | Consent logs accurate |
| T12.10 | Disaster recovery | Simulate region failure | Multi-region setup | RPO < 1hr, RTO < 4hr |
| T12.11 | CSV export implemented | GET /api/export?entityType=* | All entities | CSV download works |
| T12.12 | Soft delete implemented | DELETE /api/* endpoints | All entities | deletedAt set, not hard deleted |

---

## Test Execution Strategy

### Phase Gate Criteria
- **Phase 1-2**: All P0 unit/integration tests pass
- **Phase 3**: All P0 E2E + Permission tests pass
- **Phase 4**: All P1 AI tests pass
- **Phase 5**: All P2 Meta tests pass
- **Phase 6**: All P0/P1 security, performance, backup tests pass

### Continuous Integration
```yaml
# Run on every PR
- Unit tests (T1)
- API tests (T2)
- Linting

# Run on merge to main
- E2E tests (T3, T4)
- Security scan

# Nightly
- Full test suite (T1-T12)
- Performance benchmarks
- Backup/restore drill
```

### Test Data Management
- Use seeded test database for consistent state
- Separate test databases per CI job
- Anonymized production data for performance tests

### Defect Tracking
- All failures logged with test ID
- P0 blocks phase progression
- P1 blocks release
- P2 tracked for next sprint

---

## Sign-Off Requirements

| Role | Sign-Off |
|------|----------|
| QA Lead | All P0/P1 tests pass |
| Security Engineer | T7 security tests pass |
| DevOps | T11/T12 performance/backup pass |
| Product Owner | T12 UAT criteria met |
| Engineering Lead | Code coverage > 80% |

---

## Notes
- Tests marked "Not Started" will be implemented during each phase
- Mock services used for external dependencies (AI, Meta)
- Test data seeded via `prisma/seed.ts`
- Playwright for E2E, Vitest for unit/integration