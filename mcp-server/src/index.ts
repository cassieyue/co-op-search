// MCP server entry point.
// Registers all tools with the MCP SDK and starts the server over stdio.
// Claude communicates with this server via the MCP protocol.

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

import { checkSession, importCredentials, loginNuworks } from './tools/session.js';
import { searchJobs } from './tools/scraper.js';
import { getProfile, saveProfile } from './tools/profile.js';
import { getJobs, getJobDescription, saveJobScores } from './tools/jobs.js';
import { saveDocument } from './tools/documents.js';
import { getApplications, saveApplication } from './tools/tracker.js';
import { parseResumePdf } from './tools/pdf.js';
import { submitToNuworks } from './tools/submitter.js';

const server = new McpServer({
  name: 'co-op-search',
  version: '0.1.0',
});

// --- Session tools ---

server.tool(
  'login_nuworks',
  'Open a browser window for the user to log in to NUworks. After login, automatically navigates to the jobs page and captures credentials from the network request. Closes the browser when done. Blocks until credentials are captured or 5 minutes elapse.',
  {},
  async () => {
    const result = await loginNuworks();
    return { content: [{ type: 'text', text: JSON.stringify(result) }] };
  }
);

server.tool(
  'check_session',
  'Check whether valid NUworks credentials are saved and how fresh they are',
  {},
  async () => {
    const result = checkSession();
    return { content: [{ type: 'text', text: JSON.stringify(result) }] };
  }
);

server.tool(
  'import_credentials',
  'Parse a cURL string copied from browser DevTools and save the credentials encrypted. The user gets the cURL from: DevTools → Network → find /api/v2/jobs request → right-click → Copy as cURL.',
  { curlString: z.string().describe('Full cURL command copied from browser DevTools') },
  async ({ curlString }) => {
    const result = importCredentials(curlString);
    return { content: [{ type: 'text', text: JSON.stringify(result) }] };
  }
);

// --- Job search (API-based) ---

server.tool(
  'search_jobs',
  'Fetch co-op job listings from the NUworks API and update the local cache',
  {
    perPage: z.number().optional().describe('Number of results to fetch (max 1736)'),
    page: z.number().optional().describe('Page number'),
    sort: z.string().optional().describe('Sort order — !postdate for newest first'),
    jobType: z.string().optional().describe('Job type code — 5 for co-op'),
    majorCode: z.string().optional().describe('Major filter code — e.g. 0140 for D\'Amore-McKim'),
  },
  async (params) => {
    const result = await searchJobs(params);
    return { content: [{ type: 'text', text: JSON.stringify(result) }] };
  }
);

// --- Jobs cache ---

server.tool(
  'get_jobs',
  'Return cached job listings from disk without triggering an API call',
  {
    since: z.string().optional().describe('ISO 8601 date filter'),
    query: z.string().optional().describe('Keyword filter — searches title, company, and description'),
  },
  async ({ since, query }) => {
    const result = getJobs(since, query);
    return { content: [{ type: 'text', text: JSON.stringify(result) }] };
  }
);

server.tool(
  'save_job_scores',
  'Persist Claude match scores for a batch of jobs into the cache. Call after scoring jobs in /scan or /jobs so subsequent calls can skip re-scoring.',
  {
    scores: z.array(z.object({
      jobId: z.string(),
      score: z.number().min(0).max(100),
      reasons: z.array(z.string()),
    })).describe('Array of job scores to save'),
  },
  async ({ scores }) => {
    const result = saveJobScores(scores);
    return { content: [{ type: 'text', text: JSON.stringify(result) }] };
  }
);

server.tool(
  'get_job_description',
  'Return the full description for a single job by ID. Use before /apply or /prep to get the job requirements.',
  { jobId: z.string().describe('The job ID from get_jobs results') },
  async ({ jobId }) => {
    const result = getJobDescription(jobId);
    return { content: [{ type: 'text', text: JSON.stringify(result) }] };
  }
);

// --- Profile ---

server.tool(
  'get_profile',
  'Read the student profile from disk',
  {},
  async () => {
    const result = getProfile();
    return { content: [{ type: 'text', text: JSON.stringify(result) }] };
  }
);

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
    phone: z.string().optional(),
    awards: z.array(z.string()).optional(),
    certifications: z.array(z.string()).optional(),
    linkedinUrl: z.string().optional(),
    websiteUrl: z.string().optional(),
    resumePath: z.string().optional(),
    projectLinks: z.array(z.object({
      url: z.string(),
      label: z.string().optional(),
      addedAt: z.string(),
    })).optional(),
    targetRoles: z.array(z.string()).optional(),
    targetIndustries: z.array(z.string()).optional(),
    targetLocations: z.array(z.string()).optional(),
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

server.tool(
  'get_applications',
  'Return all tracked applications',
  {},
  async () => {
    const result = getApplications();
    return { content: [{ type: 'text', text: JSON.stringify(result) }] };
  }
);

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
  'Submit an application to NUworks via Playwright automation (Phase 1b — returns fallback URL for now)',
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
