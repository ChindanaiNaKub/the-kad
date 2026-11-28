import type { Metadata } from 'next';
import { ShopInbox } from '../../components/shop-inbox';
import { Shell } from '../../components/shell';
import { requireRole } from '../../lib/server/session';

export const metadata: Metadata = { title: 'จัดออเดอร์ร้าน' };

export default async function ShopPage() {
  const account = await requireRole('seller');
  return (
    <Shell active="shop" account={account}>
      <ShopInbox accountId={account.id} />
    </Shell>
  );
}
