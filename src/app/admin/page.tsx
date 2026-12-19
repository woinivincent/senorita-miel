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
      </main>
    );
  }
  if (!isAdmin()) return <AdminLogin />;
  return <AdminPanel initial={await getContent()} />;
}
