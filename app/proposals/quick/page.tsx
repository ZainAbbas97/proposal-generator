'use client';

import Link from 'next/link';
import { Menu } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

import { ProposalNavLinks, ProposalSidebar } from '@/components/proposal/app-nav';
import { FileDropzone, type AttachmentItem } from '@/components/proposal/file-dropzone';
import { PageBreadcrumbs } from '@/components/proposal/page-breadcrumbs';
import { ToolMultiSelect } from '@/components/proposal/tool-multi-select';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import type { ProposalSummary } from '@/lib/types';

type SaveState = 'saved' | 'saving';

type StoredSettings = {
  n8nGenerateWebhookUrl?: string;
  n8nRenderPdfWebhookUrl?: string;
  n8nRegenerateWebhookUrl?: string;
};

type RecentProposalsResponse = {
  items: ProposalSummary[];
  limit: number;
};

type RecentClientSuggestion = {
  proposalId: string;
  version: string;
  title: string;
  client: string;
};

function wordCount(value: string): number {
  return value.trim() ? value.trim().split(/\s+/).length : 0;
}

function readSettingsHeaders(): Record<string, string> {
  if (typeof window === 'undefined') {
    return {};
  }

  const headers: Record<string, string> = {};

  try {
    const raw = window.localStorage.getItem('proposalGenerator.settings');
    const parsed = raw ? (JSON.parse(raw) as StoredSettings) : undefined;

    if (parsed?.n8nGenerateWebhookUrl) headers['x-n8n-generate-url'] = parsed.n8nGenerateWebhookUrl;
    if (parsed?.n8nRegenerateWebhookUrl) headers['x-n8n-regenerate-url'] = parsed.n8nRegenerateWebhookUrl;
    if (parsed?.n8nRenderPdfWebhookUrl) headers['x-n8n-render-pdf-url'] = parsed.n8nRenderPdfWebhookUrl;

    const secret = window.sessionStorage.getItem('proposalGenerator.sessionSecret');
    if (secret) headers['x-proposal-shared-secret'] = secret;
  } catch {
    // no-op
  }

  return headers;
}

function createAttachment(files: File[]): AttachmentItem[] {
  return files.map((file) => ({
    id: `${file.name}-${file.size}-${crypto.randomUUID()}`,
    file,
    progress: 0,
    status: 'queued'
  }));
}

export default function QuickProposalPage() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [client, setClient] = useState('');
  const [transcriptNotes, setTranscriptNotes] = useState('');
  const [extraContext, setExtraContext] = useState('');
  const [toolStack, setToolStack] = useState<string[]>([]);
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [saveState, setSaveState] = useState<SaveState>('saved');
  const [isGenerating, setIsGenerating] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string>('');
  const [recentClientSuggestions, setRecentClientSuggestions] = useState<RecentClientSuggestion[]>([]);
  const uploadActionRef = useRef<HTMLInputElement>(null);

  const words = useMemo(() => wordCount(transcriptNotes), [transcriptNotes]);

  const draftSnapshot = useMemo(
    () => ({
      client,
      transcriptNotes,
      extraContext,
      toolStack,
      attachments: attachments.map((item) => ({ name: item.file.name, size: item.file.size }))
    }),
    [attachments, client, extraContext, toolStack, transcriptNotes]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      setSaveState('saved');
      setLastSavedAt(new Date().toLocaleTimeString());
    }, 500);

    setSaveState('saving');
    return () => clearTimeout(timer);
  }, [draftSnapshot]);

  useEffect(() => {
    let active = true;

    const loadRecentClients = async (): Promise<void> => {
      try {
        const response = await fetch('/api/proposals/recent?limit=20', {
          method: 'GET',
          cache: 'no-store'
        });

        if (!response.ok) {
          return;
        }

        const payload = (await response.json()) as Partial<RecentProposalsResponse>;
        const rawItems = Array.isArray(payload.items) ? payload.items : [];
        const suggestions = rawItems
          .filter((item) => typeof item?.proposalId === 'string' && typeof item?.version === 'string')
          .map((item) => ({
            proposalId: String(item.proposalId),
            version: String(item.version),
            title: String(item.title || '').trim(),
            client: String(item.client || '').trim()
          }))
          .slice(0, 10);

        if (active) {
          setRecentClientSuggestions(suggestions);
        }
      } catch {
        // ignore transient suggestion fetch failures
      }
    };

    void loadRecentClients();
    return () => {
      active = false;
    };
  }, []);

  const onAddFiles = (files: File[]): void => {
    const maxFiles = 5;
    const maxEach = 10 * 1024 * 1024;
    const maxTotal = 30 * 1024 * 1024;
    const allowedTypes = new Set([
      'image/png',
      'text/plain',
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ]);

    if (attachments.length + files.length > maxFiles) {
      toast.error('Maximum 5 files allowed.');
      return;
    }

    if (files.some((file) => file.size > maxEach)) {
      toast.error('One or more files exceed 10MB.');
      return;
    }

    if (files.some((file) => !allowedTypes.has(file.type))) {
      toast.error('Unsupported file type. Use PNG, TXT, DOCX, XLSX, or PDF.');
      return;
    }

    const total = attachments.reduce((sum, item) => sum + item.file.size, 0) + files.reduce((sum, file) => sum + file.size, 0);
    if (total > maxTotal) {
      toast.error('Total attachments exceed 30MB.');
      return;
    }

    setAttachments((prev) => [...prev, ...createAttachment(files)]);
  };

  const onRemoveFile = (id: string): void => {
    setAttachments((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSaveDraft = (): void => {
    if (typeof window === 'undefined') return;

    window.localStorage.setItem('proposalGenerator.quickDraft.v2', JSON.stringify(draftSnapshot));
    setSaveState('saved');
    setLastSavedAt(new Date().toLocaleTimeString());
    toast.success('Draft saved');
  };

  const handlePasteTranscript = async (): Promise<void> => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text) {
        toast.message('Clipboard is empty');
        return;
      }
      setTranscriptNotes((prev) => (prev ? `${prev}\n${text}` : text));
      toast.success('Transcript pasted');
    } catch {
      toast.error('Clipboard permission denied');
    }
  };

  const handleGenerate = async (): Promise<void> => {
    if (transcriptNotes.trim().length < 20) {
      toast.error('Transcript / Notes must be at least 20 characters.');
      return;
    }

    setIsGenerating(true);
    setAttachments((prev) => prev.map((item) => ({ ...item, status: 'uploading', progress: 18 })));

    const progressTimer = window.setInterval(() => {
      setAttachments((prev) =>
        prev.map((item) => ({
          ...item,
          progress: item.status === 'uploading' ? Math.min(item.progress + 12, 84) : item.progress
        }))
      );
    }, 240);

    try {
      const formData = new FormData();
      formData.append('mode', 'quick');
      formData.append('client', client);
      formData.append('transcriptNotes', transcriptNotes);
      formData.append('extraContext', extraContext);
      formData.append('toolStack', JSON.stringify(toolStack));

      attachments.forEach((attachment, index) => {
        formData.append(`files${index}`, attachment.file, attachment.file.name);
      });

      const response = await fetch('/api/proposals/generate', {
        method: 'POST',
        headers: readSettingsHeaders(),
        body: formData
      });

      const rawBody = await response.text();
      let payload = {} as {
        proposalId?: string;
        version?: string;
        notionUrl?: string;
        error?: { message?: string };
      };

      if (rawBody) {
        try {
          payload = JSON.parse(rawBody) as typeof payload;
        } catch {
          throw new Error('Generate endpoint returned a non-JSON response. Check n8n webhook response output.');
        }
      }

      if (!response.ok) {
        throw new Error(payload.error?.message || 'Failed to generate proposal.');
      }

      setAttachments((prev) => prev.map((item) => ({ ...item, status: 'uploaded', progress: 100 })));
      toast.success(`Generated ${payload.proposalId || 'proposal'} ${payload.version || ''}`.trim());

      if (payload.notionUrl) {
        window.open(payload.notionUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to generate proposal.';
      setAttachments((prev) =>
        prev.map((item) => ({
          ...item,
          status: 'error',
          progress: 0,
          error: message
        }))
      );
      toast.error(message);
    } finally {
      window.clearInterval(progressTimer);
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-[#EDEDED]">
      <div className="flex min-h-screen">
        <ProposalSidebar pathname={pathname} />

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 border-b border-white/10 bg-black/95 backdrop-blur">
            <div className="mx-auto flex w-full max-w-[1260px] items-center justify-between gap-3 px-4 py-3 lg:px-8">
              <div className="flex items-center gap-3">
                <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                  <SheetTrigger asChild>
                    <Button variant="ghost" size="icon" className="lg:hidden">
                      <Menu className="h-5 w-5" />
                    </Button>
                  </SheetTrigger>
                  <SheetContent>
                    <SheetHeader>
                      <SheetTitle>Navigation</SheetTitle>
                    </SheetHeader>
                    <ProposalNavLinks pathname={pathname} className="mt-6" onNavigate={() => setMobileOpen(false)} />
                  </SheetContent>
                </Sheet>

                <div>
                  <h1 className="text-lg font-semibold tracking-tight">Quick Proposal</h1>
                  <p className="text-xs text-zinc-500">Fast-create from transcript + optional files</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="hidden items-center gap-2 rounded-full border border-white/10 bg-zinc-950 px-3 py-1 text-xs text-zinc-400 sm:flex">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      saveState === 'saving' ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'
                    }`}
                  />
                  {saveState === 'saving' ? 'Saving...' : `Saved${lastSavedAt ? ` ${lastSavedAt}` : ''}`}
                </div>

                <Button type="button" variant="outline" onClick={handleSaveDraft}>
                  Save Draft
                </Button>
                <Button type="button" onClick={() => void handleGenerate()} disabled={isGenerating}>
                  {isGenerating ? 'Generating...' : 'Generate Proposal'}
                </Button>
              </div>
            </div>
          </header>

          <main className="mx-auto w-full max-w-[1260px] flex-1 px-4 py-6 lg:px-8">
            <PageBreadcrumbs className="mb-4" />
            <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
              <section className="order-1 rounded-xl border border-white/10 bg-[#0A0A0A] p-5 lg:col-span-4 lg:order-2">
                <div className="mb-3 flex items-center justify-between">
                  <label htmlFor="client" className="text-sm font-medium text-zinc-100">
                    Client
                  </label>
                  {client && (
                    <button type="button" onClick={() => setClient('')} className="text-xs text-zinc-500 hover:text-zinc-200">
                      Clear
                    </button>
                  )}
                </div>
                <Input
                  id="client"
                  list="proposal-name-suggestions"
                  value={client}
                  onChange={(event) => setClient(event.target.value)}
                  placeholder="Client name (optional)"
                  className="border-white/10 bg-black"
                />
                {recentClientSuggestions.length > 0 && (
                  <>
                    <datalist id="proposal-name-suggestions">
                      {Array.from(
                        new Set(
                          recentClientSuggestions
                            .map((item) => item.client || item.title)
                            .filter(Boolean)
                        )
                      ).map((name) => (
                        <option key={name} value={name} />
                      ))}
                    </datalist>
                    <p className="mt-3 text-xs text-zinc-500">Recent clients</p>
                    <ul className="mt-1">
                      {recentClientSuggestions.map((item) => {
                        const label = item.client || item.title || 'Unknown client';

                        return (
                          <li key={`${item.proposalId}-${item.version}`} className="border-b border-white/10 last:border-b">
                            <Link
                              href="/proposals/recent"
                              className="block w-full py-2 text-left text-sm text-zinc-200 transition-colors hover:bg-white/5"
                            >
                              {label}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </>
                )}
              </section>

              <section className="order-2 rounded-xl border border-white/10 bg-[#0A0A0A] p-5 lg:col-span-8 lg:order-1">
                <div className="mb-3 flex items-center justify-between">
                  <label htmlFor="transcriptNotes" className="text-sm font-medium text-zinc-100">
                    Transcript / Notes
                  </label>
                  <span className="text-xs text-zinc-500">Primary input</span>
                </div>

                <Textarea
                  id="transcriptNotes"
                  value={transcriptNotes}
                  onChange={(event) => setTranscriptNotes(event.target.value)}
                  placeholder="Paste call transcript, discovery notes, or project requirements..."
                  className="min-h-[360px] resize-y border-white/10 bg-black"
                />

                <div className="mt-3 flex items-center justify-between gap-3 text-xs text-zinc-500">
                  <div className="flex items-center gap-4">
                    <button type="button" onClick={() => void handlePasteTranscript()} className="text-zinc-400 hover:text-zinc-100">
                      Paste
                    </button>
                    <button type="button" onClick={() => uploadActionRef.current?.click()} className="text-zinc-400 hover:text-zinc-100">
                      Upload
                    </button>
                    <input
                      ref={uploadActionRef}
                      type="file"
                      multiple
                      className="hidden"
                      accept=".png,.txt,.pdf,.docx,.xlsx"
                      onChange={(event) => onAddFiles(Array.from(event.target.files || []))}
                    />
                  </div>
                  <span>{words} words</span>
                </div>
              </section>

              <section className="order-3 rounded-xl border border-white/10 bg-[#0A0A0A] p-5 lg:col-span-4 lg:order-4">
                <div className="mb-3">
                  <h2 className="text-sm font-medium text-zinc-100">Tool Stack</h2>
                  <p className="text-xs text-zinc-500">Optional multi-select</p>
                </div>
                <ToolMultiSelect value={toolStack} onChange={setToolStack} />
              </section>

              <section className="order-4 rounded-xl border border-white/10 bg-[#0A0A0A] p-5 lg:col-span-8 lg:order-3">
                <div className="mb-3">
                  <h2 className="text-sm font-medium text-zinc-100">Attachments</h2>
                  <p className="text-xs text-zinc-500">Optional support files for proposal context.</p>
                </div>
                <FileDropzone items={attachments} onAddFiles={onAddFiles} onRemoveFile={onRemoveFile} disabled={isGenerating} />
              </section>

              <section className="order-5 rounded-xl border border-white/10 bg-[#0A0A0A] px-5 lg:col-span-8 lg:order-5">
                <Accordion type="single" collapsible defaultValue="">
                  <AccordionItem value="advanced" className="border-none">
                    <AccordionTrigger className="py-4 text-zinc-200">Advanced</AccordionTrigger>
                    <AccordionContent className="pb-4">
                      <label htmlFor="extraContext" className="mb-2 block text-xs font-medium text-zinc-400">
                        Extra Context (optional)
                      </label>
                      <Textarea
                        id="extraContext"
                        value={extraContext}
                        onChange={(event) => setExtraContext(event.target.value)}
                        placeholder="Anything else the generator should consider"
                        className="min-h-[120px] border-white/10 bg-black"
                      />
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </section>
            </div>
          </main>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-black/95 p-3 backdrop-blur lg:hidden">
        <Button type="button" className="w-full" onClick={() => void handleGenerate()} disabled={isGenerating}>
          {isGenerating ? 'Generating...' : 'Generate Proposal'}
        </Button>
      </div>
    </div>
  );
}
