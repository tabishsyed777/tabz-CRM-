/**
 * Vite strips the "node:" prefix from builtins and then fails to resolve
 * `sqlite` (it predates node:sqlite). This shim loads the real builtin at
 * runtime so the integration tests exercise the same driver as the app.
 */
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const mod = require('node:sqlite') as { DatabaseSync: new (p: string) => unknown }

export const DatabaseSync = mod.DatabaseSync
export default { DatabaseSync }
