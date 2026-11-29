import type { Metadata } from 'next';
import { MarketBasket } from '../../components/market-basket';
import { Shell } from '../../components/shell';
import { marketNames } from '../../lib/domain/market';
import { listOffers } from '../../lib/server/offers';
import { requireRole } from '../../lib/server/session';

export const metadata: Metadata = { title: 'จัดตะกร้าวัตถุดิบ' };

export default async function BusinessPage() {
  const account = await requireRole('business_customer');
  const offers = (await listOffers()).filter((offer) => offer.orderable);
  return (
    <Shell active="business" account={account}>
      <MarketBasket accountId={account.id} offers={offers} markets={marketNames(offers)} />
    </Shell>
  );
}
