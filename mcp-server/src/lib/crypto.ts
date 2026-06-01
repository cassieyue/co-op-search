// AES-256-GCM encryption for NUworks API credentials.
// Key is derived from machine hostname + username so the file is
// only decryptable on the machine that created it — no password needed.

import crypto from 'crypto';
import os from 'os';
import fs from 'fs';

const ALGORITHM = 'aes-256-gcm';
// Fixed salt scoped to this project; not a secret — just prevents key reuse across apps.
const SALT = Buffer.from('co-op-search-nuworks-v1');
const CREDENTIALS_PATH = `${os.homedir()}/.nuworks-session`;

export interface Credentials {
  authorization: string; // "Basic <token>"
  cookies: string;       // raw cookie string from the browser
  importedAt: string;    // ISO 8601
}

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

export function saveCredentials(credentials: Credentials): void {
  const payload = encrypt(JSON.stringify(credentials));
  fs.writeFileSync(CREDENTIALS_PATH, JSON.stringify(payload), { encoding: 'utf-8', mode: 0o600 });
}

export function loadCredentials(): Credentials | null {
  try {
    const raw = fs.readFileSync(CREDENTIALS_PATH, 'utf-8');
    const payload = JSON.parse(raw) as EncryptedPayload;
    return JSON.parse(decrypt(payload)) as Credentials;
  } catch {
    return null;
  }
}

export function clearCredentials(): void {
  try {
    fs.unlinkSync(CREDENTIALS_PATH);
  } catch {
    // File may not exist; that's fine
  }
}
