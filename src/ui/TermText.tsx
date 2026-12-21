// ---------------------------------------------------------------------------
// TermText — renders a plain step string, turning glossary terms into quiet
// dotted-underline buttons. Tap one: a short card opens in place (the Law-4
// one-liner + example); "tell me more" expands the structured breakdown.
// Compact by default, detail on demand — never walls of text.
// ---------------------------------------------------------------------------

import { Fragment, useMemo, useState } from 'react'
import { GLOSSARY_INDEX, parseTerms } from '../content/glossary'

function TermCard({ id, onClose }: { id: string; onClose: () => void }) {
  const g = GLOSSARY_INDEX[id]
  const [more, setMore] = useState(false)
  if (!g) return null
  return (
    <span className="term-card" data-testid={`term-card-${id}`}>
      <span className="term-card-head">
        <b>{g.label}</b>
        <button className="term-close" onClick={onClose} aria-label={`close ${g.label}`}>
          ×
        </button>
      </span>
      <span>{g.one}</span>
      {g.example && <code className="term-example">{g.example}</code>}
      {g.more && g.more.length > 0 && !more && (
        <button className="link-btn term-more-btn" data-testid={`term-more-${id}`} onClick={() => setMore(true)}>
          tell me more →
        </button>
      )}
      {g.more && more && (
        <ul className="term-more" data-testid={`term-more-list-${id}`}>
          {g.more.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>
      )}
    </span>
  )
}

export function TermText({ text }: { text: string }) {
  const parts = useMemo(() => parseTerms(text), [text])
  const [open, setOpen] = useState<Set<string>>(() => new Set())
  const toggle = (id: string) =>
    setOpen((p) => {
      const n = new Set(p)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  const hasTerms = parts.some((p) => typeof p !== 'string')
  if (!hasTerms) return <Fragment>{text}</Fragment>
  return (
    <span className="termtext">
      {parts.map((p, i) =>
        typeof p === 'string' ? (
          <Fragment key={i}>{p}</Fragment>
        ) : (
          <button
            key={i}
            className={`term${open.has(p.t) ? ' open' : ''}`}
            data-testid={`term-${p.t}`}
            onClick={() => toggle(p.t)}
            title="tap for a quick explanation"
          >
            {p.lit}
          </button>
        ),
      )}
      {[...open].map((id) => (
        <TermCard key={id} id={id} onClose={() => toggle(id)} />
      ))}
    </span>
  )
}
