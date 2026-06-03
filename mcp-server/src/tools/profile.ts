// MCP tools: get_profile and save_profile.
// Profile is stored as a single JSON file; save_profile does a deep merge.

import { readJson, writeJson } from '../lib/storage.js';
import type { Profile } from '../types/index.js';
import { clearJobScores } from './jobs.js';

const PROFILE_FILE = 'profile.json';

const EMPTY_PROFILE: Profile = {
  name: '',
  email: '',
  major: '',
  graduationYear: 0,
  coopCycle: 'fall',
  skills: [],
  experiences: [],
  projects: [],
  coursework: [],
  interests: [],
  updatedAt: '',
};

export function getProfile(): Profile {
  return readJson<Profile>(PROFILE_FILE, EMPTY_PROFILE);
}

export function saveProfile(update: Partial<Profile>): { success: boolean; profile: Profile } {
  const current = getProfile();
  const updated: Profile = {
    ...current,
    ...update,
    updatedAt: new Date().toISOString(),
  };
  writeJson(PROFILE_FILE, updated);
  // Profile change invalidates all cached match scores — clear them so /jobs re-scores against the new profile.
  clearJobScores();
  return { success: true, profile: updated };
}
