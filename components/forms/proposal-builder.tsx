'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

import { Accordion } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import {
  DETAIL_LEVEL_OPTIONS,
  PERSONA_OPTIONS,
  PRICING_MODEL_OPTIONS,
  PROPOSAL_TYPE_OPTIONS,
  SECTION_KEYS,
  TEMPLATE_OPTIONS,
  TOOL_STACK_OPTIONS
} from '@/lib/constants';
import { postMultipart } from '@/lib/api-client';
import { validateFiles } from '@/lib/file-validation';
import { clearDraft, loadDraft, saveDraft } from '@/lib/settings';
import type { GenerateProposalResponse, PricingModel } from '@/lib/types';
import { useProposalSettings } from '@/lib/use-proposal-settings';
import { toErrorMessage } from '@/lib/utils';

type BuilderMode = 'quick' | 'advanced';

type DraftState = {
  client: string;
  transcriptNotes: string;
  extraContext: string;
  toolStack: string[];
  persona: string;
  proposalType: string;
  detailLevel: 'concise' | 'standard' | 'detailed';
  template: string;
  sectionToggles: Record<string, boolean>;
  packagesEnabled: boolean;
  packageTiers: number;
  pricingModel: PricingModel;
  timelineDuration: string;
  timelineNotes: string;
  assumptionsEditor: string;
  exclusionsEditor: string;
};

const QUICK_DEFAULTS: DraftState = {
  client: '',
  transcriptNotes: '',
  extraContext: '',
  toolStack: ['n8n'],
  persona: PERSONA_OPTIONS[0],
  proposalType: PROPOSAL_TYPE_OPTIONS[0],
  detailLevel: 'standard',
  template: TEMPLATE_OPTIONS[0],
  sectionToggles: {
    executiveSummary: true,
    packages: true,
    pricing: true,
    timeline: true
  },
  packagesEnabled: false,
  packageTiers: 3,
  pricingModel: 'TBD',
  timelineDuration: '',
  timelineNotes: '',
  assumptionsEditor: '',
  exclusionsEditor: ''
};

export function ProposalBuilder({ mode }: { mode: BuilderMode }): JSX.Element {
  const router = useRouter();
  const settings = useProposalSettings();
  const [draft, setDraft] = useState<DraftState>(QUICK_DEFAULTS);
  const [files, setFiles] = useState<File[]>([]);
  const [fileErrors, setFileErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const [regenProposalId, setRegenProposalId] = useState('');
  const [regenBaseVersion, setRegenBaseVersion] = useState('v1');
  const [regenSectionKey, setRegenSectionKey] = useState('pricing_and_commercials');
  const [regenInstruction, setRegenInstruction] = useState('');
  const [regenLoading, setRegenLoading] = useState(false);
  const [regenError, setRegenError] = useState<string | null>(null);

  const draftKey = mode === 'quick' ? 'quickProposal' : 'advancedProposal';

  useEffect(() => {
    const stored = loadDraft<DraftState>(draftKey, {
      ...QUICK_DEFAULTS,
      toolStack: settings.defaultToolStack.length > 0 ? settings.defaultToolStack : QUICK_DEFAULTS.toolStack,
      proposalType: settings.defaultProposalType,
      detailLevel: settings.defaultDetailLevel
    });
    setDraft(stored);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    saveDraft(draftKey, draft);
  }, [draft, draftKey]);

  const canGenerate = useMemo(() => {
    return draft.transcriptNotes.trim().length >= 20 && draft.toolStack.length > 0 && !loading;
  }, [draft.toolStack.length, draft.transcriptNotes, loading]);

  const onFilesChange = (next: FileList | null): void => {
    const values = next ? Array.from(next) : [];
    setFiles(values);
    setFileErrors(validateFiles(values));
  };

  const setDraftValue = <K extends keyof DraftState>(key: K, value: DraftState[K]): void => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const toggleToolStack = (value: string): void => {
    setDraft((prev) => {
      if (prev.toolStack.includes(value)) {
        return { ...prev, toolStack: prev.toolStack.filter((item) => item !== value) };
      }
      return { ...prev, toolStack: [...prev.toolStack, value] };
    });
  };

  const validate = (): string[] => {
    const validationErrors: string[] = [];

    if (draft.transcriptNotes.trim().length < 20 || draft.transcriptNotes.trim().length > 30000) {
      validationErrors.push('Transcript / Notes must be between 20 and 30,000 characters.');
    }

    if (draft.toolStack.length === 0) {
      validationErrors.push('Select at least one tool stack option.');
    }

    if (mode === 'advanced' && draft.packagesEnabled && (draft.packageTiers < 1 || draft.packageTiers > 5)) {
      validationErrors.push('Package tiers must be between 1 and 5.');
    }

    if (mode === 'advanced' && draft.assumptionsEditor.length > 5000) {
      validationErrors.push('Assumptions editor exceeds 5000 characters.');
    }

    if (mode === 'advanced' && draft.exclusionsEditor.length > 5000) {
      validationErrors.push('Exclusions editor exceeds 5000 characters.');
    }

    return [...validationErrors, ...validateFiles(files)];
  };

  const onGenerate = async (): Promise<void> => {
    setError(null);
    setWarnings([]);

    const validationErrors = validate();
    if (validationErrors.length > 0) {
      setError(validationErrors.join(' '));
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('mode', mode);
      formData.append('client', draft.client);
      formData.append('transcriptNotes', draft.transcriptNotes);
      formData.append('extraContext', draft.extraContext);
      formData.append('toolStack', JSON.stringify(draft.toolStack));
      formData.append('persona', draft.persona);
      formData.append('proposalType', draft.proposalType);
      formData.append('detailLevel', draft.detailLevel);
      formData.append('template', draft.template);

      if (mode === 'advanced') {
        formData.append('sectionToggles', JSON.stringify(draft.sectionToggles));
        formData.append('packagesEnabled', String(draft.packagesEnabled));
        formData.append('packageTiers', String(draft.packageTiers));
        formData.append('pricingModel', draft.pricingModel);
        formData.append(
          'timeline',
          JSON.stringify({ duration: draft.timelineDuration, notes: draft.timelineNotes })
        );
        formData.append('assumptionsEditor', draft.assumptionsEditor);
        formData.append('exclusionsEditor', draft.exclusionsEditor);
      }

      for (const file of files) {
        formData.append('files', file, file.name);
      }

      const response = await postMultipart<GenerateProposalResponse>('/api/proposals/generate', formData, settings);

      if (response.warnings && response.warnings.length > 0) {
        setWarnings(response.warnings.map((entry) => entry.message));
      }

      if (typeof window !== 'undefined') {
        window.sessionStorage.setItem('proposalGenerator.lastVersion', JSON.stringify(response));
      }

      clearDraft(draftKey);
      setFiles([]);
      router.push(`/proposals/${response.proposalId}/versions/${response.version}`);
    } catch (err) {
      setError(toErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const onRegenerateSection = async (): Promise<void> => {
    setRegenError(null);

    if (regenInstruction.trim().length < 10) {
      setRegenError('Regenerate instruction must be at least 10 characters.');
      return;
    }

    setRegenLoading(true);

    try {
      const response = await fetch('/api/proposals/regenerate-section', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-n8n-generate-url': settings.n8nGenerateWebhookUrl,
          'x-n8n-regenerate-url': settings.n8nRegenerateWebhookUrl,
          'x-n8n-render-pdf-url': settings.n8nRenderPdfWebhookUrl,
          ...(settings.sharedSecret ? { 'x-proposal-shared-secret': settings.sharedSecret } : {})
        },
        body: JSON.stringify({
          proposalId: regenProposalId,
          baseVersion: regenBaseVersion,
          sectionKey: regenSectionKey,
          instruction: regenInstruction,
          overrides: {
            pricingModel: draft.pricingModel,
            assumptionsEditor: draft.assumptionsEditor,
            exclusionsEditor: draft.exclusionsEditor
          }
        })
      });

      const json = (await response.json()) as {
        proposalId: string;
        newVersion: string;
        markdown?: string;
        error?: { message?: string };
      };
      if (!response.ok) {
        throw new Error(json.error?.message || 'Failed to regenerate section.');
      }

      if (typeof window !== 'undefined' && json.markdown) {
        window.sessionStorage.setItem(
          'proposalGenerator.lastVersion',
          JSON.stringify({
            proposalId: json.proposalId,
            version: json.newVersion,
            markdown: json.markdown,
            client: draft.client,
            title: `${draft.client || 'Client'} Proposal`
          })
        );
      }

      router.push(`/proposals/${json.proposalId}/versions/${json.newVersion}`);
    } catch (err) {
      setRegenError(toErrorMessage(err));
    } finally {
      setRegenLoading(false);
    }
  };

  return (
    <div className="stack">
      <Card>
        <CardHeader>
          <CardTitle>{mode === 'quick' ? 'Quick Proposal' : 'Advanced Proposal'}</CardTitle>
          <p className="card-subtitle">
            {mode === 'quick'
              ? 'Fast generation with required controls.'
              : 'Extended controls with section toggles, packages, pricing, and regeneration.'}
          </p>
        </CardHeader>
        <CardContent className="form-grid">
          <label className="field">
            <span>Client</span>
            <Input
              value={draft.client}
              onChange={(event) => setDraftValue('client', event.target.value)}
              placeholder="Acme Corp"
            />
          </label>

          <label className="field">
            <span>Transcript / Notes</span>
            <Textarea
              rows={8}
              value={draft.transcriptNotes}
              onChange={(event) => setDraftValue('transcriptNotes', event.target.value)}
              placeholder="Paste transcript or notes"
            />
          </label>

          <label className="field">
            <span>Extra Context (optional)</span>
            <Textarea
              rows={4}
              value={draft.extraContext}
              onChange={(event) => setDraftValue('extraContext', event.target.value)}
              placeholder="Additional context"
            />
          </label>

          <label className="field">
            <span>File Upload (PDF/DOCX/XLSX)</span>
            <Input
              type="file"
              multiple
              accept="application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              onChange={(event) => onFilesChange(event.target.files)}
            />
          </label>

          <fieldset className="field">
            <span>Tool Stack</span>
            <div className="chip-grid">
              {TOOL_STACK_OPTIONS.map((option) => {
                const checked = draft.toolStack.includes(option);
                return (
                  <label key={option} className={checked ? 'chip is-checked' : 'chip'}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleToolStack(option)}
                    />
                    {option}
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="inline-grid">
            <label className="field">
              <span>Persona</span>
              <Select
                value={draft.persona}
                onChange={(event) => setDraftValue('persona', event.target.value)}
              >
                {PERSONA_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </Select>
            </label>

            <label className="field">
              <span>Proposal Type</span>
              <Select
                value={draft.proposalType}
                onChange={(event) => setDraftValue('proposalType', event.target.value)}
              >
                {PROPOSAL_TYPE_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </Select>
            </label>

            <label className="field">
              <span>Detail Level</span>
              <Select
                value={draft.detailLevel}
                onChange={(event) =>
                  setDraftValue('detailLevel', event.target.value as DraftState['detailLevel'])
                }
              >
                {DETAIL_LEVEL_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </Select>
            </label>

            <label className="field">
              <span>Template (optional)</span>
              <Select
                value={draft.template}
                onChange={(event) => setDraftValue('template', event.target.value)}
              >
                {TEMPLATE_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </Select>
            </label>
          </div>

          {mode === 'advanced' && (
            <>
              <Separator />

              <Accordion
                items={[
                  {
                    value: 'sections',
                    title: 'Section Toggles',
                    content: (
                      <div className="chip-grid">
                        {Object.keys(draft.sectionToggles).map((key) => (
                          <label key={key} className={draft.sectionToggles[key] ? 'chip is-checked' : 'chip'}>
                            <input
                              type="checkbox"
                              checked={Boolean(draft.sectionToggles[key])}
                              onChange={(event) =>
                                setDraftValue('sectionToggles', {
                                  ...draft.sectionToggles,
                                  [key]: event.target.checked
                                })
                              }
                            />
                            {key}
                          </label>
                        ))}
                      </div>
                    )
                  },
                  {
                    value: 'commercials',
                    title: 'Packages, Pricing, and Timeline',
                    content: (
                      <div className="inline-grid">
                        <label className="field">
                          <span>Packages Enabled</span>
                          <Select
                            value={draft.packagesEnabled ? 'true' : 'false'}
                            onChange={(event) => setDraftValue('packagesEnabled', event.target.value === 'true')}
                          >
                            <option value="false">No</option>
                            <option value="true">Yes</option>
                          </Select>
                        </label>

                        <label className="field">
                          <span>Package Tiers</span>
                          <Input
                            type="number"
                            min={1}
                            max={5}
                            value={draft.packageTiers}
                            disabled={!draft.packagesEnabled}
                            onChange={(event) =>
                              setDraftValue('packageTiers', Number(event.target.value) || 1)
                            }
                          />
                        </label>

                        <label className="field">
                          <span>Pricing Model</span>
                          <Select
                            value={draft.pricingModel}
                            onChange={(event) =>
                              setDraftValue('pricingModel', event.target.value as PricingModel)
                            }
                          >
                            {PRICING_MODEL_OPTIONS.map((option) => (
                              <option key={option} value={option}>
                                {option}
                              </option>
                            ))}
                          </Select>
                        </label>

                        <label className="field">
                          <span>Timeline Duration</span>
                          <Input
                            value={draft.timelineDuration}
                            onChange={(event) => setDraftValue('timelineDuration', event.target.value)}
                            placeholder="e.g., 10 weeks"
                          />
                        </label>

                        <label className="field">
                          <span>Timeline Notes</span>
                          <Textarea
                            rows={3}
                            value={draft.timelineNotes}
                            onChange={(event) => setDraftValue('timelineNotes', event.target.value)}
                          />
                        </label>
                      </div>
                    )
                  }
                ]}
              />

              <div className="inline-grid">
                <label className="field">
                  <span>Assumptions Editor</span>
                  <Textarea
                    rows={4}
                    value={draft.assumptionsEditor}
                    onChange={(event) => setDraftValue('assumptionsEditor', event.target.value)}
                  />
                </label>

                <label className="field">
                  <span>Exclusions Editor</span>
                  <Textarea
                    rows={4}
                    value={draft.exclusionsEditor}
                    onChange={(event) => setDraftValue('exclusionsEditor', event.target.value)}
                  />
                </label>
              </div>
            </>
          )}

          {fileErrors.length > 0 && (
            <div className="notice error">
              {fileErrors.map((entry) => (
                <p key={entry}>{entry}</p>
              ))}
            </div>
          )}

          {error && <p className="notice error">{error}</p>}

          {warnings.length > 0 && (
            <div className="notice warning">
              {warnings.map((warning) => (
                <p key={warning}>{warning}</p>
              ))}
            </div>
          )}

          <div className="actions-row">
            <Button onClick={() => void onGenerate()} disabled={!canGenerate}>
              {loading ? 'Generating...' : 'Generate'}
            </Button>
            <Button variant="outline" onClick={() => setConfirmResetOpen(true)}>
              Reset Draft
            </Button>
          </div>
        </CardContent>
      </Card>

      {mode === 'advanced' && (
        <Card>
          <CardHeader>
            <CardTitle>Regenerate Section</CardTitle>
            <p className="card-subtitle">Creates a new version and never overwrites previous versions.</p>
          </CardHeader>
          <CardContent className="form-grid">
            <div className="inline-grid">
              <label className="field">
                <span>Proposal ID</span>
                <Input
                  value={regenProposalId}
                  onChange={(event) => setRegenProposalId(event.target.value)}
                  placeholder="PROP-YYYYMMDD-XXXX"
                />
              </label>

              <label className="field">
                <span>Base Version</span>
                <Input
                  value={regenBaseVersion}
                  onChange={(event) => setRegenBaseVersion(event.target.value)}
                  placeholder="v1"
                />
              </label>

              <label className="field">
                <span>Section Key</span>
                <Select
                  value={regenSectionKey}
                  onChange={(event) => setRegenSectionKey(event.target.value)}
                >
                  {SECTION_KEYS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </Select>
              </label>
            </div>

            <label className="field">
              <span>Instruction</span>
              <Textarea
                rows={4}
                value={regenInstruction}
                onChange={(event) => setRegenInstruction(event.target.value)}
                placeholder="Describe section changes"
              />
            </label>

            {regenError && <p className="notice error">{regenError}</p>}

            <div className="actions-row">
              <Button onClick={() => void onRegenerateSection()} disabled={regenLoading}>
                {regenLoading ? 'Regenerating...' : 'Regenerate Section'}
              </Button>
              <Badge variant="muted">New version is created on success (vN+1)</Badge>
            </div>
          </CardContent>
        </Card>
      )}

      <Dialog
        open={confirmResetOpen}
        onOpenChange={setConfirmResetOpen}
        title="Clear saved draft?"
        description="This removes your local draft values for this page."
        confirmLabel="Clear"
        onConfirm={() => {
          clearDraft(draftKey);
          setDraft(QUICK_DEFAULTS);
          setFiles([]);
          setError(null);
          setWarnings([]);
        }}
      />
    </div>
  );
}
