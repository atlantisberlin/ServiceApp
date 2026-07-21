import { clearSession } from './client-session'

// Anders als bei der RetourenApp (ein festes Team) unterscheidet sich das
// Personal je Filiale — bewusst leer gelassen, bis geklärt ist, ob es
// Schnellauswahl-Kacheln pro Filiale geben soll oder generell nur der
// Freitext-Namenseintrag genutzt wird (siehe Plan, Abschnitt "Zugang & Auth").
export const OPERATORS: readonly string[] = []

const KEY_NAME = 'operator_name'
const KEY_TS   = 'operator_ts'
const IDLE_MS  = 10 * 60 * 1000

export function getOperator(): string | null {
  if (typeof window === 'undefined') return null
  const name = localStorage.getItem(KEY_NAME)
  const ts   = localStorage.getItem(KEY_TS)
  if (!name || !ts) return null
  if (Date.now() - Number(ts) > IDLE_MS) {
    clearOperator()
    return null
  }
  return name
}

export function setOperator(name: string): void {
  localStorage.setItem(KEY_NAME, name)
  localStorage.setItem(KEY_TS, String(Date.now()))
}

export function clearOperator(): void {
  localStorage.removeItem(KEY_NAME)
  localStorage.removeItem(KEY_TS)
  // Löscht auch das JWT-Sitzungs-Token — sonst bleibt es beim Mitarbeiter-
  // Wechsel gültig in localStorage liegen, bis der nächste Login es überschreibt
  clearSession()
}

export function refreshActivity(): void {
  if (localStorage.getItem(KEY_NAME)) {
    localStorage.setItem(KEY_TS, String(Date.now()))
  }
}
