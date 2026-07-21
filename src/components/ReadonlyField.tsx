'use client'

import { useEffect, useState } from 'react'
import { PencilIcon } from '@/components/icons'

interface ReadonlyFieldProps {
  label: string
  value: string
  onChange: (value: string) => void
  // true, solange der Wert aus einer BigQuery-Suche stammt — dann
  // schreibgeschützt mit Stift-Icon zum gezielten Überschreiben (z.B. bei
  // abweichender Adresse), statt eines separaten "Daten geprüft"-Häkchens.
  locked?: boolean
  required?: boolean
  placeholder?: string
  type?: string
}

export function ReadonlyField({
  label,
  value,
  onChange,
  locked = false,
  required,
  placeholder,
  type = 'text',
}: ReadonlyFieldProps) {
  const [editing, setEditing] = useState(!locked)

  // Springt zurück in den schreibgeschützten Zustand, sobald ein neuer
  // BigQuery-Treffer eintrifft (locked wechselt false -> true) — sonst
  // bliebe ein zuvor manuell entsperrtes Feld nach einer neuen Suche
  // fälschlich editierbar.
  useEffect(() => {
    setEditing(!locked)
  }, [locked])

  return (
    <div>
      <label style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', letterSpacing: '0.06em', display: 'block', marginBottom: 8 }}>
        {label} {required && <span style={{ color: 'var(--red)' }}>*</span>}
      </label>
      {locked && !editing ? (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 10,
          padding: '14px 16px', border: '1.5px solid var(--border-2)',
          borderRadius: 'var(--radius)', background: 'var(--surface-3)',
        }}>
          <span style={{ flex: 1, fontSize: 15, color: 'var(--text-2)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {value || '—'}
          </span>
          <button
            type="button"
            onClick={() => setEditing(true)}
            title="Bearbeiten"
            style={{ all: 'unset', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex', flexShrink: 0 }}
          >
            <PencilIcon />
          </button>
        </div>
      ) : (
        <input
          className="input"
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete="off"
        />
      )}
    </div>
  )
}
