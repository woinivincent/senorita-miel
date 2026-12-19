'use client';

import { useState, type FormEvent } from 'react';

// Contact form handled by Netlify Forms: Netlify finds the form in public/__forms.html
// when it builds the site, and this component posts the same fields to that file.
// Messages show up in Netlify under Forms → contacto, and can be emailed to the band from there.
// The field names here must match the ones in public/__forms.html.
export const REASONS = ['Shows y contrataciones', 'Prensa', 'Tienda', 'Otro'];

export default function ContactForm() {
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    setState('sending');
    try {
      const data = new URLSearchParams(new FormData(form) as unknown as Record<string, string>);
      const res = await fetch('/__forms.html', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: data.toString(),
      });
      if (!res.ok) throw new Error(String(res.status));
      form.reset();
      setState('sent');
    } catch {
      setState('error');
    }
  };

  if (state === 'sent') {
    return <p role="status" className="contact-done">¡Gracias! Recibimos tu mensaje y te respondemos a la brevedad.</p>;
  }

  return (
    <form name="contacto" className="contact-form" onSubmit={submit}>
      <input type="hidden" name="form-name" value="contacto" />
      {/* Honeypot: people never see this field, bots fill it in and Netlify drops the message */}
      <p className="sr-only" aria-hidden="true">
        <label>No completar: <input name="bot-field" tabIndex={-1} autoComplete="off" /></label>
      </p>
      <label>
        Nombre
        <input name="nombre" required autoComplete="name" />
      </label>
      <label>
        Email
        <input name="email" type="email" required autoComplete="email" />
      </label>
      <label>
        Motivo
        <select name="motivo" defaultValue={REASONS[0]}>
          {REASONS.map((r) => <option key={r}>{r}</option>)}
        </select>
      </label>
      <label className="wide">
        Mensaje
        <textarea name="mensaje" required rows={5} />
      </label>
      <div className="wide">
        <button type="submit" className="btn btn-solid" disabled={state === 'sending'}>
          {state === 'sending' ? 'Enviando…' : 'Enviar'}
        </button>
        {state === 'error' && (
          <p role="alert" className="error">No se pudo enviar. Probá de nuevo en un rato o escribinos por mail.</p>
        )}
      </div>
    </form>
  );
}
