'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FileText, FolderOpen, Settings, Sparkles, User, Wrench } from 'lucide-react';

import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { key: 'create', label: 'Create', href: '/proposals/quick', icon: Sparkles },
  { key: 'drafts', label: 'Drafts', href: '#', icon: FileText },
  { key: 'proposals', label: 'Proposals', href: '/proposals/recent', icon: FolderOpen },
  { key: 'tools', label: 'Tools', href: '#', icon: Wrench },
  { key: 'settings', label: 'Settings', href: '/settings', icon: Settings }
] as const;

function isActive(pathname: string, href: string): boolean {
  if (href === '#') {
    return false;
  }

  if (href === '/proposals/quick') {
    return pathname.startsWith('/proposals/quick');
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppSidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden w-60 shrink-0 border-r border-white/10 bg-[#050505] lg:flex lg:flex-col">
      <div className="px-5 pt-6">
        <div className="flex items-center gap-2">
          <div className="relative h-8 w-8 overflow-hidden rounded-full border border-white/15 bg-zinc-900">
            <Image src="/avian-logo.svg" alt="Avian logo" fill sizes="32px" className="object-cover" priority />
          </div>
          <div>
            <p className="text-sm font-semibold text-zinc-100">Proposal Gen</p>
            <p className="text-xs text-zinc-500">Internal</p>
          </div>
        </div>
      </div>

      <nav className="mt-8 space-y-1 px-3">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isActive(pathname, item.href);
          const disabled = item.href === '#';

          const content = (
            <>
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </>
          );

          if (disabled) {
            return (
              <span
                key={item.key}
                className="group flex w-full cursor-not-allowed items-center gap-3 rounded-md px-3 py-2 text-sm text-zinc-600"
              >
                {content}
              </span>
            );
          }

          return (
            <Link
              key={item.key}
              href={item.href}
              className={cn(
                'group flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors',
                active
                  ? 'bg-violet-500/15 text-zinc-100 shadow-[0_0_28px_rgba(124,58,237,0.22)]'
                  : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100'
              )}
            >
              {content}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto p-4">
        <Separator className="mb-3" />
        <button
          type="button"
          className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-zinc-300 hover:bg-zinc-900"
        >
          <div className="flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-zinc-900">
            <User className="h-4 w-4" />
          </div>
          <div className="text-left">
            <p className="text-sm text-zinc-100">Internal User</p>
            <p className="text-xs text-zinc-500">Product Architect</p>
          </div>
        </button>
      </div>
    </aside>
  );
}

export function MobileNavLinks({ onNavigate }: { onNavigate: () => void }) {
  const pathname = usePathname();

  return (
    <nav className="mt-6 space-y-1">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const disabled = item.href === '#';
        const active = isActive(pathname, item.href);

        const classes = cn(
          'flex w-full items-center gap-3 rounded-md px-2 py-2 text-sm',
          active ? 'bg-violet-500/15 text-zinc-100' : 'text-zinc-300 hover:bg-zinc-900'
        );

        if (disabled) {
          return (
            <span key={item.key} className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-sm text-zinc-600">
              <Icon className="h-4 w-4" />
              {item.label}
            </span>
          );
        }

        return (
          <Link key={item.key} href={item.href} className={classes} onClick={onNavigate}>
            <Icon className="h-4 w-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
