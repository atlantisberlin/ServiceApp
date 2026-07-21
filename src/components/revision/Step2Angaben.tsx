'use client'

import type { RevisionCapture, RevisionAbholort, RevisionStatus, RevisionShopsystem } from '@/lib/types'
import { ReadonlyField } from '@/components/ReadonlyField'
import { RadioGroup } from '@/components/RadioGroup'

const ABHOLORT_OPTIONS: { value: RevisionAbholort; label: string }[] = [
  { value: 'Coppistr', label: 'Coppistr.' },
  { value: 'Steglitz', label: 'Steglitz' },
  { value: 'Versand', label: 'Versand zum Kunden (6,90€)' },
  { value: 'Hamburg', label: 'Hamburg' },
  { value: 'TSH', label: 'TSH' },
]

const STATUS_OPTIONS: { value: RevisionStatus; label: string }[] = [
  { value: 'Kunde', label: 'Kunde' },
  { value: 'Mitarbeiter', label: 'Mitarbeiter' },
  { value: 'B2B', label: 'B2B' },
  { value: 'Franchise', label: 'Franchise' },
  { value: 'DNA Clubmitglied', label: 'DNA Clubmitglied' },
]

const SHOPSYSTEM_OPTIONS: { value: RevisionShopsystem; label: string }[] = [
  { value: 'Filiale Coppistr', label: 'Filiale Coppistr' },
  { value: 'Filiale Steglitz', label: 'Filiale Steglitz' },
  { value: 'Atlantis Onlineshop', label: 'Atlantis Onlineshop' },
  { value: 'TSH Onlineshop', label: 'TSH Onlineshop' },
]

interface Step2AngabenProps {
  capture: RevisionCapture
  onChange: (patch: Partial<RevisionCapture>) => void
}

export function Step2Angaben({ capture, onChange }: Step2AngabenProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div>
        <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 6 }}>Angaben zur Aufnahme</h2>
        <p style={{ fontSize: 14, color: 'var(--text-3)', lineHeight: 1.5 }}>Kundendaten und Rahmendaten erfassen.</p>
      </div>

      <section>
        <div className="section-title">Kundendaten</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <ReadonlyField
            label="KUNDENNAME"
            required
            value={capture.customerName}
            locked={capture.customerFromLookup}
            onChange={(v) => onChange({ customerName: v })}
            placeholder="Vor- und Nachname"
          />
          <ReadonlyField
            label="KUNDENNUMMER"
            value={capture.customerNumber}
            locked={capture.customerFromLookup}
            onChange={(v) => onChange({ customerNumber: v })}
            placeholder="optional"
          />
          <ReadonlyField
            label="EMAIL"
            required
            type="email"
            value={capture.customerEmail}
            locked={capture.customerFromLookup}
            onChange={(v) => onChange({ customerEmail: v })}
            placeholder="kunde@beispiel.de"
          />
          <ReadonlyField
            label="TELEFONNUMMER"
            value={capture.customerPhone}
            locked={capture.customerFromLookup}
            onChange={(v) => onChange({ customerPhone: v })}
            placeholder="optional"
          />
          <RadioGroup label="STATUS" required options={STATUS_OPTIONS} value={capture.status} onChange={(v) => onChange({ status: v })} />
          <RadioGroup label="SHOPSYSTEM" required options={SHOPSYSTEM_OPTIONS} value={capture.shopsystem} onChange={(v) => onChange({ shopsystem: v })} />
        </div>
      </section>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', letterSpacing: '0.06em', display: 'block', marginBottom: 8 }}>
              ABGABEDATUM <span style={{ color: 'var(--red)' }}>*</span>
            </label>
            <input className="input" type="date" value={capture.abgabedatum} onChange={(e) => onChange({ abgabedatum: e.target.value })} />
          </div>
          <div>
            <label style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', letterSpacing: '0.06em', display: 'block', marginBottom: 8 }}>
              TERMIN
            </label>
            <input className="input" type="date" value={capture.termin} onChange={(e) => onChange({ termin: e.target.value })} />
          </div>
        </div>

        <RadioGroup label="ABHOLORT" required options={ABHOLORT_OPTIONS} value={capture.abholort} onChange={(v) => onChange({ abholort: v })} />

        <RadioGroup
          label="VERSANDADRESSE"
          required
          options={[
            { value: 'kundenanschrift', label: 'Kundenanschrift' },
            { value: 'abweichend', label: 'Abweichende Lieferanschrift' },
          ]}
          value={capture.versandadresse}
          onChange={(v) => onChange({ versandadresse: v, lieferadresse: v === 'abweichend' ? (capture.lieferadresse ?? { vorname: '', name: '', strasse: '', plz: '', ort: '' }) : null })}
        />

        {capture.versandadresse === 'abweichend' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 14, background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 10 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--red-dark)' }}>Abweichende Lieferanschrift</div>
            {(['vorname', 'name', 'strasse', 'plz', 'ort'] as const).map((field) => (
              <input
                key={field}
                className="input"
                type="text"
                value={capture.lieferadresse?.[field] ?? ''}
                onChange={(e) => onChange({ lieferadresse: { ...(capture.lieferadresse ?? { vorname: '', name: '', strasse: '', plz: '', ort: '' }), [field]: e.target.value } })}
                placeholder={{ vorname: 'Vorname', name: 'Name', strasse: 'Straße / Nummer', plz: 'Postleitzahl', ort: 'Ort' }[field]}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
