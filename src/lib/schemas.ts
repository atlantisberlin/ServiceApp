import { z } from 'zod'

export const DeviceCodeSchema = z.object({
  code: z
    .string()
    .min(1, 'Code required')
    .max(100, 'Code too long'),
})

export const SessionCreateSchema = z.object({
  operatorName: z
    .string()
    .min(1, 'Operator name required')
    .max(100, 'Operator name too long')
    .regex(/^[a-zA-Z0-9äöüßÄÖÜ\s\-]+$/, 'Invalid characters in operator name'),
})

export const SearchQuerySchema = z.object({
  q: z
    .string()
    .min(1, 'Search query required')
    .max(100, 'Search query too long (max 100 chars)')
    .trim(),
})

const AbholortEnum = z.enum(['Coppistr', 'Steglitz', 'Online', 'Hamburg', 'Attersee', 'Versand'], {
  error: 'Ungültiger Abholort',
})

const OrtDesKaufsEnum = z.enum(['Coppi', 'CBS', 'Steglitz', 'Online', 'Hamburg', 'sonstiges'], {
  error: 'Ungültiger Ort des Kaufs',
})

const LieferadresseSchema = z.object({
  vorname: z.string().min(1).max(100),
  name: z.string().min(1).max(100),
  strasse: z.string().min(1).max(200),
  plz: z.string().min(1).max(20),
  ort: z.string().min(1).max(100),
})

// Reklamation (Form 13 "Reklamationsantrag") — Feldliste nach der
// gemeinsamen Durchsicht mit dem Nutzer reduziert: Mitarbeiter/Annahmeort
// entfallen (Session/Gerät), Servicenummer entfällt (unklarer Nutzen im
// Original), "Fertig?" wird zur Asana-Unteraufgabe statt Formularfeld.
export const ReklamationCaptureSchema = z.object({
  orderId: z.string().max(50).optional(),
  customerName: z.string().min(1, 'Kundenname erforderlich').max(200),
  customerNumber: z.string().max(50).optional(),
  customerEmail: z.string().email('Ungültige E-Mail-Adresse'),
  customerPhone: z.string().max(50).optional(),
  isNeuware: z.boolean().optional(),

  abgabedatum: z.string().min(1, 'Abgabedatum erforderlich').max(20),
  termin: z.string().max(20).optional(),
  abholort: AbholortEnum,
  versandadresse: z.enum(['kundenanschrift', 'abweichend']),
  // Client schickt bei "kundenanschrift" explizit null (nicht undefined,
  // siehe ReklamationCapture in types.ts) — .optional() würde das ablehnen.
  lieferadresse: LieferadresseSchema.nullish(),

  hersteller: z.string().max(200).optional(),
  artikelname: z.string().min(1, 'Artikelname erforderlich').max(300),
  beschreibung: z.string().max(1000).optional(),
  zubehoer: z.string().max(500).optional(),
  seriennummer: z.string().max(100).optional(),

  kaufdatum: z.string().max(50).optional(),
  rechnungsnummer: z.string().max(50).optional(),
  ortDesKaufs: OrtDesKaufsEnum,
  haendlername: z.string().max(200).optional(),

  fehlerbeschreibung: z.string().min(1, 'Fehlerbeschreibung erforderlich').max(2000),
  hinweiseAnKollegen: z.string().max(1000).optional(),
}).refine(
  (data) => data.versandadresse !== 'abweichend' || !!data.lieferadresse,
  { message: 'Abweichende Lieferanschrift erforderlich', path: ['lieferadresse'] }
)

// Revision/Werkstatt-Auftrag-Schemas folgen in Phase 3/4.
