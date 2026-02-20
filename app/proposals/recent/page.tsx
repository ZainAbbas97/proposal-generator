'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';

import { SimplePageShell } from '@/components/proposal/simple-page-shell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { ProposalSummary } from '@/lib/types';
import { formatDateTime, toErrorMessage } from '@/lib/utils';

type RecentResponse = {
  items: ProposalSummary[];
  limit: number;
};

const RECENT_REFRESH_INTERVAL_MS = 60 * 60 * 1000;

function keyForTool(tool: string): string {
  return tool.toLowerCase().trim().replace(/\s+/g, '-');
}

function PdfIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      className="h-5 w-5"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375H14.25V6.375A2.625 2.625 0 0 0 11.625 3.75h-4.5A2.625 2.625 0 0 0 4.5 6.375v11.25a2.625 2.625 0 0 0 2.625 2.625h9.75A2.625 2.625 0 0 0 19.5 17.625V14.25Z"
      />
      <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 11.25h7.5M8.25 14.25h4.5" />
    </svg>
  );
}

function NotionLogo() {
  return (
    <span className="inline-flex h-4 w-4 items-center justify-center rounded-sm border border-zinc-900 bg-white text-[10px] font-bold leading-none text-black">
      N
    </span>
  );
}

export default function RecentProposalsPage() {
  const [items, setItems] = useState<ProposalSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastLoadedAt, setLastLoadedAt] = useState<string | null>(null);
  const loadInFlightRef = useRef(false);

  const load = useCallback(async (options?: { showLoading?: boolean }): Promise<void> => {
    const showLoading = options?.showLoading ?? true;
    if (loadInFlightRef.current) {
      return;
    }

    loadInFlightRef.current = true;
    if (showLoading) {
      setLoading(true);
    }
    setError(null);

    try {
      const response = await fetch('/api/proposals/recent?limit=20', {
        method: 'GET',
        cache: 'no-store'
      });

      const contentType = response.headers.get('content-type') || '';
      const payload = contentType.includes('application/json')
        ? ((await response.json()) as Partial<RecentResponse> & { error?: { message?: string } })
        : null;

      if (!response.ok) {
        const message = payload?.error?.message || `Request failed (${response.status})`;
        throw new Error(message);
      }

      const nextItems = Array.isArray(payload?.items) ? payload.items : [];
      setItems(nextItems.slice(0, 20));
      setLastLoadedAt(new Date().toISOString());
    } catch (err) {
      setError(toErrorMessage(err));
    } finally {
      loadInFlightRef.current = false;
      if (showLoading) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void load();

    const interval = window.setInterval(() => {
      void load({ showLoading: false });
    }, RECENT_REFRESH_INTERVAL_MS);

    const onFocus = (): void => {
      void load({ showLoading: false });
    };

    const onVisibility = (): void => {
      if (document.visibilityState === 'visible') {
        void load({ showLoading: false });
      }
    };

    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [load]);

  return (
    <SimplePageShell
      title="Recent Proposals"
      description="Shows only the latest 20 current proposals. Older versions live in Notion."
    >
      <div className="stack">
        <Card>
          <CardHeader>
            <CardTitle>Recent Proposals</CardTitle>
            <p className="card-subtitle">Synced from Notion.</p>
            <div className="mt-3 flex items-center justify-between gap-3">
              <p className="text-xs text-zinc-500">
                Loaded {items.length} proposal{items.length === 1 ? '' : 's'}
                {lastLoadedAt ? ` • ${formatDateTime(lastLoadedAt)}` : ''}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => void load({ showLoading: false })}
                  aria-label="Refresh from Notion"
                  title="Refresh from Notion"
                >
                  <RefreshCw className="h-4 w-4" />
                </Button>
                <Button asChild variant="outline" size="sm">
                  <a href="https://www.notion.so" target="_blank" rel="noreferrer">
                    <NotionLogo />
                    <span>Go to Notion</span>
                  </a>
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loading && <p className="notice">Loading recent proposals...</p>}

            {!loading && error && (
              <div className="notice error">
                <p>{error}</p>
                <Button variant="outline" onClick={() => void load()}>
                  Retry
                </Button>
              </div>
            )}

            {!loading && !error && items.length === 0 && (
              <p className="notice">No proposals found yet. Generate one from Quick or Advanced.</p>
            )}

            {!loading && !error && items.length > 0 && (
              <div className="overflow-x-auto rounded-lg border border-white/10">
                <table className="min-w-full divide-y divide-white/10 text-left text-sm">
                  <thead className="bg-zinc-950/60 text-xs uppercase tracking-wide text-zinc-400">
                    <tr>
                      <th className="px-4 py-3 font-medium">Name</th>
                      <th className="px-4 py-3 font-medium">Tool</th>
                      <th className="px-4 py-3 font-medium">Project</th>
                      <th className="w-20 px-4 py-3 font-medium">PDF</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {items.map((item) => {
                      const tools = item.toolStack.length ? item.toolStack : ['N/A'];
                      const projectLabel = item.project || item.pdfLabel || item.proposalType || 'N/A';

                      return (
                        <tr key={`${item.proposalId}-${item.version}`} className="bg-[#0A0A0A]">
                          <td className="px-4 py-3 align-top">
                            <Link
                              href={`/proposals/${item.proposalId}/versions/${item.version}`}
                              className="font-medium text-zinc-100 hover:text-white"
                            >
                              {item.title}
                            </Link>
                            <p className="mt-1 text-xs text-zinc-500">
                              {formatDateTime(item.createdDate)}
                            </p>
                          </td>
                          <td className="px-4 py-3 align-top">
                            <div className="flex flex-wrap gap-2">
                              {tools.map((tool) => (
                                <Badge
                                  key={`${item.proposalId}-${item.version}-${tool}`}
                                  variant="outline"
                                  className="tool-chip border-white/20 bg-zinc-900/80 px-2.5 py-1 text-zinc-200"
                                  data-tool={keyForTool(tool)}
                                >
                                  {tool}
                                </Badge>
                              ))}
                            </div>
                          </td>
                          <td className="max-w-sm px-4 py-3 align-top text-zinc-200">{projectLabel}</td>
                          <td className="px-4 py-3 align-top text-zinc-200">
                            {item.pdfUrl ? (
                              <a
                                href={item.pdfUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/15 text-zinc-300 transition-colors hover:border-white/30 hover:bg-white/5 hover:text-white"
                                aria-label="Open PDF"
                                title="Open PDF"
                              >
                                <PdfIcon />
                              </a>
                            ) : (
                              <span className="inline-flex h-9 w-9 items-center justify-center text-zinc-600">-</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </SimplePageShell>
  );
}
