export type DetailLevel = 'concise' | 'standard' | 'detailed';
export type PricingModel = 'fixed' | 'milestone' | 'retainer' | 'TBD';
export type ProposalStatus = 'Draft' | 'Final' | 'Sent';

export type ProposalSummary = {
  proposalId: string;
  version: string;
  title: string;
  project: string;
  client: string;
  createdDate: string;
  status: ProposalStatus;
  toolStack: string[];
  proposalType: string;
  notionUrl: string;
  pdfUrl?: string | null;
  pdfLabel?: string | null;
};

export type ProposalVersion = {
  proposalId: string;
  version: string;
  title: string;
  client: string;
  createdDate: string;
  status: ProposalStatus;
  toolStack: string[];
  proposalType: string;
  detailLevel: DetailLevel;
  markdown: string;
  notionUrl: string;
};

export type ProposalSettings = {
  n8nGenerateWebhookUrl: string;
  n8nRenderPdfWebhookUrl: string;
  n8nRegenerateWebhookUrl: string;
  notionDatabaseId: string;
  sharedSecret: string;
  defaultToolStack: string[];
  defaultProposalType: string;
  defaultDetailLevel: DetailLevel;
};

export type GenerateProposalResponse = {
  proposalId: string;
  version: string;
  status?: ProposalStatus;
  title?: string;
  notionUrl?: string;
  notionPageId?: string;
  markdown: string;
  warnings?: Array<{ code?: string; message: string }>;
};

export type ApiError = {
  error: {
    code: string;
    message: string;
    proposalId?: string;
    version?: string;
    runId?: string;
  };
};

export type ConnectionCheckResult = {
  name: string;
  ok: boolean;
  status?: number;
  message?: string;
};
