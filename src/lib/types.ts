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

export type RevisionAbholort = 'Coppistr' | 'Steglitz' | 'Versand' | 'Hamburg' | 'TSH'
export type RevisionStatus = 'Kunde' | 'Mitarbeiter' | 'B2B' | 'Franchise' | 'DNA Clubmitglied'
export type RevisionShopsystem = 'Filiale Coppistr' | 'Filiale Steglitz' | 'Atlantis Onlineshop' | 'TSH Onlineshop'
export type GeraeteKategorie = 'atemregler' | 'tauchcomputer' | 'sender' | 'jacket' | 'flaschenTuv' | 'sonstigerArtikel'

export type AtemreglerDetails = {
  hersteller: string
  bezeichnung: string
  reglerBestehtAus: string[]
  seriennummer1Stufe: string
  seriennummer2Stufe: string
  seriennummerOctopus: string
  finimeterrevision: boolean | null
  sonstiges: string
  bemerkung: string
}

export type GeraetDetails = {
  hersteller: string
  modell: string
  seriennummer: string
  bemerkung: string
}

export type FlaschenTuvDetails = {
  groesseArt: string
  ventil: string
  ventilrevision: ('hauptventil' | 'zweitabgang')[]
  bemerkung: string
}

export type SonstigerArtikelDetails = {
  hersteller: string
  produktbezeichnung: string
  groesseFarbeSeriennummer: string
  kaufdatumRechnungsnummer: string
  fehlerbeschreibung: string
}

// Revision (Form 15 "Service Werkstatt") — siehe Plan "Formular-
// Feldentscheidungen". Kaufhistorie-basierte Hersteller/Modell-Vorschläge
// sind noch nicht gebaut (Phase 1 reicht laut Rückmeldung mit den manuellen
// Kategorie-Unterformularen als alleinigem Weg, kein Fallback-Sonderfall).
export type RevisionCapture = {
  orderId?: string
  customerName: string
  customerNumber: string
  customerEmail: string
  customerPhone: string
  customerFromLookup: boolean

  status: RevisionStatus | null
  shopsystem: RevisionShopsystem | null

  abgabedatum: string
  termin: string
  abholort: RevisionAbholort | null
  versandadresse: 'kundenanschrift' | 'abweichend'
  lieferadresse: Lieferadresse | null

  kategorien: GeraeteKategorie[]
  atemregler: AtemreglerDetails
  tauchcomputer: GeraetDetails
  sender: GeraetDetails
  jacket: GeraetDetails
  flaschenTuv: FlaschenTuvDetails
  sonstigerArtikel: SonstigerArtikelDetails
}

export type WerkstattAbholort = 'Coppistr' | 'Steglitz' | 'Versand' | 'Hamburg'

// Werkstatt-Auftrag (Form 9 "Reparaturannahme Neoprenwerkstatt") — die
// Reparaturpositionen (ehemals hart im Formular hinterlegt) kommen live aus
// BigQuery über getServiceArticlesBySkuPrefix('INT-079'), siehe Plan.
export type WerkstattCapture = {
  orderId?: string
  customerName: string
  customerEmail: string
  customerPhone: string
  customerFromLookup: boolean
  isNeuware: boolean

  abgabedatum: string
  termin: string
  express: boolean
  abholort: WerkstattAbholort | null
  versandadresse: 'kundenanschrift' | 'abweichend'
  lieferadresse: Lieferadresse | null

  hersteller: string
  artikelname: string
  beschreibung: string
  seriennummer: string

  fehlerbeschreibung: string
  reparaturpositionen: string[]
}
