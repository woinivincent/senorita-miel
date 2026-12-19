import type { Metadata } from 'next';
import AdminLogin from '@/components/admin/AdminLogin';
import AdminPanel from '@/components/admin/AdminPanel';
import { adminEnabled, isAdmin } from '@/lib/admin-auth';
import { getContent } from '@/lib/content-store';

export const metadata: Metadata = { title: 'Admin — Señorita Miel', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function Admin() {
  if (!adminEnabled()) {
    return (
      <main className="admin admin-center">
        <h1>Panel de admin</h1>
        <p>
          El panel está apagado. Para prenderlo, cargá la variable <code>ADMIN_PASSWORD</code> (8 caracteres o más) en Netlify,
          en Site configuration → Environment variables, y volvé a publicar.
        </p>
        <p className="admin-hint" style={{ marginTop: 12 }}>
          {process.env.ADMIN_PASSWORD
            ? 'La variable llega al sitio, pero tiene menos de 8 caracteres.'
            : 'La variable no llega al sitio: revisá el nombre exacto, que esté habilitada para Functions y que hayas publicado después de cargarla.'}
        </p>
      </main>
    );
  }
  if (!isAdmin()) return <AdminLogin />;
  return <AdminPanel initial={await getContent()} />;
}
