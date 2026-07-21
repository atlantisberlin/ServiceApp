// Bestell-/Produkttypen für die BigQuery-Suche (bigquery.ts) — bewusst schlank
// gehalten, bis die Reklamation/Revision/Werkstatt-Formulare feststehen.
// Reklamations-/Revisions-/Werkstatt-spezifische Typen kommen in Phase 2-4
// dazu (siehe Plan "Offene Punkte").
export type DeliveryAddress = {
  street: string
  suburb?: string
  city: string
  postcode: string
  country?: string
}

export type Order = {
  id: string
  orderNumber: string
  date: string
  customerName: string
  customerEmail: string
  customerNumber: string
  invoiceNumber?: string
  invoiceNr?: string
  deliveryNoteNumber?: string
  invoiceDate?: string
  invoiceDateWarning?: boolean
  invoiceDateDays?: number
  status: string
  items: OrderItem[]
  notInvoiced?: boolean
  source?: string
  partnershop?: string
  externOrderId?: string
  // Telefonnummer/Lieferadresse zum Vorbefüllen der Reklamations-/
  // Werkstatt-Formulare — Spaltennamen in bigquery.ts noch gegen das echte
  // Schema zu verifizieren.
  customerPhone?: string
  deliveryAddress?: DeliveryAddress
}

export type OrderItem = {
  id: string
  productId: string
  productName: string
  sku?: string
  quantity: number
  price: number
  imageUrl?: string
  existingRetoure?: string | null
  existingGutschrift?: string | null
}

export type Abholort = 'Coppistr' | 'Steglitz' | 'Online' | 'Hamburg' | 'Attersee' | 'Versand'
export type OrtDesKaufs = 'Coppi' | 'CBS' | 'Steglitz' | 'Online' | 'Hamburg' | 'sonstiges'

export type Lieferadresse = {
  vorname: string
  name: string
  strasse: string
  plz: string
  ort: string
}

// Reklamation (Form 13 "Reklamationsantrag") — siehe Plan
// "Formular-Feldentscheidungen" für die Begründung, warum Mitarbeiter/
// Annahmeort/Servicenummer/Fertig? hier fehlen.
export type ReklamationCapture = {
  orderId?: string
  customerName: string
  customerNumber: string
  customerEmail: string
  customerPhone: string
  isNeuware: boolean
  // true, solange die Kundendaten unverändert aus der BigQuery-Suche stammen
  // (steuert die Read-only+Stift-Darstellung, siehe ReadonlyField.tsx)
  customerFromLookup: boolean

  abgabedatum: string
  termin: string
  abholort: Abholort | null
  versandadresse: 'kundenanschrift' | 'abweichend'
  lieferadresse: Lieferadresse | null

  hersteller: string
  artikelname: string
  beschreibung: string
  zubehoer: string
  seriennummer: string

  kaufdatum: string
  rechnungsnummer: string
  ortDesKaufs: OrtDesKaufs | null
  haendlername: string

  fehlerbeschreibung: string
  hinweiseAnKollegen: string
}
