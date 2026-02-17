'use client';

import type { ReactNode } from 'react';

import { Button } from '@/components/ui/button';

type SheetProps = {
  open: boolean;
  title: string;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
};

export function Sheet({ open, title, onOpenChange, children }: SheetProps): JSX.Element | null {
  if (!open) {
    return null;
  }

  return (
    <div className="ui-sheet__overlay" role="dialog" aria-modal="true">
      <aside className="ui-sheet">
        <header className="ui-sheet__header">
          <h3>{title}</h3>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </header>
        <div className="ui-sheet__content">{children}</div>
      </aside>
    </div>
  );
}
