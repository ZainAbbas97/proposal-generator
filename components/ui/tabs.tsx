'use client';

import { createContext, useContext, useMemo, useState } from 'react';
import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';

import { cn } from '@/lib/utils';

type TabsContextValue = {
  value: string;
  setValue: (next: string) => void;
};

const TabsContext = createContext<TabsContextValue | null>(null);

type TabsProps = {
  defaultValue: string;
  value?: string;
  onValueChange?: (next: string) => void;
  className?: string;
  children: ReactNode;
};

export function Tabs({ defaultValue, value: controlled, onValueChange, className, children }: TabsProps): JSX.Element {
  const [uncontrolled, setUncontrolled] = useState(defaultValue);
  const value = controlled ?? uncontrolled;

  const context = useMemo<TabsContextValue>(
    () => ({
      value,
      setValue: (next: string) => {
        if (!controlled) {
          setUncontrolled(next);
        }
        onValueChange?.(next);
      }
    }),
    [controlled, onValueChange, value]
  );

  return (
    <TabsContext.Provider value={context}>
      <div className={cn('ui-tabs', className)}>{children}</div>
    </TabsContext.Provider>
  );
}

export function TabsList({ className, ...props }: HTMLAttributes<HTMLDivElement>): JSX.Element {
  return <div className={cn('ui-tabs__list', className)} role="tablist" {...props} />;
}

type TabsTriggerProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  value: string;
};

export function TabsTrigger({ className, value, children, ...props }: TabsTriggerProps): JSX.Element {
  const context = useContext(TabsContext);

  if (!context) {
    throw new Error('TabsTrigger must be used within Tabs.');
  }

  const active = context.value === value;

  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      className={cn('ui-tabs__trigger', active && 'is-active', className)}
      onClick={() => context.setValue(value)}
      {...props}
    >
      {children}
    </button>
  );
}

type TabsContentProps = HTMLAttributes<HTMLDivElement> & {
  value: string;
};

export function TabsContent({ className, value, ...props }: TabsContentProps): JSX.Element | null {
  const context = useContext(TabsContext);

  if (!context) {
    throw new Error('TabsContent must be used within Tabs.');
  }

  if (context.value !== value) {
    return null;
  }

  return <div className={cn('ui-tabs__content', className)} {...props} />;
}
