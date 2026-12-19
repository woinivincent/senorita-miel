import { NextResponse } from 'next/server';
import { getContent } from '@/lib/content-store';

// Creates a Mercado Pago "Checkout Pro" payment and returns its URL.
// Prices always come from src/data/site.ts on the server, never from the browser.
export async function POST(req: Request) {
  const { store } = await getContent();
  const products = store.products;
  if (!store.open) return NextResponse.json({ error: 'La tienda abre pronto' }, { status: 403 });
  const token = process.env.MP_ACCESS_TOKEN;
  if (!token) return NextResponse.json({ error: 'Mercado Pago no está configurado' }, { status: 501 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Pedido inválido' }, { status: 400 });
  }
  const list = (body as { items?: unknown } | null)?.items;
  if (!Array.isArray(list)) return NextResponse.json({ error: 'Pedido inválido' }, { status: 400 });

  const items = [];
  for (const raw of list) {
    const it = (raw ?? {}) as { id?: unknown; size?: unknown; qty?: unknown };
    const p = products.find((x) => x.id === it.id);
    if (!p) return NextResponse.json({ error: 'Hay un producto que ya no está en la tienda. Quitalo del carrito.' }, { status: 400 });
    if (p.soldOut || p.price == null) {
      return NextResponse.json({ error: `${p.name} no se puede comprar por ahora. Quitalo del carrito.` }, { status: 400 });
    }
    const qty = Math.floor(Number(it.qty));
    if (!(qty > 0 && qty <= 20)) return NextResponse.json({ error: 'Cantidad inválida' }, { status: 400 });
    const size = typeof it.size === 'string' && it.size ? it.size : undefined;
    // A product with sizes needs one of them; a product without sizes takes none.
    if (p.sizes ? !size || !p.sizes.includes(size) : size) {
      return NextResponse.json({ error: `Elegí un talle válido para ${p.name}` }, { status: 400 });
    }
    items.push({
      id: p.id,
      title: p.name + (size ? ` (talle ${size})` : ''),
      quantity: qty,
      unit_price: p.price,
      currency_id: 'ARS',
    });
  }
  if (!items.length) return NextResponse.json({ error: 'El carrito está vacío' }, { status: 400 });

  const site = process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin;
  let pref: { init_point?: string };
  try {
    const res = await fetch('https://api.mercadopago.com/checkout/preferences', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items,
        back_urls: {
          success: `${site}/tienda?pago=ok`,
          pending: `${site}/tienda?pago=pendiente`,
          failure: `${site}/tienda?pago=error`,
        },
        auto_return: 'approved',
        statement_descriptor: 'SENORITA MIEL',
      }),
    });
    if (!res.ok) throw new Error(`Mercado Pago ${res.status}`);
    pref = await res.json();
  } catch (e) {
    console.error('checkout:', e);
    return NextResponse.json({ error: 'Mercado Pago no respondió. Probá de nuevo en un rato.' }, { status: 502 });
  }
  if (!pref.init_point) return NextResponse.json({ error: 'Mercado Pago no respondió. Probá de nuevo en un rato.' }, { status: 502 });
  return NextResponse.json({ url: pref.init_point });
}
