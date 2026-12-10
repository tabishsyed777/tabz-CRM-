import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const root = process.cwd()
const readJson = (p: string) => JSON.parse(readFileSync(path.join(root, p), 'utf8'))
const require = createRequire(import.meta.url)

describe('tsconfig', () => {
  it('sets an explicit target of at least ES2015', () => {
    const { compilerOptions } = readJson('tsconfig.json')
    expect(compilerOptions.target).toBeDefined()
    const level = Number(String(compilerOptions.target).replace(/[^0-9]/g, ''))
    expect(level).toBeGreaterThanOrEqual(2015)
  })
})

describe('next.config.js', () => {
  const config = require(path.join(root, 'next.config.js'))

  it('sends baseline security headers', async () => {
    const groups = await config.headers()
    const headers = Object.fromEntries(
      groups.flatMap((g: any) => g.headers.map((h: any) => [h.key.toLowerCase(), h.value]))
    )
    expect(headers['x-frame-options']).toBe('DENY')
    expect(headers['x-content-type-options']).toBe('nosniff')
    expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin')
    expect(headers['strict-transport-security']).toContain('max-age=')
  })

  it('does not advertise the framework via the Powered-By header', () => {
    expect(config.poweredByHeader).toBe(false)
  })

  it('uses images.remotePatterns rather than the deprecated images.domains', () => {
    expect(config.images.domains).toBeUndefined()
    expect(Array.isArray(config.images.remotePatterns)).toBe(true)
    expect(config.images.remotePatterns.length).toBeGreaterThan(0)
  })
})

describe('tooling dependencies', () => {
  it('declares every package referenced by the config files', () => {
    const pkg = readJson('package.json')
    const all = { ...pkg.dependencies, ...pkg.devDependencies }
    // Referenced by vitest.config.ts / tests/setup.ts
    expect(all['@vitejs/plugin-react']).toBeDefined()
    expect(all['jsdom']).toBeDefined()
    expect(all['@testing-library/jest-dom']).toBeDefined()
    expect(all['@testing-library/react']).toBeDefined()
  })

  it('does not ship the incompatible date-fns-tz v2 peer range', () => {
    // The audit found date-fns^3 + date-fns-tz^2 broke `npm install` (ERESOLVE).
    // The rebuild does not need date-fns-tz at all, so it must be absent.
    const pkg = readJson('package.json')
    expect(pkg.dependencies['date-fns-tz']).toBeUndefined()
  })

  it('ships a vitest setup file at the path configured in vitest.config.ts', () => {
    const config = readFileSync(path.join(root, 'vitest.config.ts'), 'utf8')
    expect(config).toContain("setupFiles: ['./tests/setup.ts']")
    expect(() => readFileSync(path.join(root, 'tests/setup.ts'), 'utf8')).not.toThrow()
  })
})
