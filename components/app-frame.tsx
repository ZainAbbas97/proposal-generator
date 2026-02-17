'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

import { AnimatedGradient } from '@/components/animated-gradient';
import { Button } from '@/components/ui/button';
import { Sheet } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

const LINKS = [
  { href: '/proposals/recent', label: 'Recent Proposals' },
  { href: '/proposals/quick', label: 'Quick Proposal' },
  { href: '/proposals/advanced', label: 'Advanced Proposal' },
  { href: '/settings', label: 'Settings' }
] as const;

export function AppFrame({ children }: { children: React.ReactNode }): JSX.Element {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="app-root">
      <AnimatedGradient />
      <header className="navbar">
        <div className="brand-wrap">
          <img src="/avian-logo.svg" alt="Avian" width={34} height={34} className="brand-logo" />
          <div>
            <p className="brand-title">Avian Proposal Generator</p>
            <p className="brand-subtitle">Internal</p>
          </div>
        </div>

        <nav className="desktop-nav" aria-label="Primary">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn('nav-link', pathname.startsWith(link.href) && 'is-active')}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <Button variant="outline" className="mobile-nav-toggle" onClick={() => setMobileOpen(true)}>
          Menu
        </Button>
      </header>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen} title="Navigation">
        <div className="mobile-nav-list">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn('nav-link', pathname.startsWith(link.href) && 'is-active')}
              onClick={() => setMobileOpen(false)}
            >
              {link.label}
            </Link>
          ))}
        </div>
      </Sheet>

      <main className="main-content">{children}</main>
    </div>
  );
}
