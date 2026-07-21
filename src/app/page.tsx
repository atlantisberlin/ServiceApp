import { headers } from 'next/headers'
import HomeScreen from '@/components/HomeScreen'

export default async function Home() {
  // Von proxy.ts gesetzt, sobald das Geräte-Cookie erfolgreich verifiziert
  // wurde — spart eine erneute JWT-Verifikation hier in der Seite selbst.
  const h = await headers()
  const branch = h.get('x-branch') ?? undefined
  return <HomeScreen branch={branch} />
}
