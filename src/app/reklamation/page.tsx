import { headers } from 'next/headers'
import ReklamationWizard from '@/components/reklamation/ReklamationWizard'

export default async function ReklamationPage() {
  const h = await headers()
  const rawBranch = h.get('x-branch')
  const branch = rawBranch ? decodeURIComponent(rawBranch) : undefined
  return <ReklamationWizard branch={branch} />
}
