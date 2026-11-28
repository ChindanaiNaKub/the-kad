import Link from 'next/link';
import type { ReactNode } from 'react';
import { homeFor } from '../lib/server/session';
import type { Account } from '../lib/server/accounts';

const roleNavigation = {
  general_customer: { label: 'จัดตะกร้า', icon: 'basket' },
  business_customer: { label: 'ตะกร้าร้านอาหาร', icon: 'basket' },
  seller: { label: 'หน้าร้าน', icon: 'shop' },
} as const;

const navigationIcons = {
  basket: 'M3 10h18l-2 10H5L3 10Zm4 0 4-6m6 6-4-6m-4 10v2m6-2v2',
  shop: 'M3 9l2-5h14l2 5v2a3 3 0 0 1-4.5 2.6 3 3 0 0 1-4.5 0 3 3 0 0 1-4.5 0A3 3 0 0 1 3 11V9Zm0 0h18M5 14v6h14v-6m-9 6v-4h4v4',
  login: 'M14 4h5a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-5M3 12h12m-4-4 4 4-4 4',
  settings: 'M10 3h4l.6 2.5a7 7 0 0 1 1.5.9l2.5-.7 2 3.5-1.9 1.8a7 7 0 0 1 0 2l1.9 1.8-2 3.5-2.5-.7a7 7 0 0 1-1.5.9L14 21h-4l-.6-2.5a7 7 0 0 1-1.5-.9l-2.5.7-2-3.5 1.9-1.8a7 7 0 0 1 0-2L3.4 9.2l2-3.5 2.5.7a7 7 0 0 1 1.5-.9L10 3Zm5 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  register: 'M15 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2m14-12v6m-3-3h6M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
};

function NavIcon({ name }: { name: keyof typeof navigationIcons }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75"
    strokeLinecap="round" strokeLinejoin="round" className="size-5 shrink-0 md:hidden">
    <path d={navigationIcons[name]} />
  </svg>;
}

const navButton = 'flex min-h-14 w-full min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-2 py-1 text-center text-sm font-semibold leading-tight wrap-anywhere md:min-h-11 md:w-auto md:flex-row md:px-3';
const accountNavButton = `${navButton} text-muted hover:bg-canvas aria-[current=page]:bg-leaf aria-[current=page]:text-pine md:rounded-full`;

export function Shell({ active, account, children }: { active: 'household' | 'business' | 'shop' | 'settings' | 'login' | 'register'; account?: Account; children: ReactNode }) {
  const roleItem = account && roleNavigation[account.role];
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-40 focus:rounded-lg focus:bg-white focus:p-3">ข้ามไปเนื้อหาหลัก</a>
      <header className="border-b border-line bg-white">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3 py-2.5 sm:px-4">
          <div className="flex min-w-0 flex-wrap items-center gap-x-4">
            <Link href={account ? homeFor(account.role) : "/login/"} className="inline-flex min-h-11 items-center gap-2 font-bold text-pine">
              <span aria-hidden="true" className="size-8 shrink-0 rounded-full bg-[url(/kaad-icon.png)] bg-contain bg-center bg-no-repeat sm:size-9" />
              <span lang="en" className="text-xl leading-none font-extrabold sm:text-2xl">Kaad</span>
            </Link>
            {account && <p className="min-w-0 text-sm text-muted wrap-anywhere">
              ยินดีต้อนรับ <bdi className="font-semibold text-pine">{account.name}</bdi>
            </p>}
          </div>
          <nav aria-label="หน้าหลัก" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-2 gap-2 border-t border-line bg-white px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] md:static md:flex md:flex-wrap md:items-center md:gap-1 md:border-0 md:p-0 print:hidden">
            {account && roleItem ? <>
              <Link href={homeFor(account.role)} aria-current={active === 'settings' ? undefined : 'page'} className={accountNavButton}>
                <NavIcon name={roleItem.icon} />
                {roleItem.label}
              </Link>
              <Link href="/settings/" aria-current={active === 'settings' ? 'page' : undefined} className={accountNavButton}>
                <NavIcon name="settings" />
                ตั้งค่า
              </Link>
            </> : <>
              <Link href="/login/" aria-current={active === 'login' ? 'page' : undefined}
                className={`${navButton} text-forest hover:bg-leaf max-md:aria-[current=page]:bg-leaf md:border md:border-line md:px-4 md:text-base`}>
                <NavIcon name="login" />
                เข้าสู่ระบบ
              </Link>
              <Link href="/register/" aria-current={active === 'register' ? 'page' : undefined}
                className={`${navButton} max-md:text-forest max-md:hover:bg-leaf max-md:aria-[current=page]:bg-leaf md:bg-forest md:px-4 md:text-base md:text-white md:hover:bg-pine`}>
                <NavIcon name="register" />
                สมัครสมาชิก
              </Link>
            </>}
          </nav>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-6xl px-3 pt-4 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:px-6 sm:pt-6 md:pb-12 print:pb-0">
        {children}
      </main>
    </>
  );
}
