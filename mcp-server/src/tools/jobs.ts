// MCP tool: get_jobs.
// Returns cached job listings from disk. Does not trigger a scrape.

import { readJson } from '../lib/storage.js';
import type { Job, JobsCache } from '../types/index.js';

export function getJobs(since?: string, query?: string): { jobs: Job[]; total: number; lastScrapedAt: string | null } {
  const cache = readJson<JobsCache>('jobs-cache.json', { lastScrapedAt: '', jobs: [] });
  let jobs = since ? cache.jobs.filter((j) => j.postedDate >= since) : cache.jobs;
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
