// MCP tool: search_jobs.
// Calls the NUworks Symplicity REST API directly — no browser automation needed.
// API discovered via DevTools: GET /api/v2/jobs with Basic auth + session cookies.

import { loadCredentials } from '../lib/crypto.js';
import { readJson, writeJson, appendJsonArray } from '../lib/storage.js';
import type { Job, JobsCache } from '../types/index.js';

const API_BASE = 'https://northeastern-csm.symplicity.com/api/v2/jobs';

export interface SearchJobsParams {
  perPage?: number;
  page?: number;
  sort?: string;
  jobType?: string;       // '5' = co-op
  majorCode?: string;     // e.g. '0140' = D'Amore-McKim
}

export interface SearchJobsResult {
  jobs: Job[];
  newCount: number;
  total: number;
  lastScrapedAt: string;
  error?: string;
}

export async function searchJobs(params: SearchJobsParams = {}): Promise<SearchJobsResult> {
  const credentials = loadCredentials();
  if (!credentials) {
    return { jobs: [], newCount: 0, total: 0, lastScrapedAt: '', error: 'no_credentials' };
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
      return { jobs: [], newCount: 0, total: 0, lastScrapedAt: '', error: 'credentials_expired' };
    }

    if (!response.ok) {
      return { jobs: [], newCount: 0, total: 0, lastScrapedAt: '', error: `api_error_${response.status}` };
    }

    raw = await response.json();
  } catch (err) {
    appendJsonArray('error-log.json', { tool: 'search_jobs', error: String(err), timestamp: new Date().toISOString() });
    return { jobs: [], newCount: 0, total: 0, lastScrapedAt: '', error: String(err) };
  }

  const scrapedAt = new Date().toISOString();
  // The Symplicity API wraps results in a 'results' key. Field names confirmed via DevTools inspection.
  const apiJobs = extractResults(raw);
  const jobs = apiJobs.map((j) => mapApiJob(j, scrapedAt));
  const total = extractTotal(raw) ?? jobs.length;

  // Merge new jobs into cache; existing jobs (matched by ID) are preserved.
  const cache = readJson<JobsCache>('jobs-cache.json', { lastScrapedAt: '', jobs: [] });
  const existingIds = new Set(cache.jobs.map((j) => j.id));
  const newJobs = jobs.filter((j) => !existingIds.has(j.id));
  const updatedCache: JobsCache = {
    lastScrapedAt: scrapedAt,
    jobs: [...cache.jobs, ...newJobs],
  };
  writeJson('jobs-cache.json', updatedCache);

  appendJsonArray('scrape-log.json', {
    event: 'search_success',
    total,
    newCount: newJobs.length,
    timestamp: scrapedAt,
  });

  return { jobs: updatedCache.jobs, newCount: newJobs.length, total, lastScrapedAt: scrapedAt };
}

// Extracts the results array from the API response envelope.
// Symplicity returns { results: [...], recordsTotal: N } based on DevTools observation.
function extractResults(raw: unknown): Record<string, unknown>[] {
  if (Array.isArray(raw)) return raw as Record<string, unknown>[];
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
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

// Maps a raw Symplicity API job object to our Job type.
// Field names verified via DevTools — update here if the API response shape changes.
function mapApiJob(j: Record<string, unknown>, scrapedAt: string): Job {
  const employer = (j['employer'] ?? {}) as Record<string, unknown>;
  const id = String(j['id'] ?? j['job_id'] ?? '');
  const title = String(j['position'] ?? j['title'] ?? '');
  const company = String(employer['name'] ?? j['employer_name'] ?? '');
  const description = String(j['description'] ?? j['job_description'] ?? '');
  const deadline = j['end_date'] ? String(j['end_date']) : undefined;
  const postedDate = String(j['postdate'] ?? j['post_date'] ?? scrapedAt);
  const location = String(j['location'] ?? '');
  const payRange = j['salary'] ? String(j['salary']) : undefined;
  const isQualified = Boolean(j['qualified']);
  const workType = String(j['work_type'] ?? j['remote_type'] ?? '');

  return {
    id,
    title,
    company,
    description,
    requirements: [],  // requirements are embedded in description; Claude extracts them at match time
    deadline,
    postedDate,
    nuworksUrl: `https://northeastern-csm.symplicity.com/students/app/jobs/detail/${id}`,
    scrapedAt,
    location,
    payRange,
    isQualified,
    workType,
  };
}
