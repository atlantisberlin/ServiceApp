import { timingSafeEqual } from 'crypto'
import { createDeviceToken, getDeviceCookieHeader } from '@/lib/device-auth'
import { apiJson, successResponse, errorResponse } from '@/lib/api-response'
import { DeviceCodeSchema } from '@/lib/schemas'
import { auditLog } from '@/lib/audit-log'
import { getClientIp } from '@/lib/rate-limit'
import { getBranchCodes } from '@/lib/branches'
import { z } from 'zod'

// Nur für lokale Entwicklung ohne gesetztes BRANCH_CODES
const DEV_FALLBACK_CODE = 'atlantis-dev'
const DEV_FALLBACK_BRANCH = 'Test-Filiale'

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a)
  const bufB = Buffer.from(b)
  if (bufA.length !== bufB.length) {
    // Vergleich mit sich selbst, damit die Antwortzeit bei unterschiedlicher
    // Länge nicht verrät, dass der Code schon an der Länge scheitert
    timingSafeEqual(bufA, bufA)
    return false
  }
  return timingSafeEqual(bufA, bufB)
}

export async function POST(request: Request) {
  const ip = getClientIp(request)
  try {
    const rawBody = await request.json()
    const { code } = DeviceCodeSchema.parse(rawBody)
    const trimmedCode = code.trim()

    const branches = getBranchCodes()
    let matchedBranch: string | null = null

    if (branches.length === 0) {
      if (process.env.NODE_ENV === 'production') {
        console.error('[device-auth] BRANCH_CODES ist in Produktion nicht gesetzt')
        return apiJson(errorResponse('Geräte-Login nicht konfiguriert'), 500)
      }
      console.warn('[device-auth] BRANCH_CODES nicht gesetzt — nutze Dev-Fallback-Code')
      if (safeCompare(trimmedCode, DEV_FALLBACK_CODE)) matchedBranch = DEV_FALLBACK_BRANCH
    } else {
      // Gegen JEDEN konfigurierten Code prüfen, nicht früh abbrechen — sonst
      // verrät die Antwortzeit, an welcher Position ein Code zuerst passt
      for (const entry of branches) {
        if (safeCompare(trimmedCode, entry.code)) matchedBranch = entry.branch
      }
    }

    if (!matchedBranch) {
      auditLog({ event: 'device_unlock', status: 'failure', ip })
      return apiJson(errorResponse('Ungültiger Zugangscode'), 401)
    }

    auditLog({ event: 'device_unlock', status: 'success', ip, branch: matchedBranch })

    const token = await createDeviceToken(matchedBranch)
    return new Response(JSON.stringify(successResponse({ ok: true, branch: matchedBranch })), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Set-Cookie': getDeviceCookieHeader(token),
      },
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return apiJson(
        errorResponse(`Ungültige Eingabe: ${error.issues[0]?.message || 'Invalid input'}`),
        400
      )
    }
    console.error('Device auth error:', error)
    auditLog({ event: 'device_unlock', status: 'failure', ip, reason: 'server_error' })
    return apiJson(errorResponse('Geräte-Anmeldung fehlgeschlagen'), 500)
  }
}
