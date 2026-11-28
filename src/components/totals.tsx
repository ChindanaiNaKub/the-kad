import type { Totals } from '../lib/domain/model';
import { money } from './format';

export function TotalsBreakdown({ totals, shop = false, buyerLabel = 'ครัวเรือนจ่ายรวม' }: { totals: Totals; shop?: boolean; buyerLabel?: string }) {
  return (
    <dl className="space-y-2 text-sm">
      <div className="flex flex-wrap justify-between gap-x-3"><dt>{shop ? 'ยอดร้านได้รับ' : 'ราคาสินค้าฐาน'}</dt><dd className="tabular-nums">{money(totals.goods)}</dd></div>
      <div className="flex flex-wrap justify-between gap-x-3"><dt>ค่าบริการ 5%</dt><dd className="tabular-nums">{money(totals.service)}</dd></div>
      <div className="flex flex-wrap justify-between gap-x-3"><dt>ค่าส่ง</dt><dd className="tabular-nums">{money(totals.delivery)}</dd></div>
      <div className="flex flex-wrap justify-between gap-x-3 border-t border-line pt-3 text-base font-bold"><dt>{buyerLabel}</dt><dd className="tabular-nums">{money(totals.total)}</dd></div>
    </dl>
  );
}
