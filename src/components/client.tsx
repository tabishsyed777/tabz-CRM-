'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

/**
 * Generic submit button for a <form action={serverAction}>.
 * Uses useFormStatus-free local state so it works with server actions that
 * redirect, and prevents double submits.
 */
export function SubmitButton({
  children,
  className = 'btn-primary',
  pendingLabel = 'Saving…',
  confirm,
}: {
  children: React.ReactNode
  className?: string
  pendingLabel?: string
  confirm?: string
}) {
  const [pending, setPending] = useState(false)
  return (
    <button
      type="submit"
      className={className}
      disabled={pending}
      onClick={(e) => {
        if (pending) {
          e.preventDefault()
          return
        }
        if (confirm && !window.confirm(confirm)) {
          e.preventDefault()
          return
        }
        setPending(true)
      }}
    >
      {pending ? pendingLabel : children}
    </button>
  )
}

export function DeleteButton({
  action,
  id,
  label = 'Delete',
  confirm = 'Are you sure? This can be undone by an admin.',
}: {
  action: (id: string) => Promise<void>
  id: string
  label?: string
  confirm?: string
}) {
  const [pending, setPending] = useState(false)
  return (
    <button
      type="button"
      className="text-sm font-medium text-destructive hover:underline disabled:opacity-50"
      disabled={pending}
      onClick={async () => {
        if (!window.confirm(confirm)) return
        setPending(true)
        try {
          await action(id)
        } finally {
          setPending(false)
        }
      }}
    >
      {pending ? 'Deleting…' : label}
    </button>
  )
}

export function SearchBox({
  defaultValue,
  placeholder = 'Search…',
  paramName = 'search',
  extraParams = {},
}: {
  defaultValue?: string
  placeholder?: string
  paramName?: string
  extraParams?: Record<string, string | undefined>
}) {
  const router = useRouter()
  const [value, setValue] = useState(defaultValue ?? '')
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        const params = new URLSearchParams()
        for (const [k, v] of Object.entries(extraParams)) if (v) params.set(k, v)
        if (value.trim()) params.set(paramName, value.trim())
        params.delete('page')
        router.push(`?${params.toString()}`)
      }}
      role="search"
    >
      <label className="sr-only" htmlFor="search-input">
        Search
      </label>
      <input
        id="search-input"
        className="input sm:max-w-xs"
        value={value}
        placeholder={placeholder}
        onChange={(e) => setValue(e.target.value)}
      />
      <button className="btn-secondary" type="submit">
        Search
      </button>
    </form>
  )
}

export function FilterSelect({
  name,
  value,
  options,
  label,
}: {
  name: string
  value?: string
  options: { value: string; label: string }[]
  label: string
}) {
  const router = useRouter()
  return (
    <form method="get">
      <label className="sr-only" htmlFor={`filter-${name}`}>
        {label}
      </label>
      <select
        id={`filter-${name}`}
        name={name}
        defaultValue={value ?? ''}
        className="input sm:w-40"
        onChange={(e) => {
          const params = new URLSearchParams(window.location.search)
          if (e.target.value) params.set(name, e.target.value)
          else params.delete(name)
          params.delete('page')
          router.push(`?${params.toString()}`)
        }}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </form>
  )
}

export function ThemeToggle() {
  return (
    <button
      type="button"
      className="btn-ghost"
      aria-label="Toggle dark mode"
      onClick={() => {
        const root = document.documentElement
        const next = root.classList.contains('dark') ? 'light' : 'dark'
        root.classList.toggle('dark', next === 'dark')
        document.cookie = `theme=${next};path=/;max-age=31536000;samesite=lax`
      }}
    >
      <span aria-hidden="true">◐</span>
      <span className="hidden sm:inline">Theme</span>
    </button>
  )
}
