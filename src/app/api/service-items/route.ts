import { getServiceArticlesBySkuPrefix, getServiceArticlesBySkus } from '@/lib/bigquery'
import { verifySessionToken, extractSessionToken } from '@/lib/session'
import { apiJson, errorResponse } from '@/lib/api-response'

// Liefert die Preiskataloge für Werkstatt-Auftrag (SKU-Präfix INT-079) und die
// Finimeterrevision in der Revision (Einzel-SKU INT-REVFIN) live aus BigQuery
// (siehe Plan "Formular-Feldentscheidungen") statt hart im Formular hinterlegt.
export async function GET(request: Request) {
  const token = extractSessionToken(
    request.headers.get('authorization') ?? undefined,
    request.headers.get('cookie') ?? undefined
  )
  if (!token) {
    return apiJson(errorResponse('Unauthorized: No session token'), 401)
  }
  const operatorName = await verifySessionToken(token)
  if (!operatorName) {
    return apiJson(errorResponse('Unauthorized: Invalid or expired session'), 401)
  }

  const { searchParams } = new URL(request.url)
  const type = searchParams.get('type')

  try {
    if (type === 'werkstatt') {
      const items = await getServiceArticlesBySkuPrefix('INT-079')
      return Response.json({ items })
    }
    if (type === 'finimeter') {
      const items = await getServiceArticlesBySkus(['INT-REVFIN'])
      return Response.json({ items })
    }
    return apiJson(errorResponse('Unbekannter Typ'), 400)
  } catch (error) {
    console.error('service-items error:', error)
    return apiJson(errorResponse('Abruf fehlgeschlagen'), 500)
  }
}
