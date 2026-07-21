'use client'

import { useEffect, useState } from 'react'
import type { WerkstattCapture } from '@/lib/types'
import { ReadonlyField } from '@/components/ReadonlyField'
import { apiGet } from '@/lib/api-client'

type ServiceArticle = { sku: string; name: string; price: number }

interface Step3ProduktArbeitenProps {
  capture: WerkstattCapture
  onChange: (patch: Partial<WerkstattCapture>) => void
}

export function Step3ProduktArbeiten({ capture, onChange }: Step3ProduktArbeitenProps) {
  const [items, setItems] = useState<ServiceArticle[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)

  useEffect(() => {
    apiGet<{ items: ServiceArticle[] }>('/api/service-items?type=werkstatt')
      .then((data) => setItems(data.items))
      .catch(() => setLoadError(true))
      .finally(() => setLoading(false))
  }, [])

  function toggle(label: string) {
    const has = capture.reparaturpositionen.includes(label)
    onChange({ reparaturpositionen: has ? capture.reparaturpositionen.filter((p) => p !== label) : [...capture.reparaturpositionen, label] })
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 6 }}>Produkt & Arbeiten</h2>
        <p style={{ fontSize: 14, color: 'var(--text-3)', lineHeight: 1.5 }}>Artikel und durchzuführende Arbeiten erfassen.</p>
      </div>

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
          locked={false}
          onChange={(v) => onChange({ artikelname: v })}
          placeholder="für den Kunden sichtbar"
        />
        <div>
          <label style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', letterSpacing: '0.06em', display: 'block', marginBottom: 8 }}>
            BESCHREIBUNG <span style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 'normal' }}>— für den Kunden sichtbar, Größe/Farbe/Geschlecht</span>
          </label>
          <textarea className="input" style={{ resize: 'vertical', minHeight: 70 }} value={capture.beschreibung} onChange={(e) => onChange({ beschreibung: e.target.value })} />
        </div>
        <div>
          <label style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', letterSpacing: '0.06em', display: 'block', marginBottom: 8 }}>SERIENNUMMER</label>
          <input className="input" type="text" value={capture.seriennummer} onChange={(e) => onChange({ seriennummer: e.target.value })} />
        </div>
      </section>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="section-title">Durchzuführende Arbeiten</div>
        <div>
          <label style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', letterSpacing: '0.06em', display: 'block', marginBottom: 8 }}>FEHLERBESCHREIBUNG</label>
          <textarea className="input" style={{ resize: 'vertical', minHeight: 80 }} placeholder="bitte detailliert beschreiben" value={capture.fehlerbeschreibung} onChange={(e) => onChange({ fehlerbeschreibung: e.target.value })} />
        </div>

        {loading && <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Reparaturpositionen werden geladen…</div>}
        {loadError && <div style={{ fontSize: 13, color: 'var(--red-dark)' }}>Reparaturpositionen konnten nicht geladen werden (BigQuery). Fehlerbeschreibung oben nutzen.</div>}
        {!loading && !loadError && items.length === 0 && (
          <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Keine Reparaturpositionen gefunden (SKU-Präfix INT-079 in BigQuery prüfen).</div>
        )}
        {items.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {items.map((item) => {
              const label = `${item.name} — ${item.price.toFixed(2)}€`
              const checked = capture.reparaturpositionen.includes(label)
              return (
                <label key={item.sku} style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', padding: '8px 10px', borderRadius: 8, background: checked ? 'var(--blue-bg)' : 'var(--surface)', border: `1px solid ${checked ? 'var(--blue-border)' : 'var(--border)'}` }}>
                  <input type="checkbox" className="check-toggle" checked={checked} onChange={() => toggle(label)} />
                  <span style={{ fontSize: 14, flex: 1 }}>{item.name}</span>
                  <span style={{ fontSize: 13, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>{item.price.toFixed(2)}€</span>
                </label>
              )
            })}
          </div>
        )}
      </section>

      <div style={{ padding: '12px 16px', borderRadius: 10, background: 'var(--gold-bg)', border: '1px solid var(--gold-border)', fontSize: 13, color: 'var(--gold-dark)' }}>
        Bitte dem Kunden vorlesen: Durch Absenden erklärt der Kunde, dass die Kosten für die aufgeführten Arbeiten übernommen werden. Bei Mehr-/Zusatzkosten wird der Kunde vor Bearbeitung informiert.
      </div>
    </div>
  )
}
