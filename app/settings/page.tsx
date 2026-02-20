'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { SimplePageShell } from '@/components/proposal/simple-page-shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DEFAULT_SETTINGS } from '@/lib/constants';
import { loadSettingsFromStorage, saveSettingsToStorage } from '@/lib/settings';
import type { ProposalSettings } from '@/lib/types';
import { isValidAbsoluteUrl, toErrorMessage } from '@/lib/utils';

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [n8nGenerateWebhookUrl, setN8nGenerateWebhookUrl] = useState(DEFAULT_SETTINGS.n8nGenerateWebhookUrl);

  useEffect(() => {
    const load = async (): Promise<void> => {
      try {
        const local = loadSettingsFromStorage();
        const response = await fetch('/api/settings', { cache: 'no-store' });
        const server = (await response.json()) as Partial<ProposalSettings>;

        if (!response.ok) {
          throw new Error('Failed to load settings.');
        }

        setN8nGenerateWebhookUrl(
          local.n8nGenerateWebhookUrl || server.n8nGenerateWebhookUrl || DEFAULT_SETTINGS.n8nGenerateWebhookUrl
        );
      } catch (error) {
        toast.error(toErrorMessage(error));
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, []);

  const onSave = async (): Promise<void> => {
    if (!isValidAbsoluteUrl(n8nGenerateWebhookUrl)) {
      toast.error('Enter a valid absolute URL.');
      return;
    }

    setSaving(true);

    try {
      const existing = loadSettingsFromStorage();
      const next: ProposalSettings = {
        ...DEFAULT_SETTINGS,
        ...existing,
        n8nGenerateWebhookUrl
      };

      const response = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(next)
      });
      const json = (await response.json()) as { saved?: boolean; error?: { message?: string } };

      if (!response.ok || !json.saved) {
        throw new Error(json.error?.message || 'Failed to save webhook URL.');
      }

      saveSettingsToStorage(next);
      toast.success('Generate webhook URL saved.');
    } catch (error) {
      toast.error(toErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SimplePageShell title="Settings" description="Set the webhook URL used by Generate Proposal.">
      <section className="max-w-3xl rounded-xl border border-white/10 bg-[#0A0A0A] p-5">
        <label htmlFor="n8nGenerateWebhookUrl" className="block space-y-2">
          <span className="text-xs font-medium text-zinc-400">n8n Generate Webhook URL</span>
          <Input
            id="n8nGenerateWebhookUrl"
            value={n8nGenerateWebhookUrl}
            onChange={(event) => setN8nGenerateWebhookUrl(event.target.value)}
            placeholder={DEFAULT_SETTINGS.n8nGenerateWebhookUrl}
            className="border-white/10 bg-black"
            disabled={loading}
          />
        </label>

        <div className="mt-5">
          <Button type="button" onClick={() => void onSave()} disabled={loading || saving}>
            {saving ? 'Saving...' : 'Save'}
          </Button>
        </div>
      </section>
    </SimplePageShell>
  );
}
