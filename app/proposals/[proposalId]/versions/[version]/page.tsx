'use client';

import { useParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { SimplePageShell } from '@/components/proposal/simple-page-shell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { fetchJson } from '@/lib/api-client';
import { markdownToHtml } from '@/lib/markdown';
import type { ProposalStatus, ProposalVersion } from '@/lib/types';
import { useProposalSettings } from '@/lib/use-proposal-settings';
import { formatDateTime, toErrorMessage } from '@/lib/utils';

export default function ProposalViewerPage() {
  const settings = useProposalSettings();
  const params = useParams<{ proposalId: string; version: string }>();
  const [proposal, setProposal] = useState<ProposalVersion | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle');
  const [tabValue, setTabValue] = useState<'raw' | 'rendered'>('rendered');
  const pathParams = useMemo(
    () => ({
      proposalId: params.proposalId || '',
      version: params.version || ''
    }),
    [params.proposalId, params.version]
  );

  const loadVersion = useCallback(async (): Promise<void> => {
    if (!pathParams.proposalId || !pathParams.version) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetchJson<ProposalVersion>(
        `/api/proposals/${pathParams.proposalId}/versions/${pathParams.version}`,
        settings
      );
      setProposal(response);
    } catch (err) {
      if (typeof window !== 'undefined') {
        const cached = window.sessionStorage.getItem('proposalGenerator.lastVersion');
        if (cached) {
          try {
            const parsed = JSON.parse(cached) as ProposalVersion;
            if (
              parsed.proposalId === pathParams.proposalId &&
              parsed.version === pathParams.version &&
              typeof parsed.markdown === 'string'
            ) {
              setProposal({
                proposalId: parsed.proposalId,
                version: parsed.version,
                title: parsed.title || `${parsed.client || 'Client'} Proposal`,
                client: parsed.client || 'Unknown client',
                createdDate: parsed.createdDate || new Date().toISOString(),
                status: (parsed.status as ProposalStatus) || 'Draft',
                toolStack: parsed.toolStack || [],
                proposalType: parsed.proposalType || 'Implementation',
                detailLevel: parsed.detailLevel || 'standard',
                markdown: parsed.markdown,
                notionUrl: parsed.notionUrl || '#'
              });
              setLoading(false);
              return;
            }
          } catch {
            // ignore cache parse errors
          }
        }
      }

      setError(toErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [pathParams.proposalId, pathParams.version, settings]);

  useEffect(() => {
    void loadVersion();
  }, [loadVersion]);

  const renderedHtml = useMemo(() => markdownToHtml(proposal?.markdown || ''), [proposal?.markdown]);

  const onCopy = async (): Promise<void> => {
    if (!proposal?.markdown) {
      return;
    }

    try {
      await navigator.clipboard.writeText(proposal.markdown);
      setCopyState('copied');
      setTimeout(() => setCopyState('idle'), 1200);
    } catch {
      setCopyState('error');
    }
  };

  const onDownloadPdf = async (): Promise<void> => {
    if (!proposal) {
      return;
    }

    try {
      const response = await fetch(
        `/api/proposals/${proposal.proposalId}/versions/${proposal.version}/pdf`,
        {
          headers: {
            'x-n8n-generate-url': settings.n8nGenerateWebhookUrl,
            'x-n8n-regenerate-url': settings.n8nRegenerateWebhookUrl,
            'x-n8n-render-pdf-url': settings.n8nRenderPdfWebhookUrl,
            ...(settings.sharedSecret ? { 'x-proposal-shared-secret': settings.sharedSecret } : {})
          }
        }
      );

      if (!response.ok) {
        throw new Error(`PDF render failed (${response.status})`);
      }

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = `${proposal.proposalId}-${proposal.version}.pdf`;
      link.click();
      URL.revokeObjectURL(objectUrl);
    } catch (err) {
      setError(toErrorMessage(err, 'PDF render failed.'));
    }
  };

  const onStatusChange = async (nextStatus: ProposalStatus): Promise<void> => {
    if (!proposal) {
      return;
    }

    setProposal((current) => (current ? { ...current, status: nextStatus } : current));

    try {
      await fetchJson<{ updated: boolean }>(
        `/api/proposals/${proposal.proposalId}/versions/${proposal.version}/status`,
        settings,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ status: nextStatus })
        }
      );
    } catch (err) {
      setError(toErrorMessage(err));
    }
  };

  const shellTitle = proposal?.title || 'Proposal Viewer';
  const shellDescription = `${pathParams.proposalId || 'Proposal'} • ${pathParams.version || 'Version'}`;

  if (loading) {
    return (
      <SimplePageShell title={shellTitle} description={shellDescription}>
        <Card>
          <CardHeader>
            <CardTitle>Proposal Viewer</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="notice">Loading version...</p>
          </CardContent>
        </Card>
      </SimplePageShell>
    );
  }

  if (error || !proposal) {
    return (
      <SimplePageShell title={shellTitle} description={shellDescription}>
        <Card>
          <CardHeader>
            <CardTitle>Proposal Viewer</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="notice error">{error || 'Proposal not found.'}</p>
            <Button variant="outline" onClick={() => void loadVersion()}>
              Retry
            </Button>
          </CardContent>
        </Card>
      </SimplePageShell>
    );
  }

  return (
    <SimplePageShell title={proposal.title} description={`${proposal.client} • ${proposal.version}`}>
      <div className="stack">
        <Card>
          <CardHeader>
            <CardTitle>{proposal.title}</CardTitle>
            <p className="card-subtitle">
              {proposal.client} • {formatDateTime(proposal.createdDate)}
            </p>
          </CardHeader>
          <CardContent>
            <div className="metadata-grid">
              <Badge>{proposal.version}</Badge>
              <Badge variant="muted">{proposal.proposalType}</Badge>
              <Badge variant="muted">{proposal.detailLevel}</Badge>
              <label className="field compact">
                <span>Status</span>
                <Select
                  value={proposal.status}
                  onChange={(event) => void onStatusChange(event.target.value as ProposalStatus)}
                >
                  <option value="Draft">Draft</option>
                  <option value="Final">Final</option>
                  <option value="Sent">Sent</option>
                </Select>
              </label>
            </div>

            <div className="chips-inline">
              {proposal.toolStack.map((tool) => (
                <Badge key={tool} variant="muted">
                  {tool}
                </Badge>
              ))}
            </div>

            <div className="actions-row">
              <Button onClick={() => void onDownloadPdf()}>Download PDF</Button>
              <a href={proposal.notionUrl} target="_blank" rel="noreferrer">
                <Button variant="outline">Open in Notion</Button>
              </a>
              <Button variant="outline" onClick={() => void onCopy()}>
                {copyState === 'copied' ? 'Copied' : 'Copy Markdown'}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Tabs value={tabValue} onValueChange={(value) => setTabValue(value as 'raw' | 'rendered')} defaultValue="rendered">
              <TabsList>
                <TabsTrigger value="rendered">Rendered Preview</TabsTrigger>
                <TabsTrigger value="raw">Raw Markdown</TabsTrigger>
              </TabsList>
              <TabsContent value="rendered">
                <div className="markdown-preview" dangerouslySetInnerHTML={{ __html: renderedHtml }} />
              </TabsContent>
              <TabsContent value="raw">
                <pre className="markdown-raw">{proposal.markdown}</pre>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </SimplePageShell>
  );
}
