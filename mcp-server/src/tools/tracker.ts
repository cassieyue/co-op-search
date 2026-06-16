// MCP tools: get_applications and save_application.
// Application tracker — creates or updates an entry matched by jobId.

import { readJson, writeJson } from '../lib/storage.js';
import type { Application, JobsCache } from '../types/index.js';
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

    // Stamp appliedAt on the job in jobs-cache.json when status moves to "applied".
    if (applications[existingIndex].status === 'applied' && !applications[existingIndex].appliedAt) {
      const cache = readJson<JobsCache>('jobs-cache.json', { lastScrapedAt: '', jobs: [] });
      cache.jobs = cache.jobs.map((j) =>
        j.id === update.jobId ? { ...j, appliedAt: now } : j
      );
      writeJson('jobs-cache.json', cache);
    }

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

  // Stamp appliedAt on the job in jobs-cache.json so /jobs can show applied status.
  if (newApp.status === 'applied') {
    const cache = readJson<JobsCache>('jobs-cache.json', { lastScrapedAt: '', jobs: [] });
    cache.jobs = cache.jobs.map((j) =>
      j.id === newApp.jobId ? { ...j, appliedAt: now } : j
    );
    writeJson('jobs-cache.json', cache);
  }

  return { application: newApp };
}
