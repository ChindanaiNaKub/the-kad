import type { Metadata } from 'next';
import { ShopInbox } from '../../components/shop-inbox';
import { Shell } from '../../components/shell';

export const metadata: Metadata = { title: 'จัดออเดอร์ร้าน | เดอะกาด' };

export default function ShopPage() {
  return <Shell active="shop"><ShopInbox /></Shell>;
}
