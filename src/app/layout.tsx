import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { CartProvider } from '@/components/CartProvider';
import { SeriFilter } from '@/components/SeriCard';
import BackToTop from '@/components/BackToTop';
import { getContent } from '@/lib/content-store';
import './globals.css';

// Netlify inserts a line break and a comment into <head>. React can't match that stray text when it
// takes over the page, so it throws the server HTML away and redraws everything (slower, and the
// intro starts over). This removes blank text in <head> before React starts.
const CLEAN_HEAD = `try{for(var n=document.head.firstChild;n;){var x=n.nextSibling;if(n.nodeType===3&&!n.nodeValue.trim())n.parentNode.removeChild(n);n=x}}catch(e){}`;

const INTRO_ONCE = `try{var k='sm-intro',now=Date.now(),r=document.referrer,inside=false,last=0;try{inside=!!r&&new URL(r).host===location.host}catch(e){}try{last=+localStorage.getItem(k)||0}catch(e){}var seen=inside||now-last<6*3600*1000;try{seen=seen||!!sessionStorage.getItem(k);sessionStorage.setItem(k,'1')}catch(e){}window.__smIntroSeen=seen;if(seen)document.documentElement.classList.add('seen-intro');try{localStorage.setItem(k,String(now))}catch(e){}}catch(e){}`;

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
        {/* The intro plays only when the home is the first page opened in a visit. It's skipped when arriving
            from another page of the site (the store, the logo, a reload…) or if the site was opened in the last
            6 hours on this device (Safari and in-app browsers sometimes lose the per-tab memory between pages).
            Runs before the first paint, so it never flashes. */}
        <script dangerouslySetInnerHTML={{ __html: CLEAN_HEAD + INTRO_ONCE }} />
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
