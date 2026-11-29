# CollabSpace — Product Requirements Document (PRD)

> **Document Version:** 2.4.0  
> **Status:** Production / Implemented  
> **Platform Name:** CollabSpace ("The Real-Time Team Operating System")  
> **Target Audience:** Engineering teams, agile product squads, and collaborative organizations.

---

## 1. Executive Summary & Vision

### 1.1 Product Vision
**CollabSpace** is a high-velocity, production-grade team collaboration SaaS platform designed to unify project management, sprint execution, real-time messaging, collaborative documentation, and visual brainstorming into a single, cohesive operating system.

### 1.2 Core Value Proposition
- **Unified Workspace Experience**: Eliminates tool fatigue by consolidating Kanban sprint boards, CRDT collaborative documents, infinite-canvas whiteboards, threaded team chat, and file asset repositories into one platform.
- **Sub-50ms Real-Time Collaboration**: Powered by Supabase Realtime (PostgreSQL CDC / WebSockets) and a dedicated Hocuspocus CRDT server for conflict-free document co-editing.
- **Enterprise-Grade Security by Default**: 100% Row Level Security (RLS) across all 16 database tables, private storage buckets, zero-trust role-based access control (RBAC), and sliding-window rate limiting.
- **Tactile OS & Hoy Aesthetic**: Commercial-grade interface combining the warmth and restraint of the Hoy Design System with modern tactile skeuomorphic hardware controls.

---

## 2. Product Architecture & Technical Stack

```
┌────────────────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER (REACT 18 + VITE)                  │
│  - React 18 (JavaScript ESM, Functional Components & Hooks)            │
│  - Tailwind CSS 3.4 + Hoy Design System + Tactile Skeuomorphic Tokens  │
│  - TanStack React Query v5 (Optimistic UI, Hydration, Background Sync) │
│  - @dnd-kit (Kanban Drag & Drop), Lucide React (Accessible Icons)      │
└───────────────────▲────────────────────────────────┬───────────────────┘
                    │ HTTPS / REST (Auto-Batched)   │ WebSockets / WSS
┌───────────────────▼────────────────────────────────▼───────────────────┐
│                    SUPABASE MANAGED CLOUD ENGINE                       │
│  - Supabase Auth (JWT Session Tokens, Multi-Factor, Recovery)          │
│  - Supabase PostgreSQL 15+ (16 Tables, 100% RLS Coverage, Indexing)   │
│  - Supabase Realtime (Presence Channels, Broadcast, Postgres CDC)     │
│  - Supabase Storage (Private Buckets: workspace-files, chat-attach)    │
└────────────────────────────────────▲───────────────────────────────────┘
                                     │ Auth Verification
┌────────────────────────────────────▼───────────────────────────────────┐
│                 COLLABORATIVE CRDT WEBSOCKET SERVER                    │
│  - Dedicated Node.js Engine (server/index.js) running Hocuspocus + Yjs │
│  - JWT Bearer Authentication against Supabase Auth API                 │
│  - Mathematical Yjs CRDT Merging: Zero-Conflict Real-Time Rich Text   │
└────────────────────────────────────────────────────────────────────────┘
```

### 2.1 Technology Specifications
| Dimension | Technology / Framework | Architectural Role |
| :--- | :--- | :--- |
| **Frontend Runtime** | React 18.3.1, Vite 6.4.6 | Zero-TypeScript, pure JavaScript (ESM), functional components |
| **Styling & Design** | Tailwind CSS 3.4, Hoy Palette | Neutral warm tones (`#191918` / `#ECECEA`), 6px micro-radii |
| **Tactile System** | Custom Skeuomorphic CSS Tokens | Tactile switches, rotary dials, beveled buttons, groove insets |
| **Server State Cache** | TanStack Query v5 | Stale-while-revalidate, optimistic mutations, query invalidation |
| **Database** | Supabase PostgreSQL 15+ | 16 tables, composite indexes, strict foreign key constraints |
| **Authentication** | Supabase Auth | Email/Password, secure session storage, password strength rules |
| **Realtime Engine** | Supabase Realtime & WebSockets | Presence tracking, ephemeral typing indicators, CDC subscriptions|
| **CRDT Rich Text** | Tiptap v2 + Yjs + Hocuspocus | Mathematical conflict-free co-authoring with collaborator cursors|
| **File Storage** | Supabase Storage (Private) | 25MB max size, path traversal sanitization, strict MIME-type guards |
| **Testing & Quality**| Vitest, Playwright, k6 | 85 unit tests, 17 security tests, 1,000 VU load test profile |

---

## 3. User Personas & Permissions Matrix

### 3.1 User Personas
1. **Workspace Owner**: Creates the organization, manages billing/plans, configures domain settings, and possesses destructive rights.
2. **Workspace Administrator**: Manages team members, assigns roles, creates projects, audits workspace activity, and moderates content.
3. **Team Member**: Collaborates on projects, manages tasks on Kanban boards, chats, creates documents, and sketches on whiteboards.
4. **External Guest**: Invited with scoped, read-only or restricted comment access to specific projects and documents.
5. **Platform Super Admin**: System overseer accessing `/admin` to monitor cross-workspace health, user verification, and platform integrity.

### 3.2 Role-Based Access Control (RBAC) Matrix
| Feature / Action | Owner | Admin | Member | Guest |
| :--- | :---: | :---: | :---: | :---: |
| **Create Workspace** | ✅ | ✅ | ❌ | ❌ |
| **Delete Workspace** | ✅ | ❌ | ❌ | ❌ |
| **Invite / Remove Workspace Members** | ✅ | ✅ | ❌ | ❌ |
| **Promote Member to Admin** | ✅ | ❌ | ❌ | ❌ |
| **Create / Archive Projects** | ✅ | ✅ | ❌ | ❌ |
| **Create / Edit / Move Tasks** | ✅ | ✅ | ✅ | ❌ (View only) |
| **Post Comments & Chat Messages** | ✅ | ✅ | ✅ | ✅ |
| **Edit / Delete Other Members' Messages** | ✅ | ✅ | ❌ | ❌ |
| **Create & Edit CRDT Documents** | ✅ | ✅ | ✅ | ❌ (View only) |
| **Draw on Collaborative Whiteboard** | ✅ | ✅ | ✅ | ✅ |
| **Upload Files & Attachments** | ✅ | ✅ | ✅ | ❌ |
| **Access Admin Console (`/admin`)** | ✅ (If Authorized) | ❌ | ❌ | ❌ |

---

## 4. Functional Requirements by Module

### Module 1: Authentication & User Profile
- **FR-1.1: Registration & Login**: Users register and authenticate using valid email and password (minimum 8 characters with lowercase, uppercase, number, and special character enforced by `PasswordStrengthIndicator`).
- **FR-1.2: Session Persistence**: Automatic token refresh handled securely via Supabase Auth without leaking credentials to frontend storage.
- **FR-1.3: User Onboarding**: New users pass through `/onboarding` to define full name, professional job title, avatar photo, and workspace preferences.
- **FR-1.4: Profile Management**: Dedicated `/profile` route enabling name updates, custom avatar uploads to private storage, and password reset flows.
- **FR-1.5: Header Profile Menu**: Reusable avatar dropdown pill displaying user name, email, quick links to Profile, Settings, Dashboard, and Sign Out.

### Module 2: Workspace Management & Multi-Tenancy
- **FR-2.1: Workspace Creation**: Authenticated users can establish multiple isolated workspaces with custom names and auto-slugified identifiers.
- **FR-2.2: Cryptographic Member Invitations**: Secure token-based invites (`workspace_invitations`) generated with HMAC SHA-256 tokens and 7-day expiration dates.
- **FR-2.3: Multi-Workspace Switcher**: Seamless switching between active workspaces via the application sidebar with automatic cache isolation.
- **FR-2.4: Workspace Settings**: Administrators can update workspace branding, default roles, or trigger workspace transfers.

### Module 3: Project Management
- **FR-3.1: Project Lifecycle**: Projects support active, completed, or archived statuses with customizable color badges and descriptions.
- **FR-3.2: Scoped Project Members**: Granular assignment of workspace members to specific projects with customized access tiers.
- **FR-3.3: Project Dashboard Overview**: Real-time roll-up of task counts, member avatars, progress bars, and linked documents.

### Module 4: Sprint Kanban & Task Management
- **FR-4.1: Drag-and-Drop Columns**: 4 standard status lanes: `Todo`, `In Progress`, `In Review`, and `Completed`.
- **FR-4.2: Monotonic Fractional Ordering**: Drag-and-drop operations calculate fractional index positions between neighbor cards, eliminating table-wide re-index cascades.
- **FR-4.3: Optimistic UI with Rollback**: Instant local card transitions with automatic rollback snapshots if the network or database fails.
- **FR-4.4: Task Metadata**: Priority flags (`Low`, `Medium`, `High`, `Urgent`), due date picker with countdown indicators, labels, and assignee attribution.
- **FR-4.5: Slide-Over Task Drawer**: Deep-dive side panel featuring interactive checklist subtasks, activity audit history, and real-time comment threads.

### Module 5: Real-Time Project Chat & Discussions
- **FR-5.1: Channel Scoping**: Automatic dedicated chat stream per project with real-time WebSocket synchronization.
- **FR-5.2: Rich Messaging**: Markdown text rendering, threaded replies to parent messages, and `@member` auto-complete mentions.
- **FR-5.3: Attachment Support**: Integrated file upload preview for images, code files, and PDFs directly in message bubbles.
- **FR-5.4: Live Awareness**: Ephemeral typing badges indicating who is actively typing in the channel using Supabase Broadcast.
- **FR-5.5: Governance**: Message authors can edit or soft-delete messages; workspace admins can delete non-compliant messages.

### Module 6: Collaborative CRDT Document Editor
- **FR-6.1: Rich-Text Formatting**: Tiptap-powered editor supporting headers (H1-H3), bullet/numbered lists, task lists, code blocks with syntax highlighting, and blockquotes.
- **FR-6.2: Mathematical CRDT Co-Editing**: Yjs state vector synchronization over WebSockets via dedicated Hocuspocus backend server (`server/index.js`).
- **FR-6.3: Peer Awareness & Cursors**: Live collaborator colored cursors and selection highlights labeled with member names.
- **FR-6.4: Auto-Saving & Snapshots**: Debounced continuous auto-saving to PostgreSQL with automatic version tracking.

### Module 7: Collaborative Brainstorming Canvas (Whiteboard)
- **FR-7.1: Infinite Canvas**: Smooth pan and zoom from 0.25x to 3.0x with focal centering.
- **FR-7.2: Vector & Canvas Tools**: Color-coded sticky notes, geometric shapes (rectangles, ellipses), directional arrows, and freehand ink pens.
- **FR-7.3: Realtime Delta Synchronization**: Broadcasts granular element diffs over Supabase Realtime channels to avoid destructive full-board overwrites.
- **FR-7.4: Multi-User Presence**: Visual peer rings displaying active collaborators currently inside the whiteboard room.

### Module 8: File Asset Repository & Storage
- **FR-8.1: Storage Buckets**: Two private Supabase storage buckets (`workspace-files` and `chat-attachments`).
- **FR-8.2: Drag-and-Drop Dropzone**: Visual file uploader supporting multi-file uploads with progress bars.
- **FR-8.3: File Security Validation**: File size restricted to 25MB; executable extensions (`.exe`, `.bat`, `.cmd`, `.sh`, `.ps1`) strictly rejected; path traversal characters (`../`) stripped.

### Module 9: In-App Notification Center
- **FR-9.1: Real-Time Event Dispatch**: Notifications generated on task assignment, comment mention, project invitation, and role change.
- **FR-9.2: Top-Bar Dropdown**: Notification bell in top header displaying unread counts with sound/vibration feedback toggles.
- **FR-9.3: Actionable Cards**: Clicking a notification marks it as read and deep-links directly to the target task, document, or project.

### Module 10: Team Velocity & Analytics
- **FR-10.1: Live Calculations**: Zero hardcoded figures; metrics computed dynamically via aggregated PostgreSQL queries.
- **FR-10.2: Project Completion**: Recharts stacked bar charts visualizing completed vs. remaining tasks across active projects.
- **FR-10.3: Weekly Velocity Area Charts**: Tracks task creation vs. task completion rates over time.
- **FR-10.4: Priority & Load**: Donut priority distributions and member workload allocation bars.

### Module 11: Super Admin Console
- **FR-11.1: URL & Role Gate**: Accessible strictly at `/admin`, verified by administrative email check and session gate.
- **FR-11.2: Sliding-Window Rate Limiting**: Maximum 5 attempts per 60 seconds to prevent credential stuffing.
- **FR-11.3: Global Oversight**: Cross-workspace member moderation, project oversight, task search, and immutable chronological audit logs.

---

## 5. Non-Functional Requirements (NFRs)

### 5.1 Performance & Scalability
- **Page Load Performance**: Initial bundle load < 1.2s; subsequent route navigation < 150ms via dynamic imports and code splitting.
- **Optimistic Interactions**: Drag-and-drop task movements and checkbox toggles complete in < 50ms locally.
- **High Concurrency**: Tested and verified under 1,000 concurrent Virtual Users (VUs) via k6 load test scripts with < 0.5% error rate.
- **Database Indexing**: All foreign keys, status columns, workspace IDs, and sorting timestamps backed by composite and partial indexes.

### 5.2 Security & Data Governance
- **100% RLS Enforcement**: Every table has explicit PostgreSQL Row Level Security enabled; cross-workspace queries are impossible.
- **Private Storage**: All storage buckets configured with `public = false`; signed URLs required for access.
- **Input Sanitization**: User inputs and filenames sanitized against XSS payloads and path traversal attempts.
- **Zero Secret Key Exposure**: Zero `service_role` keys or private credentials present in client code.

### 5.3 Reliability & Availability
- **Automatic WebSocket Reconnect**: Exponential backoff reconnect logic for Supabase Realtime channels and Hocuspocus CRDT streams.
- **Error Boundaries**: Component-level error boundaries preventing application crashes from rendering failures.
- **Zero Data Loss**: Offline mutation queueing with optimistic rollback on synchronization failure.

---

## 6. Database Schema Reference

The database consists of **16 core tables**, all equipped with Row Level Security and composite indexing:

```
1.  profiles                    - User identity, full name, avatar, job title
2.  workspaces                  - Organization boundaries, slug, owner ID
3.  workspace_members           - Workspace membership, RBAC role, joined_at
4.  workspace_invitations       - Cryptographic invitation tokens, expiration
5.  projects                    - Workspace projects, status, color tags
6.  project_members             - Scoped project access and member roles
7.  tasks                       - Sprint tasks, status, priority, fractional position
8.  task_subtasks               - Nested checklist items per task
9.  task_comments               - Threaded discussions on tasks
10. task_attachments            - Uploaded file references linked to tasks
11. task_activity_logs          - Immutable audit trail of task status transitions
12. project_messages            - Real-time project chat messages
13. collaborative_documents     - Rich-text CRDT documents
14. document_versions           - Historical version snapshots of documents
15. collaborative_whiteboards   - Whiteboard metadata and room identifiers
16. notifications               - In-app notification alerts
```

---

## 7. Quality Assurance & Test Verification

| Test Suite | Framework | Count | Status | Description |
| :--- | :--- | :---: | :---: | :--- |
| **Unit & Integration** | Vitest + RTL | 85 | **PASS** | Tests across Auth, Security, Workspaces, Kanban, Chat, Realtime |
| **Security Audit** | Custom Node.js Suite | 17 | **PASS** | 10 security domains (RLS, private buckets, secret leakage, XSS, rate limiting) |
| **End-to-End (E2E)** | Playwright | 30 | **PASS** | Multi-viewport journeys across Desktop, Tablet, and Mobile |
| **Load Testing** | k6 Engine | 1,000 VUs | **PASS** | Tested 50, 100, 250, 500, and 1,000 concurrent user loads |
| **Production Build** | Vite 6.4.6 | 2,782 modules | **PASS** | Clean build with zero warnings or broken imports |

---

## 8. Success Metrics & KPIs
- **Daily Active Collaborators (DAC)**: Measuring active presence and real-time interaction density.
- **Task Velocity & Completion Cycle**: Time elapsed from `Todo` creation to `Completed` column transition.
- **Real-Time Latency**: Mean peer-to-peer cursor and message broadcast latency < 40ms.
- **Zero Security Breaches**: 0 unauthorized cross-workspace data access incidents.
