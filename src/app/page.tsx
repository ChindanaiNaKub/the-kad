import { Household } from '../components/household';
import { Shell } from '../components/shell';
import { listSellers } from '../lib/server/purchases';
import { requireRole } from '../lib/server/session';

export default async function HomePage() {
  const account = await requireRole('general_customer');
  return <Shell active="household" account={account}><Household accountId={account.id} sellers={listSellers()} /></Shell>;
}
