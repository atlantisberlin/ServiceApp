'use client'

import type { RevisionCapture } from '@/lib/types'

const KATEGORIE_LABELS: Record<string, string> = {
  atemregler: 'Atemregler',
  tauchcomputer: 'Tauchcomputer',
  sender: 'Sender',
  jacket: 'Jacket',
  flaschenTuv: 'Flaschen-Tüv',
  sonstigerArtikel: 'Sonstiger Artikel',
}

interface Step4SummaryProps {
  capture: RevisionCapture
  branch?: string
  operator: string | null
  error: string | null
}

export function Step4Summary({ capture, branch, operator, error }: Step4SummaryProps) {
  const rows: { label: string; val: React.ReactNode }[] = [
    { label: 'FILIALE', val: branch },
    { label: 'MITARBEITER', val: operator },
    { label: 'KUNDE', val: capture.customerName },
    { label: 'KATEGORIEN', val: capture.kategorien.map((k) => KATEGORIE_LABELS[k]).join(', ') },
    { label: 'ABHOLORT', val: capture.abholort },
  ]

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 6 }}>Abschließen</h2>
        <p style={{ fontSize: 14, color: 'var(--text-3)', lineHeight: 1.5 }}>Zusammenfassung prüfen und absenden.</p>
      </div>

      <div style={{ marginBottom: 20, padding: '16px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12 }}>
        {rows.map(({ label, val }, i) => (
          <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, paddingBottom: i < rows.length - 1 ? 10 : 0, marginBottom: i < rows.length - 1 ? 10 : 0, borderBottom: i < rows.length - 1 ? '1px solid var(--border-2)' : 'none' }}>
            <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', letterSpacing: '0.06em', flexShrink: 0 }}>{label}</span>
            <span style={{ fontSize: 14, fontWeight: 500, textAlign: 'right', color: 'var(--text)', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{val || '—'}</span>
          </div>
        ))}
      </div>

      <div style={{ marginBottom: 20, padding: '12px 16px', borderRadius: 10, background: 'var(--blue-bg)', border: '1px solid var(--blue-border)', display: 'flex', gap: 10, alignItems: 'center' }}>
        <span style={{ fontSize: 13, color: 'var(--blue-dark)' }}>
          Der Kunde erhält nach dem Absenden automatisch eine Bestätigungs-Mail an <strong>{capture.customerEmail}</strong>.
        </span>
      </div>

      {error && (
        <div style={{ border: '1px solid var(--red-border)', background: 'var(--red-bg)', borderRadius: 10, padding: '14px 16px', marginBottom: 16, fontSize: 14, color: 'var(--red-dark)' }}>
          Fehler: {error}
        </div>
      )}
    </div>
  )
}
