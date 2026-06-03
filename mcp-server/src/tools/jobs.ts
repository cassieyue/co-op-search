// MCP tools: get_jobs and get_job_description.
// get_jobs reads lightweight summaries from jobs-cache.json — no descriptions included.
// get_job_description reads a single job's full description from jobs-descriptions.json by ID.

import { readJson } from '../lib/storage.js';
import type { JobSummary, JobDescriptionsStore, JobsCache } from '../types/index.js';

export function getJobs(since?: string, query?: string, includeExpired = false): { jobs: JobSummary[]; total: number; lastScrapedAt: string | null } {
  const cache = readJson<JobsCache>('jobs-cache.json', { lastScrapedAt: '', jobs: [] });

  // Exclude expired listings by default so students only see active jobs.
  let jobs = cache.jobs.filter((j) => includeExpired || !j.expired);
  if (since) jobs = jobs.filter((j) => j.postedDate >= since);

  if (query) {
    const q = query.toLowerCase();
    // Match against title and company in the summary file first.
    const summaryMatches = new Set(
      jobs.filter((j) => j.title.toLowerCase().includes(q) || j.company.toLowerCase().includes(q)).map((j) => j.id)
    );
    // Also search descriptions for the keyword and union the results.
    const descriptions = readJson<JobDescriptionsStore>('jobs-descriptions.json', {});
    for (const [id, desc] of Object.entries(descriptions)) {
      if (desc.toLowerCase().includes(q)) summaryMatches.add(id);
    }
    jobs = jobs.filter((j) => summaryMatches.has(j.id));
  }

  return { jobs, total: jobs.length, lastScrapedAt: cache.lastScrapedAt || null };
}

export function getJobDescription(jobId: string): { jobId: string; description: string | null } {
  const descriptions = readJson<JobDescriptionsStore>('jobs-descriptions.json', {});
  return { jobId, description: descriptions[jobId] ?? null };
}
