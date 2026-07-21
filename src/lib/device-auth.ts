import { SignJWT, jwtVerify } from 'jose'
import { getSecret } from './session'

export const DEVICE_TOKEN_COOKIE = 'service_device'
const DEVICE_TOKEN_EXPIRY = '365d'
const DEVICE_TOKEN_MAX_AGE = 60 * 60 * 24 * 365

/**
 * Anders als die RetourenApp (Device-Token trägt keine Identität, nur
 * `typ: 'device'`) bekommt das Gerät hier zusätzlich einen `branch`-Claim —
 * jede Filiale hat ihren eigenen Zugangscode (siehe branches.ts), das Gerät
 * ist also nach dem Entsperren fest einer Filiale zugeordnet.
 */
export async function createDeviceToken(branch: string): Promise<string> {
  return await new SignJWT({ typ: 'device', branch })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(DEVICE_TOKEN_EXPIRY)
    .sign(getSecret())
}

/**
 * Gibt den Filialnamen zurück, wenn das Token gültig ist, sonst null.
 */
export async function verifyDeviceToken(token: string | undefined | null): Promise<string | null> {
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, getSecret())
    if (payload.typ !== 'device' || typeof payload.branch !== 'string' || !payload.branch) {
      return null
    }
    return payload.branch
  } catch {
    return null
  }
}

export function getDeviceCookieHeader(token: string): string {
  return `${DEVICE_TOKEN_COOKIE}=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${DEVICE_TOKEN_MAX_AGE}`
}
