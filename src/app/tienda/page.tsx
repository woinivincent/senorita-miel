/* eslint-disable @next/next/no-img-element */
import type { Metadata } from 'next';
import Footer from '@/components/Footer';
import Store, { CartPill } from '@/components/Store';
import { getContent } from '@/lib/content-store';

export const metadata: Metadata = { title: 'Tienda — Señorita Miel' };

const notices: Record<string, string> = {
  ok: '¡Gracias! El pago se acreditó. Te escribimos para coordinar el envío.',
  pendiente: 'Tu pago quedó pendiente. Cuando Mercado Pago lo confirme, te escribimos.',
  error: 'El pago no se pudo completar. Podés intentar de nuevo o pedir por WhatsApp.',
};

const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP ?? '';

export default async function Tienda({ searchParams }: { searchParams: { pago?: string | string[] } }) {
  const pago = typeof searchParams.pago === 'string' ? searchParams.pago : undefined;
  const notice = pago ? notices[pago] : undefined;
  const paid = pago === 'ok';
  const { store, links } = await getContent();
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
            <CartPill open={store.open} />
          </div>
        </nav>
      </header>

      <main className="store">
        <p className="label" style={{ margin: '0 0 8px', fontSize: 14, letterSpacing: '0.12em' }}>Tienda oficial</p>
        <h1>Merch</h1>
        <p className="lead">Todo lo que comprás acá va directo a la banda. Envíos a todo el país y retiro en Luján.</p>
        {notice && (
          <p role="status" style={{ marginTop: 24, padding: '14px 18px', border: '1px solid var(--red)' }}>
            {notice}
            {paid && WHATSAPP && (
              <>
                {' '}Si querés adelantarte, mandanos tu nombre y dirección de envío{' '}
                <a href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent('Hola! Ya pagué mi pedido en la tienda. Mi nombre y dirección de envío son: ')}`} target="_blank" rel="noopener noreferrer">por WhatsApp</a>.
              </>
            )}
          </p>
        )}
        <Store products={store.products} open={store.open} mpEnabled={Boolean(process.env.MP_ACCESS_TOKEN)} paid={paid} />
      </main>

      <Footer links={links} />
    </>
  );
}
