'use client';

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { usePathname } from 'next/navigation';

import { cn } from '@/lib/utils';

type PageBreadcrumbsProps = {
  className?: string;
};

const SEGMENT_LABELS: Record<string, string> = {
  proposals: 'Proposals',
  quick: 'Quick',
  recent: 'Recent',
  advanced: 'Advanced',
  drafts: 'Drafts',
  tools: 'Tools',
  settings: 'Settings',
  versions: 'Versions'
};

function labelFor(segment: string): string {
  const normalized = segment.toLowerCase();
  if (SEGMENT_LABELS[normalized]) {
    return SEGMENT_LABELS[normalized];
  }

  if (/^v\d+$/i.test(segment)) {
    return segment.toUpperCase();
  }

  return decodeURIComponent(segment).replace(/[-_]+/g, ' ');
}

export function PageBreadcrumbs({ className }: PageBreadcrumbsProps) {
  const pathname = usePathname();
  const parts = pathname.split('/').filter(Boolean);

  if (parts.length === 0) {
    return null;
  }

  return (
    <nav
      aria-label="Breadcrumb"
      className={cn('flex flex-wrap items-center gap-1 text-xs font-medium text-zinc-500', className)}
    >
      <Link href="/proposals/quick" className="transition-colors hover:text-zinc-200">
        Home
      </Link>

      {parts.map((part, index) => {
        const href = `/${parts.slice(0, index + 1).join('/')}`;
        const label = labelFor(part);
        const isLast = index === parts.length - 1;

        return (
          <span key={`${href}-${part}`} className="inline-flex items-center gap-1">
            <ChevronRight className="h-3.5 w-3.5 text-zinc-700" />
            {isLast ? (
              <span className="max-w-[240px] truncate text-zinc-300">{label}</span>
            ) : (
              <Link href={href} className="max-w-[240px] truncate transition-colors hover:text-zinc-200">
                {label}
              </Link>
            )}
          </span>
        );
      })}
    </nav>
  );
}
