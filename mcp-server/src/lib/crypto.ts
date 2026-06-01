// AES-256-GCM encryption for NUworks session cookies.
// Key is derived from machine hostname + username so the file is
// only decryptable on the machine that created it — no password needed.

import crypto from 'crypto';
import os from 'os';
import fs from 'fs';

const ALGORITHM = 'aes-256-gcm';
// Fixed salt scoped to this project; not a secret — just prevents key reuse across apps.
const SALT = Buffer.from('co-op-search-nuworks-v1');
const SESSION_PATH = `${os.homedir()}/.nuworks-session`;

function deriveKey(): Buffer {
  const passphrase = `${os.hostname()}:${os.userInfo().username}`;
  return crypto.pbkdf2Sync(passphrase, SALT, 100_000, 32, 'sha256');
}

interface EncryptedPayload {
  iv: string;
  authTag: string;
  data: string;
}

function encrypt(plaintext: string): EncryptedPayload {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, deriveKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf-8'), cipher.final()]);
  return {
    iv: iv.toString('hex'),
    authTag: cipher.getAuthTag().toString('hex'),
    data: encrypted.toString('hex'),
  };
}

function decrypt(payload: EncryptedPayload): string {
  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    deriveKey(),
    Buffer.from(payload.iv, 'hex')
  );
  decipher.setAuthTag(Buffer.from(payload.authTag, 'hex'));
  return decipher.update(payload.data, 'hex', 'utf-8') + decipher.final('utf-8');
}

export function saveSession(cookies: unknown[]): void {
  const payload = encrypt(JSON.stringify(cookies));
  fs.writeFileSync(SESSION_PATH, JSON.stringify(payload), 'utf-8');
}

export function loadSession(): unknown[] | null {
  try {
    const raw = fs.readFileSync(SESSION_PATH, 'utf-8');
    const payload = JSON.parse(raw) as EncryptedPayload;
    return JSON.parse(decrypt(payload)) as unknown[];
  } catch {
    return null;
  }
}

export function clearSession(): void {
  try {
    fs.unlinkSync(SESSION_PATH);
  } catch {
    // File may not exist; that's fine
  }
}
