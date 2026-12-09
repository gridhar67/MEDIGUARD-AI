import { AppShell } from '@/components/app-shell'
import { WorkspacePage } from '@/components/workspace-page'

export default function DashboardPage() {
  return <AppShell section="dashboard"><WorkspacePage section="dashboard" /></AppShell>
}
