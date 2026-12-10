import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    // node:sqlite is a native builtin; it must not be bundled by vite.
    // The db tests run in node, and vite must not try to resolve node: builtins.
    pool: 'forks',
    server: { deps: { external: [/^node:/, 'node:sqlite'] } },
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: ['node_modules/', 'tests/', '**/*.d.ts', '**/*.config.*'],
    },
  },
  resolve: {
    alias: [
      { find: /^node:sqlite$/, replacement: path.resolve(__dirname, './tests/sqlite-shim.ts') },
      { find: /^sqlite$/, replacement: path.resolve(__dirname, './tests/sqlite-shim.ts') },
      { find: '@', replacement: path.resolve(__dirname, './src') },
    ],
  },
})
