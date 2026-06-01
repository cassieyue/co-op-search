// MCP tool: parse_resume_pdf.
// Extracts text from a PDF and returns both raw text and a structured profile
// suggestion for Claude to review with the user before saving.

import pdfParse from 'pdf-parse';
import fs from 'fs';
import type { Profile } from '../types/index.js';

interface ParseResult {
  rawText: string;
  suggestedProfile: Partial<Profile>;
  error?: string;
}

export async function parseResumePdf(filePath: string): Promise<ParseResult> {
  try {
    const buffer = fs.readFileSync(filePath);
    const data = await pdfParse(buffer);
    const rawText = data.text;

    // The structured suggestion is intentionally minimal — Claude reads rawText
    // and fills in suggestedProfile conversationally with the user.
    // Only the resumePath is set here as a concrete fact we can assert.
    const suggestedProfile: Partial<Profile> = {
      resumePath: filePath,
    };

    return { rawText, suggestedProfile };
  } catch (err) {
    return {
      rawText: '',
      suggestedProfile: {},
      error: String(err),
    };
  }
}
