'use client';

import { useEffect, useState } from 'react';
import { formatPrice, type Product } from '@/data/site';
import { useCart } from './CartProvider';
import SeriCard from './SeriCard';
import TeeView from './TeeView';

const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP ?? '';

function ProductCard({ p, open }: { p: Product; open: boolean }) {
  const { add } = useCart();
  const [size, setSize] = useState(p.sizes?.[0]);
  return (
    <SeriCard
      image={p.image}
      alt={p.name}
      placeholder={p.image ? undefined : `Foto ${p.name.toLowerCase()}`}
      media={p.tee ? <TeeView cut={p.tee} label={`${p.name} negra con la estampa de Señorita Miel, en 3D`} /> : undefined}
      ratio="4 / 5"
      className={`product${p.soldOut ? ' sold-out' : ''}`}
    >
      <span className="kind">{p.kind}</span>
      <h2>{p.name}</h2>
      {open && <span className="price">{p.soldOut ? 'Agotado' : formatPrice(p.price)}</span>}
      {open && p.sizes && !p.soldOut && (
        <label>
          Talle
          <select value={size} onChange={(e) => setSize(e.target.value)}>
            {p.sizes.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
      )}
      {!open ? (
        <button type="button" className="btn-solid" disabled>Próximamente</button>
      ) : p.soldOut ? (
        <button type="button" className="btn-solid" disabled>Sin stock</button>
      ) : (
        <button type="button" className="btn-solid" onClick={() => add(p.id, size)}>Agregar al carrito</button>
      )}
    </SeriCard>
  );
}

function CartPanel({ mpEnabled }: { mpEnabled: boolean }) {
  const { lines, count, total, remove } = useCart();
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState('');

  const lineText = (l: (typeof lines)[number]) => `${l.product.name}${l.size ? ` (talle ${l.size})` : ''}`;

  const whatsappHref = (() => {
    const list = lines.map((l) => `• ${l.qty} x ${lineText(l)}`).join('\n');
    const msg = `Hola! Quiero hacer este pedido en la tienda de Señorita Miel:\n${list}${total != null ? `\nTotal: ${formatPrice(total)}` : ''}`;
    return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`;
  })();

  const payWithMercadoPago = async () => {
    setPaying(true);
    setError('');
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: lines.map((l) => ({ id: l.product.id, size: l.size, qty: l.qty })) }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error || 'No se pudo iniciar el pago');
      window.location.href = data.url;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo iniciar el pago');
      setPaying(false);
    }
  };

  return (
    <aside className="cart" id="carrito" aria-live="polite">
      <h2>Tu carrito</h2>
      <p className="count">{count} producto(s)</p>
      {lines.length === 0 ? (
        <p className="empty">Todavía no agregaste nada.</p>
      ) : (
        <ul>
          {lines.map((l) => (
            <li key={l.key}>
              <span>{lineText(l)}</span>
              <span className="qty">
                x{l.qty}
                <button type="button" onClick={() => remove(l.key)} aria-label={`Quitar uno de ${lineText(l)}`}>−</button>
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="total"><span>Total</span><span>{total == null ? '$ [total]' : formatPrice(total)}</span></div>
      <div className="actions">
        {mpEnabled && (
          <button type="button" className="btn btn-solid" onClick={payWithMercadoPago} disabled={!lines.length || paying || total == null}>
            {paying ? 'Abriendo Mercado Pago…' : 'Pagar con Mercado Pago'}
          </button>
        )}
        {lines.length && WHATSAPP ? (
          <a className="btn" href={whatsappHref} target="_blank" rel="noopener noreferrer">Pedir por WhatsApp</a>
        ) : (
          <button type="button" className="btn" disabled>Pedir por WhatsApp</button>
        )}
      </div>
      {error && <p className="error">{error}</p>}
      <p className="note">Envío a todo el país por correo o retiro sin cargo en Luján.</p>
    </aside>
  );
}

// After an approved Mercado Pago payment the cart is emptied once, so it can't be paid twice.
// The ?pago=ok is then dropped from the address, so reloading the page doesn't empty a new cart.
function useClearWhenPaid(paid: boolean) {
  const { ready, clear } = useCart();
  useEffect(() => {
    if (!paid || !ready) return;
    clear();
    const url = new URL(window.location.href);
    url.searchParams.delete('pago');
    window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paid, ready]);
}

export default function Store({ products, open, mpEnabled, paid = false }: { products: Product[]; open: boolean; mpEnabled: boolean; paid?: boolean }) {
  useClearWhenPaid(paid);
  return (
    <div className={`store-layout${open ? '' : ' closed'}`}>
      {!open && (
        <p className="soon-note">
          <span className="tape">Próximamente</span>
          Estamos terminando las remeras. Muy pronto vas a poder comprarlas acá.
        </p>
      )}
      <div className="products">
        {products.map((p) => <ProductCard key={p.id} p={p} open={open} />)}
      </div>
      {open && <CartPanel mpEnabled={mpEnabled} />}
    </div>
  );
}

export function CartPill({ open }: { open: boolean }) {
  const { count } = useCart();
  if (!open) return null;
  return <a className="cart-pill" href="#carrito">Carrito ({count})</a>;
}
