// MCP tool: save_document.
// Saves AI-generated resumes and cover letters to data/documents/.
// Filename encodes job ID, document type, and timestamp for easy retrieval.

import fs from 'fs';
import path from 'path';
import { DOCUMENTS_DIR } from '../lib/storage.js';

interface SaveDocumentInput {
  content: string;
  type: 'resume' | 'cover_letter';
  jobId: string;
  format: 'md' | 'txt';
}

export function saveDocument(input: SaveDocumentInput): { filePath: string } {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `${input.jobId}-${input.type}-${timestamp}.${input.format}`;
  const filePath = path.join(DOCUMENTS_DIR, filename);
  fs.writeFileSync(filePath, input.content, 'utf-8');
  return { filePath };
}
