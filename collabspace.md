# CollabSpace – Complete Technical & Architecture Guide

> **Critical Architecture Note (Read First):**
> While this guide covers all MERN stack concepts requested, **CollabSpace's actual source code is NOT built with MongoDB, Mongoose, or Express.js**. Instead, CollabSpace uses:
> - **Frontend**: React 18 + Vite 6 (JavaScript ESM) + Tailwind CSS 3.4 + TanStack React Query v5 + React Router v6 + React Hook Form + Zod
> - **Backend / Database / Auth / Storage / Realtime**: **Supabase** (PostgreSQL 15+ with 100% Row Level Security, Supabase Auth with JWTs, Supabase Storage private buckets, Supabase Realtime WebSockets, and Deno TypeScript Edge Functions: `auth-guard`, `super-admin-api`, `send-invitation`)
> - **Dedicated Node.js Real-Time Co-Authoring Microservice**: `server/index.js` + `server/hocuspocus.js` running `@hocuspocus/server` + `yjs` CRDTs (using the `ws` WebSocket library, **not** Express.js)
>
> Throughout this guide, every feature is documented **strictly from your actual source code**. Where traditional MERN components (Express, MongoDB, Mongoose, `bcrypt`, `req.user`, HttpOnly cookies) do not exist in your repository, they are explicitly marked as **NOT IMPLEMENTED** alongside how CollabSpace actually solves that problem.

---

## Table of Contents

1. [Implementation Status Summary](#implementation-status-summary)
2. [Part 1: Project Overview and Architecture](#part-1-project-overview-and-architecture)
3. [Part 2: Complete Project Folder Structure](#part-2-complete-project-folder-structure)
4. [Part 3: How the Application Starts](#part-3-how-the-application-starts)
5. [Part 4: Complete Authentication System](#part-4-complete-authentication-system)
6. [Part 5: Complete API Working](#part-5-complete-api-working)
7. [Part 6: Backend & Edge Function Internal Working](#part-6-backend--edge-function-internal-working)
8. [Part 7: Database Design (Supabase PostgreSQL vs. MongoDB)](#part-7-database-design-supabase-postgresql-vs-mongodb)
9. [Part 8: React Frontend Internal Working](#part-8-react-frontend-internal-working)
10. [Part 9: Complete CollabSpace Feature Workflows](#part-9-complete-collabspace-feature-workflows)
11. [Part 10: Real-Time Communication](#part-10-real-time-communication)
12. [Part 11: Security – Complete Code Audit](#part-11-security--complete-code-audit)
13. [Part 12: Environment Variables and Deployment](#part-12-environment-variables-and-deployment)
14. [Part 13: Error Handling and Performance](#part-13-error-handling-and-performance)
15. [Part 14: Complete End-to-End Request Flow Diagrams](#part-14-complete-end-to-end-request-flow-diagrams)
16. [Part 15: Interview Preparation (100+ Questions & Answers)](#part-15-interview-preparation-100-questions--answers)
17. [Part 16: 12-Day Beginner-to-Pro Learning Roadmap](#part-16-12-day-beginner-to-pro-learning-roadmap)
18. [Part 17: Technical Glossary](#part-17-technical-glossary)

---

## Implementation Status Summary

| Technology / Feature | Status in CollabSpace | Actual Implementation in Repo |
| :--- | :---: | :--- |
| **React 18 + Vite 6 Frontend** | **IMPLEMENTED** | `src/main.jsx`, `src/App.jsx`, `vite.config.js` |
| **MongoDB & Mongoose** | **NOT IMPLEMENTED** | Replaced by **Supabase PostgreSQL 15+** (`supabase/migrations/*.sql`) |
| **Express.js REST Server** | **NOT IMPLEMENTED** | Replaced by **Supabase PostgREST API + Deno Edge Functions** (`supabase/functions/*`) |
| **Node.js WebSocket Server** | **IMPLEMENTED** | `server/index.js`, `server/hocuspocus.js` (`@hocuspocus/server` + `yjs`) |
| **Password Hashing (`bcrypt`) in Node** | **NOT IMPLEMENTED** | Handled internally by **Supabase Auth (GoTrue)** |
| **JWT Authentication** | **IMPLEMENTED** | Issued by **Supabase Auth** (`@supabase/supabase-js`) |
| **HttpOnly Cookie Token Storage** | **NOT IMPLEMENTED** | Uses `localStorage` (`storageKey: 'collabspace-auth-token'`) via Supabase SDK |
| **RBAC & Multi-Tenant Isolation** | **IMPLEMENTED** | 100% PostgreSQL **Row Level Security (RLS)** + `platform_admins` table |
| **Brute-Force & CAPTCHA Guard** | **IMPLEMENTED** | `supabase/functions/auth-guard/index.ts` + Cloudflare Turnstile |
| **Platform Super Admin Console** | **IMPLEMENTED** | `src/pages/SuperAdminPage.jsx` + `supabase/functions/super-admin-api/index.ts` |
| **Real-Time Chat, Presence, Kanban** | **IMPLEMENTED** | Supabase Realtime WebSockets (`src/integrations/supabase/realtime.js`) |
| **Real-Time CRDT Docs** | **IMPLEMENTED** | Tiptap + Yjs + Hocuspocus (`server/hocuspocus.js`, `server/persistence.js`) |
| **Private File Storage** | **IMPLEMENTED** | Supabase Storage private buckets (`workspace-files`, `chat-attachments`) |

---

## Part 1: Project Overview and Architecture

### 1. What is CollabSpace?
**CollabSpace** is a multi-tenant, real-time team collaboration SaaS platform. It combines Kanban sprint boards, real-time team chat channels, live co-authored documents (CRDTs), collaborative whiteboards, private file sharing, analytics, and a server-verified Platform Super Admin console into one application.

### 2. What Problem Does It Solve?
Teams normally juggle 4–5 disconnected tools (Slack for chat, Jira/Trello for tasks, Notion/Google Docs for notes, Google Drive for files). CollabSpace unifies them into one workspace with strict workspace isolation so different organizations never see each other's data.

### 3. What is the MERN Stack vs. CollabSpace's Actual Stack?
- **Traditional MERN**: **M**ongoDB (NoSQL database) + **E**xpress.js (Node.js REST framework) + **R**eact.js (UI library) + **N**ode.js (JavaScript runtime).
- **CollabSpace's Actual Stack (React + Node.js + Supabase)**:
  - **PostgreSQL (via Supabase)** instead of MongoDB: Relational SQL database with strict schemas, foreign keys, and Row Level Security (RLS).
  - **Supabase PostgREST + Deno Edge Functions** instead of Express.js: Auto-generated REST/RPC API over PostgreSQL plus serverless TypeScript functions (`auth-guard`, `super-admin-api`, `send-invitation`).
  - **React 18 + Vite 6**: Exact same frontend role as in MERN.
  - **Node.js (`server/index.js`)**: Runs the dedicated **Hocuspocus + Yjs** WebSocket server for real-time collaborative document editing.

### 4. Core Architecture Concepts (Beginner-Friendly)
- **Client-Server Architecture**: The **client** (React running in the user's browser) renders the UI and handles user clicks. The **server** (Supabase + `server/index.js`) authenticates users, enforces permissions, and stores data.
- **Frontend vs. Backend Responsibilities**:
  - *Frontend (`src/`)*: Renders UI, validates forms (React Hook Form + Zod), caches data (TanStack Query), manages UI state, and sends requests. **Never trusted for security.**
  - *Backend (`supabase/`, `server/`)*: Verifies JWT tokens, enforces PostgreSQL RLS and RBAC, hashes passwords (Supabase Auth), prevents brute-force attacks (`auth-guard`), and persists data.
- **Request-Response Cycle**: Browser sends an HTTP/HTTPS request (with JSON + JWT) -> Server validates JWT & permissions -> Database executes query -> Server returns JSON + HTTP status code -> React updates UI.
- **JSON (JavaScript Object Notation)**: Lightweight text format (`{"id": "123", "title": "Fix bug"}`) used to exchange data between React, Supabase, and Edge Functions.
- **HTTP vs. HTTPS**: HTTP sends plain text over the network; HTTPS encrypts traffic with TLS so attackers cannot read passwords or JWT tokens in transit. Production headers in `vercel.json` enforce HTTPS via `Strict-Transport-Security`.

### Actual CollabSpace Architecture Diagram

```mermaid
flowchart LR
    B[User Browser] --> R[React 18 + Vite 6 Frontend]
    R -->|HTTPS + JWT via supabase-js| SA[Supabase Auth / PostgREST / Storage]
    R -->|HTTPS + JWT| EF[Supabase Edge Functions: auth-guard, super-admin-api, send-invitation]
    R -->|WSS Realtime| SR[Supabase Realtime WebSockets]
    R -->|WS + JWT| HP[Node.js Hocuspocus + Yjs Server: server/index.js]
    SA --> PG[(Supabase PostgreSQL 15+ with 100% RLS)]
    EF --> PG
    SR --> PG
    HP -->|Service Role / Anon Key| PG
    PG -->|Filtered JSON Rows| R
```

---

## Part 2: Complete Project Folder Structure

Below is the actual folder structure discovered in `d:\CollabSpace`:

| Path | Responsibility & Workflow Role | Key Exports / Used By |
| :--- | :--- | :--- |
| `package.json` | Defines project scripts (`dev`, `build`, `server`, `test`) and dependencies (`react`, `@supabase/supabase-js`, `@tanstack/react-query`, `@hocuspocus/server`, `yjs`, `zod`). | Used by `npm` and `vite` |
| `package-lock.json` | Locks exact dependency versions for reproducible installs. | Used by `npm ci` / `npm install` |
| `.env` / `.env.example` | Stores `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (server only), and `HOCUSPOCUS_PORT`. `.env` is ignored by `.gitignore`. | Loaded by Vite (`import.meta.env`) and Node |
| `.gitignore` | Prevents committing `node_modules/`, `.env`, `dist/`, and logs to GitHub. | Used by `git` |
| `index.html` | Single HTML shell (`<div id="root"></div>`), SEO JSON-LD metadata, and `<meta http-equiv="Content-Security-Policy">`. | Entry HTML served by Vite |
| `vercel.json` | Production HTTP security headers (`CSP`, `HSTS`, `X-Frame-Options: DENY`, `COOP`) and SPA fallback rewrites. | Used by Vercel edge hosting |
| `src/main.jsx` | Mounts React into `#root`, wraps app in `QueryClientProvider`, `AuthProvider`, `WorkspaceProvider`, `PresenceProvider`, `NotificationProvider`, and `Toaster`. | Browser entry script |
| `src/App.jsx` | Wraps `AppRoutes` and `CookieConsentBanner` inside `BrowserRouter`. | Imported by `src/main.jsx` |
| `src/routes/AppRoutes.jsx` | Defines all public, `PublicOnlyRoute`, and `ProtectedRoute` routes with `React.lazy()` code-splitting. | Imported by `src/App.jsx` |
| `src/contexts/` | Global React contexts: `AuthContext.jsx`, `WorkspaceContext.jsx`, `PresenceContext.jsx`, `NotificationContext.jsx`. | Consumed via `src/hooks/` |
| `src/hooks/` | Custom hooks: `useAuth.js`, `useWorkspace.js`, `usePresence.js`, `useNotifications.js`, `usePublicLandingStats.js`, `useSEO.js`, `useOptimizedQueries.js`, `useSupabaseStatus.js`. | Used by pages & components |
| `src/services/` | Pure Supabase API client modules (`auth.js`, `workspaces.js`, `projects.js`, `tasks.js`, `chat.js`, `documents.js`, `whiteboards.js`, `files.js`, `invitations.js`, `notifications.js`, `profiles.js`, `superAdmin.js`, `activity.js`, `analytics.js`). | Called by Contexts, Hooks, and Pages |
| `src/integrations/supabase/` | `client.js` (initializes `createClient`), `realtime.js`, `errorHandler.js`, `authUtils.js`. | Imported by all `src/services/*` |
| `src/utils/` | `sanitizer.js` (XSS escaping/stripping), `rateLimiter.js` (sliding-window limiter), `validators.js`, `logger.js`, `webhookVerifier.js`, `cn.js`. | Used by auth, files, forms, and tests |
| `src/components/` | UI primitives (`ui/`), route guards (`common/`), landing (`landing/`), super admin (`superadmin/`), kanban/tasks, chat, docs, whiteboards. | Used by `src/pages/*` |
| `src/pages/` | Route-level page components (`HomePage.jsx`, `DashboardPage.jsx`, `SuperAdminPage.jsx`, `TasksPage.jsx`, `ChatPage.jsx`, `DocumentEditorPage.jsx`, `auth/*`, `legal/*`). | Lazy-loaded by `AppRoutes.jsx` |
| `src/lib/queryClient.js` | Centralized TanStack Query client, `CACHE_POLICIES`, and `clearPrivateCache()`. | Used by `src/main.jsx` & `AuthContext.jsx` |
| `server/` | Node.js Hocuspocus CRDT server: `index.js` (entrypoint), `hocuspocus.js` (lifecycle hooks), `auth.js` (JWT & doc access check), `persistence.js` (load/store Yjs binary state in Supabase). | Started via `npm run server` |
| `supabase/migrations/` | 25 SQL migrations (`20240101`–`20240125`) defining all PostgreSQL tables, indexes, RLS policies, triggers, and `SECURITY DEFINER` RPCs. | Pushed via `npx supabase db push` |
| `supabase/functions/` | Deno TypeScript Edge Functions: `auth-guard/index.ts`, `super-admin-api/index.ts`, `send-invitation/index.ts`. | Deployed via `npx supabase functions deploy` |
| `scripts/test_security_audit.js` | Automated 17-check security verification script across 10 security domains. | Run via `node scripts/test_security_audit.js` |

> **Note**: Folders like `controllers/`, `models/`, and `routes/` (Express) do **NOT** exist because backend CRUD and authorization live in `supabase/migrations/*.sql` (PostgreSQL + RLS) and `supabase/functions/*` (Edge Functions), while `server/` handles WebSocket CRDT collaboration.

---

## Part 3: How the Application Starts

### 1. Frontend Startup (`npm run dev`)
1. `npm run dev` executes `vite` (`package.json` line 7).
2. Vite starts a local dev server (default `http://localhost:5173`), reads `.env` variables prefixed with `VITE_`, and serves `index.html`.
3. `index.html` loads `/src/main.jsx` as an ES module (`<script type="module">`).
4. `src/main.jsx` creates the React root on `<div id="root">`, wraps `<App />` in `QueryClientProvider` -> `AuthProvider` -> `WorkspaceProvider` -> `PresenceProvider` -> `NotificationProvider`.
5. `AuthProvider` (`src/contexts/AuthContext.jsx`) calls `getSession()` on the Supabase client (`src/integrations/supabase/client.js`), loads the user's profile, and calls `supabase.rpc('is_super_admin')` to verify Super Admin status on the server.
6. `AppRoutes` (`src/routes/AppRoutes.jsx`) matches the browser URL and renders the page (lazy-loaded on demand).

### 2. Node.js Collaboration Server Startup (`npm run server`)
1. `npm run server` runs `node server/index.js` (`package.json` line 10).
2. `server/index.js` imports `createHocuspocusServer` from `server/hocuspocus.js` and reads `PORT` / `HOCUSPOCUS_PORT` (default `1234`).
3. `server/auth.js` initializes a Supabase client using `process.env.VITE_SUPABASE_URL` and `process.env.SUPABASE_SERVICE_ROLE_KEY`.
4. `server.listen()` opens a WebSocket server on `ws://127.0.0.1:1234` and attaches graceful shutdown listeners (`SIGINT`, `SIGTERM`).

### 3. Database Connection Failure Handling
- Because CollabSpace uses Supabase over HTTPS rather than a direct local `mongoose.connect()` call, if Supabase is unreachable or `.env` is missing, `validateSupabaseConfig()` in `src/integrations/supabase/client.js` detects missing/placeholder keys, `isSupabaseConfigured` becomes `false`, and `checkSupabaseConnection()` returns `{ ok: false, message }`.

### Startup & Hydration Flow Diagram

```mermaid
flowchart TD
    A[npm run dev -> Vite :5173] --> B[index.html loads /src/main.jsx]
    B --> C[QueryClientProvider + AuthProvider]
    C --> D{Valid .env keys?}
    D -- No --> E[Demo / Offline Mode]
    D -- Yes --> F[supabase.auth.getSession]
    F --> G[loadProfile + rpc is_super_admin]
    G --> H{isSuperAdmin?}
    H -- Yes --> I[Skip Workspace Auto-Provision -> /admin]
    H -- No --> J[WorkspaceProvider loads workspaces -> /dashboard]
```

---

## Part 4: Complete Authentication System

### A. User Registration
- **Where it happens**: `src/pages/auth/RegisterPage.jsx` -> `AuthContext.register()` -> `src/services/auth.js` (`signUp`) -> `supabase/functions/auth-guard/index.ts` -> Supabase Auth (`supabase.auth.signUp`).
- **Step-by-Step Flow**:
  1. User fills name, email, password, and optional job title in `RegisterPage.jsx`.
  2. React Hook Form + Zod validate input lengths, email format, and password strength.
  3. `signUp()` (`src/services/auth.js`) runs client-side `consumeRateLimit` (`AUTH_SIGNUP`) and calls `callAuthGuard({ action: 'check', endpoint: 'signup', email, captchaToken })`.
  4. `auth-guard` checks PostgreSQL `auth_rate_limits` (max 5 attempts per 15 min per account, 10 per IP) and verifies Cloudflare Turnstile CAPTCHA if threshold is reached.
  5. `supabase.auth.signUp({ email, password, options: { data: { full_name } } })` sends credentials over HTTPS to Supabase Auth (GoTrue).
  6. Supabase Auth checks uniqueness, hashes the password with bcrypt internally, stores the user in `auth.users`, and database triggers create a row in `public.profiles`.
  7. If email confirmation is enabled, the user receives a verification email; if a session is returned immediately, `AuthContext` calls `logUserActivity({ action: 'signup' })` via `record_user_activity` RPC.

### B. Password Security
- **Where it happens**: Handled server-side by **Supabase Auth (GoTrue)**.
- **Note**: `bcryptjs` is **NOT IMPLEMENTED** in `server/` or `src/` because CollabSpace never receives or stores raw passwords in `public.profiles` or a custom Node.js `users` table. Supabase Auth hashes passwords with salted bcrypt before storing `encrypted_password` in `auth.users`, and `super-admin-api` explicitly excludes password hashes from all admin queries.
- **Hashing vs. Encryption**: Encryption is reversible with a key; password hashing is one-way (`hash(password + salt)`), verified only by re-hashing the candidate password during login.
- **Password Reset**: `ForgotPasswordPage.jsx` -> `resetPasswordForEmail()` (`auth-guard` `forgot_password` check, max 3 per 15 min) -> Supabase sends recovery link -> `ResetPasswordPage.jsx` -> `updatePassword()`.

### C. User Login
- **Where it happens**: `src/pages/auth/LoginPage.jsx` (or `SuperAdminPage.jsx` Gate) -> `AuthContext.login()` -> `signInWithPassword()` (`src/services/auth.js`).
- **Flow**:
  1. `signInWithPassword()` enforces client rate limit (`AUTH_SIGNIN`) and calls `auth-guard` (`endpoint: 'login'`, checking `auth_rate_limits` and `captchaToken`).
  2. Calls `supabase.auth.signInWithPassword({ email, password })`.
  3. On failure: records a failure in `auth-guard` (`record_failure`), increments failure count, triggers progressive cooldown or CAPTCHA after 3 failures, locks after 5 failures for 15 minutes, and returns generic `'Invalid email or password.'` (`toSafeAuthMessage` prevents email enumeration).
  4. On success: calls `auth-guard` (`record_success`), `AuthContext` loads `profile`, runs `supabase.rpc('is_super_admin')`, logs `'login'` via `record_user_activity`, and redirects Super Admins strictly to `/admin` or regular users to `/dashboard`.

```mermaid
flowchart LR
    L[LoginPage.jsx] --> RL[rateLimiter.js]
    RL --> AG[Edge Function: auth-guard]
    AG --> DB1[(auth_rate_limits)]
    AG -- Blocked 429 --> ERR[AuthCooldownBanner]
    AG -- Captcha Needed --> CF[Cloudflare Turnstile]
    AG -- Allowed --> SA[Supabase Auth: signInWithPassword]
    SA -- Fail --> REC[auth-guard record_failure]
    SA -- Pass --> JWT[JWT in localStorage + is_super_admin RPC]
    JWT -- Super Admin --> ADM[/admin Console]
    JWT -- Regular User --> DSH[/dashboard]
```

### D. JWT Authentication
- **Structure**: `header.payload.signature` (Base64URL-encoded JSON header specifying algorithm like `HS256`, JSON payload containing `sub` = user UUID, `email`, `role: "authenticated"`, `exp` = expiration timestamp, and HMAC/RSA signature signed by Supabase's JWT secret).
- **Generation & Verification**: Generated by Supabase Auth upon login. Verified automatically by PostgreSQL/PostgREST (populating `auth.uid()` and `auth.jwt()` inside RLS policies), by Edge Functions (`userClient.auth.getUser()` in `super-admin-api`), and by the Hocuspocus WebSocket server (`supabaseAdmin.auth.getUser(token)` in `server/auth.js`).

### E. Token Storage
- **Actual Implementation** (`src/integrations/supabase/client.js` lines 91–97):
  ```javascript
  export const supabase = createClient(clientUrl, clientKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storageKey: 'collabspace-auth-token',
    },
  })
  ```
- **HttpOnly Cookies**: **NOT IMPLEMENTED**. Tokens are stored in browser `localStorage` under `collabspace-auth-token` by `@supabase/supabase-js`.
- **How it works**: On refresh, `AuthContext` calls `getSession()` which reads `localStorage` and refreshes expired access tokens using the Supabase refresh token (`autoRefreshToken: true`). Every API/RPC/Edge Function request automatically attaches `Authorization: Bearer <access_token>`.
- **Security Risk & Mitigation**: `localStorage` is readable by JavaScript if an XSS vulnerability exists. CollabSpace mitigates this with strict CSP (`index.html`, `vercel.json`), React's automatic JSX escaping, and `src/utils/sanitizer.js`. Ideally, for even stronger XSS token isolation, an HttpOnly `SameSite=Strict` cookie proxy (BFF pattern) could be added.

### F. Authentication Middleware
- **Express Middleware**: **NOT IMPLEMENTED** (no Express app).
- **Actual Server-Side Auth Gateways**:
  1. **PostgreSQL RLS**: Every table checks `auth.uid() is not null` and workspace/project membership on every SQL query.
  2. **Edge Function Auth (`supabase/functions/super-admin-api/index.ts`)**: Extracts `Authorization: Bearer <token>`, calls `userClient.auth.getUser()`, and verifies `adminClient.from('platform_admins').select(...).eq('user_id', user.id).eq('is_active', true)`.
  3. **WebSocket Auth (`server/hocuspocus.js` -> `server/auth.js`)**: `onAuthenticate` extracts `data.token`, rejects empty tokens, calls `supabaseAdmin.auth.getUser(token)`, and attaches `{ user }` to `data.context` (the WebSocket equivalent of `req.user`). `onLoadDocument` calls `checkDocumentAccess(documentName, context.user.id)`.

### G. Authorization and Roles (RBAC)
- **Authentication vs. Authorization**: Authentication proves *who you are* (valid JWT); Authorization decides *what you are allowed to do* (your role in a workspace or platform).
- **Roles in CollabSpace**:
  - **Platform Level**: `super_admin` in `public.platform_admins` (verified by `public.is_super_admin()`). Isolated strictly to `/admin` by `ProtectedRoute.jsx`, `PublicOnlyRoute.jsx`, `LoginPage.jsx`, and `WorkspaceContext.jsx`.
  - **Workspace Level** (`workspace_members.role`): `Owner`, `Admin`, `Member`, `Viewer` (enforced by PostgreSQL RLS helper functions like `is_workspace_member`, `is_workspace_admin`, and `20240116000000_security_audit_hardening.sql`).
  - **Why hiding a React button is not enough**: An attacker can open DevTools or `curl` and call Supabase REST/RPC endpoints directly. Because PostgreSQL RLS and `super-admin-api` verify roles on the server, unauthorized mutations are rejected with `403 Forbidden` / RLS violation even if bypassed in the UI.

### H. Logout and Session Management
- **Where it happens**: `AuthContext.logout()` (`src/contexts/AuthContext.jsx` lines 238–270).
- **Steps**: Clears demo storage -> calls `clearPrivateCache()` (`src/lib/queryClient.js`) to purge all TanStack Query data from memory -> logs `'logout'` activity via `record_user_activity` -> calls `authSignOut()` (`supabase.auth.signOut()`, which revokes the session on Supabase and clears `collabspace-auth-token` from `localStorage`) -> resets `user`, `session`, `profile`, `isSuperAdmin` state.

---

## Part 5: Complete API Working

CollabSpace does not use Express REST routes. Instead, it communicates with:
1. **Supabase PostgREST** (`/rest/v1/<table>`) via `supabase.from(...)` in `src/services/*.js`
2. **Supabase PostgreSQL RPCs** (`/rest/v1/rpc/<fn>`) via `supabase.rpc(...)`
3. **Supabase Edge Functions** (`/functions/v1/<name>`) via `supabase.functions.invoke(...)`

| Method | Endpoint / RPC / Edge Function | Purpose | Auth? | Authorization | Request Payload | Response | Service / Source File | DB Operation |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/functions/v1/auth-guard` | Brute-force check, Turnstile verify, failure tracking | No | Rate limit by accountHash + IP | `{ action, endpoint, email, captchaToken }` | `{ allowed, captchaRequired, retryAfterSeconds }` | `src/services/auth.js` -> `supabase/functions/auth-guard/index.ts` | `check_auth_rate_limit`, `auth_security_events` |
| `POST` | `/auth/v1/signup` | Register new user | No | `auth-guard` + Supabase Auth | `{ email, password, data: { full_name } }` | `{ user, session }` | `src/services/auth.js` | Insert `auth.users` + trigger `profiles` |
| `POST` | `/auth/v1/token?grant_type=password` | Login with email/password | No | `auth-guard` + Supabase Auth | `{ email, password }` | `{ access_token, refresh_token, user }` | `src/services/auth.js` | Verify hash in `auth.users` |
| `POST` | `/rest/v1/rpc/is_super_admin` | Check if current user is Platform Owner | Yes | `auth.uid()` | `{}` | `boolean` | `src/contexts/AuthContext.jsx` | Query `public.platform_admins` |
| `POST` | `/functions/v1/super-admin-api` | Admin console (`verify_access`, `get_overview`, `list_users`, `get_user_details`, `toggle_user_suspension`, `list_workspaces`, `list_projects`, `list_activity`, `list_security_events`, `get_settings`, `update_settings`) | Yes | `platform_admins.is_active = true` | `{ action, ...params }` | JSON stats / paginated lists | `src/services/superAdmin.js` -> `supabase/functions/super-admin-api/index.ts` | Queries `auth.users`, `profiles`, `workspaces`, `projects`, `tasks`, `activity_logs`, `platform_settings` |
| `POST` | `/rest/v1/rpc/record_user_activity` | Log `login`, `signup`, `logout`, or workspace events | Yes | `auth.uid()` | `{ p_workspace_id, p_action, p_entity_type, p_entity_id, p_entity_title }` | `uuid` | `src/services/activity.js` | Insert `public.activity_logs` |
| `POST` | `/rest/v1/rpc/get_public_landing_stats` | Public aggregate counts (zero PII) | No | `anon, authenticated` | `{}` | `{ totalUsers, totalWorkspaces, ... }` | `src/hooks/usePublicLandingStats.js` | `count(*)` queries |
| `POST` | `/functions/v1/send-invitation` | Send workspace invite email | Yes | Workspace Owner/Admin | `{ workspaceId, email, role }` | `{ success }` | `src/services/invitations.js` | Insert `workspace_invitations` |
| `GET/POST/PATCH/DELETE` | `/rest/v1/workspaces`, `projects`, `tasks`, `messages`, `documents`, `whiteboards`, `file_attachments`, `notifications` | Core SaaS CRUD | Yes | PostgreSQL **RLS Policies** | Table columns JSON | Filtered JSON rows | `src/services/*.js` | SQL `SELECT/INSERT/UPDATE/DELETE` |

---

## Part 6: Backend & Edge Function Internal Working

### Traditional Express vs. CollabSpace Execution Sequence
- **Express.js**: **NOT IMPLEMENTED**. There is no `app.use(express.json())` or `cookie-parser`.
- **Actual Backend Layers in CollabSpace**:
  1. **Deno Edge Functions (`supabase/functions/<fn>/index.ts`)**:
     - `serve(async (req) => ...)` handles CORS preflight (`OPTIONS`), parses JSON (`await req.json()`), validates JWT via `supabase.auth.getUser()`, checks authorization (`platform_admins` or rate limits), runs queries via `adminClient` (`SERVICE_ROLE_KEY`), and returns `new Response(JSON.stringify(...), { status, headers })`.
  2. **PostgreSQL + RLS + SECURITY DEFINER RPCs (`supabase/migrations/*.sql`)**:
     - Acts as the database + authorization engine. Every client `supabase.from()` call is automatically wrapped in a transaction with the user's JWT claims (`request.jwt.claims`), so RLS policies filter every row before returning it.
  3. **Node.js Hocuspocus Server (`server/index.js` -> `server/hocuspocus.js` -> `server/auth.js` -> `server/persistence.js`)**:
     - Lifecycle hooks: `onAuthenticate` -> `onLoadDocument` -> `onConnect` -> `onStoreDocument` (debounced 2s, max 10s) -> `onDisconnect`.

---

## Part 7: Database Design (Supabase PostgreSQL vs. MongoDB)

- **MongoDB / Mongoose / BSON / ObjectId**: **NOT IMPLEMENTED**. CollabSpace uses **PostgreSQL 15+**, which is a relational SQL database using **tables**, **rows**, **columns**, **UUIDs (`uuid`)**, **foreign keys**, and **JSONB** for semi-structured metadata.

### Core Tables & Relationships (`supabase/migrations/*.sql`)

```mermaid
erDiagram
    AUTH_USERS ||--o| PROFILES : "1:1"
    AUTH_USERS ||--o| PLATFORM_ADMINS : "optional super admin"
    AUTH_USERS ||--o{ WORKSPACE_MEMBERS : "belongs to"
    WORKSPACES ||--o{ WORKSPACE_MEMBERS : "has"
    WORKSPACES ||--o{ WORKSPACE_INVITATIONS : "has"
    WORKSPACES ||--o{ PROJECTS : "contains"
    PROJECTS ||--o{ PROJECT_MEMBERS : "has"
    PROJECTS ||--o{ TASKS : "contains"
    TASKS ||--o{ TASK_COMMENTS : "has"
    PROJECTS ||--o{ MESSAGES : "chat"
    PROJECTS ||--o{ DOCUMENTS : "CRDT docs"
    PROJECTS ||--o{ WHITEBOARDS : "canvases"
    WORKSPACES ||--o{ FILE_ATTACHMENTS : "private files"
    WORKSPACES ||--o{ ACTIVITY_LOGS : "nullable ws_id"
    AUTH_USERS ||--o{ NOTIFICATIONS : "receives"
```

### Key Entities & Indexes
- **`profiles`**: `id (uuid PK -> auth.users)`, `full_name`, `username (unique)`, `avatar_url`, `bio`, `job_title`, `account_status ('active'|'suspended')`, `suspended_at`, `suspended_reason`.
- **`platform_admins`**: `user_id (uuid PK -> auth.users)`, `role ('super_admin')`, `is_active`, `assigned_by`, `created_at`.
- **`workspaces` & `workspace_members`**: `id`, `name`, `slug (unique)`, `owner_id`, `status ('active'|'suspended')`; membership join table with `(workspace_id, user_id)` and `role ('Owner'|'Admin'|'Member'|'Viewer')`.
- **`projects` & `project_members`**: `id`, `workspace_id`, `name`, `key`, `status`, `created_by`.
- **`tasks` & `task_comments`**: `id`, `workspace_id`, `project_id`, `task_number`, `title`, `status`, `priority`, `assignee_id`, `reporter_id`, `position`, `labels (text[])`.
- **`messages`**, **`documents`** (`yjs_state` base64 CRDT updates), **`whiteboards`**, **`file_attachments`**, **`notifications`**, **`activity_logs`** (`workspace_id` nullable for platform-level `login`/`signup`/`logout`), **`auth_rate_limits`**, **`auth_security_events`**, **`platform_settings`**, **`platform_audit_logs`**.
- **Indexing & Scalability**: `20240118000000_performance_indexing_and_scalability.sql` and `20240121000000_platform_super_admin.sql` add composite B-tree indexes on `(workspace_id, status)`, `(project_id, status, position)`, `(user_id, created_at desc)`, plus server-side pagination (`LIMIT`/`OFFSET` / `.range(from, to)`) in Super Admin and list queries.

---

## Part 8: React Frontend Internal Working

- **Component Model**: Functional React 18 components with hooks (`useState`, `useEffect`, `useCallback`, `useMemo`, `useContext`).
- **Routing (`src/routes/AppRoutes.jsx`)**:
  - Uses `React.lazy()` + `<Suspense fallback={<PageLoadingSkeleton />}>` for code-splitting.
  - **`PublicOnlyRoute`** (`src/components/common/PublicOnlyRoute.jsx`): Redirects logged-in users to `/dashboard` (or `/admin` if `isSuperAdmin === true`).
  - **`ProtectedRoute`** (`src/components/common/ProtectedRoute.jsx`): Redirects unauthenticated users to `/login`, and redirects `isSuperAdmin === true` strictly to `/admin`.
- **State Management Architecture**:
  1. **Server State**: **TanStack React Query v5** (`src/lib/queryClient.js`) caches API responses with domain-specific `staleTime`/`gcTime` and purges all private data on logout (`clearPrivateCache()`).
  2. **Global App Contexts**: `AuthContext` (session, profile, `isSuperAdmin`), `WorkspaceContext` (active workspace, skipped for Super Admin), `PresenceContext`, `NotificationContext`.
  3. **Form State**: **React Hook Form** + **Zod** schemas (`LoginPage.jsx`, `RegisterPage.jsx`, modals).
- **Mandatory UI States**: Views implement loading (`Skeleton`), error (`ErrorState` with retry), and empty (`EmptyState`) states.

---

## Part 9: Complete CollabSpace Feature Workflows

Every feature below follows the same real architecture: **User Action -> React Component -> React Query / Context -> `src/services/*.js` -> Supabase (PostgREST / RPC / Edge Function / Storage) -> PostgreSQL RLS -> JSON Response -> UI Update**.

1. **User Registration & Onboarding**: `RegisterPage.jsx` -> Zod validation -> `AuthContext.register()` -> `auth-guard` (`signup`) -> `supabase.auth.signUp` -> trigger creates `profiles` -> `OnboardingPage.jsx` / `WorkspaceContext` provisions first workspace (`workspaces` + `workspace_members` as `Owner`).
2. **User Login**: `LoginPage.jsx` -> `AuthContext.login()` -> `auth-guard` (`login`) -> `signInWithPassword` -> `is_super_admin()` RPC -> `record_user_activity('login')` -> redirects to `/admin` (Super Admin) or `/dashboard` (regular user).
3. **User Dashboard & Profile**: `DashboardPage.jsx` & `ProfilePage.jsx` -> `useWorkspace()` + `src/services/profiles.js` -> reads `profiles`, `tasks`, `projects`, `activity_logs` filtered by RLS.
4. **Super Admin Dashboard (`/admin`)**: `SuperAdminPage.jsx` -> renders Login Gate if unverified, otherwise verifies via `super-admin-api` (`verify_access`) -> 7 sections (`Overview`, `User Management` with `Inspect` + `Suspend`/`Reactivate`, `Workspace Management`, `Project Monitoring`, `Roles & Permissions` querying `platform_admins`, `Activity & Security Logs`, `Platform Settings`).
5. **Workspace Creation, Invitations & Members**: `WorkspaceContext.jsx` + `src/services/workspaces.js` + `src/services/invitations.js` + `supabase/functions/send-invitation/index.ts` -> token-based invites at `/invite/:token` (`InvitationAcceptPage.jsx`) -> RLS checks `Owner`/`Admin` before adding/removing members.
6. **Project Creation & Monitoring**: `ProjectsPage.jsx` & `ProjectDetailsPage.jsx` -> `src/services/projects.js` -> creates `projects` + `project_members` inside active `workspace_id`.
7. **Tasks, Kanban Boards, Assignment & Comments**: `TasksPage.jsx` (`@dnd-kit/core` + `@dnd-kit/sortable`) + `TaskDetailsDrawer.jsx` -> `src/services/tasks.js` & `src/services/discussions.js` -> updates `status`, `position`, `assignee_id`, and `task_comments`, triggering `activity_logs` and notifications.
8. **File Sharing**: `FileManagerPage.jsx` + `FileUploadDropzone.jsx` -> `src/services/files.js` -> sanitizes filename (`src/utils/sanitizer.js`), blocks dangerous extensions, uploads to private `workspace-files` bucket, stores metadata in `file_attachments`, and serves time-limited signed URLs.
9. **Notifications & Activity Logs**: `NotificationCenterPage.jsx` + `NotificationContext.jsx` + `src/services/notifications.js` + `src/services/activity.js` -> real-time updates via Supabase Realtime CDC.
10. **Collaborative Docs & Whiteboards**: `DocumentEditorPage.jsx` (Tiptap + Yjs + `@hocuspocus/provider`) connects to `server/index.js`; `WhiteboardCanvasPage.jsx` syncs canvas state via `src/services/whiteboards.js`.

---

## Part 10: Real-Time Communication

CollabSpace uses **two** real-time WebSocket engines (Socket.IO is **NOT IMPLEMENTED**):

1. **Supabase Realtime WebSockets (`src/integrations/supabase/realtime.js`)**:
   - **Used for**: Live chat messages (`ChatPage.jsx`), Kanban board updates, notifications (`NotificationContext.jsx`), and online/offline teammate presence (`PresenceContext.jsx`).
   - **How it works**: Subscribes over persistent `wss://` channels (`eventsPerSecond: 20` configured in `src/integrations/supabase/client.js`). PostgreSQL Change Data Capture (CDC) broadcasts `INSERT`/`UPDATE`/`DELETE` events only to authorized workspace members (respecting RLS).
2. **Hocuspocus + Yjs CRDT Server (`server/index.js`, `server/hocuspocus.js`)**:
   - **HTTP vs. WebSocket**: HTTP is request-response (client asks, server replies, connection closes). WebSocket upgrades to a full-duplex persistent TCP connection so edits stream instantaneously in both directions.
   - **CRDTs (Yjs)**: Conflict-free Replicated Data Types guarantee that two users typing in the same document simultaneously merge cleanly without overwriting each other.
   - **Authentication & Persistence**:
     - `onAuthenticate` (`server/hocuspocus.js` line 34) requires `data.token` and calls `verifySupabaseToken(token)` (`server/auth.js`).
     - `onLoadDocument` checks `checkDocumentAccess(documentName, context.user.id)` before decoding `base64` Yjs state from Supabase.
     - `onStoreDocument` encodes `Y.encodeStateAsUpdate(document)` and saves it via `server/persistence.js` (debounced 2s, max 10s).

```mermaid
sequenceDiagram
    participant U as DocumentEditorPage (Tiptap + Yjs)
    participant H as Hocuspocus Server (server/hocuspocus.js)
    participant A as server/auth.js
    participant P as Supabase PostgreSQL

    U->>H: WebSocket Connect (token + documentName)
    H->>A: onAuthenticate -> verifySupabaseToken(token)
    A->>P: supabaseAdmin.auth.getUser(token)
    P-->>A: Verified User
    H->>A: onLoadDocument -> checkDocumentAccess(doc, user.id)
    A->>P: Verify workspace/project membership
    P-->>H: Saved base64 Yjs state
    H-->>U: Y.applyUpdate (Real-time sync active)
    U->>H: Binary CRDT keystrokes
    H->>P: onStoreDocument (2s debounce / 10s maxDebounce)
```

---

## Part 11: Security – Complete Code Audit

Automated verification (`node scripts/test_security_audit.js`) passes **17/17 checks across 10 domains**. Summary of every security control:

| Security Topic | Vulnerability / Risk | Handled in CollabSpace? | Actual File / Implementation | Recommendation / Notes |
| :--- | :--- | :---: | :--- | :--- |
| **1. Password Hashing** | Plaintext password leak | **Yes** | Supabase Auth (GoTrue internal bcrypt) | Never store passwords in `public.profiles` |
| **2. JWT Verification** | Forged/tampered tokens | **Yes** | Supabase RLS + `super-admin-api` + `server/auth.js` | Verified server-side on every request |
| **3. Token Expiration** | Stolen permanent sessions | **Yes** | Supabase JWT `exp` + `autoRefreshToken: true` | Short-lived access tokens |
| **4. Secure Token Storage** | XSS stealing `localStorage` | **Partial** | `localStorage` (`collabspace-auth-token`) | Mitigated via strict CSP; HttpOnly cookies **NOT IMPLEMENTED** |
| **5. HTTPS / HSTS** | Traffic sniffing (MITM) | **Yes** | `vercel.json` (`Strict-Transport-Security`) | Enforced in production |
| **6. CORS** | Unauthorized cross-origin API calls | **Yes (Open on Edge)** | `supabase/functions/*/index.ts` (`Access-Control-Allow-Origin: *`) | Restrict `*` to production domain in Edge Functions for stricter defense |
| **7. XSS** | Script injection in user text | **Yes** | React JSX auto-escaping + `src/utils/sanitizer.js` + CSP in `index.html` | Keep avoiding `dangerouslySetInnerHTML` |
| **8. CSRF** | Forged cross-site cookie requests | **Low Risk** | Bearer JWT in `Authorization` header (not cookies) | Cookies are not used for auth |
| **9. SQL / NoSQL Injection** | Malicious query payloads | **Yes** | Parameterized PostgREST queries + PL/pgSQL bind variables | No MongoDB/NoSQL in codebase |
| **10. Rate Limiting & Brute Force** | Credential stuffing / spam | **Yes** | `supabase/functions/auth-guard/index.ts` + `src/utils/rateLimiter.js` | Account + IP limits + Turnstile CAPTCHA |
| **11. Input Validation & Sanitization** | Malformed/malicious payloads | **Yes** | `zod`, `src/utils/validators.js`, `src/utils/sanitizer.js` | Enforced on forms & file names |
| **12. HTTP Security Headers / Helmet** | Clickjacking, MIME-sniffing | **Yes** | `index.html` + `vercel.json` (`CSP`, `X-Frame-Options: DENY`, `nosniff`, `COOP`) | `helmet` (Express) **NOT IMPLEMENTED** (Vercel headers used instead) |
| **13. Env & Secret Management** | `service_role` key leak in browser | **Yes** | `.gitignore` excludes `.env`; `test_security_audit.js` checks `src/` | Zero `service_role` keys in `src/` |
| **14. File Upload Security** | Path traversal / `.exe` upload | **Yes** | `src/services/files.js`, `src/utils/sanitizer.js`, private buckets | `public = false` + signed URLs |
| **15. Access Control, RBAC & IDOR** | Accessing foreign workspace via URL ID | **Yes** | PostgreSQL RLS on all 16+ tables (`20240116000000_security_audit_hardening.sql`) | Verified by `test_security_audit.js` |
| **16. Privilege Escalation & Mass Assignment** | Promoting self to Owner / Super Admin | **Yes** | `platform_admins` RLS + `workspace_members` RLS + explicit column lists | Super Admin cannot be self-assigned |
| **17. Error Info Leakage** | Leaking whether email exists | **Yes** | `toSafeAuthMessage` in `src/services/auth.js` + generic Edge Function errors | Always returns `"Invalid email or password."` |
| **18. Logging & Monitoring** | Blindness to attacks | **Yes** | `auth_security_events`, `platform_audit_logs`, `activity_logs` | Viewable in `/admin` -> Activity & Security Logs |

---

## Part 12: Environment Variables and Deployment

- **Frontend Variables (`.env`, prefixed `VITE_`)**: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_HOCUSPOCUS_URL`, `VITE_TURNSTILE_SITE_KEY`. **Important**: Any `VITE_*` variable is bundled into browser JavaScript and is **public**—never put `SUPABASE_SERVICE_ROLE_KEY` in `VITE_*`.
- **Backend / Edge Function Secrets**: `SUPABASE_SERVICE_ROLE_KEY`, `TURNSTILE_SECRET_KEY`, `AUTH_SECURITY_SALT` (stored in server `.env` or Supabase Secrets, never committed to GitHub).
- **Build & Deployment**:
  - **Frontend**: `npm run build` (`vite build`) outputs static assets to `dist/`, hosted on **Vercel** (`vercel.json`) or **Netlify** (`netlify.toml`) over HTTPS.
  - **Database & Edge Functions**: Hosted on **Supabase Cloud** (`npx supabase db push --remote`, `npx supabase functions deploy`).
  - **Hocuspocus WebSocket Server**: `node server/index.js` deployed to a Node.js host (Railway, Render, Fly.io, or VPS) behind TLS (`wss://`).

---

## Part 13: Error Handling and Performance

- **Async Error Handling**: Services use `async/await` with `try/catch` and `handleDatabaseError` (`src/integrations/supabase/errorHandler.js`) so raw SQL errors never crash the UI.
- **React ErrorBoundary & Query Retry**: `AppRoutes.jsx` wraps routes in `<ErrorBoundary>`, and `src/lib/queryClient.js` skips retries on `401`/`403`/`404` while using exponential backoff for transient errors.
- **Performance Optimizations**:
  - `React.lazy()` code-splitting in `src/routes/AppRoutes.jsx`
  - Domain-tuned TanStack Query `staleTime`/`gcTime` in `src/lib/queryClient.js`
  - Debounced CRDT saves (`2000ms` debounce, `10000ms` maxDebounce) in `server/hocuspocus.js`
  - Composite PostgreSQL indexes (`20240118000000_performance_indexing_and_scalability.sql`) and server-side pagination.
- **Failure Scenarios**:
  - *Supabase down / offline*: `checkSupabaseConnection()` reports offline; React Query shows `ErrorState` with a Retry button.
  - *Token expires*: `supabase-js` automatically refreshes via refresh token; if revoked, `onAuthStateChange('SIGNED_OUT')` logs the user out and redirects to `/login`.

---

## Part 14: Complete End-to-End Request Flow Diagrams

### 1. User Opens CollabSpace (`/`)
```mermaid
sequenceDiagram
    Browser->>Vite/Vercel: GET / (index.html + main.jsx)
    main.jsx->>AuthContext: getSession() from localStorage
    AuthContext->>Supabase: rpc('is_super_admin') if logged in
    AppRoutes->>HomePage: Render public landing page
```

### 2. Register, Login & Protected Dashboard
```mermaid
sequenceDiagram
    User->>LoginPage: Submit email + password
    LoginPage->>auth.js: signInWithPassword()
    auth.js->>auth-guard: POST /functions/v1/auth-guard (check rate limit)
    auth-guard-->>auth.js: allowed: true
    auth.js->>Supabase Auth: POST /auth/v1/token
    Supabase Auth-->>auth.js: JWT access_token + user
    AuthContext->>Supabase: rpc('is_super_admin') + record_user_activity('login')
    LoginPage->>Router: Navigate to /admin (if Super Admin) else /dashboard
```

### 3. Create Workspace, Project, Assign Task & Update Status
```mermaid
sequenceDiagram
    User->>TasksPage: Create/Drag Kanban Task
    TasksPage->>tasks.js: updateTaskStatus(taskId, newStatus)
    tasks.js->>Supabase PostgREST: PATCH /rest/v1/tasks (Bearer JWT)
    Supabase PostgREST->>PostgreSQL RLS: Verify auth.uid() in workspace_members
    PostgreSQL RLS-->>tasks.js: Updated task row
    Supabase Realtime-->>Other Clients: Broadcast UPDATE over WSS
    TasksPage->>UI: Update Kanban column immediately
```

### 4. Logout
```mermaid
sequenceDiagram
    User->>Navbar: Click Sign Out
    Navbar->>AuthContext: logout()
    AuthContext->>queryClient: clearPrivateCache()
    AuthContext->>activity.js: record_user_activity('logout')
    AuthContext->>Supabase Auth: signOut() (clear localStorage token)
    ProtectedRoute->>Router: Redirect to /login
```

---

## Part 15: Interview Preparation (100+ Questions & Answers)

### CollabSpace Project-Specific Questions (12)
1. **30-second pitch**: CollabSpace is a multi-tenant real-time team collaboration platform built with React 18, Vite, Node.js (Hocuspocus/Yjs), and Supabase PostgreSQL. It combines Kanban boards, real-time chat, collaborative CRDT documents, file sharing, and a server-verified Super Admin console with 100% PostgreSQL Row Level Security.
2. **2-minute explanation**: Walk through `src/main.jsx` -> `AuthContext` -> `ProtectedRoute` -> `src/services/*.js` -> Supabase RLS + `auth-guard` + `super-admin-api` Edge Functions + `server/hocuspocus.js` for live CRDT documents.
3. **Architecture**: Client-server + serverless BaaS: React SPA communicates over HTTPS/WSS with Supabase (Auth, PostgreSQL RLS, Storage, Realtime, Deno Edge Functions) and a Node.js Hocuspocus WebSocket server for Yjs documents.
4. **Why this stack vs. classic MERN**: Supabase PostgreSQL gives relational integrity + database-enforced RLS out of the box, eliminating boilerplate Express CRUD while Node.js Hocuspocus handles stateful WebSocket CRDT syncing.
5. **How auth works**: `src/services/auth.js` -> `auth-guard` Edge Function (rate limits + Turnstile CAPTCHA) -> Supabase Auth JWT stored in `localStorage` -> `AuthContext` checks `is_super_admin()` RPC.
6. **How user data is protected**: 100% PostgreSQL RLS on all tables, private storage buckets (`public = false`) with signed URLs, `src/utils/sanitizer.js`, CSP headers, and zero `service_role` keys in `src/`.
7. **Managing multiple users**: Workspaces + `workspace_members` join table with `Owner`, `Admin`, `Member`, `Viewer` roles.
8. **Role-based authorization**: Enforced in PostgreSQL RLS policies (`20240116000000_security_audit_hardening.sql`), `super-admin-api` checking `platform_admins`, and `ProtectedRoute` redirecting Super Admins strictly to `/admin`.
9. **Database relationships**: Relational foreign keys (`workspaces` -> `projects` -> `tasks` -> `task_comments`, plus `workspace_members` M:N join table).
10. **Most challenging part**: Keeping Super Admin completely isolated from normal workspace routes while aggregating real `auth.users` + `profiles` + nullable `activity_logs` securely on the server.
11. **Scaling to 10,000 users**: Composite indexes (`20240118000000`), server-side pagination, TanStack Query caching (`CACHE_POLICIES`), PgBouncer connection pooling in Supabase, and horizontal scaling of Hocuspocus with Redis pub/sub.
12. **Future improvements**: Migrate token storage to HttpOnly `SameSite=Strict` cookies via a BFF proxy, restrict Edge Function CORS `*` to the exact production origin, and add Redis adapter to Hocuspocus.

### 20 MERN Stack Questions
1. **What is MERN?** MongoDB, Express.js, React, Node.js — full-stack JavaScript. (CollabSpace swaps MongoDB/Express for Supabase PostgreSQL/Edge Functions + Node Hocuspocus.)
2. **Why JavaScript on both frontend and backend?** Shared language, JSON native format, shared validation logic (Zod).
3. **What is client-server architecture?** Browser (client) renders UI and sends requests; server validates, authorizes, and persists data.
4. **What is REST API?** Representational State Transfer using HTTP verbs (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) and stateless requests.
5. **Difference between SPA and MPA?** SPA (`index.html` + React Router) swaps views in JS without full page reloads; MPA reloads HTML from server each time.
6. **How does React talk to the backend?** Via `fetch`/SDK calls (`@supabase/supabase-js` in `src/services/*.js`) over HTTPS with JSON.
7. **What is CORS?** Cross-Origin Resource Sharing — browser security rule controlling which origins can call an API.
8. **What is JSON?** Lightweight key-value data interchange format.
9. **Difference between SQL and NoSQL?** SQL (PostgreSQL in CollabSpace) uses fixed tables, joins, and ACID; NoSQL (MongoDB) uses flexible JSON/BSON documents.
10. **Why not trust frontend validation alone?** Attackers can bypass React using `curl` or DevTools; backend/RLS must always re-validate.
11. **What is stateless authentication?** Server doesn't store session state in RAM; each request carries a signed JWT.
12. **What is `.env`?** Stores environment-specific URLs and secrets outside source code.
13. **Why is `service_role` / DB secret never put in `src/`?** Anything in `src/` is bundled and visible to anyone in the browser.
14. **What is optimistic UI vs. pessimistic UI?** Optimistic updates UI immediately before server confirms; pessimistic waits for server response.
15. **What is pagination and why use it?** Fetching slices (`page`, `pageSize`) instead of all rows so memory and queries stay fast.
16. **What is WebSocket vs. HTTP?** HTTP is one-off request/response; WebSocket is a persistent two-way connection used by CollabSpace Realtime & Hocuspocus.
17. **What is rate limiting?** Capping requests per user/IP in a time window (`auth-guard`, `rateLimiter.js`) to stop brute-force attacks.
18. **What is RBAC?** Role-Based Access Control (`Owner`, `Admin`, `Member`, `Viewer`, `super_admin`).
19. **What is CI/CD & build?** `vite build` bundles/minifies JS/CSS into `dist/` for production hosting (`vercel.json`).
20. **How do you debug a failing API call?** Check Browser Network tab status (`401`/`403`/`404`/`500`), check payload, check Edge Function/DB logs.

### 20 React Questions
1. **What is JSX?** Syntax extension letting you write HTML-like UI inside JavaScript.
2. **Functional vs. Class components?** CollabSpace uses functional components with Hooks (`useState`, `useEffect`, `useContext`).
3. **What is `useState`?** Hook for local component state (e.g., form inputs, modal open state).
4. **What is `useEffect`?** Hook for side effects like subscriptions, timers, and session hydration (`AuthContext.jsx`).
5. **What is `useContext`?** Shares global state (`AuthContext`, `WorkspaceContext`) without prop drilling.
6. **What is `useCallback` / `useMemo`?** Memoizes functions/values to avoid unnecessary child re-renders.
7. **What are custom hooks?** Reusable logic functions starting with `use` (`useAuth`, `useWorkspace`, `usePublicLandingStats`).
8. **Controlled vs. Uncontrolled components?** Controlled inputs bind `value` + `onChange` to React state; React Hook Form registers inputs cleanly.
9. **How does React Router work?** Maps URL paths to components (`src/routes/AppRoutes.jsx`) without page reloads.
10. **How do `ProtectedRoute` and `PublicOnlyRoute` work?** Wrapper components checking `isAuthenticated` and `isSuperAdmin` before rendering or `<Navigate>`.
11. **What is `React.lazy` and `Suspense`?** Splits large pages (`SuperAdminPage`, `TasksPage`) into separate JS chunks loaded on demand.
12. **What is TanStack React Query?** Manages server-state fetching, caching (`staleTime`), background refetching, and invalidation (`src/lib/queryClient.js`).
13. **Why `key` prop in `.map()`?** Helps React identify which list items changed, were added, or removed.
14. **What is an `ErrorBoundary`?** Catches runtime render errors in child components so the whole app doesn't crash (`AppRoutes.jsx`).
15. **How does React prevent XSS?** Automatically escapes text rendered inside `{expression}` in JSX.
16. **How do you handle loading, error, and empty states?** Render `Skeleton`, `ErrorState`, and `EmptyState` before rendering data tables (e.g., `SuperAdminUsers.jsx`).
17. **What is `StrictMode`?** Dev-only wrapper (`src/main.jsx`) that highlights unsafe lifecycles and double-invokes effects to catch bugs.
18. **How does `React Hook Form` + `Zod` work?** Zod defines validation schemas; `zodResolver` validates fields before `onSubmit` runs.
19. **How do you clear sensitive React Query data on logout?** `clearPrivateCache()` in `src/lib/queryClient.js` called by `AuthContext.logout()`.
20. **What is prop drilling and how does CollabSpace avoid it?** Passing props through many layers; avoided via `AuthContext`, `WorkspaceContext`, and React Query.

### 20 Node.js & Express Questions (including CollabSpace Hocuspocus & Edge Functions)
1. **What is Node.js?** V8-based JavaScript runtime for executing JS outside the browser (`server/index.js`).
2. **What is the Event Loop?** Single-threaded non-blocking I/O loop allowing Node to handle many concurrent connections.
3. **What is `package.json`?** Manifest of scripts, ESM `"type": "module"`, and dependencies.
4. **CommonJS (`require`) vs. ESM (`import`)?** CollabSpace uses pure ESM (`"type": "module"`).
5. **What is Express.js?** Minimal Node.js web framework (NOT used in CollabSpace; replaced by Supabase PostgREST + Edge Functions).
6. **What is middleware in Express?** Functions `(req, res, next)` running sequentially before route handlers.
7. **What does `express.json()` do?** Parses incoming JSON request bodies into `req.body` (in Deno Edge Functions, `await req.json()` does this).
8. **How does CollabSpace's `server/index.js` work?** Starts `@hocuspocus/server` on port `1234` for Yjs WebSocket sync.
9. **What is `process.env`?** Node object holding server environment variables (like `SUPABASE_SERVICE_ROLE_KEY`).
10. **How do you handle graceful shutdown in Node?** Listen to `SIGINT`/`SIGTERM`, call `await server.destroy()`, then `process.exit(0)` (`server/index.js`).
11. **What is `async/await`?** Syntactic sugar over Promises for readable asynchronous code.
12. **What happens on an unhandled Promise rejection?** Can crash the Node process; always wrap async operations in `try/catch`.
13. **What is debouncing on the server?** `debounce: 2000` in `server/hocuspocus.js` waits 2s after typing pauses before writing to PostgreSQL.
14. **What is `Buffer` in Node?** Handles raw binary data (e.g., converting Yjs `Uint8Array` updates to `base64` in `server/hocuspocus.js`).
15. **What is a Supabase Edge Function?** Serverless Deno/TypeScript function running close to users (`auth-guard`, `super-admin-api`, `send-invitation`).
16. **How does `super-admin-api` verify callers?** Reads `Authorization` header -> `userClient.auth.getUser()` -> checks `platform_admins` table.
17. **What is HTTP status `200`, `201`, `400`, `401`, `403`, `404`, `429`, `500`?** OK, Created, Bad Request, Unauthorized, Forbidden, Not Found, Too Many Requests, Internal Server Error.
18. **Difference between `401` and `403`?** `401` = not logged in / invalid token; `403` = logged in, but lacks permission (e.g., non-Super Admin visiting `/admin`).
19. **Why use `crypto.subtle` / HMAC in `auth-guard`?** Hashes account emails with `AUTH_SECURITY_SALT` before logging security events so PII isn't stored in plain logs.
20. **How do you prevent Node server crashes from bad input?** Validate inputs early (`if (!token) throw new Error(...)`) and catch errors in lifecycle hooks.

### 20 MongoDB Questions (Conceptual vs. CollabSpace PostgreSQL)
1. **What is MongoDB?** Document-oriented NoSQL database storing BSON documents in collections (NOT used in CollabSpace).
2. **What is BSON?** Binary JSON supporting extra types like `ObjectId` and `Date`.
3. **What is `ObjectId`?** 12-byte unique identifier in MongoDB (CollabSpace uses PostgreSQL `uuid` instead).
4. **What is Mongoose?** ODM library for MongoDB schemas and validation in Node.js (NOT used in CollabSpace).
5. **Embedding vs. Referencing?** Embedding nests child objects inside one document; referencing stores IDs and joins (`populate` in Mongo, `JOIN` in PostgreSQL).
6. **Why does CollabSpace use PostgreSQL instead of MongoDB?** Relational multi-tenant data (workspaces -> projects -> tasks) and database-level **Row Level Security (RLS)** policies.
7. **What is a Schema?** Structure and constraints of a record (defined in `supabase/migrations/*.sql`).
8. **What is CRUD?** Create, Read, Update, Delete.
9. **What is an Index?** B-tree data structure speeding up `WHERE` and `ORDER BY` queries without full table scans.
10. **What is a Compound Index?** Index on multiple columns, e.g., `(workspace_id, status)`.
11. **What is a Unique Index?** Prevents duplicate values (e.g., `workspaces.slug`, `profiles.username`).
12. **What is Connection Pooling?** Reusing open database connections instead of opening a new TCP handshake per query.
13. **What is a Transaction?** All-or-nothing group of DB operations (ACID).
14. **How does CollabSpace enforce data validation at the DB layer?** `NOT NULL`, `CHECK` constraints (e.g., `activity_logs_action_check`), and foreign keys.
15. **What is NoSQL injection vs. SQL injection?** NoSQL injection abuses operators like `$ne`/`$gt` in JSON; SQL injection alters SQL strings. Parameterized queries prevent both.
16. **How does `LEFT JOIN` help in `super_admin_list_users`?** Queries `auth.users LEFT JOIN profiles` so users without a `profiles` row still appear in `/admin`.
17. **What is `SECURITY DEFINER` in PostgreSQL?** Runs an RPC with the creator's privileges (used carefully in `super_admin_*` and `get_public_landing_stats` after checking `is_super_admin()`).
18. **How does RLS prevent IDOR?** Even if a user requests `/rest/v1/projects?id=eq.<foreign-id>`, RLS filters it out and returns `0` rows.
19. **Why is `activity_logs.workspace_id` nullable?** So platform-level `login`, `signup`, and `logout` events are recorded even before a user creates a workspace.
20. **How do you scale database reads?** Indexes, pagination, selective column `.select('id, name')`, and React Query caching.

### 20 Authentication, JWT & Security Questions
1. **Authentication vs. Authorization?** Identity verification vs. permission checking.
2. **What are the 3 parts of a JWT?** `header.payload.signature`.
3. **Is a JWT payload encrypted?** No, it is Base64URL-encoded—anyone can decode it, so never put secrets/passwords inside.
4. **How does the server know a JWT wasn't forged?** It verifies the cryptographic signature using the JWT secret.
5. **Access token vs. Refresh token?** Short-lived token sent on every API call vs. longer-lived token used to obtain new access tokens.
6. **Where does CollabSpace store JWTs?** `localStorage` under `collabspace-auth-token` (`src/integrations/supabase/client.js`).
7. **Risk of `localStorage` vs. HttpOnly cookies?** `localStorage` is vulnerable to XSS; HttpOnly cookies block JS access but require CSRF protection.
8. **Why hash passwords with salt?** Salt makes every hash unique even if two users share the same password, defeating rainbow tables.
9. **What is XSS?** Cross-Site Scripting — injecting malicious JS into a page. Prevented via React escaping, `sanitizer.js`, and CSP.
10. **What is CSRF?** Cross-Site Request Forgery — tricking a logged-in browser into sending an unwanted request using cookies.
11. **What is IDOR?** Insecure Direct Object Reference — changing an ID in the URL/API to access someone else's data; blocked by PostgreSQL RLS.
12. **What is Privilege Escalation?** A `Member` promoting themselves to `Owner` or `super_admin`; blocked by RLS + `platform_admins` read-only client policy.
13. **What is Mass Assignment?** Sending extra fields like `{ role: 'Owner' }` in an update payload; blocked by explicit column selection/RLS.
14. **How does CollabSpace stop brute-force logins?** `auth-guard` Edge Function tracks failures per hashed email & IP, enforces cooldowns, and triggers Cloudflare Turnstile CAPTCHA.
15. **What is Email Enumeration and how do you prevent it?** Leaking whether an email is registered; prevented by always returning `"Invalid email or password."` (`toSafeAuthMessage`).
16. **What is Content-Security-Policy (CSP)?** Browser header (`index.html`, `vercel.json`) restricting where scripts, styles, and connections can load from.
17. **What is `X-Frame-Options: DENY`?** Prevents clickjacking by blocking the site from being embedded in an `<iframe>`.
18. **How are uploaded files secured?** Private buckets (`public = false`), path-traversal stripping (`../`), blocking `.exe`/`.sh`/`.ps1`, and signed URLs.
19. **Why is `is_super_admin()` verified on the server instead of checking email in React?** Client JS can be edited in DevTools; checking `platform_admins` in PostgreSQL/Edge Function cannot be spoofed.
20. **What happens to security if someone steals `.env`?** If `SUPABASE_SERVICE_ROLE_KEY` leaks, RLS is bypassed; that is why `.env` is in `.gitignore` and never exposed in `src/`.

---

## Part 16: 12-Day Beginner-to-Pro Learning Roadmap

- **Day 1 — Architecture & Folder Structure**: Study `package.json`, `index.html`, `vercel.json`, `README.md`. Exercise: Draw the request flow from `HomePage` to Supabase.
- **Day 2 — React Frontend & Routing**: Study `src/main.jsx`, `src/App.jsx`, `src/routes/AppRoutes.jsx`. Exercise: Trace how `React.lazy` loads `TasksPage`.
- **Day 3 — Node.js & Edge Functions**: Study `server/index.js`, `server/hocuspocus.js`, `supabase/functions/super-admin-api/index.ts`. Exercise: Trace `onAuthenticate`.
- **Day 4 — PostgreSQL & Database Design**: Study `supabase/migrations/20240104000000_complete_database_schema.sql` and `20240124000000`. Exercise: Map foreign keys from `workspaces` to `tasks`.
- **Day 5 — REST/RPC APIs & Services**: Study `src/integrations/supabase/client.js`, `src/services/tasks.js`, `src/services/superAdmin.js`. Exercise: Trace `fetchPlatformUsers()`.
- **Day 6 — Auth & Brute-Force Protection**: Study `src/pages/auth/LoginPage.jsx`, `src/services/auth.js`, `supabase/functions/auth-guard/index.ts`. Exercise: Trace what happens on 3 failed logins.
- **Day 7 — JWT & Contexts**: Study `src/contexts/AuthContext.jsx` and `src/contexts/WorkspaceContext.jsx`. Exercise: Trace `isSuperAdmin` hydration on page reload.
- **Day 8 — RBAC & Route Guards**: Study `ProtectedRoute.jsx`, `PublicOnlyRoute.jsx`, `20240116000000_security_audit_hardening.sql`. Exercise: Explain why Super Admin cannot enter `/dashboard`.
- **Day 9 — Feature Workflows**: Study `TasksPage.jsx`, `FileManagerPage.jsx`, `SuperAdminUsers.jsx`. Exercise: Trace dragging a Kanban card to `completed`.
- **Day 10 — Real-Time Communication**: Study `src/integrations/supabase/realtime.js`, `PresenceContext.jsx`, `server/persistence.js`. Exercise: Trace two users editing one document.
- **Day 11 — Security Audit**: Study `src/utils/sanitizer.js`, `src/utils/rateLimiter.js`, `scripts/test_security_audit.js`. Run `node scripts/test_security_audit.js`.
- **Day 12 — Deployment & Performance**: Study `src/lib/queryClient.js`, `20240118000000_performance_indexing_and_scalability.sql`, `vercel.json`. Run `npm test -- --run` and `npm run build`.

---

## Part 17: Technical Glossary

- **API**: Application Programming Interface — rules/endpoints allowing frontend and backend to exchange data.
- **Authentication**: Verifying *who* a user is (login + JWT).
- **Authorization**: Verifying *what* an authenticated user is permitted to do (RBAC / RLS).
- **Backend**: Server-side logic, auth, and database (`supabase/`, `server/`).
- **BSON**: Binary JSON format used by MongoDB (not used in CollabSpace).
- **Cookie / HttpOnly Cookie**: Small browser storage sent with HTTP requests; `HttpOnly` blocks JS access (not used for CollabSpace auth).
- **CORS**: Cross-Origin Resource Sharing browser security policy.
- **CRDT**: Conflict-free Replicated Data Type (Yjs) enabling simultaneous conflict-free document editing.
- **CRUD**: Create, Read, Update, Delete.
- **CSRF**: Cross-Site Request Forgery attack.
- **CSP**: Content-Security-Policy header restricting allowed scripts and network origins.
- **Database**: Persistent structured data store (PostgreSQL in CollabSpace).
- **Endpoint**: Specific URL path/function accepting API requests.
- **Express**: Node.js REST framework (not used in CollabSpace).
- **HTTP / HTTPS**: Web transfer protocol / encrypted TLS version of HTTP.
- **IDOR**: Insecure Direct Object Reference vulnerability.
- **JWT**: JSON Web Token (`header.payload.signature`) used for stateless authentication.
- **Middleware**: Functions executing between receiving a request and sending a response.
- **MongoDB / Mongoose**: NoSQL document database and its Node ODM (not used in CollabSpace).
- **Node.js**: Server-side JavaScript runtime (`server/index.js`).
- **ObjectId**: MongoDB's 12-byte ID (CollabSpace uses PostgreSQL `uuid`).
- **PostgreSQL**: Open-source relational SQL database powering Supabase.
- **RBAC**: Role-Based Access Control (`Owner`, `Admin`, `Member`, `Viewer`, `super_admin`).
- **React**: Component-based UI library.
- **REST**: Stateless HTTP API architecture.
- **RLS**: Row Level Security — PostgreSQL rules enforcing per-row access control in the database itself.
- **Schema**: Formal structure of a database table or validation object (`zod`).
- **State**: Data held in memory that determines what the UI renders (`useState`, React Query, Context).
- **Token**: Signed credential proving identity (JWT).
- **Validation**: Checking that data matches expected types, lengths, and rules (`zod`).
- **WebSocket**: Persistent full-duplex communication channel (`ws://` / `wss://`).
- **XSS**: Cross-Site Scripting — injecting malicious scripts into a web page.

---

## Part 18: Complete Line-by-Line Code Walkthrough & MERN Stack Mapping

This section walks through the **exact source code** of CollabSpace's core files line by line, explaining every library, hook, function, and how it maps to the MERN stack.

### 18.1 Complete MERN Stack Comparison & Library Map

| Layer | Traditional MERN | CollabSpace Actual Implementation | Packages / Files Used |
| :--- | :--- | :--- | :--- |
| **Database (M)** | MongoDB + Mongoose | **Supabase PostgreSQL 15+ with Row Level Security (RLS)** | `@supabase/supabase-js`, `supabase/migrations/*.sql` |
| **Backend API (E)** | Express.js routes & middleware | **Supabase PostgREST + Deno Edge Functions** | `supabase/functions/auth-guard/index.ts`, `super-admin-api/index.ts`, `send-invitation/index.ts` |
| **Frontend (R)** | React + Redux/Context | **React 18 + Vite 6 + TanStack React Query v5 + Contexts** | `react`, `react-dom`, `react-router-dom`, `@tanstack/react-query`, `react-hook-form`, `zod`, `tailwindcss` |
| **Runtime / Server (N)** | Node.js HTTP/Socket.IO | **Node.js WebSocket Microservice (`@hocuspocus/server` + `yjs`)** | `server/index.js`, `server/hocuspocus.js`, `server/auth.js`, `server/persistence.js`, `ws` |

---

### 18.2 Frontend Entry Point — `src/main.jsx` (Lines 1–39)

```javascript
1:  import React from 'react'
2:  import ReactDOM from 'react-dom/client'
3:  import { QueryClientProvider } from '@tanstack/react-query'
4:  import { queryClient } from '@/lib/queryClient'
5:  import { Toaster } from 'sonner'
6:  import { AuthProvider } from './contexts/AuthContext'
7:  import { WorkspaceProvider } from './contexts/WorkspaceContext'
8:  import { PresenceProvider } from './contexts/PresenceContext'
9:  import { NotificationProvider } from './contexts/NotificationContext'
10: import App from './App'
11: import './styles/globals.css'
12:
13: // Enforce single unified Warm Ivory & Lavender editorial theme
14: if (typeof document !== 'undefined') {
15:   document.documentElement.classList.remove('dark')
16:   try {
17:     localStorage.removeItem('theme')
18:     localStorage.removeItem('collabspace-theme')
19:   } catch {
20:     // Ignore storage access errors
21:   }
22: }
23:
24: ReactDOM.createRoot(document.getElementById('root')).render(
25:   <React.StrictMode>
26:     <QueryClientProvider client={queryClient}>
27:       <AuthProvider>
28:         <WorkspaceProvider>
29:           <PresenceProvider>
30:             <NotificationProvider>
31:               <App />
32:               <Toaster position="top-right" richColors closeButton />
33:             </NotificationProvider>
34:           </PresenceProvider>
35:         </WorkspaceProvider>
36:       </AuthProvider>
37:     </QueryClientProvider>
38:   </React.StrictMode>
39: )
```

**Line-by-Line Explanation:**
- **Lines 1–11**: Imports React 18's `ReactDOM.createRoot`, TanStack Query's `QueryClientProvider` (with centralized `queryClient`), `sonner` toast notifications, the 4 global Context providers, `App`, and global Tailwind CSS styles.
- **Lines 14–22**: Ensures the single unified Warm Ivory & Lavender editorial theme by removing any `.dark` class and stale theme keys from `localStorage`.
- **Lines 24–39**: Mounts the React tree into `#root` inside `index.html`. Provider nesting order is intentional:
  1. `QueryClientProvider`: Enables React Query caching across all hooks and contexts.
  2. `AuthProvider`: Hydrates the Supabase JWT session, profile, and `isSuperAdmin` first.
  3. `WorkspaceProvider`: Reads `user` and `isSuperAdmin` from `AuthProvider` to load workspaces (or skip if Super Admin).
  4. `PresenceProvider` & `NotificationProvider`: Subscribe to Supabase Realtime channels for the active user/workspace.
  5. `Toaster`: Renders global toast alerts (`toast.success`, `toast.error`).

---

### 18.3 Root Router Wrapper — `src/App.jsx` (Lines 1–15)

```javascript
1:  import React from 'react'
2:  import { BrowserRouter } from 'react-router-dom'
3:  import { AppRoutes } from '@/routes'
4:  import { CookieConsentBanner } from '@/components/common'
5:
6:  export function App() {
7:    return (
8:      <BrowserRouter>
9:        <AppRoutes />
10:       <CookieConsentBanner />
11:     </BrowserRouter>
12:   )
13: }
14:
15: export default App
```

**Line-by-Line Explanation:**
- **Line 2 & 8**: `BrowserRouter` uses the browser's History API (`window.history.pushState`) so navigating between `/`, `/login`, `/dashboard`, and `/admin` updates the URL without reloading the page.
- **Line 9**: `AppRoutes` (`src/routes/AppRoutes.jsx`) wraps all lazy-loaded routes inside `<ErrorBoundary>` and `<Suspense fallback={<PageLoadingSkeleton />}>`.
- **Line 10**: `CookieConsentBanner` displays DPDP/cookie consent on first visit.

---

### 18.4 Route Guards — `ProtectedRoute.jsx` & `PublicOnlyRoute.jsx`

**`src/components/common/ProtectedRoute.jsx`:**
```javascript
1:  import React from 'react'
2:  import { Navigate, useLocation } from 'react-router-dom'
3:  import { useAuth } from '@/hooks/useAuth'
4:  import { Skeleton, SkeletonCard, SkeletonAvatar } from '@/components/ui/Skeleton'
5:
6:  export function ProtectedRoute({ children }) {
7:    const { isAuthenticated, isLoading, isSuperAdmin } = useAuth()
8:    const location = useLocation()
9:
10:   if (isLoading) {
...     // Renders Skeleton loading UI while AuthContext hydrates session & isSuperAdmin
26:   }
27:
28:   if (!isAuthenticated) {
29:     return <Navigate to="/login" state={{ from: location }} replace />
30:   }
31:
32:   // Super Admin exclusively accesses the Platform Admin Console (/admin)
33:   if (isSuperAdmin) {
34:     return <Navigate to="/admin" replace />
35:   }
36:
37:   return children
38: }
```
- **Line 7**: Reads `isAuthenticated`, `isLoading`, and server-verified `isSuperAdmin` from `useAuth()`.
- **Lines 10–26**: Prevents premature redirects before `getSession()` and `supabase.rpc('is_super_admin')` finish.
- **Lines 28–30**: Unauthenticated users are redirected to `/login`, saving `location` in router state so they return after login.
- **Lines 33–35**: Verified Super Admins are redirected strictly to `/admin`, isolating them from normal workspace routes (`/dashboard`, `/projects`, `/tasks`, etc.).

**`src/components/common/PublicOnlyRoute.jsx`:**
- Used on `/login`, `/register`, `/forgot-password`, `/reset-password`.
- If `isAuthenticated` is `true`: sends `isSuperAdmin` to `/admin`, otherwise sends normal users to `location.state?.from?.pathname || '/dashboard'`.

---

### 18.5 Supabase Client Setup — `src/integrations/supabase/client.js` (Lines 91–103)

```javascript
91: export const supabase = createClient(clientUrl, clientKey, {
92:   auth: {
93:     persistSession: true,
94:     autoRefreshToken: true,
95:     detectSessionInUrl: true,
96:     storageKey: 'collabspace-auth-token',
97:   },
98:   realtime: {
99:     params: {
100:      eventsPerSecond: 20,
101:    },
102:  },
103: })
```
- **Lines 91–97**: Creates the singleton `@supabase/supabase-js` client using `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Stores the JWT session in `localStorage` under `'collabspace-auth-token'`, automatically refreshes expiring access tokens, and parses OAuth/recovery tokens from the URL.
- **Lines 98–102**: Configures Supabase Realtime WebSocket throughput (`eventsPerSecond: 20`).

---

### 18.6 Node.js CRDT Server — `server/index.js`, `server/hocuspocus.js`, `server/auth.js`

**`server/index.js` (Lines 8–38):**
- **Line 8 & 12**: Imports `createHocuspocusServer` and instantiates it on `process.env.PORT || process.env.HOCUSPOCUS_PORT || 1234`.
- **Line 14**: `server.listen()` starts the WebSocket server (`ws://127.0.0.1:1234`).
- **Lines 28–38**: Catches `SIGINT` (Ctrl+C) and `SIGTERM` (container stop) to call `await server.destroy()` before exiting cleanly.

**`server/hocuspocus.js` (Lines 21–104):**
- **Lines 24–28**: Configures `Server.configure({ port, timeout: 30000, debounce: 2000, maxDebounce: 10000 })` — debounces PostgreSQL writes so rapid typing doesn't flood the database, while guaranteeing a save at least every 10 seconds.
- **Lines 34–47 (`onAuthenticate`)**: Extracts `token` from the WebSocket handshake. Rejects empty tokens immediately (`throw new Error('Unauthorized...')`). Calls `verifySupabaseToken(token)` from `server/auth.js` (`supabaseAdmin.auth.getUser(token)`), returning `{ user }` into `data.context`.
- **Lines 53–76 (`onLoadDocument`)**: Calls `checkDocumentAccess(documentName, context.user.id)` to verify workspace/project membership. Loads saved `base64` Yjs binary state via `loadDocumentState(documentName)` and applies it with `Y.applyUpdate(data.document, update)`.
- **Lines 82–88 (`onStoreDocument`)**: Encodes the latest Yjs CRDT state with `Y.encodeStateAsUpdate(document)` -> `Buffer.from(update).toString('base64')` -> persists to Supabase via `storeDocumentState()`.

---

### 18.7 Security Utilities — `src/utils/sanitizer.js` & `src/utils/rateLimiter.js`

- **`escapeHtml(str)`** (`src/utils/sanitizer.js` lines 15–26): Replaces `&`, `<`, `>`, `"`, `'`, `/` with HTML entities (`&amp;`, `&lt;`, etc.) to neutralize XSS payloads.
- **`stripHtml(input)`** (`src/utils/sanitizer.js` lines 33–43): Strips `<script>...</script>`, `<style>...</style>`, remaining `<...>` tags, and ASCII control characters (`\x00–\x1F`, `\x7F`).
- **`RateLimitExceededError` & `RATE_LIMIT_PRESETS`** (`src/utils/rateLimiter.js` lines 13–50): Enforces sliding-window request caps in memory (`AUTH_SIGNIN`: 5 per 15 min, `AUTH_SIGNUP`: 5 per 15 min, `AUTH_PASSWORD_RESET`: 3 per 15 min) to complement server-side `auth-guard` rate limiting in PostgreSQL (`auth_rate_limits`).
