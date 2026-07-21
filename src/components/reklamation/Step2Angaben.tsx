'use client'

import type { ReklamationCapture, Abholort, OrtDesKaufs } from '@/lib/types'
import { ReadonlyField } from '@/components/ReadonlyField'
import { RadioGroup } from '@/components/RadioGroup'

const ABHOLORT_OPTIONS: { value: Abholort; label: string }[] = [
  { value: 'Coppistr', label: 'Coppistr.' },
  { value: 'Steglitz', label: 'Steglitz' },
  { value: 'Online', label: 'Online' },
  { value: 'Hamburg', label: 'Hamburg' },
  { value: 'Attersee', label: 'Attersee' },
  { value: 'Versand', label: 'Versand zum Kunden' },
]

const ORT_DES_KAUFS_OPTIONS: { value: OrtDesKaufs; label: string }[] = [
  { value: 'Coppi', label: 'Coppi' },
  { value: 'CBS', label: 'CBS' },
  { value: 'Steglitz', label: 'Steglitz' },
  { value: 'Online', label: 'Online' },
  { value: 'Hamburg', label: 'Hamburg' },
  { value: 'sonstiges', label: 'Sonstiges' },
]

interface Step2AngabenProps {
  capture: ReklamationCapture
  onChange: (patch: Partial<ReklamationCapture>) => void
}

export function Step2Angaben({ capture, onChange }: Step2AngabenProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div>
        <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 6 }}>Angaben zur Aufnahme</h2>
        <p style={{ fontSize: 14, color: 'var(--text-3)', lineHeight: 1.5 }}>Kundendaten, Produkt und Kaufbeleg erfassen.</p>
      </div>

      {/* Kundendaten */}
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
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
            <input type="checkbox" className="check-toggle" checked={capture.isNeuware} onChange={(e) => onChange({ isNeuware: e.target.checked })} />
            <span style={{ fontSize: 14 }}>Atlantis Neuware?</span>
          </label>
        </div>
      </section>

      {/* Abgabe */}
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

      {/* Produkt */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="section-title">Produkt</div>
        <div>
          <label style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', letterSpacing: '0.06em', display: 'block', marginBottom: 8 }}>HERSTELLER</label>
          <input className="input" type="text" value={capture.hersteller} onChange={(e) => onChange({ hersteller: e.target.value })} />
        </div>
        <ReadonlyField
          label="ARTIKELNAME"
          required
          value={capture.artikelname}
          locked={capture.customerFromLookup && capture.artikelname.length > 0}
          onChange={(v) => onChange({ artikelname: v })}
          placeholder="für den Kunden sichtbar"
        />
        <div>
          <label style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', letterSpacing: '0.06em', display: 'block', marginBottom: 8 }}>
            BESCHREIBUNG <span style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 'normal' }}>— für den Kunden sichtbar, Modell/Größe/Farbe/Geschlecht</span>
          </label>
          <textarea className="input" style={{ resize: 'vertical', minHeight: 70 }} value={capture.beschreibung} onChange={(e) => onChange({ beschreibung: e.target.value })} />
        </div>
        <div>
          <label style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', letterSpacing: '0.06em', display: 'block', marginBottom: 8 }}>ZUBEHÖR</label>
          <textarea className="input" style={{ resize: 'vertical', minHeight: 50 }} value={capture.zubehoer} onChange={(e) => onChange({ zubehoer: e.target.value })} placeholder="z.B. Handschuhsystem, Schnellkupplung" />
        </div>
        <div>
          <label style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', letterSpacing: '0.06em', display: 'block', marginBottom: 8 }}>SERIENNUMMER</label>
          <input className="input" type="text" value={capture.seriennummer} onChange={(e) => onChange({ seriennummer: e.target.value })} />
        </div>
      </section>

      {/* Belege */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="section-title">Belege</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <ReadonlyField
            label="KAUFDATUM"
            value={capture.kaufdatum}
            locked={capture.customerFromLookup && capture.kaufdatum.length > 0}
            onChange={(v) => onChange({ kaufdatum: v })}
          />
          <ReadonlyField
            label="RECHNUNGSNUMMER"
            value={capture.rechnungsnummer}
            locked={capture.customerFromLookup && capture.rechnungsnummer.length > 0}
            onChange={(v) => onChange({ rechnungsnummer: v })}
          />
        </div>
        <RadioGroup label="ORT DES KAUFS" required options={ORT_DES_KAUFS_OPTIONS} value={capture.ortDesKaufs} onChange={(v) => onChange({ ortDesKaufs: v })} />
        {capture.ortDesKaufs === 'sonstiges' && (
          <div>
            <label style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', letterSpacing: '0.06em', display: 'block', marginBottom: 8 }}>HÄNDLERNAME</label>
            <input className="input" type="text" value={capture.haendlername} onChange={(e) => onChange({ haendlername: e.target.value })} />
          </div>
        )}
      </section>
    </div>
  )
}
