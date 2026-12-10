import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Ensure React Testing Library cleans up between tests so DOM state does not leak.
afterEach(() => {
  cleanup()
})
