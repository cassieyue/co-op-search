// MCP tools: check_session and import_credentials.
// Credentials (auth token + cookies) come from a cURL copied out of browser DevTools.
// No browser automation needed — the user logs in manually and pastes the cURL once per session.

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
