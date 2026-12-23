import type { Metadata } from 'next';
import { Manrope, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const manrope = Manrope({
  subsets: ['latin', 'cyrillic'],
  variable: '--font-sans',
  weight: ['400', '500', '600', '700', '800'],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin', 'cyrillic'],
  variable: '--font-mono',
  weight: ['500', '600', '700'],
});

export const metadata: Metadata = {
  title: 'TESSACUT — Cut-by-Numbers Mosaic Studio | Andamento, Real Tile Cuts & 1:1 Templates',
  description:
    'Turn any photo into a real hand-cut mosaic. Automatic posterization, Subject/Background andamento flow engine, physical cutting physics for glass, stained glass, smalti, ceramic & stone, bin-packed BOM, and 1:1 printable A4 templates.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${manrope.variable} ${jetbrainsMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
