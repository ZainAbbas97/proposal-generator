'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { fetchJson } from '@/lib/api-client';
import type { ProposalSummary } from '@/lib/types';
import { useProposalSettings } from '@/lib/use-proposal-settings';
import { formatDateTime, toErrorMessage } from '@/lib/utils';

type RecentResponse = {
  items: ProposalSummary[];
  limit: number;
};

type CompletionResponse = {
  ok: boolean;
  version: number;
  updatedAt: string | null;
};

const COMPLETION_CHECK_INTERVAL_MS = 10_000;

export default function RecentProposalsPage() {
  const settings = useProposalSettings();
  const [items, setItems] = useState<ProposalSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadInFlightRef = useRef(false);
  const completionCheckInFlightRef = useRef(false);
  const completionVersionRef = useRef<number | null>(null);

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
      const response = await fetchJson<RecentResponse>('/api/proposals/recent?limit=20', settings);
      setItems(response.items.slice(0, 20));
    } catch (err) {
      setError(toErrorMessage(err));
    } finally {
      loadInFlightRef.current = false;
      if (showLoading) {
        setLoading(false);
      }
    }
  }, [settings]);

  const checkCompletionVersion = useCallback(async (): Promise<void> => {
    if (completionCheckInFlightRef.current) {
      return;
    }

    completionCheckInFlightRef.current = true;

    try {
      const response = await fetch('/api/proposals/completed', {
        method: 'GET',
        cache: 'no-store'
      });

      if (!response.ok) {
        return;
      }

      const payload = (await response.json()) as Partial<CompletionResponse>;
      const nextVersion =
        typeof payload.version === 'number' && Number.isFinite(payload.version)
          ? payload.version
          : 0;

      if (completionVersionRef.current === null) {
        completionVersionRef.current = nextVersion;
        return;
      }

      if (nextVersion > completionVersionRef.current) {
        completionVersionRef.current = nextVersion;
        await load({ showLoading: false });
      }
    } catch {
      // Ignore transient signal errors and retry on next interval/focus.
    } finally {
      completionCheckInFlightRef.current = false;
    }
  }, [load]);

  useEffect(() => {
    void load();
    void checkCompletionVersion();

    const interval = window.setInterval(() => {
      void checkCompletionVersion();
    }, COMPLETION_CHECK_INTERVAL_MS);

    const onFocus = (): void => {
      void checkCompletionVersion();
    };

    const onVisibility = (): void => {
      if (document.visibilityState === 'visible') {
        void checkCompletionVersion();
      }
    };

    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [checkCompletionVersion, load]);

  return (
    <div className="stack">
      <Card>
        <CardHeader>
          <CardTitle>Recent Proposals</CardTitle>
          <p className="card-subtitle">Shows only the latest 20 current proposals. Older versions live in Notion.</p>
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
                    <th className="px-4 py-3 font-medium">PDF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {items.map((item) => {
                    const toolLabel = item.toolStack.length ? item.toolStack.join(', ') : 'N/A';
                    const pdfHref =
                      item.pdfUrl?.trim() ||
                      `/api/proposals/${item.proposalId}/versions/${item.version}/pdf`;
                    const pdfLabel = item.pdfLabel?.trim() || 'Open PDF';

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
                            {item.client} • {formatDateTime(item.createdDate)}
                          </p>
                        </td>
                        <td className="px-4 py-3 align-top text-zinc-300">{toolLabel}</td>
                        <td className="px-4 py-3 align-top">
                          <a href={pdfHref} target="_blank" rel="noreferrer">
                            <Button variant="outline">{pdfLabel}</Button>
                          </a>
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
  );
}
