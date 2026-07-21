'use client'

import React, { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getOperator, refreshActivity } from '@/lib/operator'
import { apiPost, apiGet } from '@/lib/api-client'
import type { ApiResponse } from '@/lib/api-response'
import { compressImageToDataUrl } from '@/lib/compress-image'
import { uploadPhotosToTask, type UploadablePhoto } from '@/lib/photo-upload'
import type { Order, ReklamationCapture } from '@/lib/types'
import UserSelectionScreen from '@/components/UserSelectionScreen'
import { ButtonSpinner, AsanaIcon } from '@/components/icons'
import { KundeSearchStep } from '@/components/KundeSearchStep'
import { Step2Angaben } from './Step2Angaben'
import { Step3FehlerFotos } from './Step3FehlerFotos'
import { Step4Summary } from './Step4Summary'

type Photo = { id: string; dataUrl: string; name: string; type: string }

const STEP_LABELS = ['KUNDE', 'ANGABEN', 'FEHLER', 'SENDEN']

function emptyCapture(): ReklamationCapture {
  return {
    customerName: '',
    customerNumber: '',
    customerEmail: '',
    customerPhone: '',
    isNeuware: false,
    customerFromLookup: false,
    abgabedatum: new Date().toISOString().slice(0, 10),
    termin: '',
    abholort: null,
    versandadresse: 'kundenanschrift',
    lieferadresse: null,
    hersteller: '',
    artikelname: '',
    beschreibung: '',
    zubehoer: '',
    seriennummer: '',
    kaufdatum: '',
    rechnungsnummer: '',
    ortDesKaufs: null,
    haendlername: '',
    fehlerbeschreibung: '',
    hinweiseAnKollegen: '',
  }
}

export default function ReklamationWizard({ branch }: { branch?: string }) {
  const router = useRouter()
  const [operatorChecked, setOperatorChecked] = useState(false)
  const [operator, setOperator] = useState<string | null>(null)
  const [step, setStep] = useState(1)

  const [capture, setCapture] = useState<ReklamationCapture>(() => emptyCapture())
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [manualMode, setManualMode] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<Order[]>([])
  const [searching, setSearching] = useState(false)

  const [belegPhotos, setBelegPhotos] = useState<Photo[]>([])
  const [bildPhotos, setBildPhotos] = useState<Photo[]>([])

  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [taskId, setTaskId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [photoProgress, setPhotoProgress] = useState<{ done: number; total: number } | null>(null)
  const [photoWarning, setPhotoWarning] = useState<string | null>(null)
  const [failedPhotos, setFailedPhotos] = useState<UploadablePhoto[]>([])
  const [retryingPhotos, setRetryingPhotos] = useState(false)

  const fileRef = useRef<HTMLInputElement>(null)
  const photoTargetRef = useRef<'beleg' | 'bild'>('beleg')
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  React.useEffect(() => {
    setOperator(getOperator())
    setOperatorChecked(true)
    return () => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current)
    }
  }, [])

  function patchCapture(patch: Partial<ReklamationCapture>) {
    refreshActivity()
    setCapture((prev) => ({ ...prev, ...patch }))
  }

  function handleSelectOrder(order: Order) {
    refreshActivity()
    setSelectedOrder(order)
    setManualMode(false)
    const firstItem = order.items[0]
    setCapture((prev) => ({
      ...prev,
      customerName: order.customerName,
      customerNumber: order.customerNumber,
      customerEmail: order.customerEmail,
      customerPhone: order.customerPhone ?? '',
      customerFromLookup: true,
      lieferadresse: order.deliveryAddress
        ? {
            vorname: '', name: order.customerName, strasse: order.deliveryAddress.street,
            plz: order.deliveryAddress.postcode, ort: order.deliveryAddress.city,
          }
        : prev.lieferadresse,
      artikelname: firstItem?.productName ?? prev.artikelname,
      kaufdatum: order.invoiceDate ?? order.date ?? prev.kaufdatum,
      rechnungsnummer: order.invoiceNr ?? prev.rechnungsnummer,
    }))
  }

  function handleStartManual() {
    refreshActivity()
    setManualMode(true)
    setSelectedOrder(null)
    setCapture((prev) => ({ ...prev, customerFromLookup: false }))
  }

  function handleResetKunde() {
    refreshActivity()
    setSelectedOrder(null)
    setManualMode(false)
    setSearchQuery('')
    setSearchResults([])
    setCapture((prev) => ({
      ...prev,
      customerFromLookup: false,
      customerName: '', customerNumber: '', customerEmail: '', customerPhone: '',
    }))
  }

  function handleSearchChange(q: string) {
    refreshActivity()
    setSearchQuery(q)
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current)
    if (q.trim().length < 2) { setSearchResults([]); return }
    searchTimerRef.current = setTimeout(async () => {
      setSearching(true)
      try {
        const data = await apiGet<{ orders?: Order[] }>('/api/search?q=' + encodeURIComponent(q))
        setSearchResults(data.orders ?? [])
      } catch { /* ignore */ }
      setSearching(false)
    }, 350)
  }

  const capturePhoto = (target: 'beleg' | 'bild') => {
    refreshActivity()
    photoTargetRef.current = target
    fileRef.current?.click()
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    if (!files.length) return
    e.target.value = ''
    const newPhotos: Photo[] = await Promise.all(
      files.map(async (file) => ({
        id: `${Date.now()}-${Math.random()}`,
        dataUrl: await compressImageToDataUrl(file),
        name: file.name,
        type: file.type,
      }))
    )
    const t = photoTargetRef.current
    if (t === 'beleg') setBelegPhotos((prev) => [...prev, ...newPhotos])
    else setBildPhotos((prev) => [...prev, ...newPhotos])
  }

  const removePhoto = (target: 'beleg' | 'bild', id: string) => {
    refreshActivity()
    if (target === 'beleg') setBelegPhotos((prev) => prev.filter((p) => p.id !== id))
    else setBildPhotos((prev) => prev.filter((p) => p.id !== id))
  }

  const isStep1Valid = selectedOrder !== null || manualMode
  const isStep2Valid = Boolean(
    capture.customerName.trim() &&
    capture.customerEmail.trim() &&
    capture.abholort &&
    capture.artikelname.trim() &&
    capture.ortDesKaufs &&
    (capture.versandadresse !== 'abweichend' ||
      (capture.lieferadresse?.vorname && capture.lieferadresse?.name && capture.lieferadresse?.strasse && capture.lieferadresse?.plz && capture.lieferadresse?.ort))
  )
  const isStep3Valid = capture.fehlerbeschreibung.trim().length > 0
  const isNextEnabled = step === 1 ? isStep1Valid : step === 2 ? isStep2Valid : step === 3 ? isStep3Valid : true

  const handleNext = () => {
    refreshActivity()
    if (step < 4) setStep(step + 1)
    else handleSubmit()
  }

  const handleBack = () => {
    refreshActivity()
    if (step === 1) router.push('/')
    else setStep(step - 1)
  }

  const handleSubmit = async () => {
    if (submitting) return
    setSubmitting(true)
    setError(null)
    refreshActivity()
    try {
      const response = await apiPost<{ taskId: string }>('/api/submit', {
        type: 'reklamation',
        orderId: selectedOrder?.id,
        capture,
      })
      const resp = response as ApiResponse<{ taskId: string }>
      if (!resp.success) throw new Error(resp.error || 'Submission failed')
      const data = resp.data

      const photos = [
        ...belegPhotos.map((p) => ({ dataUrl: p.dataUrl, type: 'beleg' })),
        ...bildPhotos.map((p) => ({ dataUrl: p.dataUrl, type: 'bild' })),
      ]
      if (photos.length > 0 && data.taskId) {
        setPhotoProgress({ done: 0, total: photos.length })
        const uploadResult = await uploadPhotosToTask(data.taskId, photos, (done, total) => setPhotoProgress({ done, total }))
        setPhotoProgress(null)
        if (uploadResult.failed > 0) {
          setPhotoWarning(`${uploadResult.uploaded} von ${photos.length} Fotos hochgeladen. Fehlgeschlagen: ${uploadResult.errors.join('; ')}`)
          setFailedPhotos(uploadResult.failedPhotos)
        }
      }

      setTaskId(data.taskId)
      setSubmitted(true)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unbekannter Fehler')
    }
    setSubmitting(false)
  }

  const handleRetryPhotos = async () => {
    if (!taskId || failedPhotos.length === 0 || retryingPhotos) return
    setRetryingPhotos(true)
    setPhotoProgress({ done: 0, total: failedPhotos.length })
    const uploadResult = await uploadPhotosToTask(taskId, failedPhotos, (done, total) => setPhotoProgress({ done, total }))
    setPhotoProgress(null)
    setFailedPhotos(uploadResult.failedPhotos)
    setPhotoWarning(uploadResult.failed > 0 ? `${uploadResult.uploaded} von ${failedPhotos.length} Fotos hochgeladen. Fehlgeschlagen: ${uploadResult.errors.join('; ')}` : null)
    setRetryingPhotos(false)
  }

  if (!operatorChecked) return null
  if (!operator) return <UserSelectionScreen branch={branch} onSelect={(name) => setOperator(name)} />

  if (submitted) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 20px', backgroundColor: 'var(--surface-2)' }}>
        <div style={{ width: 72, height: 72, borderRadius: '50%', backgroundColor: 'var(--blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 24 }}>
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
        </div>
        <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 8, color: 'var(--text)' }}>Reklamation erfasst</h1>
        <p style={{ fontSize: 14, color: 'var(--text-3)', marginBottom: 32, textAlign: 'center', maxWidth: 320 }}>
          Die Reklamation wurde an Asana übermittelt, der Kunde erhält eine Bestätigungs-Mail.
        </p>
        {photoWarning && (
          <div style={{ fontSize: 13, color: 'var(--gold-dark)', background: 'var(--gold-bg)', border: '1px solid var(--gold-border)', borderRadius: 8, padding: '10px 14px', marginBottom: 12, maxWidth: 360, textAlign: 'center' }}>
            ⚠️ {photoWarning}
          </div>
        )}
        {failedPhotos.length > 0 && (
          <button className="btn btn-secondary" style={{ maxWidth: 320, marginBottom: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }} onClick={handleRetryPhotos} disabled={retryingPhotos}>
            {retryingPhotos
              ? <><ButtonSpinner /> {photoProgress ? `Foto ${photoProgress.done}/${photoProgress.total} wird hochgeladen…` : 'Wird versucht…'}</>
              : `${failedPhotos.length} ${failedPhotos.length === 1 ? 'Foto' : 'Fotos'} erneut hochladen`}
          </button>
        )}
        {taskId && <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-muted)', marginBottom: 32 }}>Task-ID: {taskId}</div>}
        <button className="btn btn-primary btn-lg btn-full" style={{ maxWidth: 320, marginBottom: 12 }} onClick={() => {
          setStep(1); setCapture(emptyCapture()); setSelectedOrder(null); setManualMode(false)
          setSearchQuery(''); setSearchResults([]); setBelegPhotos([]); setBildPhotos([])
          setSubmitted(false); setTaskId(null); setError(null); setPhotoWarning(null); setFailedPhotos([])
        }}>
          Neue Reklamation
        </button>
        <button className="btn btn-secondary btn-full" style={{ maxWidth: 320 }} onClick={() => router.push('/')}>
          Zur Startseite
        </button>
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--surface-2)' }}>
      <input ref={fileRef} type="file" accept="image/*" capture="environment" multiple style={{ display: 'none' }} onChange={handleFileChange} />

      <header className="page-header" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <button onClick={handleBack} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-2)', fontSize: 14, padding: '4px 0', flexShrink: 0 }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6" /></svg>
          {step === 1 ? 'Startseite' : 'Zurück'}
        </button>
        <div style={{ width: 1, height: 16, backgroundColor: 'var(--border)', flexShrink: 0 }} />
        <span style={{ fontWeight: 600, fontSize: 15, flex: 1, color: 'var(--text)' }}>Reklamation erfassen</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)', flexShrink: 0 }}>{step}/4</span>
      </header>

      <div style={{ backgroundColor: 'var(--surface)', borderBottom: '1px solid var(--border)', padding: '12px 20px 10px' }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          {[1, 2, 3, 4].map((s, i) => (
            <React.Fragment key={s}>
              <div style={{
                width: 24, height: 24, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                ...(i < step - 1 ? { backgroundColor: 'var(--green)' } : i === step - 1 ? { backgroundColor: 'var(--blue)', boxShadow: '0 0 0 3px var(--blue-bg)' } : { backgroundColor: 'var(--surface-3)', border: '1.5px solid var(--border)' }),
              }}>
                {i < step - 1
                  ? <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                  : <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', fontWeight: 600, color: i === step - 1 ? 'white' : 'var(--text-muted)' }}>{s}</span>}
              </div>
              {i < 3 && <div style={{ flex: 1, height: 2, backgroundColor: i < step - 1 ? 'var(--green)' : 'var(--border)' }} />}
            </React.Fragment>
          ))}
        </div>
        <div style={{ display: 'flex', marginTop: 6 }}>
          {STEP_LABELS.map((label, i) => (
            <React.Fragment key={label}>
              <div style={{ width: 24, position: 'relative', flexShrink: 0 }}>
                <div style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)', fontSize: 10, fontFamily: 'var(--font-mono)', color: i === step - 1 ? 'var(--blue)' : i < step - 1 ? 'var(--green)' : 'var(--text-muted)', letterSpacing: '0.06em', whiteSpace: 'nowrap', fontWeight: i === step - 1 ? 600 : 400 }}>
                  {label}
                </div>
              </div>
              {i < 3 && <div style={{ flex: 1 }} />}
            </React.Fragment>
          ))}
        </div>
        <div style={{ height: 16 }} />
      </div>

      <div className="page-content" style={{ flex: 1, paddingBottom: 100 }}>
        {step === 1 && (
          <KundeSearchStep
            searchQuery={searchQuery}
            onSearchChange={handleSearchChange}
            searchResults={searchResults}
            searching={searching}
            selectedOrder={selectedOrder}
            manualMode={manualMode}
            onSelectOrder={handleSelectOrder}
            onStartManual={handleStartManual}
            onReset={handleResetKunde}
          />
        )}
        {step === 2 && <Step2Angaben capture={capture} onChange={patchCapture} />}
        {step === 3 && (
          <Step3FehlerFotos
            capture={capture}
            onChange={patchCapture}
            belegPhotos={belegPhotos}
            bildPhotos={bildPhotos}
            onCapturePhoto={capturePhoto}
            onRemovePhoto={removePhoto}
          />
        )}
        {step === 4 && (
          <Step4Summary capture={capture} branch={branch} operator={operator} belegPhotos={belegPhotos} bildPhotos={bildPhotos} error={error} />
        )}
      </div>

      <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, backgroundColor: 'var(--surface)', borderTop: '1px solid var(--border)', padding: '12px 20px', display: 'flex', gap: 10, zIndex: 10 }}>
        <button className="btn btn-secondary" onClick={handleBack} style={{ flex: '0 0 auto', minWidth: 80 }}>
          {step === 1 ? 'Abbrechen' : 'Zurück'}
        </button>
        <button className="btn btn-primary" onClick={handleNext} disabled={!isNextEnabled || submitting} style={{ flex: 1, opacity: !isNextEnabled ? 0.5 : 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          {step === 4
            ? submitting
              ? <><ButtonSpinner /> {photoProgress ? `Foto ${photoProgress.done}/${photoProgress.total} wird hochgeladen…` : 'Wird gesendet…'}</>
              : <><AsanaIcon /> An Asana senden</>
            : 'Weiter'}
        </button>
      </div>
    </div>
  )
}
