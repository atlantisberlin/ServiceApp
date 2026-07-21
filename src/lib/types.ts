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
