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

const RevisionAbholortEnum = z.enum(['Coppistr', 'Steglitz', 'Versand', 'Hamburg', 'TSH'], {
  error: 'Ungültiger Abholort',
})
const RevisionStatusEnum = z.enum(['Kunde', 'Mitarbeiter', 'B2B', 'Franchise', 'DNA Clubmitglied'], {
  error: 'Ungültiger Status',
})
const RevisionShopsystemEnum = z.enum(['Filiale Coppistr', 'Filiale Steglitz', 'Atlantis Onlineshop', 'TSH Onlineshop'], {
  error: 'Ungültiges Shopsystem',
})
const GeraeteKategorieEnum = z.enum(['atemregler', 'tauchcomputer', 'sender', 'jacket', 'flaschenTuv', 'sonstigerArtikel'])

const AtemreglerDetailsSchema = z.object({
  hersteller: z.string().max(200).optional().default(''),
  bezeichnung: z.string().max(200).optional().default(''),
  reglerBestehtAus: z.array(z.string().max(50)).optional().default([]),
  seriennummer1Stufe: z.string().max(100).optional().default(''),
  seriennummer2Stufe: z.string().max(100).optional().default(''),
  seriennummerOctopus: z.string().max(100).optional().default(''),
  finimeterrevision: z.boolean().nullable().optional().default(null),
  sonstiges: z.string().max(300).optional().default(''),
  bemerkung: z.string().max(1000).optional().default(''),
})

const GeraetDetailsSchema = z.object({
  hersteller: z.string().max(200).optional().default(''),
  modell: z.string().max(200).optional().default(''),
  seriennummer: z.string().max(100).optional().default(''),
  bemerkung: z.string().max(1000).optional().default(''),
})

const FlaschenTuvDetailsSchema = z.object({
  groesseArt: z.string().max(200).optional().default(''),
  ventil: z.string().max(200).optional().default(''),
  ventilrevision: z.array(z.enum(['hauptventil', 'zweitabgang'])).optional().default([]),
  bemerkung: z.string().max(1000).optional().default(''),
})

const SonstigerArtikelDetailsSchema = z.object({
  hersteller: z.string().max(200).optional().default(''),
  produktbezeichnung: z.string().max(200).optional().default(''),
  groesseFarbeSeriennummer: z.string().max(300).optional().default(''),
  kaufdatumRechnungsnummer: z.string().max(200).optional().default(''),
  fehlerbeschreibung: z.string().max(1000).optional().default(''),
})

// Revision (Form 15 "Service Werkstatt") — siehe Plan "Formular-Feldentscheidungen".
export const RevisionCaptureSchema = z.object({
  orderId: z.string().max(50).optional(),
  customerName: z.string().min(1, 'Kundenname erforderlich').max(200),
  customerNumber: z.string().max(50).optional(),
  customerEmail: z.string().email('Ungültige E-Mail-Adresse'),
  customerPhone: z.string().max(50).optional(),

  status: RevisionStatusEnum,
  shopsystem: RevisionShopsystemEnum,

  abgabedatum: z.string().min(1, 'Abgabedatum erforderlich').max(20),
  termin: z.string().max(20).optional(),
  abholort: RevisionAbholortEnum,
  versandadresse: z.enum(['kundenanschrift', 'abweichend']),
  lieferadresse: LieferadresseSchema.nullish(),

  kategorien: z.array(GeraeteKategorieEnum).min(1, 'Mindestens eine Kategorie erforderlich'),
  atemregler: AtemreglerDetailsSchema,
  tauchcomputer: GeraetDetailsSchema,
  sender: GeraetDetailsSchema,
  jacket: GeraetDetailsSchema,
  flaschenTuv: FlaschenTuvDetailsSchema,
  sonstigerArtikel: SonstigerArtikelDetailsSchema,
}).refine(
  (data) => data.versandadresse !== 'abweichend' || !!data.lieferadresse,
  { message: 'Abweichende Lieferanschrift erforderlich', path: ['lieferadresse'] }
)

const WerkstattAbholortEnum = z.enum(['Coppistr', 'Steglitz', 'Versand', 'Hamburg'], {
  error: 'Ungültiger Abholort',
})

// Werkstatt-Auftrag (Form 9 "Reparaturannahme Neoprenwerkstatt").
export const WerkstattCaptureSchema = z.object({
  orderId: z.string().max(50).optional(),
  // Bei "Atlantis Neuware" gibt es laut Formular bewusst keine Kundendaten —
  // Name/Email sind dann leer, die Bestätigungsmail entfällt entsprechend.
  customerName: z.string().max(200).optional().default(''),
  customerEmail: z.string().max(200).optional().default(''),
  customerPhone: z.string().max(50).optional(),
  isNeuware: z.boolean().optional(),

  abgabedatum: z.string().min(1, 'Abgabedatum erforderlich').max(20),
  termin: z.string().max(20).optional(),
  express: z.boolean().optional(),
  abholort: WerkstattAbholortEnum,
  versandadresse: z.enum(['kundenanschrift', 'abweichend']),
  lieferadresse: LieferadresseSchema.nullish(),

  hersteller: z.string().max(200).optional(),
  artikelname: z.string().min(1, 'Artikelname erforderlich').max(300),
  beschreibung: z.string().max(1000).optional(),
  seriennummer: z.string().max(100).optional(),

  fehlerbeschreibung: z.string().max(2000).optional(),
  reparaturpositionen: z.array(z.string().max(300)).optional().default([]),
}).refine(
  (data) => data.versandadresse !== 'abweichend' || !!data.lieferadresse,
  { message: 'Abweichende Lieferanschrift erforderlich', path: ['lieferadresse'] }
).refine(
  (data) => data.isNeuware || (data.customerName.trim().length > 0 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.customerEmail)),
  { message: 'Kundenname und gültige Email erforderlich (außer bei Neuware)', path: ['customerEmail'] }
)
