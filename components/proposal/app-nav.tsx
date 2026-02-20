'use client';

import Image from 'next/image';
import Link from 'next/link';
import { FileText, FolderOpen, Settings, Sparkles, User, Wrench } from 'lucide-react';
import type { ComponentType } from 'react';

import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';

type NavItem = {
  key: string;
  label: string;
  href: string;
  icon: ComponentType<{ className?: string }>;
};

export const PROPOSAL_NAV_ITEMS: NavItem[] = [
  { key: 'create', label: 'Create', href: '/proposals/quick', icon: Sparkles },
  { key: 'drafts', label: 'Drafts', href: '/drafts', icon: FileText },
  { key: 'proposals', label: 'Proposals', href: '/proposals', icon: FolderOpen },
  { key: 'tools', label: 'Tools', href: '/tools', icon: Wrench },
  { key: 'settings', label: 'Settings', href: '/settings', icon: Settings }
];

function isActive(pathname: string, href: string): boolean {
  if (href === '/proposals') return pathname.startsWith('/proposals') && !pathname.startsWith('/proposals/quick');
  return pathname === href;
}

type ProposalNavLinksProps = {
  pathname: string;
  onNavigate?: () => void;
  className?: string;
};

export function ProposalNavLinks({ pathname, onNavigate, className }: ProposalNavLinksProps) {
  return (
    <nav className={cn('space-y-1', className)}>
      {PROPOSAL_NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = isActive(pathname, item.href);
        const classes = `group flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors ${
          active
            ? 'bg-violet-500/15 text-zinc-100 shadow-[0_0_28px_rgba(124,58,237,0.22)]'
            : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100'
        }`;

        return (
          <Link key={item.key} href={item.href} className={classes} onClick={onNavigate}>
            <Icon className="h-4 w-4" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

type ProposalSidebarProps = {
  pathname: string;
};

export function ProposalSidebar({ pathname }: ProposalSidebarProps) {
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

      <ProposalNavLinks pathname={pathname} className="mt-8 px-3" />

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
