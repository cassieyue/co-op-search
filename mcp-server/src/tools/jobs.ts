// MCP tool: get_jobs.
// Returns cached job listings from disk. Does not trigger a scrape.

import { readJson } from '../lib/storage.js';
import type { Job, JobsCache } from '../types/index.js';

export function getJobs(since?: string, query?: string, includeExpired = false): { jobs: Job[]; total: number; lastScrapedAt: string | null } {
  const cache = readJson<JobsCache>('jobs-cache.json', { lastScrapedAt: '', jobs: [] });
  // Exclude expired listings by default so students only see active jobs.
  let jobs = cache.jobs.filter((j) => includeExpired || !j.expired);
  if (since) jobs = jobs.filter((j) => j.postedDate >= since);
  if (query) {
    const q = query.toLowerCase();
    jobs = jobs.filter(
      (j) =>
        j.title.toLowerCase().includes(q) ||
        j.company.toLowerCase().includes(q) ||
        j.description.toLowerCase().includes(q)
    );
  }
  return { jobs, total: jobs.length, lastScrapedAt: cache.lastScrapedAt || null };
}
