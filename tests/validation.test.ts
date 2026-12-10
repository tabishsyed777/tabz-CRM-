import { describe, expect, it } from 'vitest'
import {
  csvEscape,
  csvRow,
  leadCreateSchema,
  loginSchema,
  parseCsv,
  dealCreateSchema,
  paginationSchema,
  taskCreateSchema,
  createUserSchema,
} from '@/lib/validation'

describe('loginSchema', () => {
  it('accepts a valid email and password', () => {
    expect(loginSchema.safeParse({ email: 'a@b.co', password: 'x' }).success).toBe(true)
  })
  it('rejects an invalid email', () => {
    expect(loginSchema.safeParse({ email: 'not-an-email', password: 'x' }).success).toBe(false)
  })
  it('rejects an empty password', () => {
    expect(loginSchema.safeParse({ email: 'a@b.co', password: '' }).success).toBe(false)
  })
})

describe('leadCreateSchema', () => {
  it('requires a first name', () => {
    expect(leadCreateSchema.safeParse({ firstName: '' }).success).toBe(false)
  })
  it('defaults status and source', () => {
    const r = leadCreateSchema.parse({ firstName: 'Ada' })
    expect(r.status).toBe('NEW')
    expect(r.source).toBe('OTHER')
  })
  it('rejects an invalid email', () => {
    expect(leadCreateSchema.safeParse({ firstName: 'Ada', email: 'nope' }).success).toBe(false)
  })
  it('rejects a too-long first name', () => {
    expect(leadCreateSchema.safeParse({ firstName: 'a'.repeat(121) }).success).toBe(false)
  })
  it('accepts non-English characters', () => {
    const r = leadCreateSchema.safeParse({ firstName: 'प्रिया', lastName: 'Müller' })
    expect(r.success).toBe(true)
  })
  it('rejects an unknown status', () => {
    expect(leadCreateSchema.safeParse({ firstName: 'A', status: 'HACKED' }).success).toBe(false)
  })
})

describe('dealCreateSchema', () => {
  it('coerces a numeric string value', () => {
    expect(dealCreateSchema.parse({ title: 'x', value: '1000.50' }).value).toBe(1000.5)
  })
  it('rejects a negative value', () => {
    expect(dealCreateSchema.safeParse({ title: 'x', value: '-5' }).success).toBe(false)
  })
  it('rejects a probability above 100', () => {
    expect(dealCreateSchema.safeParse({ title: 'x', probability: '150' }).success).toBe(false)
  })
})

describe('taskCreateSchema', () => {
  it('rejects an invalid due date', () => {
    expect(taskCreateSchema.safeParse({ title: 't', dueDate: 'not-a-date' }).success).toBe(false)
  })
  it('accepts ISO dates', () => {
    expect(taskCreateSchema.safeParse({ title: 't', dueDate: '2025-01-01T00:00:00Z' }).success).toBe(true)
  })
})

describe('createUserSchema', () => {
  it('enforces an 8 character minimum password', () => {
    expect(createUserSchema.safeParse({ name: 'A', email: 'a@b.co', password: 'short' }).success).toBe(false)
    expect(createUserSchema.safeParse({ name: 'A', email: 'a@b.co', password: 'longenough' }).success).toBe(true)
  })
})

describe('paginationSchema', () => {
  it('caps pageSize at 100', () => {
    expect(paginationSchema.safeParse({ pageSize: '500' }).success).toBe(false)
  })
  it('defaults page and pageSize', () => {
    const r = paginationSchema.parse({})
    expect(r.page).toBe(1)
    expect(r.pageSize).toBe(20)
  })
})

describe('csv helpers', () => {
  it('quotes fields containing commas', () => {
    expect(csvEscape('a,b')).toBe('"a,b"')
  })
  it('escapes embedded quotes', () => {
    expect(csvEscape('say "hi"')).toBe('"say ""hi"""')
  })
  it('defuses spreadsheet formula injection', () => {
    expect(csvEscape('=cmd|calc')).toBe("'=cmd|calc")
    expect(csvEscape('+1')).toBe("'+1")
    expect(csvEscape('@sum')).toBe("'@sum")
  })
  it('joins a row', () => {
    expect(csvRow(['a', 1, null])).toBe('a,1,')
  })
  it('parses quoted CSV with embedded commas and newlines', () => {
    const rows = parseCsv('a,b\n"x,y","line1\nline2"')
    expect(rows).toEqual([
      ['a', 'b'],
      ['x,y', 'line1\nline2'],
    ])
  })
  it('handles escaped double quotes', () => {
    expect(parseCsv('a\n"say ""hi"""')).toEqual([['a'], ['say "hi"']])
  })
  it('strips a UTF-8 BOM', () => {
    expect(parseCsv('\uFEFFfirstName\nAda')).toEqual([['firstName'], ['Ada']])
  })
  it('ignores blank lines', () => {
    expect(parseCsv('a\n\nb\n')).toEqual([['a'], ['b']])
  })
})
