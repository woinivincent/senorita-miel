'use client';

import { useState } from 'react';

export default function AdminLogin() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      if (res.ok) {
        window.location.reload();
        return;
      }
      const data = await res.json().catch(() => ({}));
      setError(data.error || 'No se pudo entrar');
    } catch {
      setError('Sin conexión. Probá de nuevo.');
    }
    setBusy(false);
  };

  return (
    <main className="admin admin-center">
      <img src="/img/logo.svg" alt="Señorita Miel" width={220} />
      <h1>Panel de admin</h1>
      <form onSubmit={submit} className="admin-login">
        <label>
          Contraseña
          <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required autoFocus />
        </label>
        <button type="submit" className="btn-solid" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
        {error && <p className="admin-error" role="alert">{error}</p>}
      </form>
    </main>
  );
}
