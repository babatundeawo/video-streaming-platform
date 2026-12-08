import { useEffect, useId, useRef } from 'react'

export function Button({ variant = 'primary', busy = false, children, className = '', ...props }) {
  return (
    <button type="button" {...props} className={`btn btn-${variant} ${className}`} disabled={props.disabled || busy} aria-busy={busy || undefined}>
      {busy ? 'Working…' : children}
    </button>
  )
}

export function Field({ label, error, hint, as: Tag = 'input', children, ...props }) {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <Tag id={id} aria-invalid={error ? true : undefined} aria-describedby={error || hint ? `${id}-note` : undefined} {...props}>
        {children}
      </Tag>
      {(error || hint) && <p id={`${id}-note`} className={error ? 'error' : 'hint'}>{error || hint}</p>}
    </div>
  )
}

/** Native dialog: focus is trapped, Escape closes it and focus returns automatically. */
export function Dialog({ title, onClose, children }) {
  const ref = useRef(null)
  const id = useId()
  useEffect(() => {
    const el = ref.current
    if (!el.open) el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog ref={ref} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onClose() }}>
      <div className="dialog-head">
        <h2 id={id}>{title}</h2>
        <Button variant="ghost" onClick={onClose} aria-label="Close">✕</Button>
      </div>
      {children}
    </dialog>
  )
}

export function Empty({ title, children, action }) {
  return (
    <div className="empty">
      <h2>{title}</h2>
      <p>{children}</p>
      {action}
    </div>
  )
}

/** Holds the home page's space while it loads, so nothing jumps. */
export function HomeSkeleton() {
  return <div className="hero skeleton hero-space" aria-busy="true" aria-label="Loading" />
}

export function Skeleton({ count = 3 }) {
  return (
    <div className="grid" aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="skeleton-card">
          <div className="skeleton thumb" />
          <div className="skeleton line" />
          <div className="skeleton line short" />
        </div>
      ))}
    </div>
  )
}
