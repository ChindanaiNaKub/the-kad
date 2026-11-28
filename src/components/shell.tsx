import Link from 'next/link';
import type { ReactNode } from 'react';

export function Shell({ active, children }: { active: 'household' | 'shop'; children: ReactNode }) {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-20 focus:rounded-lg focus:bg-white focus:p-3">ข้ามไปเนื้อหาหลัก</a>
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-[90rem] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:px-7 lg:px-10">
          <Link href="/" className="group inline-flex min-h-11 items-center gap-2 font-bold text-pine">
            <span aria-hidden="true" className="mark grid size-9 shrink-0 place-items-center rounded-xl bg-forest text-lg text-white">ก</span>
            <span className="text-xl">เดอะกาด</span>
          </Link>
          <nav aria-label="หน้าหลัก" className="flex flex-wrap gap-1 rounded-2xl bg-canvas p-1">
            {([
              ['household', '/', 'ครัวเรือน'],
              ['shop', '/shop/', 'จัดออเดอร์ร้าน'],
            ] as const).map(([route, href, label]) => (
              <Link key={route} href={href} aria-current={route === active ? 'page' : undefined}
                className={`inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold sm:px-4 ${route === active ? 'bg-white text-pine shadow-sm' : 'text-muted hover:text-pine'}`}>
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-[90rem] px-4 pt-7 pb-12 sm:px-7 sm:pt-9 lg:px-10">
        {children}
      </main>
    </>
  );
}
