// MCP tool: scrape_nuworks_jobs.
// Uses Playwright with saved session cookies to extract job listings from NUworks.
// All DOM selectors are read from selectors.json so they can be fixed without a code change.

import { chromium } from 'playwright';
import { loadSession } from '../lib/crypto.js';
import { readJson, writeJson, appendJsonArray } from '../lib/storage.js';
import selectorConfig from '../../selectors.json' with { type: 'json' };
import type { Job, JobsCache } from '../types/index.js';
import crypto from 'crypto';

interface ScrapeResult {
  jobs: Job[];
  newCount: number;
  lastScrapedAt: string;
  error?: string;
}

export async function scrapeNuworksJobs(since?: string): Promise<ScrapeResult> {
  const cookies = loadSession();
  if (!cookies) {
    return { jobs: [], newCount: 0, lastScrapedAt: '', error: 'no_session' };
  }

  const cache = readJson<JobsCache>('jobs-cache.json', { lastScrapedAt: '', jobs: [] });
  const sinceDate = since ?? cache.lastScrapedAt;

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  await context.addCookies(cookies as Parameters<typeof context.addCookies>[0]);
  const page = await context.newPage();

  try {
    await page.goto(selectorConfig.loginSuccessUrl);

    // Detect session expiry — login page redirect means cookies are stale.
    if (!page.url().includes('northeastern-csm.symplicity.com/students')) {
      appendJsonArray('scrape-log.json', {
        event: 'scrape_error',
        error: 'session_expired',
        timestamp: new Date().toISOString(),
      });
      return { jobs: [], newCount: 0, lastScrapedAt: cache.lastScrapedAt, error: 'session_expired' };
    }

    // Verify the job list container is present before attempting extraction.
    const container = page.locator(selectorConfig.jobListContainer);
    const containerCount = await container.count();
    if (containerCount === 0) {
      const htmlSnippet = await page.content().then((h) => h.slice(0, 500));
      appendJsonArray('error-log.json', {
        tool: 'scrape_nuworks_jobs',
        error: 'selector_failed',
        selector: 'jobListContainer',
        htmlSnippet,
        timestamp: new Date().toISOString(),
      });
      return {
        jobs: [],
        newCount: 0,
        lastScrapedAt: cache.lastScrapedAt,
        error: 'selector_failed',
      };
    }

    const jobElements = page.locator(selectorConfig.jobItem);
    const count = await jobElements.count();
    const jobs: Job[] = [];
    const scrapedAt = new Date().toISOString();

    for (let i = 0; i < count; i++) {
      const el = jobElements.nth(i);

      try {
        const title = (await el.locator(selectorConfig.jobTitle).textContent())?.trim() ?? '';
        const company = (await el.locator(selectorConfig.jobCompany).textContent())?.trim() ?? '';
        const deadline = (await el.locator(selectorConfig.jobDeadline).textContent())?.trim();
        const postedDate = (await el.locator(selectorConfig.jobPostedDate).textContent())?.trim() ?? scrapedAt;
        const description = (await el.locator(selectorConfig.jobDescription).textContent())?.trim() ?? '';
        const requirementsText = (await el.locator(selectorConfig.jobRequirements).textContent())?.trim() ?? '';
        const nuworksUrl = (await el.locator(selectorConfig.jobDetailUrl).getAttribute('href')) ?? '';

        // Use a hash of title+company+postedDate as a stable ID since NUworks may not expose IDs in the list.
        const id = crypto
          .createHash('sha256')
          .update(`${title}:${company}:${postedDate}`)
          .digest('hex')
          .slice(0, 16);

        // Skip jobs posted before the since cutoff.
        if (sinceDate && postedDate < sinceDate) continue;

        jobs.push({
          id,
          title,
          company,
          description,
          requirements: requirementsText ? [requirementsText] : [],
          deadline,
          postedDate,
          nuworksUrl,
          scrapedAt,
        });
      } catch {
        // Log individual job parse failures but continue scraping remaining jobs.
        appendJsonArray('error-log.json', {
          tool: 'scrape_nuworks_jobs',
          error: 'job_parse_failed',
          index: i,
          timestamp: scrapedAt,
        });
      }
    }

    // Merge new jobs into the cache; existing jobs are preserved.
    const existingIds = new Set(cache.jobs.map((j) => j.id));
    const newJobs = jobs.filter((j) => !existingIds.has(j.id));
    const updatedCache: JobsCache = {
      lastScrapedAt: scrapedAt,
      jobs: [...cache.jobs, ...newJobs],
    };
    writeJson('jobs-cache.json', updatedCache);

    appendJsonArray('scrape-log.json', {
      event: 'scrape_success',
      totalFound: jobs.length,
      newCount: newJobs.length,
      timestamp: scrapedAt,
    });

    return { jobs: updatedCache.jobs, newCount: newJobs.length, lastScrapedAt: scrapedAt };
  } catch (err) {
    appendJsonArray('error-log.json', {
      tool: 'scrape_nuworks_jobs',
      error: String(err),
      timestamp: new Date().toISOString(),
    });
    return { jobs: cache.jobs, newCount: 0, lastScrapedAt: cache.lastScrapedAt, error: String(err) };
  } finally {
    await browser.close();
  }
}
