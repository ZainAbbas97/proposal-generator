'use client';

import { DEFAULT_SETTINGS } from '@/lib/constants';
import type { ProposalSettings } from '@/lib/types';
import { safeJsonParse } from '@/lib/utils';

const SETTINGS_STORAGE_KEY = 'proposalGenerator.settings';
const DRAFT_STORAGE_KEY = 'proposalGenerator.drafts';
const SECRET_STORAGE_KEY = 'proposalGenerator.sessionSecret';

export function loadSettingsFromStorage(): ProposalSettings {
  if (typeof window === 'undefined') {
    return DEFAULT_SETTINGS;
  }

  const parsed = safeJsonParse<Partial<ProposalSettings>>(
    window.localStorage.getItem(SETTINGS_STORAGE_KEY),
    {}
  );

  const secret = window.sessionStorage.getItem(SECRET_STORAGE_KEY) ?? '';

  return {
    ...DEFAULT_SETTINGS,
    ...parsed,
    sharedSecret: secret
  };
}

export function saveSettingsToStorage(settings: ProposalSettings): void {
  if (typeof window === 'undefined') {
    return;
  }

  const { sharedSecret, ...safeSettings } = settings;
  window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(safeSettings));

  if (sharedSecret) {
    window.sessionStorage.setItem(SECRET_STORAGE_KEY, sharedSecret);
  } else {
    window.sessionStorage.removeItem(SECRET_STORAGE_KEY);
  }
}

export function loadDraft<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') {
    return fallback;
  }

  const raw = safeJsonParse<Record<string, T>>(window.localStorage.getItem(DRAFT_STORAGE_KEY), {});
  return raw[key] ?? fallback;
}

export function saveDraft<T>(key: string, value: T): void {
  if (typeof window === 'undefined') {
    return;
  }

  const raw = safeJsonParse<Record<string, T>>(window.localStorage.getItem(DRAFT_STORAGE_KEY), {});
  raw[key] = value;
  window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(raw));
}

export function clearDraft(key: string): void {
  if (typeof window === 'undefined') {
    return;
  }

  const raw = safeJsonParse<Record<string, unknown>>(window.localStorage.getItem(DRAFT_STORAGE_KEY), {});
  delete raw[key];
  window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(raw));
}
