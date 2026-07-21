import { headers } from 'next/headers'
import WerkstattWizard from '@/components/werkstatt/WerkstattWizard'

export default async function WerkstattPage() {
  const h = await headers()
  const rawBranch = h.get('x-branch')
  const branch = rawBranch ? decodeURIComponent(rawBranch) : undefined
  return <WerkstattWizard branch={branch} />
}
