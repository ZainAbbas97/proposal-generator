'use client';

import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { DETAIL_LEVEL_OPTIONS, PROPOSAL_TYPE_OPTIONS, TOOL_STACK_OPTIONS } from '@/lib/constants';
import { loadSettingsFromStorage, saveSettingsToStorage } from '@/lib/settings';
import type { ConnectionCheckResult, ProposalSettings } from '@/lib/types';
import { isValidAbsoluteUrl, toErrorMessage } from '@/lib/utils';

export default function SettingsPage(): JSX.Element {
  const [settings, setSettings] = useState<ProposalSettings>(loadSettingsFromStorage());
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checks, setChecks] = useState<ConnectionCheckResult[]>([]);

  useEffect(() => {
    const load = async (): Promise<void> => {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch('/api/settings', { cache: 'no-store' });
        const json = (await response.json()) as Partial<ProposalSettings>;

        if (!response.ok) {
          throw new Error('Failed to load server defaults.');
        }

        setSettings((current) => ({ ...json, ...current } as ProposalSettings));
      } catch (err) {
        setError(toErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, []);

  const toggleDefaultTool = (tool: string): void => {
    setSettings((prev) => {
      if (prev.defaultToolStack.includes(tool)) {
        return { ...prev, defaultToolStack: prev.defaultToolStack.filter((entry) => entry !== tool) };
      }

      return { ...prev, defaultToolStack: [...prev.defaultToolStack, tool] };
    });
  };

  const validate = (): string[] => {
    const errors: string[] = [];

    if (!isValidAbsoluteUrl(settings.n8nGenerateWebhookUrl)) {
      errors.push('Generate webhook URL must be a valid absolute URL.');
    }

    if (settings.n8nRenderPdfWebhookUrl && !isValidAbsoluteUrl(settings.n8nRenderPdfWebhookUrl)) {
      errors.push('Render PDF webhook URL must be valid when provided.');
    }

    if (settings.n8nRegenerateWebhookUrl && !isValidAbsoluteUrl(settings.n8nRegenerateWebhookUrl)) {
      errors.push('Regenerate webhook URL must be valid when provided.');
    }

    if (settings.sharedSecret && settings.sharedSecret.length < 8) {
      errors.push('Shared secret must be at least 8 characters if provided.');
    }

    return errors;
  };

  const onSave = async (): Promise<void> => {
    setError(null);
    setMessage(null);

    const validationErrors = validate();
    if (validationErrors.length > 0) {
      setError(validationErrors.join(' '));
      return;
    }

    setSaving(true);

    try {
      const response = await fetch('/api/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(settings)
      });

      const json = (await response.json()) as { saved?: boolean; error?: { message?: string } };
      if (!response.ok || !json.saved) {
        throw new Error(json.error?.message || 'Failed to save settings.');
      }

      saveSettingsToStorage(settings);
      setMessage('Settings saved. Non-sensitive values persisted locally.');
    } catch (err) {
      setError(toErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const onTestConnection = async (): Promise<void> => {
    setError(null);
    setMessage(null);
    setChecks([]);

    const validationErrors = validate();
    if (validationErrors.length > 0) {
      setError(validationErrors.join(' '));
      return;
    }

    setTesting(true);

    try {
      const response = await fetch('/api/settings/test-connection', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(settings)
      });

      const json = (await response.json()) as {
        ok?: boolean;
        checks?: ConnectionCheckResult[];
        error?: { message?: string };
      };

      if (!response.ok) {
        throw new Error(json.error?.message || 'Connection test failed.');
      }

      setChecks(json.checks || []);
      setMessage(json.ok ? 'All reachable endpoints passed.' : 'One or more endpoint checks failed.');
    } catch (err) {
      setError(toErrorMessage(err));
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="stack">
      <Card>
        <CardHeader>
          <CardTitle>Settings</CardTitle>
          <p className="card-subtitle">Configure local defaults and n8n webhook integrations.</p>
        </CardHeader>
        <CardContent className="form-grid">
          {loading && <p className="notice">Loading server defaults...</p>}

          <label className="field">
            <span>n8n Generate Workflow Webhook URL</span>
            <Input
              value={settings.n8nGenerateWebhookUrl}
              onChange={(event) => setSettings((prev) => ({ ...prev, n8nGenerateWebhookUrl: event.target.value }))}
            />
          </label>

          <label className="field">
            <span>n8n Render PDF Webhook URL</span>
            <Input
              value={settings.n8nRenderPdfWebhookUrl}
              onChange={(event) => setSettings((prev) => ({ ...prev, n8nRenderPdfWebhookUrl: event.target.value }))}
            />
          </label>

          <label className="field">
            <span>n8n Regenerate Section Webhook URL</span>
            <Input
              value={settings.n8nRegenerateWebhookUrl}
              onChange={(event) =>
                setSettings((prev) => ({ ...prev, n8nRegenerateWebhookUrl: event.target.value }))
              }
            />
          </label>

          <label className="field">
            <span>Notion Database ID (optional)</span>
            <Input
              value={settings.notionDatabaseId}
              onChange={(event) => setSettings((prev) => ({ ...prev, notionDatabaseId: event.target.value }))}
            />
          </label>

          <label className="field">
            <span>Shared Secret / API Key (session only)</span>
            <Input
              type="password"
              value={settings.sharedSecret}
              onChange={(event) => setSettings((prev) => ({ ...prev, sharedSecret: event.target.value }))}
            />
          </label>

          <fieldset className="field">
            <span>Default Tool Stack</span>
            <div className="chip-grid">
              {TOOL_STACK_OPTIONS.map((tool) => {
                const selected = settings.defaultToolStack.includes(tool);
                return (
                  <label key={tool} className={selected ? 'chip is-checked' : 'chip'}>
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => toggleDefaultTool(tool)}
                    />
                    {tool}
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="inline-grid">
            <label className="field">
              <span>Default Proposal Type</span>
              <Select
                value={settings.defaultProposalType}
                onChange={(event) => setSettings((prev) => ({ ...prev, defaultProposalType: event.target.value }))}
              >
                {PROPOSAL_TYPE_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </Select>
            </label>

            <label className="field">
              <span>Default Detail Level</span>
              <Select
                value={settings.defaultDetailLevel}
                onChange={(event) =>
                  setSettings((prev) => ({
                    ...prev,
                    defaultDetailLevel: event.target.value as ProposalSettings['defaultDetailLevel']
                  }))
                }
              >
                {DETAIL_LEVEL_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </Select>
            </label>
          </div>

          <div className="actions-row">
            <Button onClick={() => void onSave()} disabled={saving}>
              {saving ? 'Saving...' : 'Save'}
            </Button>
            <Button variant="outline" onClick={() => void onTestConnection()} disabled={testing}>
              {testing ? 'Testing...' : 'Test Connection'}
            </Button>
          </div>

          {message && <p className="notice">{message}</p>}
          {error && <p className="notice error">{error}</p>}

          {checks.length > 0 && (
            <div className="checks-list">
              {checks.map((check) => (
                <article key={check.name} className="check-row">
                  <p>{check.name}</p>
                  <p>{check.ok ? `OK (${check.status ?? 'n/a'})` : `Fail (${check.status ?? 'n/a'})`}</p>
                  {check.message && <p className="muted">{check.message}</p>}
                </article>
              ))}
            </div>
          )}

          <Textarea
            rows={3}
            value="Secrets are never written to localStorage. Shared secret is held in session memory only."
            readOnly
          />
        </CardContent>
      </Card>
    </div>
  );
}
