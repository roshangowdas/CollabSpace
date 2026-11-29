# CollabSpace — API Reference Documentation

> **Document Version:** 2.4.0  
> **Status:** Production / Implemented  
> **Platform:** CollabSpace ("The Real-Time Team Operating System")

---

## 1. Overview & Conventions

CollabSpace provides an asynchronous JavaScript client service layer interfacing with Supabase PostgreSQL, Supabase Auth, Supabase Storage, Supabase Realtime, and an external CRDT WebSocket microservice.

### Key Conventions
- **Asynchronous Promises**: All services return `Promise<T>`.
- **Standardized Error Handling**: Errors are intercepted by `handleDatabaseError` and thrown as typed `AppError` objects with properties: `{ message, code, details, isNetworkError }`.
- **Zero Raw Secret Keys**: The client exclusively utilizes `VITE_SUPABASE_ANON_KEY` combined with user JWT bearer tokens.
- **Rate-Limited Actions**: Sensitive endpoints (auth signup, login, admin operations) are guarded by `consumeRateLimit`.

---

## 2. Authentication Service (`src/services/auth.js`)

### `signUp(emailOrObj, password, fullName)`
Creates a new user account with secure password policy enforcement and rate limiting.
- **Parameters**:
  - `emailOrObj` (`string | object`): User email address or config object `{ email, password, fullName }`.
  - `password` (`string`, optional): Password string (min 8 chars, mixed case, numbers, symbol).
  - `fullName` (`string`, optional): User's legal or preferred name.
- **Returns**: `Promise<{ user, session, needsEmailVerification: boolean }>`
- **Errors**: `AuthWeakPasswordError`, `AuthUserAlreadyExistsError`, `RateLimitExceededError`.

### `signIn(email, password)`
Authenticates an existing user and establishes an active JWT session.
- **Parameters**:
  - `email` (`string`): User email.
  - `password` (`string`): User password.
- **Returns**: `Promise<{ user, session }>`

### `signOut()`
Invalidates the current session token and purges local session storage.
- **Returns**: `Promise<void>`

### `resetPassword(email)`
Dispatches a password reset email containing a secure one-time recovery token.
- **Parameters**: `email` (`string`)
- **Returns**: `Promise<{ success: boolean }>`

### `updatePassword(newPassword)`
Updates the password for an actively authenticated session.
- **Parameters**: `newPassword` (`string`)
- **Returns**: `Promise<{ user }>`

### `getCurrentUser()`
Retrieves the currently authenticated user record from local cache or Supabase Auth.
- **Returns**: `Promise<User | null>`

---

## 3. Profiles Service (`src/services/profiles.js`)

### `getProfile(userId)`
Fetches profile information for a specified user ID.
- **Parameters**: `userId` (`string`, UUID)
- **Returns**: `Promise<{ id, full_name, avatar_url, job_title, updated_at }>`

### `updateProfile(userId, updates)`
Updates profile fields for the authenticated user.
- **Parameters**:
  - `userId` (`string`, UUID)
  - `updates` (`{ full_name?: string, avatar_url?: string, job_title?: string }`)
- **Returns**: `Promise<Profile>`

### `uploadAvatar(userId, file)`
Uploads a user avatar image to the private storage bucket and generates a public/signed display URL.
- **Parameters**: `userId` (`string`), `file` (`File`, max 5MB, JPEG/PNG/WebP/GIF)
- **Returns**: `Promise<{ avatarUrl: string }>`

---

## 4. Workspaces & Membership Service (`src/services/workspaces.js`)

### `createWorkspace({ name, slug })`
Establishes a new workspace and automatically designates the creator as `owner`.
- **Parameters**: `{ name: string, slug?: string }`
- **Returns**: `Promise<Workspace>`

### `getWorkspaces()`
Lists all workspaces where the authenticated user is an active member.
- **Returns**: `Promise<Array<Workspace>>`

### `getWorkspaceById(workspaceId)`
Fetches a single workspace record, verifying user membership.
- **Parameters**: `workspaceId` (`string`, UUID)
- **Returns**: `Promise<Workspace | null>`

### `updateWorkspace(workspaceId, updates)`
Modifies workspace metadata (Admin/Owner only).
- **Parameters**: `workspaceId` (`string`), `updates` (`{ name?: string, avatar_url?: string }`)
- **Returns**: `Promise<Workspace>`

### `deleteWorkspace(workspaceId)`
Permanently deletes a workspace and all nested resources (Owner only).
- **Parameters**: `workspaceId` (`string`, UUID)
- **Returns**: `Promise<void>`

### `getWorkspaceMembers(workspaceId)`
Lists all members in the workspace, joined with their profile data.
- **Parameters**: `workspaceId` (`string`, UUID)
- **Returns**: `Promise<Array<{ id, user_id, role, joined_at, profile: Profile }>>`

### `updateMemberRole(workspaceId, targetUserId, newRole)`
Updates a member's RBAC role (`owner`, `admin`, `member`, `guest`).
- **Parameters**: `workspaceId` (`string`), `targetUserId` (`string`), `newRole` (`string`)
- **Returns**: `Promise<WorkspaceMember>`

### `removeMember(workspaceId, targetUserId)`
Removes a member from the workspace (Cannot remove the workspace Owner).
- **Parameters**: `workspaceId` (`string`), `targetUserId` (`string`)
- **Returns**: `Promise<void>`

---

## 5. Invitations Service (`src/services/invitations.js`)

### `createInvitation({ workspaceId, email, role })`
Generates a cryptographic 32-byte invitation token with 7-day expiration.
- **Parameters**: `{ workspaceId: string, email: string, role?: string }`
- **Returns**: `Promise<{ invitation: WorkspaceInvitation, invitationUrl: string }>`

### `verifyInvitationToken(token)`
Validates an invitation token, ensuring it has not expired or been revoked.
- **Parameters**: `token` (`string`, hex)
- **Returns**: `Promise<WorkspaceInvitation>`

### `acceptInvitation(token)`
Accepts an invitation, adding the user to `workspace_members` with the assigned role.
- **Parameters**: `token` (`string`, hex)
- **Returns**: `Promise<{ workspaceId: string }>`

---

## 6. Projects Service (`src/services/projects.js`)

### `createProject({ workspaceId, name, description, color, status })`
Creates a project within a workspace.
- **Parameters**: `{ workspaceId: string, name: string, description?: string, color?: string, status?: string }`
- **Returns**: `Promise<Project>`

### `getProjects(workspaceId)`
Retrieves all projects belonging to a workspace.
- **Parameters**: `workspaceId` (`string`, UUID)
- **Returns**: `Promise<Array<Project>>`

### `getProjectById(projectId)`
Fetches project details, verifying caller authorization.
- **Parameters**: `projectId` (`string`, UUID)
- **Returns**: `Promise<Project | null>`

### `updateProject(projectId, updates)`
Updates project details or lifecycle status (`active`, `completed`, `archived`).
- **Parameters**: `projectId` (`string`), `updates` (`Object`)
- **Returns**: `Promise<Project>`

### `deleteProject(projectId)`
Deletes a project and cascades deletion to linked tasks and chat channels.
- **Parameters**: `projectId` (`string`, UUID)
- **Returns**: `Promise<void>`

---

## 7. Tasks & Kanban Service (`src/services/tasks.js`)

### `getTasks(projectId, filters)`
Retrieves tasks for a project with optional status, priority, and search filtering.
- **Parameters**: `projectId` (`string`), `filters?: { status?: string, priority?: string, search?: string }`
- **Returns**: `Promise<Array<Task>>`

### `createTask({ workspaceId, projectId, title, description, status, priority, dueDate, assigneeId })`
Creates a task with an automatically assigned fractional position index.
- **Returns**: `Promise<Task>`

### `updateTask(taskId, updates)`
Updates task attributes (title, description, priority, assignee, due date).
- **Parameters**: `taskId` (`string`), `updates` (`Object`)
- **Returns**: `Promise<Task>`

### `reorderTask(taskId, { newStatus, newPosition })`
Updates task status and position index for drag-and-drop operations without table-wide re-index cascades.
- **Parameters**: `taskId` (`string`), `{ newStatus: string, newPosition: number }`
- **Returns**: `Promise<Task>`

### `deleteTask(taskId)`
Deletes a task and logs the action in the workspace audit trail.
- **Parameters**: `taskId` (`string`)
- **Returns**: `Promise<void>`

### Subtasks API
- `createSubtask(taskId, title)` ➔ `Promise<Subtask>`
- `toggleSubtask(subtaskId, isCompleted)` ➔ `Promise<Subtask>`
- `deleteSubtask(subtaskId)` ➔ `Promise<void>`

---

## 8. Discussions & Activity Service (`src/services/discussions.js`)

### `getTaskComments(taskId)`
Fetches threaded comments on a task, joined with author profiles.
- **Parameters**: `taskId` (`string`)
- **Returns**: `Promise<Array<TaskComment>>`

### `createTaskComment(taskId, content)`
Posts a comment to a task and triggers in-app notifications to assignees.
- **Parameters**: `taskId` (`string`), `content` (`string`)
- **Returns**: `Promise<TaskComment>`

### `getTaskActivityLogs(taskId)`
Retrieves the chronological audit history of status transitions and edits on a task.
- **Parameters**: `taskId` (`string`)
- **Returns**: `Promise<Array<TaskActivityLog>>`

---

## 9. Real-Time Project Chat Service (`src/services/chat.js`)

### `getProjectMessages(projectId, { limit = 50, beforeTimestamp })`
Fetches paginated chat history for a project channel.
- **Returns**: `Promise<Array<ProjectMessage>>`

### `sendProjectMessage({ projectId, content, replyToId, attachments })`
Dispatches a new chat message to a project channel.
- **Returns**: `Promise<ProjectMessage>`

### `editProjectMessage(messageId, newContent)`
Edits an existing message (Author only).
- **Returns**: `Promise<ProjectMessage>`

### `deleteProjectMessage(messageId)`
Soft-deletes a chat message (Author or Admin only).
- **Returns**: `Promise<void>`

---

## 10. Documents & Collaborative CRDT Service (`src/services/documents.js`)

### `getDocuments(workspaceId)`
Lists all rich-text documents in a workspace.
- **Returns**: `Promise<Array<CollaborativeDocument>>`

### `getDocumentById(documentId)`
Fetches a document record and its initial state vector.
- **Returns**: `Promise<CollaborativeDocument | null>`

### `createDocument({ workspaceId, title, content })`
Creates a new collaborative rich-text document.
- **Returns**: `Promise<CollaborativeDocument>`

### `updateDocument(documentId, updates)`
Updates document title or persists a debounced content snapshot.
- **Returns**: `Promise<CollaborativeDocument>`

### `deleteDocument(documentId)`
Permanently deletes a document and its version history.
- **Returns**: `Promise<void>`

---

## 11. Whiteboard Canvas Service (`src/services/whiteboards.js`)

### `getWhiteboards(workspaceId)`
Lists all whiteboard rooms within a workspace.
- **Returns**: `Promise<Array<CollaborativeWhiteboard>>`

### `getWhiteboardById(whiteboardId)`
Fetches canvas state elements for a whiteboard room.
- **Returns**: `Promise<CollaborativeWhiteboard | null>`

### `createWhiteboard({ workspaceId, title })`
Creates an empty infinite canvas whiteboard room.
- **Returns**: `Promise<CollaborativeWhiteboard>`

### `saveWhiteboardState(whiteboardId, elements)`
Debounced persistence of all whiteboard elements (sticky notes, shapes, arrows, strokes) to PostgreSQL.
- **Returns**: `Promise<CollaborativeWhiteboard>`

---

## 12. File Storage Service (`src/services/files.js`)

### `uploadFile({ workspaceId, file, folder })`
Uploads a file to the private `workspace-files` bucket with sanitization and validation.
- **Constraints**: Max 25MB, executable extensions (`.exe`, `.bat`, `.cmd`, `.sh`, `.ps1`) rejected.
- **Returns**: `Promise<{ path: string, signedUrl: string, name: string, size: number }>`

### `getFiles(workspaceId)`
Lists stored file metadata records for a workspace.
- **Returns**: `Promise<Array<FileRecord>>`

### `deleteFile(fileId, storagePath)`
Removes file metadata from the database and deletes the physical blob from Supabase Storage.
- **Returns**: `Promise<void>`

---

## 13. Notifications Service (`src/services/notifications.js`)

### `getNotifications(userId)`
Fetches notifications for the active user, ordered by `created_at DESC`.
- **Returns**: `Promise<Array<Notification>>`

### `markAsRead(notificationId)`
Marks an individual notification as read.
- **Returns**: `Promise<void>`

### `markAllAsRead(userId)`
Marks all unread notifications for a user as read.
- **Returns**: `Promise<void>`

---

## 14. Analytics Service (`src/services/analytics.js`)

### `getWorkspaceAnalytics(workspaceId)`
Computes aggregate metrics dynamically:
- **Returns**: `Promise<{ totalTasks, completedTasks, inProgressTasks, teamVelocity, activeProjects, completionRate }>`

### `getProjectVelocity(workspaceId)`
Returns weekly task creation vs. completion velocity datasets formatted for Recharts.
- **Returns**: `Promise<Array<{ date: string, created: number, completed: number }>>`

### `getMemberWorkload(workspaceId)`
Computes task assignment distributions across team members.
- **Returns**: `Promise<Array<{ memberName: string, assignedCount: number, completedCount: number }>>`

---

## 15. Super Admin Service (`src/services/admin.js`)

Guarded by rate-limiting (5 requests/min) and strict email verification (`0243roshan@gmail.com`).

- `verifySuperAdmin()` ➔ `Promise<{ isSuperAdmin: boolean }>`
- `getAdminOverview()` ➔ `Promise<{ totalUsers, totalWorkspaces, totalTasks, activeNow }>`
- `getAdminMembers(workspaceId)` ➔ `Promise<Array<MemberDetail>>`
- `getAdminProjects(workspaceId)` ➔ `Promise<Array<ProjectDetail>>`
- `getAdminTasks(workspaceId)` ➔ `Promise<Array<TaskDetail>>`
- `getAdminActivity(workspaceId)` ➔ `Promise<Array<ActivityLog>>`

---

## 16. WebSocket CRDT Engine API (`server/index.js`)

The standalone Hocuspocus CRDT microservice coordinates real-time multi-user document co-editing:

- **Protocol**: `ws://` / `wss://`
- **Port**: `1234`
- **Room Route**: `ws://<host>:1234/doc/<documentId>`
- **Handshake Authentication**:
  Incoming connections must provide a valid Supabase JWT bearer token via connection parameters:
  `ws://localhost:1234/doc/DOC_UUID?token=SUPABASE_JWT`
- **Supported Yjs Message Protocols**:
  - `SyncStep1`: Initial document state vector exchange.
  - `SyncStep2`: Missing update delta payload.
  - `Update`: Continuous character-by-character delta broadcast.
  - `Awareness`: Collaborator cursor positions, selections, and member presence rings.
