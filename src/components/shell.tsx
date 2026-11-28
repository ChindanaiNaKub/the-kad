import Link from 'next/link';
import type { ReactNode } from 'react';

export function Shell({ active, children }: { active: 'household' | 'shop'; children: ReactNode }) {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-20 focus:rounded-lg focus:bg-white focus:p-3">ข้ามไปเนื้อหาหลัก</a>
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3 py-2.5 sm:px-6">
          <Link href="/" className="inline-flex min-h-11 items-center gap-2 font-bold text-pine">
            <span aria-hidden="true" className="size-8 shrink-0 rounded-full bg-[url(/kaad-icon.png)] bg-contain bg-center bg-no-repeat sm:size-9" />
            <span lang="en" className="text-xl leading-none font-extrabold sm:text-2xl">Kaad</span>
          </Link>
          <nav aria-label="หน้าหลัก" className="flex flex-wrap items-center gap-1">
            {([
              ['household', '/', 'จัดตะกร้า'],
              ['shop', '/shop/', 'หน้าร้าน'],
            ] as const).map(([route, href, label]) => (
              <Link key={route} href={href} aria-current={route === active ? 'page' : undefined}
                className={`inline-flex min-h-11 items-center rounded-full px-3 text-sm font-semibold sm:px-5 ${route === active ? 'bg-leaf text-pine' : 'text-muted hover:bg-canvas hover:text-pine'}`}>
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-6xl px-3 pt-4 pb-12 sm:px-6 sm:pt-6">
        {children}
      </main>
    </>
  );
}
