'use client'

import { useEffect, useState } from 'react'
import type { RevisionCapture, GeraeteKategorie, GeraetDetails } from '@/lib/types'
import { apiGet } from '@/lib/api-client'

const KATEGORIE_OPTIONS: { value: GeraeteKategorie; label: string }[] = [
  { value: 'atemregler', label: 'Atemregler' },
  { value: 'tauchcomputer', label: 'Tauchcomputer' },
  { value: 'sender', label: 'Sender' },
  { value: 'jacket', label: 'Tarierjacket' },
  { value: 'flaschenTuv', label: 'Flasche Tüv' },
  { value: 'sonstigerArtikel', label: 'Sonstiger Artikel' },
]

const REGLER_TEILE = ['1. Stufe', '2. Stufe', 'Octopus', 'Finimeter', 'Inflatorschlauch', 'Tasche', 'Sonstiges']

interface Step3GeraeteProps {
  capture: RevisionCapture
  onChange: (patch: Partial<RevisionCapture>) => void
}

function Label({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <label style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', letterSpacing: '0.06em', display: 'block', marginBottom: 8 }}>
      {children} {required && <span style={{ color: 'var(--red)' }}>*</span>}
    </label>
  )
}

function CheckboxChip({ checked, onClick, label }: { checked: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        padding: '8px 12px', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer',
        border: `1.5px solid ${checked ? 'var(--blue)' : 'var(--border)'}`,
        background: checked ? 'var(--blue)' : 'var(--surface)',
        color: checked ? 'white' : 'var(--text-3)',
      }}
    >
      {label}
    </button>
  )
}

function GeraetSubform({ title, details, onChange }: { title: string; details: GeraetDetails; onChange: (patch: Partial<GeraetDetails>) => void }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 14, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10 }}>
      <div className="section-title">{title}</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <input className="input" placeholder="Hersteller" value={details.hersteller} onChange={(e) => onChange({ hersteller: e.target.value })} />
        <input className="input" placeholder="Modell" value={details.modell} onChange={(e) => onChange({ modell: e.target.value })} />
      </div>
      <input className="input" placeholder="Seriennummer" value={details.seriennummer} onChange={(e) => onChange({ seriennummer: e.target.value })} />
      <textarea className="input" style={{ resize: 'vertical', minHeight: 60 }} placeholder="Bemerkung: was soll gemacht werden?" value={details.bemerkung} onChange={(e) => onChange({ bemerkung: e.target.value })} />
    </div>
  )
}

export function Step3Geraete({ capture, onChange }: Step3GeraeteProps) {
  const [finimeterPrice, setFinimeterPrice] = useState<number | null>(null)

  useEffect(() => {
    apiGet<{ items: { sku: string; name: string; price: number }[] }>('/api/service-items?type=finimeter')
      .then((data) => setFinimeterPrice(data.items[0]?.price ?? null))
      .catch(() => setFinimeterPrice(null))
  }, [])

  function toggleKategorie(k: GeraeteKategorie) {
    const has = capture.kategorien.includes(k)
    onChange({ kategorien: has ? capture.kategorien.filter((x) => x !== k) : [...capture.kategorien, k] })
  }

  function toggleReglerTeil(teil: string) {
    const has = capture.atemregler.reglerBestehtAus.includes(teil)
    onChange({
      atemregler: {
        ...capture.atemregler,
        reglerBestehtAus: has
          ? capture.atemregler.reglerBestehtAus.filter((x) => x !== teil)
          : [...capture.atemregler.reglerBestehtAus, teil],
      },
    })
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 6 }}>Was wird abgegeben?</h2>
        <p style={{ fontSize: 14, color: 'var(--text-3)', lineHeight: 1.5 }}>Eine oder mehrere Kategorien auswählen.</p>
      </div>

      <div>
        <Label required>KATEGORIE</Label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {KATEGORIE_OPTIONS.map((opt) => (
            <CheckboxChip key={opt.value} checked={capture.kategorien.includes(opt.value)} onClick={() => toggleKategorie(opt.value)} label={opt.label} />
          ))}
        </div>
      </div>

      {capture.kategorien.includes('atemregler') && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 14, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10 }}>
          <div className="section-title">Atemregler</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <input className="input" placeholder="Hersteller" value={capture.atemregler.hersteller} onChange={(e) => onChange({ atemregler: { ...capture.atemregler, hersteller: e.target.value } })} />
            <input className="input" placeholder="Bezeichnung" value={capture.atemregler.bezeichnung} onChange={(e) => onChange({ atemregler: { ...capture.atemregler, bezeichnung: e.target.value } })} />
          </div>
          <div>
            <Label>REGLER BESTEHT AUS</Label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {REGLER_TEILE.map((teil) => (
                <CheckboxChip key={teil} checked={capture.atemregler.reglerBestehtAus.includes(teil)} onClick={() => toggleReglerTeil(teil)} label={teil} />
              ))}
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
            <input className="input" placeholder="S/N 1. Stufe" value={capture.atemregler.seriennummer1Stufe} onChange={(e) => onChange({ atemregler: { ...capture.atemregler, seriennummer1Stufe: e.target.value } })} />
            <input className="input" placeholder="S/N 2. Stufe" value={capture.atemregler.seriennummer2Stufe} onChange={(e) => onChange({ atemregler: { ...capture.atemregler, seriennummer2Stufe: e.target.value } })} />
            <input className="input" placeholder="S/N Octopus" value={capture.atemregler.seriennummerOctopus} onChange={(e) => onChange({ atemregler: { ...capture.atemregler, seriennummerOctopus: e.target.value } })} />
          </div>
          <div>
            <Label>FINIMETERREVISION? {finimeterPrice !== null && <span style={{ fontWeight: 400 }}>— {finimeterPrice.toFixed(2)}€</span>}</Label>
            <div style={{ display: 'flex', gap: 8 }}>
              <CheckboxChip checked={capture.atemregler.finimeterrevision === true} onClick={() => onChange({ atemregler: { ...capture.atemregler, finimeterrevision: true } })} label="JA" />
              <CheckboxChip checked={capture.atemregler.finimeterrevision === false} onClick={() => onChange({ atemregler: { ...capture.atemregler, finimeterrevision: false } })} label="NEIN" />
            </div>
          </div>
          <input className="input" placeholder="Sonstiges" value={capture.atemregler.sonstiges} onChange={(e) => onChange({ atemregler: { ...capture.atemregler, sonstiges: e.target.value } })} />
          <textarea className="input" style={{ resize: 'vertical', minHeight: 60 }} placeholder="Bemerkung: Revision / Urlaubscheck / Sauerstoffrein / etc." value={capture.atemregler.bemerkung} onChange={(e) => onChange({ atemregler: { ...capture.atemregler, bemerkung: e.target.value } })} />
        </div>
      )}

      {capture.kategorien.includes('tauchcomputer') && (
        <GeraetSubform title="Tauchcomputer" details={capture.tauchcomputer} onChange={(patch) => onChange({ tauchcomputer: { ...capture.tauchcomputer, ...patch } })} />
      )}
      {capture.kategorien.includes('sender') && (
        <GeraetSubform title="Sender" details={capture.sender} onChange={(patch) => onChange({ sender: { ...capture.sender, ...patch } })} />
      )}
      {capture.kategorien.includes('jacket') && (
        <GeraetSubform title="Jacket" details={capture.jacket} onChange={(patch) => onChange({ jacket: { ...capture.jacket, ...patch } })} />
      )}

      {capture.kategorien.includes('flaschenTuv') && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 14, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10 }}>
          <div className="section-title">Flaschen-Tüv</div>
          <input className="input" placeholder="Größe / Art" value={capture.flaschenTuv.groesseArt} onChange={(e) => onChange({ flaschenTuv: { ...capture.flaschenTuv, groesseArt: e.target.value } })} />
          <input className="input" placeholder="Ventil" value={capture.flaschenTuv.ventil} onChange={(e) => onChange({ flaschenTuv: { ...capture.flaschenTuv, ventil: e.target.value } })} />
          <div>
            <Label>VENTILREVISION</Label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              <CheckboxChip
                checked={capture.flaschenTuv.ventilrevision.includes('hauptventil')}
                onClick={() => {
                  const has = capture.flaschenTuv.ventilrevision.includes('hauptventil')
                  onChange({ flaschenTuv: { ...capture.flaschenTuv, ventilrevision: has ? capture.flaschenTuv.ventilrevision.filter((v) => v !== 'hauptventil') : [...capture.flaschenTuv.ventilrevision, 'hauptventil'] } })
                }}
                label="Hauptventil (39,90€)"
              />
              <CheckboxChip
                checked={capture.flaschenTuv.ventilrevision.includes('zweitabgang')}
                onClick={() => {
                  const has = capture.flaschenTuv.ventilrevision.includes('zweitabgang')
                  onChange({ flaschenTuv: { ...capture.flaschenTuv, ventilrevision: has ? capture.flaschenTuv.ventilrevision.filter((v) => v !== 'zweitabgang') : [...capture.flaschenTuv.ventilrevision, 'zweitabgang'] } })
                }}
                label="Zweitabgang (29,90€)"
              />
            </div>
          </div>
          <textarea className="input" style={{ resize: 'vertical', minHeight: 60 }} placeholder="Bemerkung" value={capture.flaschenTuv.bemerkung} onChange={(e) => onChange({ flaschenTuv: { ...capture.flaschenTuv, bemerkung: e.target.value } })} />
        </div>
      )}

      {capture.kategorien.includes('sonstigerArtikel') && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 14, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10 }}>
          <div className="section-title">Sonstiger Artikel</div>
          <input className="input" placeholder="Hersteller" value={capture.sonstigerArtikel.hersteller} onChange={(e) => onChange({ sonstigerArtikel: { ...capture.sonstigerArtikel, hersteller: e.target.value } })} />
          <input className="input" placeholder="Produktbezeichnung" value={capture.sonstigerArtikel.produktbezeichnung} onChange={(e) => onChange({ sonstigerArtikel: { ...capture.sonstigerArtikel, produktbezeichnung: e.target.value } })} />
          <input className="input" placeholder="Größe / Farbe / Seriennummer" value={capture.sonstigerArtikel.groesseFarbeSeriennummer} onChange={(e) => onChange({ sonstigerArtikel: { ...capture.sonstigerArtikel, groesseFarbeSeriennummer: e.target.value } })} />
          <input className="input" placeholder="Kaufdatum / Rechnungsnummer" value={capture.sonstigerArtikel.kaufdatumRechnungsnummer} onChange={(e) => onChange({ sonstigerArtikel: { ...capture.sonstigerArtikel, kaufdatumRechnungsnummer: e.target.value } })} />
          <textarea className="input" style={{ resize: 'vertical', minHeight: 60 }} placeholder="Fehler / Problembeschreibung" value={capture.sonstigerArtikel.fehlerbeschreibung} onChange={(e) => onChange({ sonstigerArtikel: { ...capture.sonstigerArtikel, fehlerbeschreibung: e.target.value } })} />
        </div>
      )}
    </div>
  )
}
