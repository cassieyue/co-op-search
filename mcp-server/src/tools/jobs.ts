// MCP tools: get_jobs, get_job_description, save_job_scores.
// get_jobs reads lightweight summaries from jobs-cache.json — no descriptions included.
// get_job_description reads a single job's full description from jobs-descriptions.json by ID.
// save_job_scores persists Claude's match scores into the summaries so /jobs doesn't re-score every time.

import { readJson, writeJson } from '../lib/storage.js';
import type { JobSummary, JobDescriptionsStore, JobsCache } from '../types/index.js';

export function getJobs(since?: string, query?: string, includeExpired = false): { jobs: JobSummary[]; total: number; lastScrapedAt: string | null } {
  const cache = readJson<JobsCache>('jobs-cache.json', { lastScrapedAt: '', jobs: [] });

  // Exclude expired listings by default so students only see active jobs.
  let jobs = cache.jobs.filter((j) => includeExpired || !j.expired);
  if (since) jobs = jobs.filter((j) => j.postedDate >= since);

  if (query) {
    // Use whole-word matching so "ai" doesn't hit "maintain", "available", "training", etc.
    // Escape regex special characters in the query before building the pattern.
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = new RegExp(`\\b${escaped}\\b`, 'i');

    const summaryMatches = new Set(
      jobs.filter((j) => pattern.test(j.title) || pattern.test(j.company)).map((j) => j.id)
    );
    // Also search descriptions and union the results.
    const descriptions = readJson<JobDescriptionsStore>('jobs-descriptions.json', {});
    for (const [id, desc] of Object.entries(descriptions)) {
      if (pattern.test(desc)) summaryMatches.add(id);
    }
    jobs = jobs.filter((j) => summaryMatches.has(j.id));
  }

  return { jobs, total: jobs.length, lastScrapedAt: cache.lastScrapedAt || null };
}

export function getJobDescription(jobId: string): { jobId: string; description: string | null } {
  const descriptions = readJson<JobDescriptionsStore>('jobs-descriptions.json', {});
  return { jobId, description: descriptions[jobId] ?? null };
}

export interface JobScore {
  jobId: string;
  score: number;
  reasons: string[];
}

// Persist Claude's match scores into the cache so subsequent /jobs calls can skip re-scoring.
export function saveJobScores(scores: JobScore[]): { updated: number } {
  const cache = readJson<JobsCache>('jobs-cache.json', { lastScrapedAt: '', jobs: [] });
  const scoreMap = new Map(scores.map((s) => [s.jobId, s]));
  let updated = 0;
  cache.jobs = cache.jobs.map((job) => {
    const s = scoreMap.get(job.id);
    if (!s) return job;
    updated++;
    return { ...job, matchScore: s.score, matchReasons: s.reasons, scoredAt: new Date().toISOString() };
  });
  writeJson('jobs-cache.json', cache);
  return { updated };
}

// Clear all match scores from the cache. Called by save_profile when the profile changes
// so stale scores don't persist after the student updates their skills or experience.
export function clearJobScores(): void {
  const cache = readJson<JobsCache>('jobs-cache.json', { lastScrapedAt: '', jobs: [] });
  cache.jobs = cache.jobs.map(({ matchScore: _, matchReasons: __, scoredAt: ___, ...rest }) => rest);
  writeJson('jobs-cache.json', cache);
}
