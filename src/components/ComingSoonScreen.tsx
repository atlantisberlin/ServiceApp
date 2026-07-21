'use client'

import { useRouter } from 'next/navigation'

// Platzhalter für die drei Formular-Flows (Reklamation/Revision/Werkstatt-
// Auftrag) — werden in Phase 2-4 gebaut, sobald die echten WordPress-
// Formularfelder bestätigt sind (siehe Plan, Abschnitt "Offene Punkte").
export default function ComingSoonScreen({ title, description }: { title: string; description: string }) {
  const router = useRouter()

  return (
    <div className="dvh-shell" style={{ display: 'flex', flexDirection: 'column' }}>
      <header className="page-header">
        <button
          onClick={() => router.push('/')}
          style={{ all: 'unset', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-3)' }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6" /></svg>
        </button>
        <span style={{ fontWeight: 600, fontSize: 15 }}>{title}</span>
      </header>

      <div className="page-content empty-state">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1.5">
          <rect x="4" y="4" width="16" height="16" rx="3" />
          <path d="M9 9h6M9 13h6M9 17h3" strokeLinecap="round" />
        </svg>
        <p>{description}</p>
        <span className="badge badge-gold">Formular folgt</span>
      </div>
    </div>
  )
}
