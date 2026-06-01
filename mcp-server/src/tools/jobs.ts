// MCP tool: get_jobs.
// Returns cached job listings from disk. Does not trigger a scrape.

import { readJson } from '../lib/storage.js';
import type { Job, JobsCache } from '../types/index.js';

export function getJobs(since?: string): { jobs: Job[]; lastScrapedAt: string | null } {
  const cache = readJson<JobsCache>('jobs-cache.json', { lastScrapedAt: '', jobs: [] });
  const jobs = since
    ? cache.jobs.filter((j) => j.postedDate >= since)
    : cache.jobs;
  return { jobs, lastScrapedAt: cache.lastScrapedAt || null };
}
