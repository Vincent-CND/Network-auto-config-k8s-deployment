export function Loading({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="skeleton-list">
      <div className="skeleton" />
      <div className="skeleton" />
      <div className="skeleton" />
    </div>
  )
}
