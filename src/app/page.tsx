import { headers } from 'next/headers'
import HomeScreen from '@/components/HomeScreen'

export default async function Home() {
  // Von proxy.ts gesetzt, sobald das Geräte-Cookie erfolgreich verifiziert
  // wurde — spart eine erneute JWT-Verifikation hier in der Seite selbst.
  // proxy.ts kodiert den Wert (encodeURIComponent), da Next.js Nicht-ASCII-
  // Zeichen in Middleware-Headern sonst als rohe UTF-8-Bytes durchreicht.
  const h = await headers()
  const rawBranch = h.get('x-branch')
  const branch = rawBranch ? decodeURIComponent(rawBranch) : undefined
  return <HomeScreen branch={branch} />
}
