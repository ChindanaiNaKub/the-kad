import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Kaad | วางแผนตะกร้าวัตถุดิบ', template: '%s | Kaad' },
  icons: { apple: '/kaad-icon.png' },
  description: 'จัดตะกร้าวัตถุดิบตามงบ เทียบราคาและเตรียมออเดอร์สำหรับร้าน',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="th"><body>{children}</body></html>;
}
