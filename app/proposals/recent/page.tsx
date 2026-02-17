'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';

import { Badge } from '@/components/ui/badge';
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

export default function RecentProposalsPage(): JSX.Element {
  const settings = useProposalSettings();
  const [items, setItems] = useState<ProposalSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetchJson<RecentResponse>('/api/proposals/recent?limit=20', settings);
      setItems(response.items.slice(0, 20));
    } catch (err) {
      setError(toErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [settings]);

  useEffect(() => {
    void load();
  }, [load]);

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
            <div className="proposal-list">
              {items.map((item) => (
                <article key={`${item.proposalId}-${item.version}`} className="proposal-row">
                  <div>
                    <h4>{item.title}</h4>
                    <p className="muted">
                      {item.client} • {formatDateTime(item.createdDate)}
                    </p>
                    <div className="chips-inline">
                      <Badge>{item.status}</Badge>
                      {item.toolStack.map((tool) => (
                        <Badge key={`${item.proposalId}-${tool}`} variant="muted">
                          {tool}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div className="actions-row compact">
                    <Link href={`/proposals/${item.proposalId}/versions/${item.version}`}>
                      <Button>View</Button>
                    </Link>
                    <a href={item.notionUrl} target="_blank" rel="noreferrer">
                      <Button variant="outline">Open in Notion</Button>
                    </a>
                  </div>
                </article>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
