import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Kaad | ใบหยิบวัตถุดิบแยกแผง', template: '%s | Kaad' },
  icons: { apple: '/kaad-icon.png' },
  description: 'ติ๊กวัตถุดิบสำหรับร้านอาหาร เทียบราคาแผงในตลาด แล้วได้ใบหยิบแยกแผง',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="th"><body>{children}</body></html>;
}
