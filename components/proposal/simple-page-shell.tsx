'use client';

import { Menu } from 'lucide-react';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

import { ProposalNavLinks, ProposalSidebar } from '@/components/proposal/app-nav';
import { PageBreadcrumbs } from '@/components/proposal/page-breadcrumbs';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';

type SimplePageShellProps = {
  title: string;
  description: string;
  children: ReactNode;
};

export function SimplePageShell({ title, description, children }: SimplePageShellProps) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-black text-[#EDEDED]">
      <div className="flex min-h-screen">
        <ProposalSidebar pathname={pathname} />

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 border-b border-white/10 bg-black/95 backdrop-blur">
            <div className="mx-auto flex w-full max-w-[1260px] items-center gap-3 px-4 py-3 lg:px-8">
              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon" className="lg:hidden">
                    <Menu className="h-5 w-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent>
                  <SheetHeader>
                    <SheetTitle>Navigation</SheetTitle>
                  </SheetHeader>
                  <ProposalNavLinks pathname={pathname} className="mt-6" />
                </SheetContent>
              </Sheet>

              <div>
                <h1 className="text-lg font-semibold tracking-tight">{title}</h1>
                <p className="text-xs text-zinc-500">{description}</p>
              </div>
            </div>
          </header>

          <main className="mx-auto w-full max-w-[1260px] flex-1 px-4 py-6 lg:px-8">
            <PageBreadcrumbs className="mb-4" />
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
