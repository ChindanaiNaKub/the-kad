import Link from 'next/link';
import type { ReactNode } from 'react';
import { logout } from '../lib/server/auth-actions';
import { homeFor } from '../lib/server/session';
import type { Account } from '../lib/server/accounts';

export function Shell({ active, account, children }: { active: 'household' | 'business' | 'shop' | 'login' | 'register'; account?: Account; children: ReactNode }) {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-20 focus:rounded-lg focus:bg-white focus:p-3">ข้ามไปเนื้อหาหลัก</a>
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3 py-2.5 sm:px-6">
          <Link href={account ? homeFor(account.role) : "/login/"} className="inline-flex min-h-11 items-center gap-2 font-bold text-pine">
            <span aria-hidden="true" className="size-8 shrink-0 rounded-full bg-[url(/kaad-icon.png)] bg-contain bg-center bg-no-repeat sm:size-9" />
            <span lang="en" className="text-xl leading-none font-extrabold sm:text-2xl">Kaad</span>
          </Link>
          <nav aria-label="หน้าหลัก" className="flex flex-wrap items-center gap-1">
            {account ? <>
              <Link href={homeFor(account.role)} aria-current="page" className="inline-flex min-h-11 items-center rounded-full bg-leaf px-3 text-sm font-semibold text-pine">
                {active === 'shop' ? 'หน้าร้าน' : active === 'business' ? 'ตะกร้าร้านอาหาร' : 'จัดตะกร้า'}
              </Link>
              <form action={logout}><button className="inline-flex min-h-11 items-center rounded-full px-3 text-sm font-semibold text-muted hover:bg-canvas">ออกจากระบบ</button></form>
            </> : <>
              <Link href="/login/" aria-current={active === 'login' ? 'page' : undefined} className="button-secondary">เข้าสู่ระบบ</Link>
              <Link href="/register/" aria-current={active === 'register' ? 'page' : undefined} className="button-primary">สมัครสมาชิก</Link>
            </>}
          </nav>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-6xl px-3 pt-4 pb-12 sm:px-6 sm:pt-6">
        {children}
      </main>
    </>
  );
}
