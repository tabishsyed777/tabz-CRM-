'use client'

export default function ErrorBoundary({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="card p-8 text-center">
      <h2 className="text-lg font-semibold">Something went wrong</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
        The page could not be loaded. Your data has not been changed. If this keeps happening, tell your administrator.
      </p>
      <button className="btn-primary mt-4" onClick={reset}>
        Try again
      </button>
      {process.env.NODE_ENV !== 'production' && (
        <pre className="mt-4 overflow-x-auto rounded bg-muted p-3 text-left text-xs">{error.message}</pre>
      )}
    </div>
  )
}
