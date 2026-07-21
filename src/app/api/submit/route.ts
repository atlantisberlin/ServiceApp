import { verifySessionToken, extractSessionToken } from '@/lib/session'
import { apiJson, successResponse, errorResponse } from '@/lib/api-response'
import { ReklamationCaptureSchema } from '@/lib/schemas'
import { auditLog } from '@/lib/audit-log'
import { getClientIp } from '@/lib/rate-limit'
import { escapeHtmlContent } from '@/lib/asana-format'
import { sendReklamationConfirmation } from '@/lib/mailer'
import { z } from 'zod'

// Ein gemeinsamer Endpunkt für alle Vorgangs-Typen (Reklamation/Revision/
// Werkstatt-Auftrag), unterschieden über `type` — spart Rate-Limit-
// Konfiguration und Code-Duplikation (siehe Plan, Abschnitt 5). Aktuell nur
// ein Zweig implementiert (Reklamation); sobald Revision/Werkstatt in
// Phase 3/4 dazukommen, hier auf z.discriminatedUnion('type', [...]) umstellen.
const SubmitBodySchema = z.object({
  type: z.literal('reklamation'),
  orderId: z.string().max(50).optional(),
  capture: ReklamationCaptureSchema,
})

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

  const html_notes = `<body><h2>Angaben</h2><ul>${metaRows}</ul><h2>Produkt</h2><ul>${produktRows}</ul><h2>Belege</h2><ul>${belegeRows}</ul><h2>Fehlerbeschreibung</h2>${fehlerHtml}${hinweiseHtml}</body>`

  async function createTask(payload: object): Promise<Response> {
    return fetch('https://app.asana.com/api/1.0/tasks', {
      method: 'POST',
      headers: { Authorization: `Bearer ${asanaToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
  }

  let res = await createTask({ data: { name: title, html_notes, projects: [asanaProject] } })

  // Fallback: wenn Asana das HTML ablehnt (400), stattdessen als Plain-Text
  // senden, damit die Reklamation nie an der Formatierung scheitert
  if (res.status === 400) {
    const err = await res.text()
    console.error('Asana lehnte html_notes ab (400), Fallback auf Plain-Text. Error:', err)
    const plainNotes = html_notes
      .replace(/<\/(h2|li|p)>/g, '\n')
      .replace(/<br>/g, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')
    res = await createTask({ data: { name: title, notes: plainNotes, projects: [asanaProject] } })
  }

  if (!res.ok) {
    const err = await res.text()
    console.error('Asana API error:', res.status, err)
    auditLog({ event: 'submit', status: 'failure', ip, reason: 'asana_error' })
    return apiJson(errorResponse('Asana submission failed'), 502)
  }

  const data = await res.json()
  const taskGid: string | undefined = data.data?.gid

  // Unteraufgaben als Workflow-Checkliste, ersetzt das "Fertig?"-Feld aus
  // dem ursprünglichen WordPress-Formular (siehe Plan)
  if (taskGid) {
    const subtasks: { name: string; completed: boolean }[] = [
      { name: `Ware erhalten – von: ${operatorName}`, completed: true },
      { name: 'Reklamation geklärt – von: ___', completed: false },
    ]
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

    if (body.type === 'reklamation') {
      return await submitReklamation(body.capture, operatorName, branch, ip)
    }

    return apiJson(errorResponse('Unbekannter Vorgangs-Typ'), 400)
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
