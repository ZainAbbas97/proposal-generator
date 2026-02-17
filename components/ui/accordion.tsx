'use client';

import { useState } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';

import { cn } from '@/lib/utils';

type AccordionItemData = {
  value: string;
  title: string;
  content: ReactNode;
};

type AccordionProps = HTMLAttributes<HTMLDivElement> & {
  items: AccordionItemData[];
};

export function Accordion({ className, items, ...props }: AccordionProps): JSX.Element {
  const [open, setOpen] = useState<string | null>(items[0]?.value ?? null);

  return (
    <div className={cn('ui-accordion', className)} {...props}>
      {items.map((item) => {
        const expanded = open === item.value;

        return (
          <section key={item.value} className="ui-accordion__item">
            <button
              type="button"
              className="ui-accordion__trigger"
              onClick={() => setOpen(expanded ? null : item.value)}
              aria-expanded={expanded}
            >
              <span>{item.title}</span>
              <span>{expanded ? '−' : '+'}</span>
            </button>
            {expanded && <div className="ui-accordion__content">{item.content}</div>}
          </section>
        );
      })}
    </div>
  );
}
