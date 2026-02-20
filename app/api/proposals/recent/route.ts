import { NextRequest, NextResponse } from 'next/server';

import { errorResponse } from '@/lib/server/proxy';
import type { ProposalStatus, ProposalSummary } from '@/lib/types';

export const runtime = 'nodejs';

const NOTION_API_URL = 'https://api.notion.com/v1';
const NOTION_VERSION = '2022-06-28';

type NotionTextPart = {
  plain_text?: string;
};

type NotionProperty = {
  type?: string;
  title?: NotionTextPart[];
  rich_text?: NotionTextPart[];
  select?: {
    name?: string;
  } | null;
  status?: {
    name?: string;
  } | null;
  multi_select?: Array<{
    name?: string;
  }>;
  date?: {
    start?: string;
  } | null;
  number?: number | null;
  url?: string | null;
  files?: Array<{
    name?: string;
    external?: {
      url?: string;
    };
    file?: {
      url?: string;
    };
  }>;
};

type NotionPage = {
  id?: string;
  url?: string;
  created_time?: string;
  properties?: Record<string, NotionProperty>;
};

type NotionQueryResponse = {
  results?: NotionPage[];
};

const ALLOWED_STATUSES: ProposalStatus[] = ['Draft', 'Final', 'Sent'];

function uniqueStrings(values: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];

  for (const value of values) {
    const trimmed = value.trim();
    if (!trimmed) {
      continue;
    }

    const key = trimmed.toLowerCase();
    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    out.push(trimmed);
  }

  return out;
}

function findProperties(properties: Record<string, NotionProperty>, names: string[]): NotionProperty[] {
  const matchSet = new Set(names.map((name) => name.toLowerCase()));
  return Object.entries(properties)
    .filter(([name]) => matchSet.has(name.toLowerCase()))
    .map(([, property]) => property);
}

function firstText(property?: NotionProperty): string {
  const titlePart = property?.title?.find((part) => typeof part?.plain_text === 'string' && part.plain_text.trim());
  if (titlePart?.plain_text) {
    return titlePart.plain_text.trim();
  }

  const richTextPart = property?.rich_text?.find(
    (part) => typeof part?.plain_text === 'string' && part.plain_text.trim()
  );
  if (richTextPart?.plain_text) {
    return richTextPart.plain_text.trim();
  }

  return '';
}

function valuesFromProperty(property?: NotionProperty): string[] {
  if (!property) {
    return [];
  }

  const values: string[] = [];

  if (Array.isArray(property.multi_select)) {
    values.push(
      ...property.multi_select
        .map((entry) => String(entry?.name || '').trim())
        .filter(Boolean)
    );
  }

  const selectValue = String(property.select?.name || property.status?.name || '').trim();
  if (selectValue) {
    values.push(selectValue);
  }

  const textValue = firstText(property);
  if (textValue) {
    values.push(...textValue.split(',').map((entry) => entry.trim()).filter(Boolean));
  }

  return uniqueStrings(values);
}

function readFirstValue(properties: Record<string, NotionProperty>, names: string[]): string {
  const candidates = findProperties(properties, names);
  for (const candidate of candidates) {
    const values = valuesFromProperty(candidate);
    if (values.length > 0) {
      return values[0];
    }
  }

  return '';
}

function readToolStack(properties: Record<string, NotionProperty>): string[] {
  const candidates = findProperties(properties, ['Tool Stack', 'Tools', 'Tool']);
  const values = candidates.flatMap((candidate) => valuesFromProperty(candidate));
  return uniqueStrings(values);
}

function normalizeStatus(value: string): ProposalStatus {
  if (ALLOWED_STATUSES.includes(value as ProposalStatus)) {
    return value as ProposalStatus;
  }

  return 'Draft';
}

function versionFromProperties(properties: Record<string, NotionProperty>): string {
  const versionNumber = properties['Version Number']?.number;
  if (typeof versionNumber === 'number' && Number.isFinite(versionNumber) && versionNumber > 0) {
    return `v${Math.trunc(versionNumber)}`;
  }

  const versionText =
    firstText(properties.Version) ||
    firstText(properties.version) ||
    firstText(properties['Version Text']) ||
    '';

  if (!versionText) {
    return 'v1';
  }

  const trimmed = versionText.trim();
  if (/^v\d+$/i.test(trimmed)) {
    return `v${trimmed.replace(/^v/i, '')}`;
  }

  const digits = trimmed.match(/\d+/);
  if (digits?.[0]) {
    return `v${digits[0]}`;
  }

  return 'v1';
}

function readPdfMeta(properties: Record<string, NotionProperty>): { pdfUrl: string | null; pdfLabel: string | null } {
  for (const [propName, prop] of Object.entries(properties)) {
    if (prop?.type === 'url' && /pdf/i.test(propName) && typeof prop.url === 'string' && prop.url.trim()) {
      return {
        pdfUrl: prop.url.trim(),
        pdfLabel: propName
      };
    }

    if (prop?.type === 'files' && Array.isArray(prop.files)) {
      for (const file of prop.files) {
        const fileUrl = String(file?.external?.url || file?.file?.url || '').trim();
        const fileName = String(file?.name || '').trim();
        if (!fileUrl) {
          continue;
        }

        if (/pdf/i.test(propName) || /\.pdf$/i.test(fileName)) {
          return {
            pdfUrl: fileUrl,
            pdfLabel: fileName || propName
          };
        }
      }
    }
  }

  return {
    pdfUrl: null,
    pdfLabel: null
  };
}

function mapNotionPage(page: NotionPage, index: number): ProposalSummary {
  const properties = page.properties || {};
  const proposalId =
    readFirstValue(properties, ['Proposal ID', 'proposalId']) ||
    String(page.id || `page-${index + 1}`);
  const title =
    readFirstValue(properties, ['Name', 'Title']) ||
    `${proposalId} Proposal`;
  const client = readFirstValue(properties, ['Client', 'Company', 'Customer']) || 'Unknown client';
  const createdDate = properties['Created Date']?.date?.start || page.created_time || new Date().toISOString();
  const statusValue = properties.Status?.status?.name || properties.Status?.select?.name || '';
  const status = normalizeStatus(statusValue);
  const toolStack = readToolStack(properties);
  const proposalType = properties['Proposal Type']?.select?.name || 'Implementation';
  const notionUrl = String(page.url || '');
  const version = versionFromProperties(properties);
  const pdfMeta = readPdfMeta(properties);
  const project =
    readFirstValue(properties, ['Project', 'Project Name', 'Proposal Project']) ||
    pdfMeta.pdfLabel ||
    proposalType;

  return {
    proposalId,
    version,
    title,
    project,
    client,
    createdDate,
    status,
    toolStack,
    proposalType,
    notionUrl,
    pdfUrl: pdfMeta.pdfUrl,
    pdfLabel: pdfMeta.pdfLabel
  };
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const url = new URL(request.url);
  const limitParam = Number(url.searchParams.get('limit') || '20');
  const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 20) : 20;
  const notionApiKey = String(process.env.NOTION_API_KEY || '').trim();
  const notionDatabaseId = String(process.env.NOTION_PROPOSALS_DB_ID || '').trim();

  if (!notionApiKey || !notionDatabaseId) {
    return NextResponse.json({ items: [], limit });
  }

  const notionResponse = await fetch(`${NOTION_API_URL}/databases/${notionDatabaseId}/query`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${notionApiKey}`,
      'Content-Type': 'application/json',
      'Notion-Version': NOTION_VERSION
    },
    body: JSON.stringify({
      page_size: limit,
      sorts: [
        {
          timestamp: 'created_time',
          direction: 'descending'
        }
      ]
    }),
    cache: 'no-store'
  });

  if (!notionResponse.ok) {
    const details = await notionResponse.text();
    return errorResponse(
      'NOTION_QUERY_FAILED',
      `Failed to load recent proposals from Notion (${notionResponse.status}). ${details.slice(0, 300)}`,
      notionResponse.status
    );
  }

  const payload = (await notionResponse.json()) as NotionQueryResponse;
  const pages = Array.isArray(payload.results) ? payload.results : [];
  const items = pages.slice(0, limit).map((page, index) => mapNotionPage(page, index));

  return NextResponse.json({
    items,
    limit
  });
}
