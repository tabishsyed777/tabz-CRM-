'use client'

import { useFormState } from 'react-dom'
import { importLeadsAction, type ImportResult } from '@/app/actions/import'
import { SubmitButton } from '@/components/client'

export function ImportForm() {
  const [state, formAction] = useFormState(importLeadsAction, {} as ImportResult)

  return (
    <form action={formAction} id="import-form" className="space-y-4">
      {state.error && (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">
          {state.error}
        </p>
      )}
      {state.created !== undefined && (
        <div
          role="status"
          className="rounded-md bg-emerald-50 p-3 text-sm text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
        >
          Imported {state.created} lead(s). Skipped {state.skipped}, duplicates {state.duplicates}.
        </div>
      )}
      {state.problems && state.problems.length > 0 && (
        <details className="rounded-md border p-3 text-sm">
          <summary className="cursor-pointer font-medium">Row problems ({state.problems.length})</summary>
          <ul className="mt-2 space-y-1 text-muted-foreground">
            {state.problems.map((p) => (
              <li key={`${p.row}-${p.message}`}>
                Row {p.row}: {p.message}
              </li>
            ))}
          </ul>
        </details>
      )}
      <div>
        <label className="label" htmlFor="file">
          CSV file
        </label>
        <input id="file" name="file" type="file" accept=".csv,text/csv" required className="input" />
      </div>
      <SubmitButton pendingLabel="Importing…">Import</SubmitButton>
    </form>
  )
}
