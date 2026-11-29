# CollabSpace — System Architecture

> **Document Version:** 2.4.0  
> **Status:** Production / Implemented  
> **Platform:** CollabSpace ("The Real-Time Team Operating System")

---

## 1. High-Level Architecture Overview

CollabSpace is architected as a modern, decoupled real-time system combining a reactive client-side Single Page Application (SPA), a serverless PostgreSQL cloud backend (Supabase), and an independent WebSocket-based Conflict-Free Replicated Data Type (CRDT) document synchronization engine (Hocuspocus + Yjs).

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              CLIENT BROWSER LAYER                               │
│                                                                                 │
│  ┌───────────────────────────────────────────────────────────────────────────┐  │
│  │                        React 18 SPA (Vite 6)                              │  │
│  │  - JavaScript (ESM) • Tailwind CSS 3.4 • Hoy Tokens • Tactile OS          │  │
│  │  - TanStack Query v5 (Server State Caching, Optimistic UI, Invalidation)  │  │
│  │  - Context Providers (AuthContext, WorkspaceContext, PresenceContext)     │  │
│  │  - Realtime Hook Subscriptions (useRealtime, usePresence, useChat)        │  │
│  │  - Interactive Canvases (@dnd-kit Kanban, Tiptap CRDT, Whiteboard)       │  │
│  └───────────────────────────────────────────────────────────────────────────┘  │
└───────────────────────▲───────────────────────────────▲─────────────────────────┘
                        │ HTTPS (REST / Auth / Storage) │ WebSockets (WSS)
┌───────────────────────▼───────────────────────────────▼─────────────────────────┐
│                           SUPABASE MANAGED ENGINE                               │
│                                                                                 │
│  ┌───────────────────────┐ ┌──────────────────────┐ ┌────────────────────────┐  │
│  │     Supabase Auth     │ │  Supabase Realtime   │ │    Supabase Storage    │  │
│  │ - JWT Sessions        │ │ - Postgres CDC (WAL) │ │ - Private Buckets:     │  │
│  │ - Password Recovery   │ │ - Ephemeral Broadcast│ │   * workspace-files    │  │
│  │ - Token Refresh       │ │ - Online Presence    │ │   * chat-attachments   │  │
│  └───────────────────────┘ └──────────────────────┘ └────────────────────────┘  │
│                                       ▲                                         │
│                                       │ Queries & RLS Verification              │
│  ┌────────────────────────────────────▼──────────────────────────────────────┐  │
│  │                     Supabase PostgreSQL 15+ (Relational)                  │  │
│  │  - 16 Application Tables with 100% Row Level Security (RLS)              │  │
│  │  - Composite & Partial Indexes for Sub-20ms Filter Queries                │  │
│  │  - Supavisor Connection Pooling (Transaction & Session Mode)             │  │
│  └───────────────────────────────────────────────────────────────────────────┘  │
└───────────────────────────────────────▲─────────────────────────────────────────┘
                                        │ Token Auth Validation
┌───────────────────────────────────────▼─────────────────────────────────────────┐
│                   DEDICATED CRDT WEBSOCKET SERVER                               │
│                                                                                 │
│  ┌───────────────────────────────────────────────────────────────────────────┐  │
│  │                 Node.js Microservice (server/index.js)                    │  │
│  │  - Engine: @hocuspocus/server + Yjs CRDT Protocol Engine                 │  │
│  │  - Port: 1234 (WebSocket /doc/:documentId)                               │  │
│  │  - Authentication: Supabase JWT validation on handshake                   │  │
│  │  - State: Mathematical CRDT Vector Merging (Zero Edit Collisions)         │  │
│  │  - Persistence: Debounced Snapshot Hydration back to PostgreSQL          │  │
│  └───────────────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Layer & Component Breakdown

### 2.1 Presentation Layer (Frontend)
- **Framework & Build**: React 18.3.1 with Vite 6.4.6, configured for pure JavaScript (ESM) without TypeScript compiler overhead.
- **Styling Architecture**: Tailwind CSS 3.4 integrated with:
  - **Hoy Design Tokens**: Neutral editorial surface foundations (Warm Light `#ECECEA`, Deep Neutral Dark `#191918`, 6px micro-radii).
  - **Tactile OS Tokens**: Skeuomorphic analog hardware controls (recessed groove tracks, beveled buttons with `active:translate-y-[1.5px]`, machined knobs, and glowing LED indicators).
- **Core Component Library (`src/components/ui/`)**: Reusable primitives built on accessible headless UI patterns (Button, Card, Switch, Input, Modal, DropdownMenu, Skeleton, Tooltip, Avatar, SkeuoKnob, SkeuoFader).
- **Client Routing**: React Router v6 with route-based code splitting and dynamic `lazy()` imports for all primary views (Dashboard, Kanban, Chat, Documents, Whiteboards, Admin, Analytics).

### 2.2 Client State & Data Caching Layer
- **TanStack Query v5 (`@tanstack/react-query`)**:
  - Acts as the primary client server-state cache.
  - Granular `queryKey` conventions (`['workspaces', workspaceId]`, `['tasks', projectId]`, `['chat', projectId]`).
  - Stale time configurations (30s for tasks, 10s for chat, 5m for static profiles).
  - Optimistic mutations for drag-and-drop Kanban updates, subtask toggling, and comment creation.
- **React Context Providers (`src/contexts/`)**:
  - `AuthContext`: Manages active user session, profile hydration, and sign-out cleanup.
  - `WorkspaceContext`: Tracks active workspace, member role, and workspace list.
  - `PresenceContext`: Manages online user presence rings and typing indicators via Supabase Realtime channels.

### 2.3 Real-Time Communication Layer
The application leverages **two complementary real-time transport mechanisms**:

1. **Supabase Realtime Channels (WebSockets)**:
   - **Postgres Change Data Capture (CDC)**: Listens to PostgreSQL Write-Ahead Logs (WAL) for `INSERT`, `UPDATE`, and `DELETE` events on tasks, projects, and notifications.
   - **Presence**: Tracks peer online status in workspaces, projects, and whiteboard rooms.
   - **Broadcast**: High-frequency, low-latency ephemeral events (chat typing indicators and whiteboard vector element delta broadcasts).

2. **Hocuspocus CRDT Server (`server/index.js`)**:
   - Dedicated Node.js WebSocket service running the Yjs protocol for rich-text co-authoring.
   - Handles multi-cursor tracking, character-by-character delta synchronization, and mathematical convergence guarantees without server-side locking.

### 2.4 Persistence & Security Layer
- **PostgreSQL 15+**:
  - 16 normalized relational tables.
  - Every table is locked down with explicit Row Level Security (RLS).
  - High-performance composite and partial indexes on frequently queried paths.
- **Supabase Storage**:
  - Private storage buckets (`workspace-files` and `chat-attachments`).
  - Access controlled via cryptographic time-limited signed URLs.

---

## 3. Core Data Flow Pipelines

### 3.1 Authentication & Session Lifecycle

```
[User Login Form]
       │
       ▼
[authService.signIn()] ──► [Supabase Auth API]
                                 │
                   ┌─────────────┴─────────────┐
                   ▼                           ▼
            [Access Token]              [Refresh Token]
                   │                           │
                   ▼                           ▼
          [AuthContext Hydration]      [Secure HTTP Storage]
                   │
                   ▼
     [Query Client: Invalidate & Seed]
                   │
                   ▼
     [Redirect: /dashboard or /onboarding]
```

### 3.2 Sprint Task Drag-and-Drop & Monotonic Ordering Flow

```
[User Drags Task Card] (dnd-kit)
       │
       ├─────────────────────────────────────────┐
       ▼                                         ▼
[Optimistic Cache Update]               [Calculate Monotonic Fractional Position]
(Instant local UI transition)            (Prevents full-table re-index cascades)
       │                                         │
       └────────────────────┬────────────────────┘
                            │
                            ▼
                   [taskService.reorderTask()]
                            │
                            ▼
                   [Supabase PostgreSQL UPDATE]
                            │
              ┌─────────────┴─────────────┐
              ▼                           ▼
          [Success]                   [Failure]
              │                           │
              ▼                           ▼
    [Postgres CDC Broadcast]    [Optimistic Rollback to Snapshot]
              │                           │
              ▼                           ▼
    [Peer Clients Hydrated]     [Toast Error Alert to User]
```

### 3.3 Collaborative CRDT Document Co-Editing Flow

```
[User A Types in Tiptap]                   [User B Types in Tiptap]
          │                                           │
          ▼                                           ▼
[Yjs Document State Vector A]               [Yjs Document State Vector B]
          │                                           │
          └─────────────────────┬─────────────────────┘
                                │ WebSocket (Port 1234)
                                ▼
                   [Hocuspocus Node.js Server]
                                │
                    [Mathematical CRDT Merge]
                                │
                 ┌──────────────┴──────────────┐
                 ▼                             ▼
       [Broadcast Merged State]       [Debounced Snapshot (3s)]
                 │                             │
                 ▼                             ▼
      [Peer Cursors & Text Sync]     [PostgreSQL: collaborative_documents]
```

### 3.4 Whiteboard Infinite Canvas Delta Sync Pipeline

```
[User Draws Shape / Sticky Note]
       │
       ▼
[Local Canvas State Updated (60 FPS)]
       │
       ▼
[Broadcast Delta Message via Supabase Realtime Channel]
(Channel: `whiteboard:${whiteboardId}`)
       │
       ├─────────────────────────────────┐
       ▼                                 ▼
[Peer Clients Apply Delta]      [Debounced Save to PostgreSQL]
(Instant visual reflection)      (Persists room state permanently)
```

---

## 4. Scalability, Caching & Performance Architecture

### 4.1 Client Caching Strategy (TanStack Query)
- **Automatic Garbage Collection**: Unused query caches are garbage-collected after 5 minutes of inactivity (`gcTime: 1000 * 60 * 5`).
- **Targeted Cache Invalidation**: Instead of invalidating all caches, mutations target specific query keys:
  ```javascript
  queryClient.invalidateQueries({ queryKey: ['tasks', activeWorkspaceId, activeProjectId] })
  ```
- **Optimistic UI with Rollback**: Every state mutation takes a snapshot of previous data in `onMutate`, provides an instantaneous optimistic state, and recovers cleanly in `onError`.

### 4.2 Database Performance Indexing Matrix
All heavy query vectors are backed by specialized PostgreSQL indexes:

| Table | Index Columns | Index Type | Target Query |
| :--- | :--- | :--- | :--- |
| `tasks` | `(workspace_id, project_id, status)` | Composite B-Tree | Kanban column query |
| `tasks` | `(project_id, position)` | Composite B-Tree | Fractional drag-and-drop sort |
| `project_messages` | `(project_id, created_at DESC)` | Composite B-Tree | Real-time chat history |
| `workspace_members` | `(workspace_id, user_id)` | Unique Composite | RLS membership verification |
| `notifications` | `(user_id, read_at)` | Partial Index | Unread notification badges |
| `task_activity_logs` | `(task_id, created_at DESC)` | Composite B-Tree | Task audit history |

### 4.3 High Concurrency & Load Resistance
- **Connection Pooling**: Database connections routed through Supavisor connection pooling in transaction mode to prevent PostgreSQL connection exhaustion.
- **Batching & Debouncing**: High-frequency operations (search input, whiteboard drawing, document autosave) are debounced between 300ms and 1500ms.
- **Load Testing**: Verified under **1,000 concurrent Virtual Users (VUs)** via k6 load-testing suites with an average API response time under 180ms.

---

## 5. Security Architecture & Boundary Isolation

```
[External Traffic]
       │
       ▼
[Strict HTTPS & WSS Enforcement]
       │
       ▼
[Client Routing & Auth Gates] ──► [Admin Gate: Sliding-Window Rate Limiter]
       │
       ▼
[Supabase PostgREST Gateway]
       │
       ▼
[PostgreSQL Row Level Security (RLS) Engine]
  ├─ Verify auth.uid() != NULL
  ├─ Verify Workspace Membership: EXISTS (SELECT 1 FROM workspace_members WHERE ...)
  └─ Verify Role Authorization (Owner/Admin vs Member vs Guest)
       │
       ▼
[PostgreSQL Tables (Data Returned or Access Denied)]
```

- **Zero-Trust Client**: Client-side role checks are strictly for UI ergonomics. All authorization decisions are made inside PostgreSQL RLS policies.
- **Private Storage Isolation**: File uploads are routed to non-public buckets requiring signed URL tokens generated via authenticated RPC calls.
- **Input Sanitization**: Client form inputs and file metadata pass through sanitization filters to strip script tags and path traversal tokens.
