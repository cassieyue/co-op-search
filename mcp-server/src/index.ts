// MCP server entry point.
// Registers all tools with the MCP SDK and starts the server over stdio.
// Claude communicates with this server via the MCP protocol.

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

import { checkSession, loginNuworks } from './tools/session.js';
import { scrapeNuworksJobs } from './tools/scraper.js';
import { getProfile, saveProfile } from './tools/profile.js';
import { getJobs } from './tools/jobs.js';
import { saveDocument } from './tools/documents.js';
import { getApplications, saveApplication } from './tools/tracker.js';
import { parseResumePdf } from './tools/pdf.js';
import { submitToNuworks } from './tools/submitter.js';

const server = new McpServer({
  name: 'co-op-search',
  version: '0.1.0',
});

// --- Session tools ---

server.tool('check_session', 'Check whether a valid NUworks session exists', {}, async () => {
  const result = await checkSession();
  return { content: [{ type: 'text', text: JSON.stringify(result) }] };
});

server.tool('login_nuworks', 'Open a browser window for the user to log in to NUworks manually', {}, async () => {
  const result = await loginNuworks();
  return { content: [{ type: 'text', text: JSON.stringify(result) }] };
});

// --- Scraper ---

server.tool(
  'scrape_nuworks_jobs',
  'Scrape NUworks for new co-op job listings using saved session cookies',
  { since: z.string().optional().describe('ISO 8601 date — only return jobs posted after this date') },
  async ({ since }) => {
    const result = await scrapeNuworksJobs(since);
    return { content: [{ type: 'text', text: JSON.stringify(result) }] };
  }
);

// --- Jobs cache ---

server.tool(
  'get_jobs',
  'Return cached job listings from disk without triggering a scrape',
  { since: z.string().optional().describe('ISO 8601 date filter') },
  async ({ since }) => {
    const result = getJobs(since);
    return { content: [{ type: 'text', text: JSON.stringify(result) }] };
  }
);

// --- Profile ---

server.tool('get_profile', 'Read the student profile from disk', {}, async () => {
  const result = getProfile();
  return { content: [{ type: 'text', text: JSON.stringify(result) }] };
});

server.tool(
  'save_profile',
  'Merge a partial update into the student profile',
  {
    name: z.string().optional(),
    email: z.string().optional(),
    major: z.string().optional(),
    graduationYear: z.number().optional(),
    coopCycle: z.enum(['fall', 'spring']).optional(),
    gpa: z.number().optional(),
    skills: z.array(z.string()).optional(),
    experiences: z.array(z.any()).optional(),
    projects: z.array(z.any()).optional(),
    coursework: z.array(z.any()).optional(),
    interests: z.array(z.string()).optional(),
    linkedinUrl: z.string().optional(),
    websiteUrl: z.string().optional(),
    resumePath: z.string().optional(),
  },
  async (update) => {
    const result = saveProfile(update);
    return { content: [{ type: 'text', text: JSON.stringify(result) }] };
  }
);

// --- PDF parsing ---

server.tool(
  'parse_resume_pdf',
  'Extract text and a profile suggestion from a PDF resume file',
  { filePath: z.string().describe('Absolute path to the PDF file') },
  async ({ filePath }) => {
    const result = await parseResumePdf(filePath);
    return { content: [{ type: 'text', text: JSON.stringify(result) }] };
  }
);

// --- Documents ---

server.tool(
  'save_document',
  'Save an AI-generated resume or cover letter to the documents folder',
  {
    content: z.string(),
    type: z.enum(['resume', 'cover_letter']),
    jobId: z.string(),
    format: z.enum(['md', 'txt']),
  },
  async (input) => {
    const result = saveDocument(input);
    return { content: [{ type: 'text', text: JSON.stringify(result) }] };
  }
);

// --- Application tracker ---

server.tool('get_applications', 'Return all tracked applications', {}, async () => {
  const result = getApplications();
  return { content: [{ type: 'text', text: JSON.stringify(result) }] };
});

server.tool(
  'save_application',
  'Create or update an application entry matched by jobId',
  {
    jobId: z.string(),
    jobTitle: z.string().optional(),
    company: z.string().optional(),
    status: z.enum(['saved', 'applied', 'interviewing', 'rejected', 'offered']).optional(),
    appliedAt: z.string().optional(),
    resumePath: z.string().optional(),
    coverLetterPath: z.string().optional(),
    notes: z.string().optional(),
    nuworksApplicationId: z.string().optional(),
  },
  async (input) => {
    const result = saveApplication(input);
    return { content: [{ type: 'text', text: JSON.stringify(result) }] };
  }
);

// --- Submission (Phase 1b stub) ---

server.tool(
  'submit_to_nuworks',
  'Submit an application to NUworks via Playwright automation (Phase 1b — returns fallback URL)',
  {
    jobId: z.string(),
    resumePath: z.string(),
    coverLetterPath: z.string().optional(),
  },
  async (input) => {
    const result = await submitToNuworks(input);
    return { content: [{ type: 'text', text: JSON.stringify(result) }] };
  }
);

// Start the server over stdio so Claude can connect to it.
const transport = new StdioServerTransport();
await server.connect(transport);
