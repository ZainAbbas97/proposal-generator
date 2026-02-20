import type { DetailLevel, ProposalSettings } from '@/lib/types';

export const TOOL_STACK_OPTIONS = [
  'ClickUp',
  'Notion',
  'Monday',
  'Zoho',
  'HubSpot',
  'n8n',
  'Zapier',
  'Make'
] as const;

export const PERSONA_OPTIONS = [
  'Solutions Architect',
  'Automation Architect',
  'Systems Consultant'
] as const;

export const PROPOSAL_TYPE_OPTIONS = [
  'Implementation',
  'Optimization',
  'Migration',
  'Support',
  'Advisory'
] as const;

export const DETAIL_LEVEL_OPTIONS: DetailLevel[] = ['concise', 'standard', 'detailed'];

export const PRICING_MODEL_OPTIONS = ['fixed', 'milestone', 'retainer', 'TBD'] as const;

export const TEMPLATE_OPTIONS = ['default-v1', 'services-v1', 'technical-v1'] as const;

export const SECTION_KEYS = [
  'executive_summary',
  'client_context_and_objectives',
  'recommended_solution',
  'scope_of_work',
  'delivery_plan_and_timeline',
  'packages',
  'pricing_and_commercials',
  'risks_and_dependencies',
  'next_steps'
] as const;

export const STATUS_OPTIONS = ['Draft', 'Final', 'Sent'] as const;

export const FILE_LIMITS = {
  maxFiles: 5,
  maxEachBytes: 10 * 1024 * 1024,
  maxTotalBytes: 30 * 1024 * 1024,
  allowedMimeTypes: [
    'image/png',
    'text/plain',
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ]
};

export const DEFAULT_SETTINGS: ProposalSettings = {
  n8nGenerateWebhookUrl:
    'http://localhost:5678/webhook-test/44f92f47-7a91-4ac2-a44c-7736a911f028',
  n8nRenderPdfWebhookUrl: '',
  n8nRegenerateWebhookUrl: '',
  notionDatabaseId: '',
  sharedSecret: '',
  defaultToolStack: ['n8n'],
  defaultProposalType: 'Implementation',
  defaultDetailLevel: 'standard'
};
