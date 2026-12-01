# Product Requirements Document (PRD) — StudySphere CRM

## 1. Product Vision & Scope
- **Product:** StudySphere CRM (Internal Study-Abroad Consultancy CRM for StudySphere, architected SaaS-ready via `workspaceId`).
- **Companion Application:** StudySphere Public Website (React/Express/Neon), connected asynchronously via authenticated webhook (`POST /api/webhooks/studysphere-lead`).
- **Primary Goal:** Give StudySphere managers and counselors a fast, distraction-free operational workspace to capture leads, assign counselors, track student journeys across 8 counseling stages, manage follow-ups, verify Cloudinary-hosted student documents, and track university applications.

## 2. User Roles & Permissions
1. **SUPER_ADMIN / MANAGER:**
   - Full visibility across all leads, students, applications, documents, team members, and analytics within `workspaceId`.
   - Can assign/reassign leads to any counselor, view/copy `webhookSecret`, manage team accounts, and review agency-wide KPIs.
2. **COUNSELOR:**
   - Views leads assigned to them plus unassigned inbox leads (`assignedToId: null`).
   - Can claim unassigned leads, update stages, edit student academic profiles, log calls/meetings/notes, schedule follow-ups, upload/verify documents, and manage university applications for their students.

## 3. Core Functional Modules & Build Status

### Slice 1: Foundation, SaaS-Ready Schema & Auth [COMPLETED]
- Prisma + Neon PostgreSQL schema scoped by `workspaceId`: `Workspace`, `User`, `Lead`, `ActivityLog`, `StudentDocument`, `Application`.
- JWT authentication (`POST /api/auth/login`, `GET /api/auth/me`) and Navy-to-Teal (`#09090B` -> `#0B1F3A` -> `#0D9488`) CRM shell with Light/Dark toggle and pinned bottom profile/sign-out.

### Slice 2: Website Webhook Bridge & Lead Inbox [COMPLETED]
- Public webhook (`POST /api/webhooks/studysphere-lead`) validated by `x-webhook-secret` with smart phone/email deduplication and automatic `WEBHOOK_RECEIVED` activity logging.
- Lead Inbox (`/leads`) with search, stage/source/country filters, `All / My / Unassigned` tabs, inline counselor assignment/claiming, manual `+ Add New Lead` modal, and Admin Website Sync status card.

### Slice 3: Visual Pipeline (Kanban Board) [COMPLETED]
- Interactive 8-stage Kanban board (`/pipeline`): `NEW_LEAD`, `COUNSELED`, `DOCS_COLLECTED`, `APPLIED`, `OFFER_RECEIVED`, `VISA_FILED`, `ENROLLED`, and toggleable `LOST`.
- Drag-and-drop plus quick-move controls with optimistic UI updates and automatic `STAGE_CHANGE` audit logs.

### Slice 4: Student 360° Profile & Follow-Up Timeline [NEXT]
- Students Directory (`/students`) and Student 360° Workspace (`/students/:id`).
- Editable contact & study-abroad profile (preferred country, intake, study level, SSC/HSC/CGPA summary, English test & score, budget).
- Instant stage & counselor controls, clickable Phone (`tel:`) and WhatsApp (`wa.me`) links, `nextFollowUpAt` scheduler, and chronological `ActivityLog` composer (`CALL`, `MEETING`, `NOTE`).

### Slice 5: Document Vault & University Applications [PLANNED]
- **Document Vault:** Upload student files (Passport, Transcripts, IELTS/PTE, CV, SOP, Bank Statement) to Cloudinary via backend upload endpoint; track checklist status (`PENDING`, `UPLOADED`, `VERIFIED`, `REJECTED`) and counselor remarks.
- **University Applications:** Track multiple university applications per student (`universityName`, `country`, `programName`, `intake`, `tuitionFee`, `appliedDate`, status from `DRAFT` through `CONDITIONAL_OFFER` / `UNCONDITIONAL_OFFER` / `VISA_APPROVED` / `REJECTED`).

### Slice 6: Executive Dashboard, Team Settings & Live Website Hookup [PLANNED]
- **Dashboard (`/dashboard`):** Today's & overdue follow-ups list, stage funnel counts, destination country breakdown, and counselor workload/conversion metrics.
- **Team & Settings (`/settings`):** Admin user management (create/activate/deactivate counselors) and webhook configuration.
- **StudySphere Website Integration:** Fire non-blocking webhook `POST` on public consultation/event submissions and add `"Open CRM ↗"` link in StudySphere website admin sidebar.

## 4. Non-Functional & UX Standards
- **Zero-Clutter UI:** Never expose raw database IDs, JSON blobs, or API URLs in user-facing views.
- **Data Integrity:** Every database read/write must enforce `workspaceId` isolation and role-based access checks.
- **Verification Gate:** Every slice must pass `npm run typecheck` and `npm run build` in both `/server` and `/client` with zero errors before moving forward.
