/* eslint-disable @next/next/no-img-element */
import type { CSSProperties, ReactNode } from 'react';

// Card with the "misregistered screen print" hover: the photo turns to high-contrast
// black and white and a ragged ochre copy shifts and shakes over it, while the card grows.
// Without an image it shows a labelled placeholder, or `media` (a 3D shirt) if given.
export default function SeriCard({
  href,
  image,
  alt = '',
  placeholder,
  media,
  ratio = '16 / 9',
  className = '',
  style,
  children,
}: {
  href?: string;
  image?: string;
  alt?: string;
  placeholder?: string;
  media?: ReactNode;
  ratio?: string;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}) {
  const art = (
    <div className="seri">
      {media ? (
        <div className="slot media" style={{ aspectRatio: ratio }}>{media}</div>
      ) : image ? (
        <>
          <img src={image} alt={alt} style={{ aspectRatio: ratio }} />
          <img className="ghost" src={image} alt="" aria-hidden="true" />
        </>
      ) : (
        <div className="slot" style={{ aspectRatio: ratio }}>{placeholder}</div>
      )}
    </div>
  );
  const cls = `card prod rv ${className}`.trim();
  return href ? (
    <a className={cls} href={href} style={style}>{art}{children}</a>
  ) : (
    <div className={cls} style={style}>{art}{children}</div>
  );
}

// The ragged edge of the ochre layer. Rendered once per page.
export function SeriFilter() {
  return (
    <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
      <filter id="seriRough" x="-10%" y="-10%" width="120%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency="0.028 0.06" numOctaves={3} seed={7} result="t" />
        <feDisplacementMap in="SourceGraphic" in2="t" scale={14} xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  );
}
