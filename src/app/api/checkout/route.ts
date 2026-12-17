import { NextResponse } from 'next/server';
import { products } from '@/data/site';

// Creates a Mercado Pago "Checkout Pro" payment and returns its URL.
// Prices always come from src/data/site.ts on the server, never from the browser.
export async function POST(req: Request) {
  const token = process.env.MP_ACCESS_TOKEN;
  if (!token) return NextResponse.json({ error: 'Mercado Pago no está configurado' }, { status: 501 });

  let body: { items?: { id: string; size?: string; qty: number }[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Pedido inválido' }, { status: 400 });
  }

  const items = [];
  for (const it of body.items ?? []) {
    const p = products.find((x) => x.id === it.id);
    const qty = Math.floor(Number(it.qty));
    if (!p || p.soldOut || p.price == null || !(qty > 0 && qty <= 20)) {
      return NextResponse.json({ error: 'Hay un producto que no se puede comprar' }, { status: 400 });
    }
    if (it.size && !p.sizes?.includes(it.size)) {
      return NextResponse.json({ error: 'Talle inválido' }, { status: 400 });
    }
    items.push({
      id: p.id,
      title: p.name + (it.size ? ` (talle ${it.size})` : ''),
      quantity: qty,
      unit_price: p.price,
      currency_id: 'ARS',
    });
  }
  if (!items.length) return NextResponse.json({ error: 'El carrito está vacío' }, { status: 400 });

  const site = process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin;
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
  if (!res.ok) return NextResponse.json({ error: 'Mercado Pago no respondió' }, { status: 502 });
  const pref = await res.json();
  return NextResponse.json({ url: pref.init_point });
}
