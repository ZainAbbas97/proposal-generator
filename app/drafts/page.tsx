'use client';

import Link from 'next/link';

import { SimplePageShell } from '@/components/proposal/simple-page-shell';
import { Button } from '@/components/ui/button';

export default function DraftsPage() {
  return (
    <SimplePageShell title="Drafts" description="Draft proposal workspace.">
      <section className="max-w-3xl rounded-xl border border-white/10 bg-[#0A0A0A] p-5">
        <p className="text-sm text-zinc-300">
          Draft listing is not separated yet. Use Recent Proposals for now.
        </p>
        <div className="mt-4">
          <Link href="/proposals/recent">
            <Button variant="outline">Open Recent Proposals</Button>
          </Link>
        </div>
      </section>
    </SimplePageShell>
  );
}
