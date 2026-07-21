import { headers } from 'next/headers'
import RevisionWizard from '@/components/revision/RevisionWizard'

export default async function RevisionPage() {
  const h = await headers()
  const rawBranch = h.get('x-branch')
  const branch = rawBranch ? decodeURIComponent(rawBranch) : undefined
  return <RevisionWizard branch={branch} />
}
