import nodemailer from 'nodemailer'
import type SMTPTransport from 'nodemailer/lib/smtp-transport'
import { escapeHtmlContent } from './asana-format'

let _transporter: nodemailer.Transporter | null = null
let _warned = false

/**
 * Ohne vollständige SMTP_*-Konfiguration lädt die App im Demo-Modus (analog
 * zu bigquery.ts/Asana ohne Zugangsdaten) — Mails werden dann nicht
 * verschickt, aber der Vorgang selbst (Asana-Task) läuft trotzdem durch.
 */
function getTransporter(): nodemailer.Transporter | null {
  if (_transporter) return _transporter

  const host = process.env.SMTP_HOST?.trim()
  const port = process.env.SMTP_PORT?.trim()
  const user = process.env.SMTP_USER?.trim()
  const password = process.env.SMTP_PASSWORD?.trim()

  if (!host || !port || !user || !password) {
    if (!_warned) {
      console.warn('[mailer] SMTP_* nicht vollständig konfiguriert — Kunden-Mails werden nicht verschickt (Demo-Modus).')
      _warned = true
    }
    return null
  }

  // Explizit als SMTPTransport.Options typisieren — ohne die Annotation kann
  // TS die passende createTransport-Überladung nicht auflösen (Vercel-Build
  // brach hier mit "No overload matches this call" ab).
  const options: SMTPTransport.Options = {
    host,
    port: Number(port),
    secure: Number(port) === 465,
    // nodemailer erwartet "pass", nicht "password" — Tippfehler hätte den
    // Versand sonst mit einem Auth-Fehler zur Laufzeit scheitern lassen.
    auth: { user, pass: password },
  }
  _transporter = nodemailer.createTransport(options)
  return _transporter
}

export type MailResult = { sent: boolean; error?: string }

export type ReklamationMailInput = {
  to: string
  customerName: string
  artikelname: string
  taskGid: string
}

export async function sendReklamationConfirmation(input: ReklamationMailInput): Promise<MailResult> {
  const transporter = getTransporter()
  if (!transporter) return { sent: false, error: 'SMTP nicht konfiguriert' }

  const from = process.env.MAIL_FROM?.trim() || 'Atlantis Service <service@atlantis-berlin.de>'
  const name = escapeHtmlContent(input.customerName || 'Kunde')
  const artikel = escapeHtmlContent(input.artikelname || 'Ihren Artikel')
  const vorgang = escapeHtmlContent(input.taskGid || '—')

  const html = `<body>
    <p>Hallo ${name},</p>
    <p>wir haben Ihre Reklamation zu <strong>${artikel}</strong> erhalten und bearbeiten sie schnellstmöglich.</p>
    <p>Vorgangsnummer: ${vorgang}</p>
    <p>Viele Grüße<br>Ihr Atlantis-Team</p>
  </body>`

  try {
    await transporter.sendMail({
      from,
      to: input.to,
      subject: 'Ihre Reklamation bei Atlantis wurde empfangen',
      html,
    })
    return { sent: true }
  } catch (err) {
    return { sent: false, error: err instanceof Error ? err.message : String(err) }
  }
}

export type RevisionMailInput = { to: string; customerName: string; taskGid: string }

export async function sendRevisionConfirmation(input: RevisionMailInput): Promise<MailResult> {
  const transporter = getTransporter()
  if (!transporter) return { sent: false, error: 'SMTP nicht konfiguriert' }

  const from = process.env.MAIL_FROM?.trim() || 'Atlantis Service <service@atlantis-berlin.de>'
  const name = escapeHtmlContent(input.customerName || 'Kunde')
  const vorgang = escapeHtmlContent(input.taskGid || '—')

  const html = `<body>
    <p>Hallo ${name},</p>
    <p>wir haben Ihr Gerät zur Revision/zum Service erhalten und kümmern uns schnellstmöglich darum.</p>
    <p>Vorgangsnummer: ${vorgang}</p>
    <p>Viele Grüße<br>Ihr Atlantis-Team</p>
  </body>`

  try {
    await transporter.sendMail({
      from,
      to: input.to,
      subject: 'Ihre Revision bei Atlantis wurde empfangen',
      html,
    })
    return { sent: true }
  } catch (err) {
    return { sent: false, error: err instanceof Error ? err.message : String(err) }
  }
}

export type WerkstattMailInput = { to: string; customerName: string; artikelname: string; taskGid: string }

export async function sendWerkstattConfirmation(input: WerkstattMailInput): Promise<MailResult> {
  const transporter = getTransporter()
  if (!transporter) return { sent: false, error: 'SMTP nicht konfiguriert' }

  const from = process.env.MAIL_FROM?.trim() || 'Atlantis Service <service@atlantis-berlin.de>'
  const name = escapeHtmlContent(input.customerName || 'Kunde')
  const artikel = escapeHtmlContent(input.artikelname || 'Ihren Artikel')
  const vorgang = escapeHtmlContent(input.taskGid || '—')

  const html = `<body>
    <p>Hallo ${name},</p>
    <p>wir haben Ihren Reparaturauftrag zu <strong>${artikel}</strong> in der Neoprenwerkstatt erhalten und bearbeiten ihn schnellstmöglich.</p>
    <p>Vorgangsnummer: ${vorgang}</p>
    <p>Viele Grüße<br>Ihr Atlantis-Team</p>
  </body>`

  try {
    await transporter.sendMail({
      from,
      to: input.to,
      subject: 'Ihr Werkstatt-Auftrag bei Atlantis wurde empfangen',
      html,
    })
    return { sent: true }
  } catch (err) {
    return { sent: false, error: err instanceof Error ? err.message : String(err) }
  }
}
