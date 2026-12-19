// Todo el contenido editable del sitio está acá: temas, Live Session, lanzamientos, fechas, integrantes, productos y links.

const SPOTIFY_TRACK = 'https://open.spotify.com/track/';

export const links = {
  album: 'https://open.spotify.com/album/3DVAdhCL1HwVg7Daj5ePan',
  spotify: 'https://open.spotify.com/artist/2vtY6RM8G4akW8owAYZepV',
  instagram: 'https://instagram.com', // TODO: perfil real
  youtube: 'https://youtube.com', // TODO: canal real
  email: 'senioritamielbanda@gmail.com', // mail de la banda (se muestra en Banda y en el pie)
};

export const album = {
  title: 'Algo que se quiere meter en mí a la fuerza',
  meta: 'Álbum · 27.06.2025 · 11 temas · 38 min',
  cover: '/img/cover.jpg',
};

export type Track = { n: string; name: string; dur: string; url: string };

export const tracks: Track[] = [
  { n: '01', name: 'Habitación', dur: '2:32', url: SPOTIFY_TRACK + '5A1JDwosRNokcH8FVOP19z' },
  { n: '02', name: 'Dr. Jekyll', dur: '2:52', url: SPOTIFY_TRACK + '5GC4dwRmco96hRKbFtcNai' },
  { n: '03', name: 'No puedo resistir', dur: '4:09', url: SPOTIFY_TRACK + '12e5aGPEfwiNEZtpFd1tlt' },
  { n: '04', name: 'Premolición', dur: '0:37', url: SPOTIFY_TRACK + '2fA9lrE16c3oQlOaZgQORQ' },
  { n: '05', name: 'Colmillos', dur: '4:42', url: SPOTIFY_TRACK + '6QS7pSLZIo1WulpOg1bmDS' },
  { n: '06', name: 'Profundidad', dur: '3:53', url: SPOTIFY_TRACK + '5jD4eHnfm9Cd4Ku7l8PZaq' },
  { n: '07', name: 'Luna de nylon', dur: '4:25', url: SPOTIFY_TRACK + '73XX678FCf5k7BoxUeytmC' },
  { n: '08', name: 'Oficio natural', dur: '3:23', url: SPOTIFY_TRACK + '5mX68k9MfaUiR47c114fSl' },
  { n: '09', name: 'Encuentro violento', dur: '4:47', url: SPOTIFY_TRACK + '7fSxlosTwz6BqDLOsKAtkG' },
  { n: '10', name: 'Destino al azar', dur: '2:02', url: SPOTIFY_TRACK + '6ZGOPiiUwMVotmaOAzPTBU' },
  { n: '11', name: 'Ojos en llamas', dur: '4:59', url: SPOTIFY_TRACK + '5GvMMRy7IwWuZ89gXtWQ69' },
];

// Paneles a pantalla completa que se apilan al bajar, después de la portada.
export const panels = [
  {
    id: 'encuentro',
    title: 'Encuentro violento',
    image: '/img/cover-crowd.jpg',
    alt: 'Tapa del disco: una bengala encendida frente a la multitud',
    position: 'center',
    video: 'https://youtu.be/Y4KayGOwWxM',
    listen: SPOTIFY_TRACK + '7fSxlosTwz6BqDLOsKAtkG',
  },
  {
    id: 'luna',
    title: 'Luna de nylon',
    image: '/img/band-warm.jpg',
    alt: 'Retrato de las cinco integrantes de Señorita Miel',
    position: 'center 35%',
    video: 'https://youtu.be/6i5hO0kuThU',
    listen: SPOTIFY_TRACK + '73XX678FCf5k7BoxUeytmC',
  },
];

export const releases = [
  { title: 'Dr. Jekyll', meta: '2025 · Single', image: '/img/jekyll.jpg', alt: 'Tapa del single Dr. Jekyll', url: 'https://open.spotify.com/album/2sgt1nLWHgYv06BvEDkqto' },
  { title: 'Live Session', meta: '2023 · EP en vivo', image: '/img/live.jpg', alt: 'Tapa del EP Live Session', url: 'https://open.spotify.com/album/6wfmDJ1Nvhv7HzsIECQZiB' },
  { title: 'Monedas', meta: '2023 · Single', image: '/img/monedas.jpg', alt: 'Tapa del single Monedas', url: 'https://open.spotify.com/album/7jHwaYEmy8nPD9fdyxzMpv' },
];

const LIVE_PLAYLIST = 'OLAK5uy_md79a1q7xmRDqjINBFZaKkkouYOopaJlI';
const liveVideo = (id: string) => `https://www.youtube.com/watch?v=${id}&list=${LIVE_PLAYLIST}`;

// Sección Live Session: un link a YouTube por tema, en el orden de la playlist.
export const liveSession = {
  title: 'Live Session',
  meta: 'EP en vivo · 2023 · 4 temas',
  cover: '/img/live.jpg',
  playlist: `https://www.youtube.com/playlist?list=${LIVE_PLAYLIST}`,
  spotify: 'https://open.spotify.com/album/6wfmDJ1Nvhv7HzsIECQZiB',
  videos: [
    { n: '01', title: 'Encuentro violento', url: liveVideo('u-40EVp8Zt0') },
    { n: '02', title: 'Luna de nylon', url: liveVideo('VxwkRTxYC3Y') },
    { n: '03', title: 'No puedo resistir', url: liveVideo('PJt6B-oJRQU') },
    { n: '04', title: '600 la sesión', url: liveVideo('tFxUQu60OZE') },
  ],
};

export type Show = { date: string; city: string; venue: string; tickets?: string };

// Vacío = se muestra "Pronto anunciamos fechas".
export const shows: Show[] = [
  { date: '[DD.MM.AA]', city: 'Luján, Buenos Aires', venue: '[Lugar]' },
  { date: '[DD.MM.AA]', city: '[Ciudad]', venue: '[Lugar]' },
  { date: '[DD.MM.AA]', city: '[Ciudad]', venue: '[Lugar]' },
];

export const members = [
  { name: 'Delfina Canessa', role: 'Voz, guitarra' },
  { name: 'Iara Robledo', role: 'Guitarra' },
  { name: 'Julieta Rivada', role: 'Bajo, voz' },
  { name: 'Guillermina Durañona', role: 'Sintetizador, voz' },
  { name: 'Minerva Santini', role: 'Batería' },
];

export const bio = 'Rock alternativo de Luján, Buenos Aires. Primer disco: Algo que se quiere meter en mí a la fuerza (2025).';

export type Product = {
  id: string;
  name: string;
  kind: string;
  price: number | null; // en pesos; null = todavía sin precio
  image?: string; // si no hay foto, se muestra un recuadro con el nombre
  sizes?: string[];
  soldOut?: boolean;
  featured?: boolean; // aparece en la Home
};

export const products: Product[] = [
  { id: 'remera', name: 'Remera tapa del disco', kind: 'Remera', price: null, sizes: ['S', 'M', 'L', 'XL'], featured: true },
  { id: 'buzo', name: 'Buzo canguro logo', kind: 'Buzo', price: null, sizes: ['S', 'M', 'L', 'XL'], featured: true },
  { id: 'cd', name: 'CD · Algo que se quiere meter en mí a la fuerza', kind: 'Disco', price: null, image: '/img/cover.jpg', featured: true },
  { id: 'tote', name: 'Tote bag', kind: 'Accesorio', price: null, featured: true },
  { id: 'stickers', name: 'Pack de stickers', kind: 'Accesorio', price: null },
  { id: 'limitada', name: '[Producto]', kind: 'Edición limitada', price: null, soldOut: true },
];

export const formatPrice = (p: number | null) =>
  p == null ? '$ [precio]' : '$ ' + p.toLocaleString('es-AR');
