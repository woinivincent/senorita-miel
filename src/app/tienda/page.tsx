/* eslint-disable @next/next/no-img-element */
import type { Metadata } from 'next';
import Footer from '@/components/Footer';
import Store, { CartPill } from '@/components/Store';

export const metadata: Metadata = { title: 'Tienda — Señorita Miel' };

const notices: Record<string, string> = {
  ok: '¡Gracias! El pago se acreditó. Te escribimos para coordinar el envío.',
  pendiente: 'Tu pago quedó pendiente. Cuando Mercado Pago lo confirme, te escribimos.',
  error: 'El pago no se pudo completar. Podés intentar de nuevo o pedir por WhatsApp.',
};

export default function Tienda({ searchParams }: { searchParams: { pago?: string } }) {
  const notice = searchParams.pago ? notices[searchParams.pago] : undefined;
  return (
    <>
      <header className="store-header">
        <nav>
          <a href="/" className="logo-link" aria-label="Señorita Miel, inicio">
            <img src="/img/logo.svg" alt="Señorita Miel" />
          </a>
          <div className="menu">
            <a href="/">Inicio</a>
            <a href="/#musica">Música</a>
            <CartPill />
          </div>
        </nav>
      </header>

      <main className="store">
        <p className="label" style={{ margin: '0 0 8px', fontSize: 14, letterSpacing: '0.12em' }}>Tienda oficial</p>
        <h1>Merch</h1>
        <p className="lead">Todo lo que comprás acá va directo a la banda. Envíos a todo el país y retiro en Luján.</p>
        {notice && <p role="status" style={{ marginTop: 24, padding: '14px 18px', border: '1px solid var(--ochre)' }}>{notice}</p>}
        <Store mpEnabled={Boolean(process.env.MP_ACCESS_TOKEN)} />
      </main>

      <Footer />
    </>
  );
}
