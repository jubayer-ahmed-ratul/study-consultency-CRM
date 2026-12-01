# StudySphere CRM — Engineering & Design Rules

## 1. Product Identity & Ecosystem Context
- **Product Name:** StudySphere CRM (Internal Study-Abroad Consultancy CRM, architected SaaS-ready via `workspaceId`).
- **Companion Public Site:** StudySphere (`studysphere`), connected via authenticated backend webhook (`POST /api/webhooks/studysphere-lead`).
- **Core Purpose:** Fast, zero-clutter operational CRM for counselors and managers to track student leads from initial website/social inquiry through counseling, document verification, university application, and visa enrollment.

## 2. Tech Stack & Architecture
- **Monorepo / Workspace Structure:**
  - `/client` — React 18+, TypeScript, Vite, Tailwind CSS, Lucide Icons (deployed on Vercel).
  - `/server` — Node.js, Express, TypeScript, Prisma ORM, PostgreSQL / Neon DB (deployed on Render).
- **Media Storage:** Cloudinary for student documents (passports, transcripts, IELTS/PTE, SOPs, offer letters).
- **Multi-Tenancy Readiness:** Every core business table (`User`, `Lead`, `ActivityLog`, `StudentDocument`, `Application`) MUST scope queries by `workspaceId` (default seeded workspace: `studysphere-main`). Never write unscoped queries.

## 3. UI/UX & Design System (Strict Compliance)
- **Brand Palette:**
  - Deep Black / Ink: `#09090B`
  - Deep Navy: `#0B1F3A`
  - Primary Teal Accent: `#0D9488` (Hover: `#0F766E`)
- **Theme Support:** Support clean Dark & Light mode toggle in the CRM dashboard shell, defaulting to a crisp, high-contrast operational layout.
- **Sidebar & Navigation Rules:**
  - Fixed/pinned left sidebar with Navy-to-Teal brand identity (`#09090B` -> `#0B1F3A` -> `#0D9488`).
  - Apply `.no-scrollbar` utility on scrollable sidebar/containers so native scrollbar tracks/arrows never appear.
  - Pin the logged-in User Profile card (name, role badge) and `Sign Out` button permanently at the bottom of the sidebar.
- **Non-Technical Clarity:** Never expose raw database IDs, raw JSON blobs, or API endpoint strings in the UI. Use clean badges, human-readable timestamps, and structured forms.

## 4. Coding Standards & Verification Protocol
- **Modularity:** Keep components small, strongly typed (no `any`), and organized by feature (`features/leads`, `features/pipeline`, `features/students`, `features/documents`, `features/applications`, `features/dashboard`).
- **Role-Based Access Control (RBAC):**
  - `SUPER_ADMIN` & `MANAGER`: Full visibility across all leads, counselor assignment, team management, and webhook settings.
  - `COUNSELOR`: Sees assigned leads/students and unassigned inbox leads (configurable), can log activities, upload/verify documents, and update applications.
- **Definition of Done (Every Slice):**
  1. Run `npm run typecheck` (or `tsc --noEmit`) in both `/client` and `/server` with zero errors.
  2. Run `npm run build` in both `/client` and `/server` with zero errors.
  3. Verify no dead code, unused imports, or hardcoded mock data remains once wired to Prisma.
