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
  linkedinUrl?: string;
  websiteUrl?: string;
  resumePath?: string;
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

export interface Course {
  id: string;
  name: string;
  description: string;
}

export interface Job {
  id: string;
  title: string;
  company: string;
  description: string;
  requirements: string[];
  deadline?: string;
  postedDate: string;
  nuworksUrl: string;
  scrapedAt: string;
  // Fields from the Symplicity REST API (absent in older cached entries)
  location?: string;
  payRange?: string;
  isQualified?: boolean;
  workType?: string;
  // Lifecycle tracking — set by the scraper on each scan
  lastSeenAt?: string;   // ISO timestamp of the most recent scan that returned this job
  expired?: boolean;     // true if the job was not returned on the most recent scan
}

export interface JobsCache {
  lastScrapedAt: string;
  jobs: Job[];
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
