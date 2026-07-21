'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { getOperator, clearOperator } from '@/lib/operator'
import UserSelectionScreen from './UserSelectionScreen'

export default function HomeScreen({ branch }: { branch?: string }) {
  const router = useRouter()
  const [operator, setOperator] = useState(() => getOperator())

  if (!operator) return <UserSelectionScreen branch={branch} onSelect={(name) => setOperator(name)} />

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header className="page-header">
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: '0.12em', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
          Atlantis
        </span>
        <div style={{ width: 1, height: 16, background: 'var(--border)' }} />
        <span style={{ fontWeight: 600, fontSize: 15 }}>Service-App</span>
        {branch && (
          <>
            <div style={{ width: 1, height: 16, background: 'var(--border)' }} />
            <span className="badge badge-blue">{branch}</span>
          </>
        )}
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            onClick={() => { clearOperator(); setOperator(null) }}
            style={{
              all: 'unset', cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: 5,
              background: 'var(--surface-3)', border: '1px solid var(--border)',
              borderRadius: 100, padding: '4px 10px 4px 8px',
              fontSize: 13, color: 'var(--text-2)',
            }}
          >
            <span style={{
              width: 20, height: 20, borderRadius: '50%',
              background: 'var(--blue-bg)', border: '1px solid var(--blue-border)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 11, fontWeight: 700, color: 'var(--blue)', flexShrink: 0,
            }}>
              {operator[0]}
            </span>
            {operator}
          </button>
        </div>
      </header>

      <div style={{
        flex: 1, display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        padding: '32px 20px 48px',
      }}>
        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: '0.14em', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 8 }}>
            Kundenservice
          </div>
          <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1.15 }}>
            Was möchtest du erfassen?
          </h1>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, width: '100%', maxWidth: 480 }}>
          {/* Reklamation */}
          <button
            onClick={() => router.push('/reklamation')}
            style={{
              all: 'unset', cursor: 'pointer',
              background: 'var(--surface)',
              border: '1.5px solid var(--border)',
              borderRadius: 'var(--radius)',
              padding: '24px 24px 22px',
              display: 'flex', alignItems: 'center', gap: 20,
              boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
              transition: 'border-color 0.15s, box-shadow 0.15s, transform 0.12s',
              position: 'relative', overflow: 'hidden',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = 'var(--blue)'
              e.currentTarget.style.boxShadow = '0 6px 24px rgba(47,107,214,0.14)'
              e.currentTarget.style.transform = 'translateY(-1px)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'var(--border)'
              e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.06)'
              e.currentTarget.style.transform = 'none'
            }}
          >
            <div style={{
              width: 52, height: 52, borderRadius: 14, flexShrink: 0,
              background: 'var(--blue)', display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
                <path d="M6 6h14v10H10l-4 4V6z" stroke="white" strokeWidth="2" strokeLinejoin="round"/>
                <path d="M11 11h4M11 14h6" stroke="white" strokeWidth="1.75" strokeLinecap="round"/>
              </svg>
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 18, fontWeight: 600, marginBottom: 4 }}>Reklamation</div>
              <div style={{ fontSize: 14, color: 'var(--text-3)', lineHeight: 1.4 }}>
                Kunde reklamiert eine Bestellung oder einen Artikel
              </div>
            </div>
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" style={{ color: 'var(--text-muted)', flexShrink: 0 }}>
              <path d="M7 4l5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>

          {/* Revision */}
          <button
            onClick={() => router.push('/revision')}
            style={{
              all: 'unset', cursor: 'pointer',
              background: 'var(--surface)',
              border: '1.5px solid var(--border)',
              borderRadius: 'var(--radius)',
              padding: '24px 24px 22px',
              display: 'flex', alignItems: 'center', gap: 20,
              boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
              transition: 'border-color 0.15s, box-shadow 0.15s, transform 0.12s',
              position: 'relative', overflow: 'hidden',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = 'var(--purple)'
              e.currentTarget.style.boxShadow = '0 6px 24px rgba(91,83,201,0.14)'
              e.currentTarget.style.transform = 'translateY(-1px)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'var(--border)'
              e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.06)'
              e.currentTarget.style.transform = 'none'
            }}
          >
            <div style={{
              width: 52, height: 52, borderRadius: 14, flexShrink: 0,
              background: 'var(--purple)', display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
                <circle cx="13" cy="13" r="8" stroke="white" strokeWidth="2"/>
                <path d="M13 8.5v5l3.2 2" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 18, fontWeight: 600, marginBottom: 4 }}>Revision</div>
              <div style={{ fontSize: 14, color: 'var(--text-3)', lineHeight: 1.4 }}>
                Wiederkehrende Geräteprüfung/-wartung annehmen
              </div>
            </div>
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" style={{ color: 'var(--text-muted)', flexShrink: 0 }}>
              <path d="M7 4l5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>

          {/* Werkstatt-Auftrag */}
          <button
            onClick={() => router.push('/werkstatt')}
            style={{
              all: 'unset', cursor: 'pointer',
              background: 'var(--surface)',
              border: '1.5px solid var(--border)',
              borderRadius: 'var(--radius)',
              padding: '24px 24px 22px',
              display: 'flex', alignItems: 'center', gap: 20,
              boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
              transition: 'border-color 0.15s, box-shadow 0.15s, transform 0.12s',
              position: 'relative', overflow: 'hidden',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = 'var(--gold-dark)'
              e.currentTarget.style.boxShadow = '0 6px 24px rgba(134,106,51,0.14)'
              e.currentTarget.style.transform = 'translateY(-1px)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'var(--border)'
              e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.06)'
              e.currentTarget.style.transform = 'none'
            }}
          >
            <div style={{
              width: 52, height: 52, borderRadius: 14, flexShrink: 0,
              background: 'var(--gold-dark)', display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
                <path d="M16.5 6.5a4 4 0 0 1-5.4 5.4L6 17l3 3 5.1-5.1a4 4 0 0 1 5.4-5.4l-2.4 2.4-2-2 2.4-2.4z" stroke="white" strokeWidth="1.75" strokeLinejoin="round"/>
              </svg>
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 18, fontWeight: 600, marginBottom: 4 }}>Werkstatt-Auftrag</div>
              <div style={{ fontSize: 14, color: 'var(--text-3)', lineHeight: 1.4 }}>
                Freien Reparaturauftrag ohne Bestellbezug anlegen
              </div>
            </div>
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" style={{ color: 'var(--text-muted)', flexShrink: 0 }}>
              <path d="M7 4l5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}
