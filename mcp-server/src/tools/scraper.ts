// MCP tool: search_jobs.
// Calls the NUworks Symplicity REST API directly — no browser automation needed.
// API discovered via DevTools: GET /api/v2/jobs with Basic auth + session cookies.

import { loadCredentials } from '../lib/crypto.js';
import { readJson, writeJson, appendJsonArray } from '../lib/storage.js';
import type { JobSummary, JobDescriptionsStore, JobsCache } from '../types/index.js';

const API_BASE = 'https://northeastern-csm.symplicity.com/api/v2/jobs';

export interface SearchJobsParams {
  perPage?: number;
  page?: number;
  sort?: string;
  jobType?: string;       // '5' = co-op
  majorCode?: string;     // e.g. '0140' = D'Amore-McKim
}

export interface SearchJobsResult {
  jobs: JobSummary[];
  newCount: number;
  expiredCount: number;
  total: number;
  lastScrapedAt: string;
  error?: string;
}

export async function searchJobs(params: SearchJobsParams = {}): Promise<SearchJobsResult> {
  const credentials = loadCredentials();
  if (!credentials) {
    return { jobs: [], newCount: 0, expiredCount: 0, total: 0, lastScrapedAt: '', error: 'no_credentials' };
  }

  const url = new URL(API_BASE);
  url.searchParams.set('perPage', String(params.perPage ?? 500));
  url.searchParams.set('page', String(params.page ?? 1));
  url.searchParams.set('sort', params.sort ?? '!postdate');
  url.searchParams.set('job_type', params.jobType ?? '5');
  url.searchParams.set('json_mode', 'read_only');
  url.searchParams.set('enable_translation', 'false');
  if (params.majorCode) url.searchParams.set('targeted_academic_majors', params.majorCode);

  let raw: unknown;
  try {
    const response = await fetch(url.toString(), {
      headers: {
        'accept': 'application/json, text/plain, */*',
        'authorization': credentials.authorization,
        'cookie': credentials.cookies,
        'referer': 'https://northeastern-csm.symplicity.com/students/app/jobs/search',
        'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0 Safari/537.36',
        'x-requested-system-user': 'students',
      },
    });

    if (response.status === 401 || response.status === 403) {
      return { jobs: [], newCount: 0, expiredCount: 0, total: 0, lastScrapedAt: '', error: 'credentials_expired' };
    }

    if (!response.ok) {
      return { jobs: [], newCount: 0, expiredCount: 0, total: 0, lastScrapedAt: '', error: `api_error_${response.status}` };
    }

    raw = await response.json();
  } catch (err) {
    appendJsonArray('error-log.json', { tool: 'search_jobs', error: String(err), timestamp: new Date().toISOString() });
    return { jobs: [], newCount: 0, expiredCount: 0, total: 0, lastScrapedAt: '', error: String(err) };
  }

  const scrapedAt = new Date().toISOString();
  // The Symplicity API wraps results in a 'results' key. Field names confirmed via DevTools inspection.
  const apiJobs = extractResults(raw);
  const { summaries, descriptions } = apiJobs.reduce<{ summaries: JobSummary[]; descriptions: Record<string, string> }>(
    (acc, j) => {
      const { summary, description } = mapApiJob(j, scrapedAt);
      acc.summaries.push(summary);
      acc.descriptions[summary.id] = description;
      return acc;
    },
    { summaries: [], descriptions: {} }
  );
  const total = extractTotal(raw) ?? summaries.length;

  // Merge summaries into cache:
  // - New jobs are added.
  // - Existing jobs are refreshed with the latest API data.
  // - Jobs not returned this scan are marked expired.
  const cache = readJson<JobsCache>('jobs-cache.json', { lastScrapedAt: '', jobs: [] });
  const freshById = new Map(summaries.map((j) => [j.id, j]));
  const existingIds = new Set(cache.jobs.map((j) => j.id));

  const mergedSummaries = cache.jobs.map((cached) => {
    const fresh = freshById.get(cached.id);
    if (fresh) {
      return { ...fresh, lastSeenAt: scrapedAt, expired: false };
    }
    return { ...cached, expired: true };
  });

  const newJobs = summaries
    .filter((j) => !existingIds.has(j.id))
    .map((j) => ({ ...j, lastSeenAt: scrapedAt, expired: false }));

  const updatedCache: JobsCache = {
    lastScrapedAt: scrapedAt,
    jobs: [...mergedSummaries, ...newJobs],
  };
  writeJson('jobs-cache.json', updatedCache);

  // Merge descriptions into the separate descriptions store — only update entries for active jobs.
  const existingDescriptions = readJson<JobDescriptionsStore>('jobs-descriptions.json', {});
  const updatedDescriptions: JobDescriptionsStore = { ...existingDescriptions, ...descriptions };
  writeJson('jobs-descriptions.json', updatedDescriptions);

  appendJsonArray('scrape-log.json', {
    event: 'search_success',
    total,
    newCount: newJobs.length,
    timestamp: scrapedAt,
  });

  const expiredCount = cache.jobs.filter((j) => !freshById.has(j.id) && !j.expired).length;
  return { jobs: updatedCache.jobs.filter((j) => !j.expired), newCount: newJobs.length, expiredCount, total, lastScrapedAt: scrapedAt };
}

// Extracts the results array from the API response envelope.
// Symplicity /api/v2/jobs returns { models: [...], total: N } — confirmed via DevTools.
function extractResults(raw: unknown): Record<string, unknown>[] {
  if (Array.isArray(raw)) return raw as Record<string, unknown>[];
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj['models'])) return obj['models'] as Record<string, unknown>[];
    if (Array.isArray(obj['results'])) return obj['results'] as Record<string, unknown>[];
    if (Array.isArray(obj['items'])) return obj['items'] as Record<string, unknown>[];
  }
  return [];
}

function extractTotal(raw: unknown): number | null {
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    if (typeof obj['recordsTotal'] === 'number') return obj['recordsTotal'];
    if (typeof obj['total'] === 'number') return obj['total'];
  }
  return null;
}

// Maps a raw Symplicity API job object to a summary + description pair.
// Field names verified via DevTools on /api/v2/jobs — update here if the API response shape changes.
function mapApiJob(j: Record<string, unknown>, scrapedAt: string): { summary: JobSummary; description: string } {
  const id = String(j['job_id'] ?? j['id'] ?? '');
  const title = String(j['job_title'] ?? j['position'] ?? '');
  const company = String(j['name'] ?? '');
  const description = String(j['job_desc'] ?? j['description'] ?? '');
  const deadline = j['deadline'] ? String(j['deadline']) : undefined;
  const isoTimes = j['jobs_iso_times'] as Record<string, string> | null | undefined;
  const jobStart = isoTimes?.job_start ?? undefined;
  const jobEnd = isoTimes?.job_end ?? undefined;
  const postedDate = String(j['postdate'] ?? scrapedAt);
  const location = String(j['job_location'] ?? j['location'] ?? '');
  const from = j['compensation_from'] ? `$${j['compensation_from']}` : null;
  const to = j['compensation_to'] ? `$${j['compensation_to']}` : null;
  const freq = j['compensation_frequency'] ? String(j['compensation_frequency']) : null;
  const payRange = from ? [from, to ? `–${to}` : '', freq ? ` ${freq}` : ''].join('') : undefined;
  // API returns "Not Qualified" or "Qualified" (or null) — not a boolean
  const isQualified = j['qualified'] != null && j['qualified'] !== 'Not Qualified' && j['qualified'] !== '';
  const workType = j['symp_remote_onsite'] ? String(j['symp_remote_onsite']) : undefined;

  const summary: JobSummary = {
    id,
    title,
    company,
    deadline,
    jobStart,
    jobEnd,
    postedDate,
    nuworksUrl: `https://northeastern-csm.symplicity.com/students/app/jobs/detail/${id}`,
    scrapedAt,
    location,
    payRange,
    isQualified,
    workType,
  };

  return { summary, description };
}
