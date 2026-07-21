'use client'

import type { Order } from '@/lib/types'
import { SearchSpinner } from '@/components/icons'

interface KundeSearchStepProps {
  searchQuery: string
  onSearchChange: (query: string) => void
  searchResults: Order[]
  searching: boolean
  selectedOrder: Order | null
  manualMode: boolean
  onSelectOrder: (order: Order) => void
  onStartManual: () => void
  onReset: () => void
}

export function KundeSearchStep({
  searchQuery,
  onSearchChange,
  searchResults,
  searching,
  selectedOrder,
  manualMode,
  onSelectOrder,
  onStartManual,
  onReset,
}: KundeSearchStepProps) {
  if (selectedOrder) {
    return (
      <div>
        <div style={{ marginBottom: 20 }}>
          <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 6 }}>Kunde gefunden</h2>
          <p style={{ fontSize: 14, color: 'var(--text-3)', lineHeight: 1.5 }}>Kundendaten werden automatisch übernommen.</p>
        </div>
        <div style={{ padding: '16px 18px', background: 'var(--surface)', border: '2px solid var(--blue)', borderRadius: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 2 }}>{selectedOrder.customerName}</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-muted)' }}>
                #{selectedOrder.orderNumber}{selectedOrder.customerNumber ? ` · KD ${selectedOrder.customerNumber}` : ''}
              </div>
            </div>
            <button onClick={onReset} style={{ background: 'none', border: '1px solid var(--border)', borderRadius: 6, cursor: 'pointer', fontSize: 13, color: 'var(--text-3)', padding: '4px 10px' }}>
              Ändern
            </button>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
            {selectedOrder.items.map(item => (
              <span key={item.id} style={{ fontSize: 12, color: 'var(--text-3)', background: 'var(--surface-3)', border: '1px solid var(--border-2)', borderRadius: 5, padding: '2px 7px' }}>{item.productName}</span>
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (manualMode) {
    return (
      <div>
        <div style={{ marginBottom: 20 }}>
          <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 6 }}>Ohne Bestellung</h2>
          <p style={{ fontSize: 14, color: 'var(--text-3)', lineHeight: 1.5 }}>
            Kein Treffer in der Bestellsuche — Kundendaten werden im nächsten Schritt manuell eingetragen.
          </p>
        </div>
        <button className="btn btn-secondary btn-full" onClick={onReset}>
          Doch nach Bestellung suchen
        </button>
      </div>
    )
  }

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 6 }}>Kunde/Bestellung suchen</h2>
        <p style={{ fontSize: 14, color: 'var(--text-3)', lineHeight: 1.5 }}>Bestellnummer, Kundennummer oder Name eingeben.</p>
      </div>

      <div className="input-wrap input-icon-left" style={{ marginBottom: 12 }}>
        <svg className="input-icon" width="18" height="18" viewBox="0 0 18 18" fill="none">
          <circle cx="7.5" cy="7.5" r="5.5" stroke="currentColor" strokeWidth="1.5" />
          <path d="M14 14l-2.5-2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <input className="input" type="search" value={searchQuery} onChange={e => onSearchChange(e.target.value)} placeholder="Bestellnr., Name, Kundennr. …" autoFocus autoComplete="off" />
      </div>

      {searching && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 0', color: 'var(--text-muted)', fontSize: 14 }}>
          <SearchSpinner /> Suche läuft…
        </div>
      )}

      {!searching && searchQuery.trim().length >= 2 && searchResults.length === 0 && (
        <div style={{ textAlign: 'center', padding: '20px 0', color: 'var(--text-muted)', fontSize: 14 }}>
          Keine Bestellungen gefunden für &ldquo;{searchQuery}&rdquo;
        </div>
      )}

      {searchResults.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 20 }}>
          <div className="section-title" style={{ marginBottom: 4 }}>{searchResults.length} Treffer</div>
          {searchResults.map(order => (
            <button key={order.id} onClick={() => onSelectOrder(order)}
              style={{ all: 'unset', display: 'block', cursor: 'pointer', background: 'var(--surface)', border: '1.5px solid var(--border)', borderRadius: 12, padding: '14px 16px' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontWeight: 600, fontSize: 15 }}>{order.customerName}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)' }}>{order.date}</span>
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-muted)' }}>
                #{order.orderNumber}{order.customerNumber ? ` · KD ${order.customerNumber}` : ''}
              </div>
            </button>
          ))}
        </div>
      )}

      <button
        onClick={onStartManual}
        style={{
          all: 'unset', cursor: 'pointer', width: '100%', boxSizing: 'border-box',
          border: '1.5px dashed var(--border)', borderRadius: 'var(--radius)',
          padding: '14px 18px', display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: 'var(--text-muted)', fontSize: 14, fontWeight: 500,
        }}
      >
        Ohne Bestellung fortfahren →
      </button>
    </div>
  )
}
