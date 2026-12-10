/**
 * HTML escaping and light sanitising.
 *
 * Server-rendered React already escapes interpolated text, so this is a
 * defence-in-depth layer used where we build HTML strings (e.g. CSV previews)
 * and to strip markup from free-text fields that are echoed back.
 */

const HTML_ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

export function escapeHtml(input: string): string {
  return String(input).replace(/[&<>"']/g, (ch) => HTML_ENTITIES[ch] ?? ch)
}

/** Remove script/style blocks, event handlers and javascript: urls. */
export function sanitizeHtml(input: string): string {
  return String(input)
    .replace(/<\s*(script|style|iframe|object|embed)[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
    .replace(/<\s*(script|style|iframe|object|embed)[^>]*>/gi, '')
    .replace(/\son\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*(?:"|')?\s*javascript:[^"'\s>]*/gi, '$1="#"')
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)
}

export function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/[^\d]/g, '')
  return digits.length >= 7 && digits.length <= 15
}

/** Collapse very long free text so a single field cannot bloat a page. */
export function truncate(input: string, max = 200): string {
  const s = String(input)
  return s.length <= max ? s : `${s.slice(0, max - 1)}…`
}

export function slugify(input: string): string {
  return String(input)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
}
