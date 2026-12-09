import { notFound } from 'next/navigation'
import { AuthScreen } from '@/components/auth-screen'
import { AppShell } from '@/components/app-shell'
import { WorkspacePage } from '@/components/workspace-page'
const auth = ['login', 'register', 'forgot-password', 'reset-password'] as const
const workspace = ['notifications']
export default async function SectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params
  if (auth.includes(section as typeof auth[number])) return <AuthScreen mode={section as typeof auth[number]}/>
  if (!workspace.includes(section)) notFound()
  return <AppShell section={section}><WorkspacePage section={section}/></AppShell>
}
