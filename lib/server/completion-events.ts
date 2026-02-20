type CompletionSnapshot = {
  version: number;
  updatedAt: string | null;
};

const COMPLETION_VERSION_KEY = 'proposals:completion:version';
const COMPLETION_UPDATED_AT_KEY = 'proposals:completion:updated_at';

let fallbackVersion = 0;
let fallbackUpdatedAt: string | null = null;

type KvConfig = {
  url: string;
  token: string;
};

function readKvConfig(): KvConfig | null {
  const url = (
    process.env.KV_REST_API_URL ||
    process.env.VERCEL_KV_REST_API_URL ||
    ''
  ).trim();
  const token = (
    process.env.KV_REST_API_TOKEN ||
    process.env.VERCEL_KV_REST_API_TOKEN ||
    ''
  ).trim();

  if (!url || !token) {
    return null;
  }

  return { url: url.replace(/\/+$/, ''), token };
}

function toVersion(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.max(0, Math.trunc(value));
  }

  if (typeof value === 'string') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return Math.max(0, Math.trunc(parsed));
    }
  }

  return 0;
}

async function kvGet(config: KvConfig, key: string): Promise<unknown> {
  const response = await fetch(`${config.url}/get/${encodeURIComponent(key)}`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${config.token}`
    },
    cache: 'no-store'
  });

  if (!response.ok) {
    throw new Error(`KV GET failed (${response.status})`);
  }

  const payload = (await response.json()) as { result?: unknown };
  return payload.result;
}

async function kvSet(config: KvConfig, key: string, value: string): Promise<void> {
  const response = await fetch(
    `${config.url}/set/${encodeURIComponent(key)}/${encodeURIComponent(value)}`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${config.token}`
      },
      cache: 'no-store'
    }
  );

  if (!response.ok) {
    throw new Error(`KV SET failed (${response.status})`);
  }
}

async function kvIncr(config: KvConfig, key: string): Promise<number> {
  const response = await fetch(`${config.url}/incr/${encodeURIComponent(key)}`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${config.token}`
    },
    cache: 'no-store'
  });

  if (!response.ok) {
    throw new Error(`KV INCR failed (${response.status})`);
  }

  const payload = (await response.json()) as { result?: unknown };
  return toVersion(payload.result);
}

export async function incrementCompletionVersion(): Promise<CompletionSnapshot> {
  const config = readKvConfig();
  const updatedAt = new Date().toISOString();

  if (!config) {
    fallbackVersion += 1;
    fallbackUpdatedAt = updatedAt;
    return { version: fallbackVersion, updatedAt: fallbackUpdatedAt };
  }

  const version = await kvIncr(config, COMPLETION_VERSION_KEY);
  await kvSet(config, COMPLETION_UPDATED_AT_KEY, updatedAt);
  return { version, updatedAt };
}

export async function readCompletionVersion(): Promise<number> {
  const config = readKvConfig();
  if (!config) {
    return fallbackVersion;
  }

  const value = await kvGet(config, COMPLETION_VERSION_KEY);
  return toVersion(value);
}

export async function readCompletionUpdatedAt(): Promise<string | null> {
  const config = readKvConfig();
  if (!config) {
    return fallbackUpdatedAt;
  }

  const value = await kvGet(config, COMPLETION_UPDATED_AT_KEY);
  if (typeof value === 'string' && value.trim()) {
    return value;
  }

  return null;
}
