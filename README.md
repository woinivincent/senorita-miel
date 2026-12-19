# Señorita Miel — sitio web

Sitio de la banda: Home con el disco, los videos, la Live Session, fechas y banda, y una tienda de merch con carrito.
Hecho con Next.js 14 (App Router), TypeScript y Three.js.

## Correrlo

```bash
npm install
cp .env.example .env.local   # completar los datos
npm run dev                  # http://localhost:3000
```

Para producción: `npm run build` y `npm start`, o subirlo a Vercel tal cual.

## Panel de admin (`/admin`)

Desde `tusitio/admin` la banda edita casi todo sin tocar código. Al tocar "Guardar cambios", se ve en la web en la próxima visita:

- **Portada:** foto, título del disco, link de "Escuchar / Comprar" y los renglones de la animación de entrada.
- **Fechas:** agregar, editar, ordenar y borrar shows (día, ciudad, lugar, entradas, más info), y la foto de fondo.
- **Tienda:** abrirla o dejarla en "Próximamente", y los productos (nombre, tipo, precio, talles, agotado, modelo 3D o foto).
- **Live Session:** título, datos, tapa, links y los videos.
- **Banda:** bio, integrantes y las dos fotos.
- **Links y contacto:** Instagram, YouTube, Spotify, mail, el texto del formulario y la foto de fondo de Contacto.

Para prenderlo, en Netlify: **Site configuration → Environment variables**, agregar `ADMIN_PASSWORD` con una contraseña larga (8 caracteres o más) y volver a publicar. Es una sola contraseña para toda la banda; al cambiarla se cierran todas las sesiones. Sin esa variable, `/admin` muestra que el panel está apagado.

Lo guardado vive en **Netlify Blobs** (viene con el sitio, no hay que configurar nada), igual que las fotos subidas desde el panel, que se achican a 2000 px antes de subirlas y se sirven desde `/media/…`. Corriéndolo en tu compu, se guarda en la carpeta `.data/`, que no se sube al repo.

## Qué se edita y dónde (en el código)

Lo que está en **`src/data/site.ts`** son los valores iniciales: lo que se ve hasta que se guarde algo desde el panel. Lo que se edita en el panel pisa estos valores. Los temas del disco (`tracks`), los lanzamientos (`releases`) y la tapa del disco se cambian solo acá:

- `tracks`: temas del disco, duraciones y links de Spotify. Las duraciones también ubican la púa del vinilo en el surco de cada tema.
- `liveSession`: la sección Live Session, con la tapa, el link a la playlist completa y uno por cada video.
- `releases`: lanzamientos anteriores.
- `shows`: próximas fechas, que van en la Home justo después de la tienda. Si la lista queda vacía, se muestra "Pronto anunciamos fechas". `tickets` es el link a la venta de entradas (botón "Entradas"; sin link se ve "Entradas pronto"). `info` es opcional: link al flyer o al evento (botón "Más info"). Abajo de las fechas hay un botón "Contactá a la banda" que lleva al formulario de contacto.
- `members`, `bio`: la sección Banda.
- `storeOpen`: mientras esté en `false` la tienda es una vista previa: una franja roja de "Próximamente" la sombrea, los botones de compra quedan desactivados, el carrito no aparece y `/api/checkout` rechaza pedidos. Pasalo a `true` cuando estén las remeras reales y los precios.
- `products`: la tienda. Por ahora son las 4 remeras negras con la estampa del perro. `price` va en pesos (mientras esté en `null` se muestra "$ [precio]" y no se puede pagar con Mercado Pago). `tee` elige el corte del modelo 3D ('clasica', 'boxy', 'musculosa' o 'sin-mangas'); un producto sin `tee` usa la foto de `image` o un recuadro con el nombre. Todos los productos aparecen en el carrusel de la Home. `soldOut: true` lo marca agotado.
- `links`: Instagram, YouTube, Spotify y `email`, el mail de la banda. El mail se muestra en Banda y en el pie solo si está completo.

Las imágenes están en `public/img/`. `fechas-en-vivo.jpg` es el fondo de Próximas fechas. El logo es `logo.svg` (vector, color hueso). `logo-live-session.svg` es el nombre dibujado a mano de la tapa de Live Session, por si lo quieren usar.

## Cobros

El carrito sirve para las dos opciones, y se puede usar una sola o las dos:

- **WhatsApp**: poné el número en `NEXT_PUBLIC_WHATSAPP` (con código de país, sin `+`). El botón arma el mensaje con el pedido y los talles.
- **Mercado Pago (Checkout Pro)**: poné el Access Token de la cuenta de la banda en `MP_ACCESS_TOKEN` y la URL del sitio en `NEXT_PUBLIC_SITE_URL`. El botón aparece solo si hay token. Los precios se toman siempre del servidor (`src/data/site.ts`), no del navegador. Después del pago, Mercado Pago vuelve a `/tienda?pago=ok|pendiente|error` y se muestra el aviso; con `pago=ok` el carrito se vacía. Mercado Pago no pide la dirección de envío: la banda recibe el email del comprador y el talle va en el nombre del producto. Si hay número de WhatsApp, el aviso de pago aprobado invita a mandar nombre y dirección por ahí.

Las variables `NEXT_PUBLIC_*` se leen al compilar: si las cambiás, volvé a correr el build.

## Formulario de contacto

La sección Contacto usa **Netlify Forms**: no hace falta servidor ni otro servicio. Netlify registra el formulario al compilar a partir de `public/__forms.html`, y `src/components/ContactForm.tsx` le manda los datos.

- En Netlify, la primera vez: **Forms → Enable form detection** y después volver a publicar el sitio.
- Los mensajes aparecen en **Forms → contacto**. Para recibirlos por mail: **Site configuration → Notifications → Emails and webhooks → Form submission notifications**.
- Si se agrega o cambia un campo en `ContactForm.tsx`, hay que hacer lo mismo en `public/__forms.html`.
- Funciona solo en Netlify: en `npm run dev` el envío da error.

## Efectos

- `BurnCanvas`: el cursor quema la foto de la portada en verde ácido, con el "sol" fijo arriba a la derecha.
- `SmokeCanvas` + CSS en `globals.css`: al bajar, la portada se hunde en 3D mientras la tienda sube por encima, con humo y una línea de corte roja en el borde.
- `BackToTop`: botón fijo abajo a la derecha para volver arriba; aparece después de pasar la primera pantalla.
- Menú en celular: una cinta que avanza sola, como el carrusel de la tienda (CSS `belt` en `globals.css`). Se frena mientras se toca. Con "reducir movimiento" queda quieto y se desliza a mano.
- `StoreCarousel`: el carrusel de la tienda en la Home. Es una cinta que avanza sola y en continuo, sin fin, y acelera un poco cuando se baja por la página. Frena suave con el mouse encima, con el botón Pausar o fuera de pantalla. Se puede arrastrar con el mouse o el dedo, y las flechas la mueven de a un producto. Con "reducir movimiento" no avanza sola. La velocidad se cambia en `SPEED`.
- `MusicSection`: vinilo 3D que sale de la funda; al pasar por un tema, la púa va a su surco.
- `TeeView` + `src/lib/tee.ts`: las remeras en 3D de la tienda, armadas en código con forma de cuerpo (efecto "maniquí invisible": la tela toma la forma del torso pero el torso no se dibuja), con la estampa (`public/img/remera-estampa.png`) adelante. Giran mientras tienen el mouse encima y vuelven al frente al salir; en celulares giran despacio solas. Un solo renderer WebGL dibuja todas.
- `FisheyePhoto`: lente ojo de pez sobre la foto de la banda, sigue al mouse.
- `SeriCard`: hover de "serigrafía corrida" en todas las tarjetas.
- Intro: el título del disco entra a golpes y se quema.

Todo respeta "reducir movimiento" del sistema (queda un cuadro fijo) y, si el navegador no tiene WebGL, se ven las fotos sin efecto. Las animaciones ligadas al scroll usan `animation-timeline`, que hoy funciona en Chrome y Edge; en Safari y Firefox la página se ve igual, sin ese apilado.

## Pendiente

- Fotos del merch, precios, talles y stock (se cargan desde `/admin`).
- Cargar `ADMIN_PASSWORD` en Netlify para prender el panel.
- Links reales de Instagram y YouTube (desde `/admin`, pestaña Links y contacto).
- Conectar el formulario de novedades del pie a la lista de correo que usen (`src/components/Footer.tsx`). Mientras no esté conectado queda oculto: cuando lo esté, poner `NEWSLETTER_ENABLED = true`.
- Confirmar con Melina Zapatelli el uso de sus fotos en el sitio.
