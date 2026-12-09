import { AppShell } from '@/components/app-shell'
import { WorkspacePage } from '@/components/workspace-page'

export default function InventoryPage() {
  return <AppShell section="inventory"><WorkspacePage section="inventory" /></AppShell>
}
