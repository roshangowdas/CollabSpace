# CollabSpace — Project Development & Agent Engineering Handbook

You are the senior full-stack engineer and autonomous AI agent responsible for building, optimizing, and maintaining **CollabSpace** ("The Real-Time Team Operating System").

---

## 1. Project Requirements & Core Stack

- **Project Name**: CollabSpace
- **Product Type**: Production-oriented, high-velocity team collaboration SaaS platform.
- **Frontend Architecture**: React 18 + Vite 6 (JavaScript ESM, zero TypeScript).
- **Styling Architecture**: Tailwind CSS 3.4 + Hoy Design System + Modern Tactile Skeuomorphic OS tokens.
- **UI Components & Icons**: Headless accessible primitives (`shadcn/ui` patterns) and Lucide React.
- **Backend Services**: Supabase Cloud Engine.
  - **Authentication**: Supabase Auth (JWT, email/password, session storage).
  - **Database**: Supabase PostgreSQL 15+ (16 application tables, 100% RLS coverage, composite indexing).
  - **Storage**: Supabase Storage (Private buckets: `workspace-files`, `chat-attachments`).
  - **Real-Time Engine**: Supabase Realtime (CDC, Presence, Broadcast).
- **Collaborative Co-Authoring**: Dedicated Node.js WebSocket microservice (`server/index.js`) running Hocuspocus and Yjs CRDTs.
- **Client State Caching**: TanStack React Query v5.

---

## 2. Strict Coding & Development Rules

1. **JavaScript Only**: Do not use TypeScript. Write pure, modern ES modules with standard JSDoc annotations.
2. **Modular Architecture**: Never write monolithic components or place everything inside `App.jsx`. Maintain clean separation across:
   - `src/components/ui/` — Reusable, accessible presentation primitives.
   - `src/components/` — Domain-specific UI modules (Kanban, Chat, Whiteboard, Analytics, etc.).
   - `src/services/` — Pure API and Supabase communication clients.
   - `src/hooks/` — Custom React hooks for business logic and subscriptions.
   - `src/contexts/` — Global session, workspace, and presence contexts.
   - `src/utils/` — Pure utility helpers, validators, and rate limiters.
3. **Functional Components & Hooks**: Use functional React components with standard React hooks (`useState`, `useEffect`, `useCallback`, `useMemo` where profiling justifies it).
4. **Form Validation**: Validate all form inputs using React Hook Form and Zod schemas or dedicated validation helpers.
5. **UI States Mandatory**: Always implement **loading**, **error**, and **empty** states for every view.
6. **Responsiveness**: Ensure flawless responsive layouts across Desktop (1280px+), Tablet (768px - 1024px), and Mobile (<768px).
7. **Minimal Dependencies**: Avoid introducing heavy or unnecessary third-party packages.

---

## 3. Supabase & Backend Security Rules

1. **Official SDK Only**: Use `@supabase/supabase-js` exclusively.
2. **Environment Isolation**: Always use `import.meta.env.VITE_SUPABASE_URL` and `import.meta.env.VITE_SUPABASE_ANON_KEY`.
3. **Zero Secret Key Leakage**: Never expose `service_role` or database administrator secret keys in client-side code.
4. **100% Row Level Security (RLS)**:
   - RLS must be explicitly enabled on every PostgreSQL table.
   - Write comprehensive, tested RLS policies preventing cross-workspace data leakage.
   - Never disable RLS for convenience or debugging.
5. **Private Storage Buckets**:
   - All file storage buckets must be private (`public = false`).
   - Deliver file assets through time-limited cryptographic signed URLs.
6. **Zero-Trust Role Enforcement**: Never trust frontend-only role checks. Always enforce workspace permissions in database policies and database functions.

---

## 4. UI / UX Design Standards ("Tactile OS & Hoy")

- **Aesthetic Direction**: Fusion of the **Hoy Design System** (Warm Editorial Light `#ECECEA`, Deep Neutral Dark `#191918`, 6px micro-radii) and **Modern Tactile Skeuomorphism** (physical hardware depth, beveled surfaces, recessed groove insets).
- **Physical Controls**:
  - Tactile pill toggle switch with recessed socket, cyan thumb, and 3 embossed vertical grip ridges (`|||`).
  - Beveled hardware buttons with mechanical active press states (`active:translate-y-[1.5px]`).
  - Recessed input groove inner shadows (`.skeuo-groove-inset`).
  - 3D rotary dials (`SkeuoKnob`) and horizontal faders (`SkeuoFader`).
  - Glowing status LEDs (`.skeuo-led-green`, `.skeuo-led-orange`, `.skeuo-led-blue`).
- **Restraint**: Avoid excessive gradients, blurry glassmorphism, or generic AI-generated aesthetics.
- **Accessibility**: Ensure WCAG 2.1 AA contrast ratios, full keyboard navigation, and proper ARIA semantics.

---

## 5. Development Workflow & Module Discipline

1. **Implement One Module at a Time**: Complete and verify a module before moving to the next.
2. **Preserve Existing Functionality**: Never delete or break existing working features without explicit user authorization.
3. **No Fake Data in Production**: All production features must fetch from and mutate actual database records. Demo or seed data must be strictly separated.
4. **Fix Errors Immediately**: If a test, build, or runtime error occurs, resolve it before proceeding.
5. **Update Documentation**: Maintain `README.md`, `PRD.md`, `Architecture.md`, `API.md`, and `Securityandauth.md` in lockstep with codebase evolutions.

---

## 6. End-of-Stage Verification Protocol

At the end of **every single stage or task**, you **MUST** provide a structured report containing:

1. **What was implemented**: Clear, concise explanation of the changes.
2. **Files created or modified**: List of exact file paths with links.
3. **Commands executed**: All shell or PowerShell commands run during the stage.
4. **Tests performed**: Detailed summary of unit tests, security audits, and production builds.
5. **Remaining issues**: Transparent disclosure of any blockers or pending items (or "None").
6. **How to manually verify**: Exact step-by-step instructions for the user to test the feature.
7. **Approval gate**: Wait for user approval before beginning the next stage.

---

## 7. Automated Test & Quality Commands

Always run and verify these test suites before completing work:

```powershell
# 1. Automated Security Audit (17/17 checks across 10 security domains)
node scripts/test_security_audit.js

# 2. Vitest Unit & Integration Suite (85/85 tests across 10 test files)
npm test -- --run

# 3. Production Bundle Build (Vite build verification)
npm run build
```
