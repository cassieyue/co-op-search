// MCP tools: check_session and login_nuworks.
// Handles Playwright-based manual login and encrypted cookie persistence.

import { chromium } from 'playwright';
import { loadSession, saveSession } from '../lib/crypto.js';
import { appendJsonArray } from '../lib/storage.js';
import selectorConfig from '../../selectors.json' with { type: 'json' };

const LOGIN_TIMEOUT_MS = 3 * 60 * 1000; // 3 minutes for the user to complete 2FA

// Checks whether a saved session exists and appears valid.
// Does not make a network request — validity is inferred from cookie expiry fields.
export async function checkSession(): Promise<{ valid: boolean; expiresAt?: string }> {
  const cookies = loadSession();
  if (!cookies || cookies.length === 0) return { valid: false };

  // Find the earliest-expiring session cookie as a proxy for session validity.
  const expiries = (cookies as Array<{ expires?: number }>)
    .map((c) => c.expires)
    .filter((e): e is number => typeof e === 'number' && e > 0);

  if (expiries.length === 0) return { valid: true }; // session-scoped cookies; assume valid

  const earliestExpiry = Math.min(...expiries);
  const expiresAt = new Date(earliestExpiry * 1000).toISOString();
  const valid = earliestExpiry * 1000 > Date.now();

  return { valid, expiresAt };
}

// Opens a visible Playwright browser so the user can log in to NUworks manually.
// Waits up to 3 minutes for the successful redirect URL, then saves cookies.
export async function loginNuworks(): Promise<{ success: boolean; error?: string }> {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    await page.goto('https://northeastern-csm.symplicity.com/students/');

    // Poll until the URL matches the post-login dashboard URL or timeout is hit.
    const deadline = Date.now() + LOGIN_TIMEOUT_MS;
    let loggedIn = false;

    while (Date.now() < deadline) {
      const url = page.url();
      if (url.startsWith(selectorConfig.loginSuccessUrl)) {
        loggedIn = true;
        break;
      }
      await page.waitForTimeout(1000);
    }

    if (!loggedIn) {
      return { success: false, error: 'Login timed out after 3 minutes' };
    }

    const cookies = await context.cookies();
    saveSession(cookies);

    appendJsonArray('scrape-log.json', {
      event: 'login_success',
      timestamp: new Date().toISOString(),
    });

    return { success: true };
  } catch (err) {
    return { success: false, error: String(err) };
  } finally {
    await browser.close();
  }
}
