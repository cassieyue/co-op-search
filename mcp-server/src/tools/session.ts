// MCP tools: check_session, import_credentials, and login_nuworks.
// Preferred auth: login_nuworks opens a browser window, user logs in normally,
// Playwright intercepts the first /api/v2/jobs request and captures credentials automatically.
// Fallback: import_credentials accepts a cURL string pasted from DevTools.

import { chromium, type Browser } from 'playwright';
import { loadCredentials, saveCredentials } from '../lib/crypto.js';

const SESSION_MAX_AGE_MS = 30 * 60 * 1000; // warn after 30 min; sessions expire ~30-60 min of inactivity

// Checks whether saved credentials exist and are likely still fresh.
export function checkSession(): { valid: boolean; importedAt?: string; ageMinutes?: number; warning?: string } {
  const credentials = loadCredentials();
  if (!credentials) return { valid: false };

  const ageMs = Date.now() - new Date(credentials.importedAt).getTime();
  const ageMinutes = Math.floor(ageMs / 60_000);

  if (ageMs > SESSION_MAX_AGE_MS) {
    return {
      valid: false,
      importedAt: credentials.importedAt,
      ageMinutes,
      warning: `Credentials are ${ageMinutes} minutes old — NUworks sessions expire after ~30–60 min of inactivity. Paste a fresh cURL to continue.`,
    };
  }

  return { valid: true, importedAt: credentials.importedAt, ageMinutes };
}

// Parses a cURL string copied from browser DevTools and saves the credentials encrypted.
// The user gets the cURL by: DevTools → Network → find /api/v2/jobs request → right-click → Copy as cURL.
export function importCredentials(curlString: string): { success: boolean; error?: string } {
  const authorization = parseAuthorization(curlString);
  if (!authorization) {
    return { success: false, error: 'Could not find "authorization: Basic ..." header in the cURL. Make sure you copied the right request.' };
  }

  const cookies = parseCookies(curlString);
  if (!cookies) {
    return { success: false, error: 'Could not find cookies (-b "...") in the cURL. Make sure you copied the full cURL including the -b flag.' };
  }

  saveCredentials({ authorization, cookies, importedAt: new Date().toISOString() });
  return { success: true };
}

function parseAuthorization(curlString: string): string | null {
  // Matches: -H 'authorization: Basic abc123' or -H "authorization: Basic abc123"
  const match = curlString.match(/-H\s+['"]authorization:\s*(Basic\s+[A-Za-z0-9+/=]+)['"]/i);
  return match ? match[1] : null;
}

function parseCookies(curlString: string): string | null {
  // Matches: -b 'cookie string' or -b "cookie string"
  const match = curlString.match(/-b\s+['"]([^'"]+)['"]/);
  return match ? match[1] : null;
}

// Opens a visible browser window for the user to log in to NUworks.
// After login is detected, automatically navigates to the jobs search page.
// Intercepts the first /api/v2/jobs request to capture the Authorization header
// and session cookies, then saves them encrypted and closes the browser.
export async function loginNuworks(): Promise<{ success: boolean; error?: string }> {
  let browser: Browser | null = null;

  try {
    browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();
    const page = await context.newPage();

    await page.goto('https://northeastern-csm.symplicity.com/students/');

    return await new Promise<{ success: boolean; error?: string }>((resolve) => {
      const TIMEOUT_MS = 5 * 60 * 1000;

      const timer = setTimeout(async () => {
        await browser?.close();
        resolve({ success: false, error: 'Timed out after 5 minutes — no NUworks API request detected' });
      }, TIMEOUT_MS);

      // Capture credentials from the first /api/v2/jobs request.
      page.on('request', async (request) => {
        if (!request.url().includes('/api/v2/jobs')) return;
        const headers = request.headers();
        const authorization = headers['authorization'];
        const cookies = headers['cookie'];
        if (!authorization || !cookies) return;

        clearTimeout(timer);
        saveCredentials({ authorization, cookies, importedAt: new Date().toISOString() });
        await browser?.close();
        resolve({ success: true });
      });

      // Once the user finishes login and lands in the app, auto-navigate to jobs
      // search so the API call fires without them having to click anything.
      page.waitForURL('**/students/app/**', { timeout: TIMEOUT_MS })
        .then(async () => {
          try {
            await page.goto('https://northeastern-csm.symplicity.com/students/app/jobs/search');
          } catch {
            // If auto-navigation fails the user can click into Jobs manually.
          }
        })
        .catch(() => {
          // Timeout waiting for post-login URL — user will navigate manually.
        });
    });
  } catch (err) {
    await browser?.close();
    return { success: false, error: String(err) };
  }
}
