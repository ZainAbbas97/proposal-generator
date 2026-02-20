import Link from 'next/link';

import { Button } from '@/components/ui/button';

export default function AdvancedProposalPage() {
  return (
    <div className="min-h-screen bg-black px-6 py-12 text-zinc-100">
      <div className="mx-auto max-w-3xl rounded-xl border border-white/10 bg-[#0A0A0A] p-8">
        <h1 className="text-2xl font-semibold">Advanced Proposal</h1>
        <p className="mt-3 text-sm text-zinc-400">
          The new quick-create workspace is now primary. Advanced controls can be added on top of the same layout when needed.
        </p>
        <div className="mt-6">
          <Button asChild>
            <Link href="/proposals/quick">Go to Quick Proposal</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
