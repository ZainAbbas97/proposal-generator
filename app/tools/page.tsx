'use client';

import { SimplePageShell } from '@/components/proposal/simple-page-shell';

export default function ToolsPage() {
  return (
    <SimplePageShell title="Tools" description="Tool stack management.">
      <section className="max-w-3xl rounded-xl border border-white/10 bg-[#0A0A0A] p-5">
        <p className="text-sm text-zinc-300">
          Tool management is not configured yet. Use Quick Proposal to select tools per request.
        </p>
      </section>
    </SimplePageShell>
  );
}
