'use client'

import { CameraIcon } from '@/components/icons'
import type { ReklamationCapture } from '@/lib/types'

type Photo = { id: string; dataUrl: string; name: string; type: string }

interface Step3FehlerFotosProps {
  capture: ReklamationCapture
  onChange: (patch: Partial<ReklamationCapture>) => void
  belegPhotos: Photo[]
  bildPhotos: Photo[]
  onCapturePhoto: (key: 'beleg' | 'bild') => void
  onRemovePhoto: (key: 'beleg' | 'bild', photoId: string) => void
}

export function Step3FehlerFotos({ capture, onChange, belegPhotos, bildPhotos, onCapturePhoto, onRemovePhoto }: Step3FehlerFotosProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 6 }}>Fehlerbeschreibung & Belege</h2>
        <p style={{ fontSize: 14, color: 'var(--text-3)', lineHeight: 1.5 }}>Was ist das Problem, und was zeigt der Beleg?</p>
      </div>

      <div>
        <label style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', letterSpacing: '0.06em', display: 'block', marginBottom: 8 }}>
          FEHLERBESCHREIBUNG <span style={{ color: 'var(--red)' }}>*</span>
        </label>
        <textarea
          className="input"
          style={{ resize: 'vertical', minHeight: 100 }}
          value={capture.fehlerbeschreibung}
          onChange={(e) => onChange({ fehlerbeschreibung: e.target.value })}
          placeholder="Bitte detailliert beschreiben"
          autoFocus
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        {([
          { key: 'beleg' as const, label: 'Beleg', photos: belegPhotos },
          { key: 'bild' as const, label: 'Bild', photos: bildPhotos },
        ]).map(({ key, label, photos }) => {
          const hasPhotos = photos.length > 0
          return (
            <div key={key} onClick={() => onCapturePhoto(key)} style={{ border: `1.5px ${hasPhotos ? 'solid var(--green-border)' : 'dashed var(--border)'}`, borderRadius: 12, background: hasPhotos ? 'var(--green-bg)' : 'var(--surface)', padding: '16px 12px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, cursor: 'pointer', minHeight: 110, justifyContent: 'center' }}>
              {hasPhotos ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'center' }}>
                  {photos.map((photo) => (
                    <div key={photo.id} style={{ position: 'relative' }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={photo.dataUrl} alt={label} style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: 8, display: 'block' }} />
                      <button
                        onClick={(e) => { e.stopPropagation(); onRemovePhoto(key, photo.id) }}
                        style={{ position: 'absolute', top: -6, right: -6, width: 18, height: 18, borderRadius: '50%', border: 'none', background: 'var(--red)', color: '#fff', fontSize: 12, lineHeight: 1, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ color: 'var(--text-muted)' }}><CameraIcon size={28} /></div>
              )}
              <div style={{ fontSize: 12, fontWeight: 500, color: hasPhotos ? 'var(--green)' : 'var(--text-2)', textAlign: 'center' }}>{label}</div>
              <div style={{ fontSize: 11, color: hasPhotos ? 'var(--green)' : 'var(--text-muted)' }}>
                {hasPhotos ? `✓ ${photos.length} ${photos.length === 1 ? 'Foto' : 'Fotos'} · Weiteres +` : 'Foto aufnehmen (jpeg)'}
              </div>
            </div>
          )
        })}
      </div>

      <div>
        <label style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', letterSpacing: '0.06em', display: 'block', marginBottom: 8 }}>
          HINWEISE AN KOLLEGEN <span style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 'normal' }}>— nicht kundensichtbar</span>
        </label>
        <textarea
          className="input"
          style={{ resize: 'vertical', minHeight: 70 }}
          value={capture.hinweiseAnKollegen}
          onChange={(e) => onChange({ hinweiseAnKollegen: e.target.value })}
        />
      </div>
    </div>
  )
}
