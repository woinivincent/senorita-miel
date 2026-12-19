import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { CartProvider } from '@/components/CartProvider';
import { SeriFilter } from '@/components/SeriCard';
import BackToTop from '@/components/BackToTop';
import { getContent } from '@/lib/content-store';
import './globals.css';

const INTRO_ONCE = `try{var k='sm-intro';if(sessionStorage.getItem(k))document.documentElement.classList.add('seen-intro');else if(location.pathname==='/')sessionStorage.setItem(k,'1')}catch(e){}`;

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: 'Señorita Miel',
  description: 'Rock alternativo de Luján, Buenos Aires. Nuevo disco: Algo que se quiere meter en mí a la fuerza.',
  icons: { icon: '/img/logo.svg' },
  openGraph: {
    title: 'Señorita Miel',
    description: 'Nuevo disco: Algo que se quiere meter en mí a la fuerza.',
    images: ['/img/cover.jpg'],
    locale: 'es_AR',
    type: 'website',
  },
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { store } = await getContent();
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        {/* The intro plays only the first time per visit: coming back to the home (from the store, a reload…)
            skips it. Runs before the first paint, so the intro never flashes. */}
        <script dangerouslySetInnerHTML={{ __html: INTRO_ONCE }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400&family=IBM+Plex+Sans:wght@300;400;500;600;700&display=swap"
        />
      </head>
      <body>
        <SeriFilter />
        <CartProvider products={store.products}>{children}</CartProvider>
        <BackToTop />
      </body>
    </html>
  );
}
