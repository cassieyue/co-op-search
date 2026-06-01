// MCP tools: get_applications and save_application.
// Application tracker — creates or updates an entry matched by jobId.

import { readJson, writeJson } from '../lib/storage.js';
import type { Application } from '../types/index.js';
import crypto from 'crypto';

const TRACKER_FILE = 'applications.json';

export function getApplications(): { applications: Application[] } {
  return { applications: readJson<Application[]>(TRACKER_FILE, []) };
}

export function saveApplication(
  update: Partial<Application> & { jobId: string }
): { application: Application } {
  const { applications } = getApplications();
  const now = new Date().toISOString();
  const existingIndex = applications.findIndex((a) => a.jobId === update.jobId);

  if (existingIndex >= 0) {
    // Update existing entry.
    applications[existingIndex] = {
      ...applications[existingIndex],
      ...update,
      updatedAt: now,
    };
    writeJson(TRACKER_FILE, applications);
    return { application: applications[existingIndex] };
  }

  // Create new entry with required fields defaulted.
  const newApp: Application = {
    id: crypto.randomUUID(),
    jobTitle: '',
    company: '',
    status: 'saved',
    notes: '',
    createdAt: now,
    updatedAt: now,
    ...update,
  };
  applications.push(newApp);
  writeJson(TRACKER_FILE, applications);
  return { application: newApp };
}
