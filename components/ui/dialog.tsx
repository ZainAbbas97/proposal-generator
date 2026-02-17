'use client';

import type { ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type DialogProps = {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm?: () => void;
  onOpenChange: (open: boolean) => void;
  children?: ReactNode;
};

export function Dialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  onOpenChange,
  children
}: DialogProps): JSX.Element | null {
  if (!open) {
    return null;
  }

  return (
    <div className="ui-dialog__overlay" role="dialog" aria-modal="true">
      <div className="ui-dialog">
        <header className="ui-dialog__header">
          <h3>{title}</h3>
          {description && <p>{description}</p>}
        </header>
        {children && <div className="ui-dialog__body">{children}</div>}
        <footer className={cn('ui-dialog__footer', !onConfirm && 'single')}>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {cancelLabel}
          </Button>
          {onConfirm && (
            <Button
              onClick={() => {
                onConfirm();
                onOpenChange(false);
              }}
            >
              {confirmLabel}
            </Button>
          )}
        </footer>
      </div>
    </div>
  );
}
