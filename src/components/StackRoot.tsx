'use client';

import { useEffect, useState, type ReactNode } from 'react';

// Turns on the stacked 3D panels, the intro and the smoke once the page is mounted
// (server HTML stays a plain, readable page).
export default function StackRoot({ children }: { children: ReactNode }) {
  const [on, setOn] = useState(false);
  useEffect(() => { setOn(true); }, []);
  return <div className={on ? 'stack-on' : undefined}>{children}</div>;
}
