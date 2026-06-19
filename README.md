# co-op-search

A Claude Code plugin for Northeastern students to find, rank, and apply to co-op jobs on NUworks.

## What it does

- Fetches co-op listings from NUworks and ranks them against your profile
- Tailors your resume and writes cover letters for specific jobs
- Submits applications directly through NUworks

## Requirements

- [Claude Code](https://claude.ai/code) (CLI or desktop app)
- Node.js 18+
- A Northeastern University NUworks account

## Setup

1. **Clone the repo**
   ```bash
   git clone https://github.com/cassiayue-byte/co-op-search.git
   cd co-op-search
   ```

2. **Build the MCP server**
   ```bash
   cd mcp-server
   npm install
   npm run build
   cd ..
   ```

3. **Open in Claude Code**
   ```bash
   claude .
   ```
   Claude Code reads `.mcp.json` at the project root and automatically starts the MCP server. The slash commands are loaded from `commands/`.

## Commands

| Command | Description |
|---------|-------------|
| `/scan` | Fetch and rank the latest NUworks co-op listings |
| `/jobs` | Show the cached ranked job list |
| `/profile` | Set up or update your student profile |
| `/profile-review` | Audit profile content quality and fill gaps |
| `/apply <job>` | Resume + cover letter workflow for a job |
| `/review-docs` | Review a resume or cover letter against the DMSB checklist |
| `/prep <job>` | Interview prep suite |
| `/nuworks-login` | Log in to NUworks manually |

## First run

1. Run `/profile` to add your major, skills, experiences, and coursework
2. Run `/scan` to fetch and rank jobs matched to your profile
3. Run `/apply <job number>` to start an application

## Data storage

Your profile, credentials, and application data are stored locally in `data/`. This directory is gitignored — your information never leaves your machine.
