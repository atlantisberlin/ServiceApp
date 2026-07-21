import { verifySessionToken, extractSessionToken } from '@/lib/session'
import { apiJson, successResponse, errorResponse } from '@/lib/api-response'
import { ReklamationCaptureSchema, RevisionCaptureSchema, WerkstattCaptureSchema } from '@/lib/schemas'
import { auditLog } from '@/lib/audit-log'
import { getClientIp } from '@/lib/rate-limit'
import { escapeHtmlContent } from '@/lib/asana-format'
import { sendReklamationConfirmation, sendRevisionConfirmation, sendWerkstattConfirmation } from '@/lib/mailer'
import { z } from 'zod'

// Ein gemeinsamer Endpunkt für alle Vorgangs-Typen (Reklamation/Revision/
// Werkstatt-Auftrag), unterschieden über `type` — spart Rate-Limit-
// Konfiguration und Code-Duplikation (siehe Plan, Abschnitt 5).
const SubmitBodySchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('reklamation'), orderId: z.string().max(50).optional(), capture: ReklamationCaptureSchema }),
  z.object({ type: z.literal('revision'), orderId: z.string().max(50).optional(), capture: RevisionCaptureSchema }),
  z.object({ type: z.literal('werkstatt'), orderId: z.string().max(50).optional(), capture: WerkstattCaptureSchema }),
])

type AsanaTaskResult = { ok: true; taskGid?: string } | { ok: false; status: number; error: string }

// Fallback: wenn Asana html_notes ablehnt (400), stattdessen als Plain-Text
// senden, damit ein Vorgang nie an der Formatierung scheitert.
async function createAsanaTask(asanaToken: string, projectGid: string, title: string, htmlNotes: string): Promise<AsanaTaskResult> {
  async function post(payload: object): Promise<Response> {
    return fetch('https://app.asana.com/api/1.0/tasks', {
      method: 'POST',
      headers: { Authorization: `Bearer ${asanaToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
  }

  let res = await post({ data: { name: title, html_notes: htmlNotes, projects: [projectGid] } })

  if (res.status === 400) {
    const err = await res.text()
    console.error('Asana lehnte html_notes ab (400), Fallback auf Plain-Text. Error:', err)
    const plainNotes = htmlNotes
      .replace(/<\/(h2|li|p)>/g, '\n')
      .replace(/<br>/g, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')
    res = await post({ data: { name: title, notes: plainNotes, projects: [projectGid] } })
  }

  if (!res.ok) {
    const err = await res.text()
    console.error('Asana API error:', res.status, err)
    return { ok: false, status: res.status, error: err }
  }

  const data = await res.json()
  return { ok: true, taskGid: data.data?.gid }
}

async function createAsanaSubtasks(asanaToken: string, taskGid: string, subtasks: { name: string; completed: boolean }[]) {
  await Promise.all(subtasks.map(async (subtask) => {
    try {
      const subRes = await fetch('https://app.asana.com/api/1.0/tasks', {
        method: 'POST',
        headers: { Authorization: `Bearer ${asanaToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: { name: subtask.name, completed: subtask.completed, parent: taskGid } }),
      })
      if (!subRes.ok) console.error('Unteraufgabe fehlgeschlagen:', await subRes.text())
    } catch (err) {
      console.error('Fehler beim Anlegen der Unteraufgabe:', err)
    }
  }))
}

async function submitReklamation(
  capture: z.infer<typeof ReklamationCaptureSchema>,
  operatorName: string,
  branch: string | undefined,
  ip: string
) {
  const asanaToken = process.env.ASANA_TOKEN?.trim()
  const asanaProject = process.env.ASANA_REKLAMATION_PROJECT_GID?.trim()
  if (!asanaToken || !asanaProject) {
    console.error('Asana nicht konfiguriert (ASANA_TOKEN/ASANA_REKLAMATION_PROJECT_GID fehlen)')
    auditLog({ event: 'submit', status: 'failure', ip, reason: 'asana_not_configured' })
    return apiJson(errorResponse('Asana ist nicht konfiguriert'), 503)
  }

  const date = new Date().toLocaleDateString('de-DE', { day: '2-digit', month: 'long', year: 'numeric' })
  const title = `Reklamation - ${branch ?? '-'} - ${date} - ${capture.customerName}`

  const metaRows = [
    `<li>Bearbeitet von: ${escapeHtmlContent(operatorName)}</li>`,
    `<li>Filiale: ${escapeHtmlContent(branch ?? '-')}</li>`,
    `<li>Abgabedatum: ${escapeHtmlContent(capture.abgabedatum)}</li>`,
    capture.termin ? `<li>Termin: ${escapeHtmlContent(capture.termin)}</li>` : null,
    `<li>Abholort: ${escapeHtmlContent(capture.abholort)}</li>`,
    `<li>Kunde: ${escapeHtmlContent(capture.customerName)}</li>`,
    capture.customerNumber ? `<li>Kundennr.: ${escapeHtmlContent(capture.customerNumber)}</li>` : null,
    `<li>Email: ${escapeHtmlContent(capture.customerEmail)}</li>`,
    capture.customerPhone ? `<li>Telefon: ${escapeHtmlContent(capture.customerPhone)}</li>` : null,
    capture.isNeuware ? `<li>Atlantis Neuware</li>` : null,
    capture.versandadresse === 'abweichend' && capture.lieferadresse
      ? `<li>Abweichende Lieferanschrift: ${escapeHtmlContent(capture.lieferadresse.vorname)} ${escapeHtmlContent(capture.lieferadresse.name)}, ${escapeHtmlContent(capture.lieferadresse.strasse)}, ${escapeHtmlContent(capture.lieferadresse.plz)} ${escapeHtmlContent(capture.lieferadresse.ort)}</li>`
      : null,
  ].filter(Boolean).join('')

  const produktRows = [
    capture.hersteller ? `<li>Hersteller: ${escapeHtmlContent(capture.hersteller)}</li>` : null,
    `<li>Artikel: ${escapeHtmlContent(capture.artikelname)}</li>`,
    capture.beschreibung ? `<li>Beschreibung: ${escapeHtmlContent(capture.beschreibung)}</li>` : null,
    capture.zubehoer ? `<li>Zubehör: ${escapeHtmlContent(capture.zubehoer)}</li>` : null,
    capture.seriennummer ? `<li>Seriennummer: ${escapeHtmlContent(capture.seriennummer)}</li>` : null,
  ].filter(Boolean).join('')

  const belegeRows = [
    capture.kaufdatum ? `<li>Kaufdatum: ${escapeHtmlContent(capture.kaufdatum)}</li>` : null,
    capture.rechnungsnummer ? `<li>Rechnungsnr.: ${escapeHtmlContent(capture.rechnungsnummer)}</li>` : null,
    `<li>Ort des Kaufs: ${escapeHtmlContent(capture.ortDesKaufs)}</li>`,
    capture.haendlername ? `<li>Händler: ${escapeHtmlContent(capture.haendlername)}</li>` : null,
  ].filter(Boolean).join('')

  const fehlerHtml = `<p>${escapeHtmlContent(capture.fehlerbeschreibung).replace(/\n/g, '<br>')}</p>`
  const hinweiseHtml = capture.hinweiseAnKollegen
    ? `<h2>Hinweise an Kollegen (intern, nicht kundensichtbar)</h2><p>${escapeHtmlContent(capture.hinweiseAnKollegen).replace(/\n/g, '<br>')}</p>`
    : ''

  const htmlNotes = `<body><h2>Angaben</h2><ul>${metaRows}</ul><h2>Produkt</h2><ul>${produktRows}</ul><h2>Belege</h2><ul>${belegeRows}</ul><h2>Fehlerbeschreibung</h2>${fehlerHtml}${hinweiseHtml}</body>`

  const result = await createAsanaTask(asanaToken, asanaProject, title, htmlNotes)
  if (!result.ok) {
    auditLog({ event: 'submit', status: 'failure', ip, reason: 'asana_error' })
    return apiJson(errorResponse('Asana submission failed'), 502)
  }
  const taskGid = result.taskGid

  // Unteraufgaben als Workflow-Checkliste, ersetzt das "Fertig?"-Feld aus
  // dem ursprünglichen WordPress-Formular (siehe Plan)
  if (taskGid) {
    await createAsanaSubtasks(asanaToken, taskGid, [
      { name: `Ware erhalten – von: ${operatorName}`, completed: true },
      { name: 'Reklamation geklärt – von: ___', completed: false },
    ])
  }

  // Kunden-Bestätigungsmail: darf den bereits erfolgreichen Asana-Vorgang
  // nicht mehr blockieren — Fehler nur auditieren, damit jemand manuell
  // nachfassen kann.
  const mailResult = await sendReklamationConfirmation({
    to: capture.customerEmail,
    customerName: capture.customerName,
    artikelname: capture.artikelname,
    taskGid: taskGid ?? '',
  })
  auditLog({
    event: 'confirmation_mail',
    status: mailResult.sent ? 'success' : 'failure',
    operator: operatorName,
    ip,
    taskId: taskGid,
    reason: mailResult.sent ? undefined : mailResult.error,
  })

  auditLog({ event: 'submit', status: 'success', operator: operatorName, ip, branch, taskId: taskGid, type: 'reklamation' })
  return apiJson(successResponse({ taskId: taskGid }))
}

const KATEGORIE_LABELS: Record<string, string> = {
  atemregler: 'Atemregler',
  tauchcomputer: 'Tauchcomputer',
  sender: 'Sender',
  jacket: 'Jacket',
  flaschenTuv: 'Flaschen-Tüv',
  sonstigerArtikel: 'Sonstiger Artikel',
}

function geraetRows(label: string, d: { hersteller: string; modell: string; seriennummer: string; bemerkung: string }): string {
  const rows = [
    d.hersteller ? `<li>Hersteller: ${escapeHtmlContent(d.hersteller)}</li>` : null,
    d.modell ? `<li>Modell: ${escapeHtmlContent(d.modell)}</li>` : null,
    d.seriennummer ? `<li>Seriennummer: ${escapeHtmlContent(d.seriennummer)}</li>` : null,
    d.bemerkung ? `<li>Bemerkung: ${escapeHtmlContent(d.bemerkung)}</li>` : null,
  ].filter(Boolean).join('')
  return `<h2>${escapeHtmlContent(label)}</h2><ul>${rows}</ul>`
}

async function submitRevision(
  capture: z.infer<typeof RevisionCaptureSchema>,
  operatorName: string,
  branch: string | undefined,
  ip: string
) {
  const asanaToken = process.env.ASANA_TOKEN?.trim()
  const asanaProject = process.env.ASANA_REVISION_PROJECT_GID?.trim()
  if (!asanaToken || !asanaProject) {
    console.error('Asana nicht konfiguriert (ASANA_TOKEN/ASANA_REVISION_PROJECT_GID fehlen)')
    auditLog({ event: 'submit', status: 'failure', ip, reason: 'asana_not_configured' })
    return apiJson(errorResponse('Asana ist nicht konfiguriert'), 503)
  }

  const date = new Date().toLocaleDateString('de-DE', { day: '2-digit', month: 'long', year: 'numeric' })
  const title = `Revision - ${branch ?? '-'} - ${date} - ${capture.customerName}`

  const metaRows = [
    `<li>Bearbeitet von: ${escapeHtmlContent(operatorName)}</li>`,
    `<li>Filiale: ${escapeHtmlContent(branch ?? '-')}</li>`,
    `<li>Status: ${escapeHtmlContent(capture.status)}</li>`,
    `<li>Shopsystem: ${escapeHtmlContent(capture.shopsystem)}</li>`,
    `<li>Abgabedatum: ${escapeHtmlContent(capture.abgabedatum)}</li>`,
    capture.termin ? `<li>Termin: ${escapeHtmlContent(capture.termin)}</li>` : null,
    `<li>Abholort: ${escapeHtmlContent(capture.abholort)}</li>`,
    `<li>Kunde: ${escapeHtmlContent(capture.customerName)}</li>`,
    capture.customerNumber ? `<li>Kundennr.: ${escapeHtmlContent(capture.customerNumber)}</li>` : null,
    `<li>Email: ${escapeHtmlContent(capture.customerEmail)}</li>`,
    capture.customerPhone ? `<li>Telefon: ${escapeHtmlContent(capture.customerPhone)}</li>` : null,
    capture.versandadresse === 'abweichend' && capture.lieferadresse
      ? `<li>Abweichende Lieferanschrift: ${escapeHtmlContent(capture.lieferadresse.vorname)} ${escapeHtmlContent(capture.lieferadresse.name)}, ${escapeHtmlContent(capture.lieferadresse.strasse)}, ${escapeHtmlContent(capture.lieferadresse.plz)} ${escapeHtmlContent(capture.lieferadresse.ort)}</li>`
      : null,
  ].filter(Boolean).join('')

  const kategorieSections = capture.kategorien.map((kat) => {
    if (kat === 'atemregler') {
      const a = capture.atemregler
      const rows = [
        a.hersteller ? `<li>Hersteller: ${escapeHtmlContent(a.hersteller)}</li>` : null,
        a.bezeichnung ? `<li>Bezeichnung: ${escapeHtmlContent(a.bezeichnung)}</li>` : null,
        a.reglerBestehtAus.length ? `<li>Regler besteht aus: ${escapeHtmlContent(a.reglerBestehtAus.join(', '))}</li>` : null,
        a.seriennummer1Stufe ? `<li>Seriennummer 1. Stufe: ${escapeHtmlContent(a.seriennummer1Stufe)}</li>` : null,
        a.seriennummer2Stufe ? `<li>Seriennummer 2. Stufe: ${escapeHtmlContent(a.seriennummer2Stufe)}</li>` : null,
        a.seriennummerOctopus ? `<li>Seriennummer Octopus: ${escapeHtmlContent(a.seriennummerOctopus)}</li>` : null,
        a.finimeterrevision !== null ? `<li>Finimeterrevision: ${a.finimeterrevision ? 'Ja' : 'Nein'}</li>` : null,
        a.sonstiges ? `<li>Sonstiges: ${escapeHtmlContent(a.sonstiges)}</li>` : null,
        a.bemerkung ? `<li>Bemerkung: ${escapeHtmlContent(a.bemerkung)}</li>` : null,
      ].filter(Boolean).join('')
      return `<h2>Atemregler</h2><ul>${rows}</ul>`
    }
    if (kat === 'tauchcomputer') return geraetRows('Tauchcomputer', capture.tauchcomputer)
    if (kat === 'sender') return geraetRows('Sender', capture.sender)
    if (kat === 'jacket') return geraetRows('Jacket', capture.jacket)
    if (kat === 'flaschenTuv') {
      const f = capture.flaschenTuv
      const ventilrevisionLabel: Record<string, string> = { hauptventil: 'Hauptventil (39,90 EUR)', zweitabgang: 'Zweitabgang (29,90 EUR)' }
      const rows = [
        f.groesseArt ? `<li>Größe/Art: ${escapeHtmlContent(f.groesseArt)}</li>` : null,
        f.ventil ? `<li>Ventil: ${escapeHtmlContent(f.ventil)}</li>` : null,
        f.ventilrevision.length ? `<li>Ventilrevision: ${escapeHtmlContent(f.ventilrevision.map((v) => ventilrevisionLabel[v]).join(', '))}</li>` : null,
        f.bemerkung ? `<li>Bemerkung: ${escapeHtmlContent(f.bemerkung)}</li>` : null,
      ].filter(Boolean).join('')
      return `<h2>Flaschen-Tüv</h2><ul>${rows}</ul>`
    }
    const s = capture.sonstigerArtikel
    const rows = [
      s.hersteller ? `<li>Hersteller: ${escapeHtmlContent(s.hersteller)}</li>` : null,
      s.produktbezeichnung ? `<li>Produktbezeichnung: ${escapeHtmlContent(s.produktbezeichnung)}</li>` : null,
      s.groesseFarbeSeriennummer ? `<li>Größe/Farbe/Seriennummer: ${escapeHtmlContent(s.groesseFarbeSeriennummer)}</li>` : null,
      s.kaufdatumRechnungsnummer ? `<li>Kaufdatum/Rechnungsnummer: ${escapeHtmlContent(s.kaufdatumRechnungsnummer)}</li>` : null,
      s.fehlerbeschreibung ? `<li>Fehlerbeschreibung: ${escapeHtmlContent(s.fehlerbeschreibung)}</li>` : null,
    ].filter(Boolean).join('')
    return `<h2>Sonstiger Artikel</h2><ul>${rows}</ul>`
  }).join('')

  const kategorienList = `<li>Was wird abgegeben: ${escapeHtmlContent(capture.kategorien.map((k) => KATEGORIE_LABELS[k]).join(', '))}</li>`

  const htmlNotes = `<body><h2>Angaben</h2><ul>${metaRows}${kategorienList}</ul>${kategorieSections}</body>`

  const result = await createAsanaTask(asanaToken, asanaProject, title, htmlNotes)
  if (!result.ok) {
    auditLog({ event: 'submit', status: 'failure', ip, reason: 'asana_error' })
    return apiJson(errorResponse('Asana submission failed'), 502)
  }
  const taskGid = result.taskGid

  if (taskGid) {
    await createAsanaSubtasks(asanaToken, taskGid, [
      { name: `Gerät angenommen – von: ${operatorName}`, completed: true },
      { name: 'Revision durchgeführt – von: ___', completed: false },
      { name: 'Abholung gemeldet – von: ___', completed: false },
    ])
  }

  const mailResult = await sendRevisionConfirmation({
    to: capture.customerEmail,
    customerName: capture.customerName,
    taskGid: taskGid ?? '',
  })
  auditLog({
    event: 'confirmation_mail',
    status: mailResult.sent ? 'success' : 'failure',
    operator: operatorName,
    ip,
    taskId: taskGid,
    reason: mailResult.sent ? undefined : mailResult.error,
  })

  auditLog({ event: 'submit', status: 'success', operator: operatorName, ip, branch, taskId: taskGid, type: 'revision' })
  return apiJson(successResponse({ taskId: taskGid }))
}

async function submitWerkstattAuftrag(
  capture: z.infer<typeof WerkstattCaptureSchema>,
  operatorName: string,
  branch: string | undefined,
  ip: string
) {
  const asanaToken = process.env.ASANA_TOKEN?.trim()
  const asanaProject = process.env.ASANA_WERKSTATT_PROJECT_GID?.trim()
  if (!asanaToken || !asanaProject) {
    console.error('Asana nicht konfiguriert (ASANA_TOKEN/ASANA_WERKSTATT_PROJECT_GID fehlen)')
    auditLog({ event: 'submit', status: 'failure', ip, reason: 'asana_not_configured' })
    return apiJson(errorResponse('Asana ist nicht konfiguriert'), 503)
  }

  const date = new Date().toLocaleDateString('de-DE', { day: '2-digit', month: 'long', year: 'numeric' })
  const title = `Werkstatt-Auftrag - ${branch ?? '-'} - ${date} - ${capture.customerName}`

  const metaRows = [
    `<li>Bearbeitet von: ${escapeHtmlContent(operatorName)}</li>`,
    `<li>Filiale: ${escapeHtmlContent(branch ?? '-')}</li>`,
    `<li>Abgabedatum: ${escapeHtmlContent(capture.abgabedatum)}</li>`,
    capture.termin ? `<li>Termin: ${escapeHtmlContent(capture.termin)}</li>` : null,
    capture.express ? `<li>Expressbearbeitung (+49,95 EUR)</li>` : null,
    `<li>Abholort: ${escapeHtmlContent(capture.abholort)}</li>`,
    `<li>Kunde: ${escapeHtmlContent(capture.customerName)}</li>`,
    `<li>Email: ${escapeHtmlContent(capture.customerEmail)}</li>`,
    capture.customerPhone ? `<li>Telefon: ${escapeHtmlContent(capture.customerPhone)}</li>` : null,
    capture.isNeuware ? `<li>Atlantis Neuware</li>` : null,
    capture.versandadresse === 'abweichend' && capture.lieferadresse
      ? `<li>Abweichende Lieferanschrift: ${escapeHtmlContent(capture.lieferadresse.vorname)} ${escapeHtmlContent(capture.lieferadresse.name)}, ${escapeHtmlContent(capture.lieferadresse.strasse)}, ${escapeHtmlContent(capture.lieferadresse.plz)} ${escapeHtmlContent(capture.lieferadresse.ort)}</li>`
      : null,
  ].filter(Boolean).join('')

  const produktRows = [
    capture.hersteller ? `<li>Hersteller: ${escapeHtmlContent(capture.hersteller)}</li>` : null,
    `<li>Artikel: ${escapeHtmlContent(capture.artikelname)}</li>`,
    capture.beschreibung ? `<li>Beschreibung: ${escapeHtmlContent(capture.beschreibung)}</li>` : null,
    capture.seriennummer ? `<li>Seriennummer: ${escapeHtmlContent(capture.seriennummer)}</li>` : null,
  ].filter(Boolean).join('')

  const reparaturRows = capture.reparaturpositionen.length
    ? capture.reparaturpositionen.map((p) => `<li>${escapeHtmlContent(p)}</li>`).join('')
    : '<li>—</li>'

  const fehlerHtml = capture.fehlerbeschreibung
    ? `<p>${escapeHtmlContent(capture.fehlerbeschreibung).replace(/\n/g, '<br>')}</p>`
    : ''

  const htmlNotes = `<body><h2>Angaben</h2><ul>${metaRows}</ul><h2>Produkt</h2><ul>${produktRows}</ul><h2>Durchzuführende Arbeiten</h2><ul>${reparaturRows}</ul>${fehlerHtml ? `<h2>Fehlerbeschreibung</h2>${fehlerHtml}` : ''}</body>`

  const result = await createAsanaTask(asanaToken, asanaProject, title, htmlNotes)
  if (!result.ok) {
    auditLog({ event: 'submit', status: 'failure', ip, reason: 'asana_error' })
    return apiJson(errorResponse('Asana submission failed'), 502)
  }
  const taskGid = result.taskGid

  if (taskGid) {
    await createAsanaSubtasks(asanaToken, taskGid, [
      { name: `Auftrag angenommen – von: ${operatorName}`, completed: true },
      { name: 'Kostenvoranschlag erstellt – von: ___', completed: false },
      { name: 'Reparatur abgeschlossen – von: ___', completed: false },
    ])
  }

  // Bei Neuware gibt es keine Kundendaten (siehe Schema) — dann auch keine
  // Bestätigungsmail, da kein Empfänger existiert.
  if (capture.customerEmail) {
    const mailResult = await sendWerkstattConfirmation({
      to: capture.customerEmail,
      customerName: capture.customerName,
      artikelname: capture.artikelname,
      taskGid: taskGid ?? '',
    })
    auditLog({
      event: 'confirmation_mail',
      status: mailResult.sent ? 'success' : 'failure',
      operator: operatorName,
      ip,
      taskId: taskGid,
      reason: mailResult.sent ? undefined : mailResult.error,
    })
  }

  auditLog({ event: 'submit', status: 'success', operator: operatorName, ip, branch, taskId: taskGid, type: 'werkstatt' })
  return apiJson(successResponse({ taskId: taskGid }))
}

export async function POST(request: Request) {
  const ip = getClientIp(request)
  try {
    const token = extractSessionToken(
      request.headers.get('authorization') ?? undefined,
      request.headers.get('cookie') ?? undefined
    )
    if (!token) {
      auditLog({ event: 'submit', status: 'failure', ip, reason: 'no_token' })
      return apiJson(errorResponse('Unauthorized: No session token'), 401)
    }

    const operatorName = await verifySessionToken(token)
    if (!operatorName) {
      auditLog({ event: 'submit', status: 'failure', ip, reason: 'invalid_token' })
      return apiJson(errorResponse('Unauthorized: Invalid or expired session'), 401)
    }

    // Von proxy.ts gesetzt (encodeURIComponent), sobald das Geräte-Cookie
    // erfolgreich verifiziert wurde — siehe src/proxy.ts.
    const rawBranch = request.headers.get('x-branch')
    const branch = rawBranch ? decodeURIComponent(rawBranch) : undefined

    const rawBody = await request.json()
    const body = SubmitBodySchema.parse(rawBody)

    if (body.type === 'reklamation') return await submitReklamation(body.capture, operatorName, branch, ip)
    if (body.type === 'revision') return await submitRevision(body.capture, operatorName, branch, ip)
    return await submitWerkstattAuftrag(body.capture, operatorName, branch, ip)
  } catch (error) {
    if (error instanceof z.ZodError) {
      auditLog({ event: 'submit', status: 'failure', ip, reason: 'invalid_input' })
      return apiJson(
        errorResponse(`Invalid input: ${error.issues[0]?.message || 'Invalid input'}`),
        400
      )
    }
    console.error('Submit error:', error)
    auditLog({ event: 'submit', status: 'failure', ip, reason: 'server_error' })
    return apiJson(errorResponse('Submission failed'), 500)
  }
}
