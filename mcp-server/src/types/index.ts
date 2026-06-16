// All shared TypeScript types for the co-op search MCP server.
// These mirror the data models defined in dev/tech-spec.md section 5.

export interface Profile {
  name: string;
  email: string;
  major: string;
  graduationYear: number;
  coopCycle: 'fall' | 'spring';
  gpa?: number;
  skills: string[];
  experiences: Experience[];
  projects: Project[];
  coursework: Course[];
  interests: string[];
  phone?: string;
  awards?: string[];
  certifications?: string[];
  linkedinUrl?: string;
  websiteUrl?: string;
  resumePath?: string;
  projectLinks?: ProjectLink[];
  targetRoles?: string[];
  targetIndustries?: string[];
  targetLocations?: string[];
  updatedAt: string;
}

export interface Experience {
  id: string;
  title: string;
  company: string;
  startDate: string;   // YYYY-MM
  endDate?: string;    // YYYY-MM; omit if current
  bullets: string[];
}

export interface Project {
  id: string;
  name: string;
  description: string;
  techStack: string[];
  bullets: string[];
  url?: string;
}

export interface ProjectLink {
  url: string;
  label?: string;   // human-friendly name, e.g. "MapMyDays GitHub"
  addedAt: string;  // ISO date string
}

export interface Course {
  id: string;
  name: string;
  description: string;
}

// Lightweight job record — stored in jobs-cache.json. No description to keep the file small.
export interface JobSummary {
  id: string;
  title: string;
  company: string;
  deadline?: string;
  jobStart?: string;  // co-op start date from jobs_iso_times.job_start
  jobEnd?: string;    // co-op end date from jobs_iso_times.job_end
  postedDate: string;
  nuworksUrl: string;
  scrapedAt: string;
  location?: string;
  payRange?: string;
  isQualified?: boolean;
  workType?: string;
  // Lifecycle tracking — set by the scraper on each scan
  lastSeenAt?: string;
  expired?: boolean;
  // Match scores — set by scorer.py, cleared when profile changes
  matchScore?: number;
  matchReasons?: string[];
  scoredAt?: string;  // ISO 8601 — when this job was last scored; used for 24h TTL
  appliedAt?: string; // ISO 8601 — set when save_application is called with status "applied"
}

// Full job description — stored separately in jobs-descriptions.json, keyed by job ID.
export interface JobDescriptionsStore {
  [id: string]: string;
}

export interface JobsCache {
  lastScrapedAt: string;
  jobs: JobSummary[];
}

export interface Application {
  id: string;
  jobId: string;
  jobTitle: string;
  company: string;
  status: 'saved' | 'applied' | 'interviewing' | 'rejected' | 'offered';
  appliedAt?: string;
  resumePath?: string;
  coverLetterPath?: string;
  notes: string;
  nuworksApplicationId?: string;
  createdAt: string;
  updatedAt: string;
}
