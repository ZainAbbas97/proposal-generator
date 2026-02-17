'use client';

import { useEffect, useState } from 'react';

import { DEFAULT_SETTINGS } from '@/lib/constants';
import { loadSettingsFromStorage } from '@/lib/settings';
import type { ProposalSettings } from '@/lib/types';

export function useProposalSettings(): ProposalSettings {
  const [settings, setSettings] = useState<ProposalSettings>(DEFAULT_SETTINGS);

  useEffect(() => {
    setSettings(loadSettingsFromStorage());
  }, []);

  return settings;
}
