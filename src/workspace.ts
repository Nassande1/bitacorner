import {
  GoogleAuthProvider,
  onAuthStateChanged,
  reauthenticateWithPopup,
  signInWithPopup,
  type User,
} from 'firebase/auth';
import { auth } from './firebase';

// Explicit combined Google Workspace OAuth scopes authorized for this applet.
export const SCOPES: readonly string[] = [
  'https://www.googleapis.com/auth/tasks',
  'https://www.googleapis.com/auth/tasks.readonly',
  'https://www.googleapis.com/auth/drive',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/presentations',
  'https://www.googleapis.com/auth/presentations.readonly',
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/spreadsheets.readonly',
  'https://www.googleapis.com/auth/drive.activity',
  'https://www.googleapis.com/auth/drive.activity.readonly',
  'https://www.googleapis.com/auth/drive.appdata',
  'https://www.googleapis.com/auth/drive.apps.readonly',
  'https://www.googleapis.com/auth/drive.install',
  'https://www.googleapis.com/auth/drive.meet.readonly',
  'https://www.googleapis.com/auth/drive.metadata',
  'https://www.googleapis.com/auth/drive.metadata.readonly',
  'https://www.googleapis.com/auth/drive.photos.readonly',
  'https://www.googleapis.com/auth/drive.scripts',
  'https://www.googleapis.com/auth/forms.body',
  'https://www.googleapis.com/auth/forms.body.readonly',
  'https://www.googleapis.com/auth/forms.responses.readonly',
  'https://www.googleapis.com/auth/calendar',
  'https://www.googleapis.com/auth/calendar.acls',
  'https://www.googleapis.com/auth/calendar.acls.readonly',
  'https://www.googleapis.com/auth/calendar.app.created',
  'https://www.googleapis.com/auth/calendar.calendarlist',
  'https://www.googleapis.com/auth/calendar.calendarlist.readonly',
  'https://www.googleapis.com/auth/calendar.calendars',
  'https://www.googleapis.com/auth/calendar.calendars.readonly',
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/calendar.events.freebusy',
  'https://www.googleapis.com/auth/calendar.events.owned',
  'https://www.googleapis.com/auth/calendar.events.owned.readonly',
  'https://www.googleapis.com/auth/calendar.events.public.readonly',
  'https://www.googleapis.com/auth/calendar.events.readonly',
  'https://www.googleapis.com/auth/calendar.freebusy',
  'https://www.googleapis.com/auth/calendar.readonly',
  'https://www.googleapis.com/auth/calendar.settings.readonly',
  'https://www.googleapis.com/auth/classroom.addons.student',
  'https://www.googleapis.com/auth/classroom.addons.teacher',
  'https://www.googleapis.com/auth/classroom.announcements',
  'https://www.googleapis.com/auth/classroom.announcements.readonly',
  'https://www.googleapis.com/auth/classroom.courses',
  'https://www.googleapis.com/auth/classroom.courses.readonly',
  'https://www.googleapis.com/auth/classroom.coursework.me',
  'https://www.googleapis.com/auth/classroom.coursework.me.readonly',
  'https://www.googleapis.com/auth/classroom.coursework.students',
  'https://www.googleapis.com/auth/classroom.coursework.students.readonly',
  'https://www.googleapis.com/auth/classroom.courseworkmaterials',
  'https://www.googleapis.com/auth/classroom.courseworkmaterials.readonly',
  'https://www.googleapis.com/auth/classroom.guardianlinks.me.readonly',
  'https://www.googleapis.com/auth/classroom.guardianlinks.students',
  'https://www.googleapis.com/auth/classroom.guardianlinks.students.readonly',
  'https://www.googleapis.com/auth/classroom.profile.emails',
  'https://www.googleapis.com/auth/classroom.profile.photos',
  'https://www.googleapis.com/auth/classroom.push-notifications',
  'https://www.googleapis.com/auth/classroom.rosters',
  'https://www.googleapis.com/auth/classroom.rosters.readonly',
  'https://www.googleapis.com/auth/classroom.student-submissions.me.readonly',
  'https://www.googleapis.com/auth/classroom.student-submissions.students.readonly',
  'https://www.googleapis.com/auth/classroom.topics',
  'https://www.googleapis.com/auth/classroom.topics.readonly',
  'https://www.googleapis.com/auth/documents',
  'https://www.googleapis.com/auth/documents.readonly',
  'https://www.googleapis.com/auth/contacts',
  'https://www.googleapis.com/auth/contacts.other.readonly',
  'https://www.googleapis.com/auth/contacts.readonly',
  'https://www.googleapis.com/auth/directory.readonly',
  'https://www.googleapis.com/auth/user.addresses.read',
  'https://www.googleapis.com/auth/user.birthday.read',
  'https://www.googleapis.com/auth/user.emails.read',
  'https://www.googleapis.com/auth/user.gender.read',
  'https://www.googleapis.com/auth/user.organization.read',
  'https://www.googleapis.com/auth/user.phonenumbers.read',
  'https://www.googleapis.com/auth/meetings.space.created',
  'https://www.googleapis.com/auth/meetings.space.readonly',
  'https://www.googleapis.com/auth/meetings.space.settings',
  'https://www.googleapis.com/auth/chat.admin.delete',
  'https://www.googleapis.com/auth/chat.admin.memberships',
  'https://www.googleapis.com/auth/chat.admin.memberships.readonly',
  'https://www.googleapis.com/auth/chat.admin.spaces',
  'https://www.googleapis.com/auth/chat.admin.spaces.readonly',
  'https://www.googleapis.com/auth/chat.customemojis',
  'https://www.googleapis.com/auth/chat.customemojis.readonly',
  'https://www.googleapis.com/auth/chat.delete',
  'https://www.googleapis.com/auth/chat.memberships',
  'https://www.googleapis.com/auth/chat.memberships.readonly',
  'https://www.googleapis.com/auth/chat.messages',
  'https://www.googleapis.com/auth/chat.messages.create',
  'https://www.googleapis.com/auth/chat.messages.reactions',
  'https://www.googleapis.com/auth/chat.messages.reactions.create',
  'https://www.googleapis.com/auth/chat.messages.reactions.readonly',
  'https://www.googleapis.com/auth/chat.messages.readonly',
  'https://www.googleapis.com/auth/chat.spaces',
  'https://www.googleapis.com/auth/chat.spaces.create',
  'https://www.googleapis.com/auth/chat.spaces.readonly',
  'https://www.googleapis.com/auth/chat.users.readstate',
  'https://www.googleapis.com/auth/chat.users.readstate.readonly',
  'https://www.googleapis.com/auth/chat.users.sections',
  'https://www.googleapis.com/auth/chat.users.sections.readonly',
  'https://www.googleapis.com/auth/chat.users.spacesettings',
  'https://mail.google.com/',
  'https://www.googleapis.com/auth/gmail.addons.current.action.compose',
  'https://www.googleapis.com/auth/gmail.addons.current.message.action',
  'https://www.googleapis.com/auth/gmail.addons.current.message.metadata',
  'https://www.googleapis.com/auth/gmail.addons.current.message.readonly',
  'https://www.googleapis.com/auth/gmail.compose',
  'https://www.googleapis.com/auth/gmail.insert',
  'https://www.googleapis.com/auth/gmail.labels',
  'https://www.googleapis.com/auth/gmail.metadata',
  'https://www.googleapis.com/auth/gmail.modify',
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/gmail.settings.basic',
  'https://www.googleapis.com/auth/gmail.settings.sharing',
];

const workspaceProvider = new GoogleAuthProvider();
for (const scope of SCOPES) {
  workspaceProvider.addScope(scope);
}
workspaceProvider.setCustomParameters({
  prompt: 'consent select_account',
  include_granted_scopes: 'true',
});

// Strict in-memory token cache (never stored in localStorage or sessionStorage).
let cachedWorkspaceAccessToken: string | null = null;
let cachedWorkspaceUid: string | null = null;
let isWorkspaceSigningIn = false;

export class WorkspaceAuthError extends Error {
  readonly code: string;
  constructor(message: string, code = 'workspace/auth-required') {
    super(message);
    this.name = 'WorkspaceAuthError';
    this.code = code;
  }
}

export class WorkspaceApiError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'WorkspaceApiError';
    this.status = status;
  }
}

export function initWorkspaceAuth(
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthNeedsSignIn?: () => void
) {
  return onAuthStateChanged(auth, (user) => {
    if (user) {
      if (cachedWorkspaceUid && cachedWorkspaceUid !== user.uid) {
        cachedWorkspaceAccessToken = null;
      }
      cachedWorkspaceUid = user.uid;
      if (cachedWorkspaceAccessToken) {
        onAuthSuccess?.(user, cachedWorkspaceAccessToken);
      } else if (!isWorkspaceSigningIn) {
        cachedWorkspaceAccessToken = null;
        onAuthNeedsSignIn?.();
      }
    } else {
      cachedWorkspaceAccessToken = null;
      cachedWorkspaceUid = null;
      onAuthNeedsSignIn?.();
    }
  });
}

export function clearWorkspaceAccessToken(): void {
  cachedWorkspaceAccessToken = null;
  cachedWorkspaceUid = null;
}

export function getWorkspaceAccessTokenSync(): string | null {
  if (!auth.currentUser) {
    cachedWorkspaceAccessToken = null;
    cachedWorkspaceUid = null;
    return null;
  }
  if (cachedWorkspaceUid && cachedWorkspaceUid !== auth.currentUser.uid) {
    cachedWorkspaceAccessToken = null;
    cachedWorkspaceUid = null;
    return null;
  }
  return cachedWorkspaceAccessToken;
}

export function isWorkspaceConnected(): boolean {
  return Boolean(getWorkspaceAccessTokenSync());
}

export async function connectWorkspaceWithGoogle(): Promise<{
  user: User;
  accessToken: string;
}> {
  try {
    isWorkspaceSigningIn = true;
    const result = auth.currentUser
      ? await reauthenticateWithPopup(auth.currentUser, workspaceProvider)
      : await signInWithPopup(auth, workspaceProvider);

    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new WorkspaceAuthError(
        'Could not obtain a Google Workspace access token from Google Sign-In.'
      );
    }

    cachedWorkspaceAccessToken = credential.accessToken;
    cachedWorkspaceUid = result.user.uid;
    return { user: result.user, accessToken: cachedWorkspaceAccessToken };
  } catch (err: unknown) {
    const firebaseCode =
      typeof err === 'object' && err && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    if (firebaseCode === 'auth/popup-blocked') {
      throw new WorkspaceAuthError(
        'Google Sign-In popup was blocked by your browser. Allow popups and try again.',
        'auth/popup-blocked'
      );
    }
    if (
      firebaseCode === 'auth/popup-closed-by-user' ||
      firebaseCode === 'auth/cancelled-popup-request'
    ) {
      throw new WorkspaceAuthError('Google Workspace sign-in was cancelled.', 'auth/cancelled');
    }
    throw err;
  } finally {
    isWorkspaceSigningIn = false;
  }
}

async function workspaceFetch<T>(url: string, init: RequestInit = {}): Promise<T> {
  const token = getWorkspaceAccessTokenSync();
  if (!token) {
    throw new WorkspaceAuthError('Please sign in with Google to access Workspace.');
  }

  const headers = new Headers(init.headers ?? {});
  headers.set('Authorization', `Bearer ${token}`);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, {
    ...init,
    headers,
  });

  if (res.status === 401) {
    cachedWorkspaceAccessToken = null;
    throw new WorkspaceAuthError(
      'Your Google Workspace session expired. Please sign in with Google again.',
      'workspace/token-expired'
    );
  }

  if (res.status === 204) {
    return undefined as T;
  }

  const text = await res.text();
  let payload: unknown = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = { message: text };
    }
  }

  if (!res.ok) {
    const errMessage =
      typeof payload === 'object' &&
      payload &&
      'error' in payload &&
      typeof (payload as { error?: { message?: unknown } }).error?.message === 'string'
        ? (payload as { error: { message: string } }).error.message
        : `Workspace request failed (${res.status})`;
    throw new WorkspaceApiError(errMessage, res.status);
  }

  return payload as T;
}

// ---------------------------------------------------------------------------
// Google Tasks API (tasks.googleapis.com)
// ---------------------------------------------------------------------------

export interface WorkspaceTaskList {
  id: string;
  title: string;
  updated?: string;
}

export interface WorkspaceTaskItem {
  id: string;
  title: string;
  notes?: string;
  status: 'needsAction' | 'completed';
  due?: string;
  updated?: string;
}

export async function listTaskLists(): Promise<WorkspaceTaskList[]> {
  const data = await workspaceFetch<{ items?: WorkspaceTaskList[] }>(
    'https://tasks.googleapis.com/tasks/v1/users/@me/lists?maxResults=20'
  );
  return Array.isArray(data.items) ? data.items : [];
}

export async function listTasks(taskListId: string): Promise<WorkspaceTaskItem[]> {
  const safeListId = encodeURIComponent(taskListId.trim());
  const data = await workspaceFetch<{ items?: WorkspaceTaskItem[] }>(
    `https://tasks.googleapis.com/tasks/v1/lists/${safeListId}/tasks?showCompleted=true&showHidden=false&maxResults=30`
  );
  return Array.isArray(data.items) ? data.items : [];
}

export async function createTask(
  taskListId: string,
  input: { title: string; notes?: string; dueDate?: string }
): Promise<WorkspaceTaskItem> {
  const safeListId = encodeURIComponent(taskListId.trim());
  const body: Record<string, string> = {
    title: input.title.trim(),
  };
  if (input.notes?.trim()) {
    body.notes = input.notes.trim();
  }
  if (input.dueDate?.trim()) {
    body.due = `${input.dueDate.trim()}T00:00:00.000Z`;
  }
  return workspaceFetch<WorkspaceTaskItem>(
    `https://tasks.googleapis.com/tasks/v1/lists/${safeListId}/tasks`,
    {
      method: 'POST',
      body: JSON.stringify(body),
    }
  );
}

export async function toggleTaskCompleted(
  taskListId: string,
  taskId: string,
  completed: boolean
): Promise<WorkspaceTaskItem> {
  const safeListId = encodeURIComponent(taskListId.trim());
  const safeTaskId = encodeURIComponent(taskId.trim());
  return workspaceFetch<WorkspaceTaskItem>(
    `https://tasks.googleapis.com/tasks/v1/lists/${safeListId}/tasks/${safeTaskId}`,
    {
      method: 'PATCH',
      body: JSON.stringify({
        status: completed ? 'completed' : 'needsAction',
        completed: completed ? new Date().toISOString() : null,
      }),
    }
  );
}

export async function deleteTask(taskListId: string, taskId: string): Promise<void> {
  const safeListId = encodeURIComponent(taskListId.trim());
  const safeTaskId = encodeURIComponent(taskId.trim());
  await workspaceFetch<void>(
    `https://tasks.googleapis.com/tasks/v1/lists/${safeListId}/tasks/${safeTaskId}`,
    {
      method: 'DELETE',
    }
  );
}

// ---------------------------------------------------------------------------
// Google Drive API (www.googleapis.com/drive/v3)
// ---------------------------------------------------------------------------

export interface WorkspaceDriveFile {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  webViewLink?: string;
  size?: string;
}

export async function listDriveFiles(options?: {
  searchQuery?: string;
  mimeType?: string;
  pageSize?: number;
}): Promise<WorkspaceDriveFile[]> {
  const clauses = ['trashed = false'];
  if (options?.mimeType) {
    const safeMime = options.mimeType.replace(/'/g, "\\'");
    clauses.push(`mimeType = '${safeMime}'`);
  }
  if (options?.searchQuery?.trim()) {
    const escaped = options.searchQuery.trim().replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    clauses.push(`name contains '${escaped}'`);
  }
  const params = new URLSearchParams({
    q: clauses.join(' and '),
    pageSize: String(options?.pageSize ?? 20),
    orderBy: 'modifiedTime desc',
    fields: 'files(id,name,mimeType,modifiedTime,webViewLink,size)',
  });
  const data = await workspaceFetch<{ files?: WorkspaceDriveFile[] }>(
    `https://www.googleapis.com/drive/v3/files?${params.toString()}`
  );
  return Array.isArray(data.files) ? data.files : [];
}

export async function createDriveTextFile(
  name: string,
  content: string,
  mimeType = 'text/plain'
): Promise<WorkspaceDriveFile> {
  const token = getWorkspaceAccessTokenSync();
  if (!token) {
    throw new WorkspaceAuthError('Please sign in with Google to access Google Drive.');
  }

  const boundary = `bc_ws_${Date.now().toString(36)}`;
  const metadata = JSON.stringify({
    name: name.trim() || 'Bitacorner Note.txt',
    mimeType,
  });
  const body =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${metadata}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: ${mimeType}; charset=UTF-8\r\n\r\n` +
    `${content}\r\n` +
    `--${boundary}--`;

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,modifiedTime,webViewLink,size',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body,
    }
  );
  if (res.status === 401) {
    cachedWorkspaceAccessToken = null;
    throw new WorkspaceAuthError(
      'Your Google Workspace session expired. Please sign in again.',
      'workspace/token-expired'
    );
  }
  const data = (await res.json()) as WorkspaceDriveFile & { error?: { message?: string } };
  if (!res.ok) {
    throw new Error(data.error?.message || `Failed to create Drive file (${res.status})`);
  }
  return data;
}

export async function deleteDriveFile(fileId: string): Promise<void> {
  const safeFileId = encodeURIComponent(fileId.trim());
  await workspaceFetch<void>(`https://www.googleapis.com/drive/v3/files/${safeFileId}`, {
    method: 'DELETE',
  });
}

// ---------------------------------------------------------------------------
// Google Slides API (slides.googleapis.com/v1)
// ---------------------------------------------------------------------------

export interface WorkspacePresentationSummary {
  presentationId: string;
  title: string;
  slidesCount: number;
  revisionId?: string;
}

export async function listPresentations(): Promise<WorkspaceDriveFile[]> {
  return listDriveFiles({
    mimeType: 'application/vnd.google-apps.presentation',
    pageSize: 15,
  });
}

export async function getPresentation(
  presentationId: string
): Promise<WorkspacePresentationSummary> {
  const safeId = encodeURIComponent(presentationId.trim());
  const data = await workspaceFetch<{
    presentationId: string;
    title?: string;
    slides?: unknown[];
    revisionId?: string;
  }>(`https://slides.googleapis.com/v1/presentations/${safeId}`);
  return {
    presentationId: data.presentationId,
    title: data.title || 'Untitled presentation',
    slidesCount: Array.isArray(data.slides) ? data.slides.length : 0,
    revisionId: data.revisionId,
  };
}

export async function createPresentation(title: string): Promise<WorkspacePresentationSummary> {
  const data = await workspaceFetch<{
    presentationId: string;
    title?: string;
    slides?: unknown[];
  }>('https://slides.googleapis.com/v1/presentations', {
    method: 'POST',
    body: JSON.stringify({ title: title.trim() }),
  });
  return {
    presentationId: data.presentationId,
    title: data.title || title.trim(),
    slidesCount: Array.isArray(data.slides) ? data.slides.length : 1,
  };
}

export async function appendTextSlide(
  presentationId: string,
  heading: string,
  bodyText: string
): Promise<void> {
  const safeId = encodeURIComponent(presentationId.trim());
  const suffix = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const slideId = `bc_slide_${suffix}`;
  const titleId = `bc_title_${suffix}`;
  const bodyId = `bc_body_${suffix}`;

  const requests = [
    {
      createSlide: {
        objectId: slideId,
        slideLayoutReference: { predefinedLayout: 'BLANK' },
      },
    },
    {
      createShape: {
        objectId: titleId,
        shapeType: 'TEXT_BOX',
        elementProperties: {
          pageObjectId: slideId,
          size: {
            width: { magnitude: 600, unit: 'PT' },
            height: { magnitude: 56, unit: 'PT' },
          },
          transform: {
            scaleX: 1,
            scaleY: 1,
            translateX: 60,
            translateY: 42,
            unit: 'PT',
          },
        },
      },
    },
    {
      insertText: {
        objectId: titleId,
        insertionIndex: 0,
        text: heading.trim() || 'New Slide',
      },
    },
    {
      createShape: {
        objectId: bodyId,
        shapeType: 'TEXT_BOX',
        elementProperties: {
          pageObjectId: slideId,
          size: {
            width: { magnitude: 600, unit: 'PT' },
            height: { magnitude: 240, unit: 'PT' },
          },
          transform: {
            scaleX: 1,
            scaleY: 1,
            translateX: 60,
            translateY: 112,
            unit: 'PT',
          },
        },
      },
    },
    {
      insertText: {
        objectId: bodyId,
        insertionIndex: 0,
        text: bodyText.trim() || 'Added from Bitacorner Workspace.',
      },
    },
  ];

  await workspaceFetch(
    `https://slides.googleapis.com/v1/presentations/${safeId}:batchUpdate`,
    {
      method: 'POST',
      body: JSON.stringify({ requests }),
    }
  );
}

// ---------------------------------------------------------------------------
// Google Docs API (docs.googleapis.com/v1)
// ---------------------------------------------------------------------------

export interface WorkspaceDocSummary {
  documentId: string;
  title: string;
  previewText: string;
}

function extractDocPreview(body?: { content?: Array<{ paragraph?: { elements?: Array<{ textRun?: { content?: string } }> } }> }): string {
  const chunks: string[] = [];
  for (const item of body?.content ?? []) {
    for (const el of item.paragraph?.elements ?? []) {
      if (el.textRun?.content) chunks.push(el.textRun.content);
    }
  }
  return chunks.join('').trim().slice(0, 600);
}

export async function listDocs(): Promise<WorkspaceDriveFile[]> {
  return listDriveFiles({
    mimeType: 'application/vnd.google-apps.document',
    pageSize: 15,
  });
}

export async function getDocDetails(documentId: string): Promise<WorkspaceDocSummary> {
  const safeId = encodeURIComponent(documentId.trim());
  const data = await workspaceFetch<{
    documentId: string;
    title?: string;
    body?: { content?: Array<{ paragraph?: { elements?: Array<{ textRun?: { content?: string } }> } }> };
  }>(`https://docs.googleapis.com/v1/documents/${safeId}`);
  return {
    documentId: data.documentId,
    title: data.title || 'Untitled Document',
    previewText: extractDocPreview(data.body),
  };
}

export async function createDoc(title: string): Promise<WorkspaceDocSummary> {
  const data = await workspaceFetch<{
    documentId: string;
    title?: string;
  }>('https://docs.googleapis.com/v1/documents', {
    method: 'POST',
    body: JSON.stringify({ title: title.trim() || 'Untitled Document' }),
  });
  return {
    documentId: data.documentId,
    title: data.title || title.trim(),
    previewText: '',
  };
}

export async function appendTextToDoc(documentId: string, text: string): Promise<void> {
  const safeId = encodeURIComponent(documentId.trim());
  const cleanText = text.trim();
  if (!cleanText) return;
  await workspaceFetch(
    `https://docs.googleapis.com/v1/documents/${safeId}:batchUpdate`,
    {
      method: 'POST',
      body: JSON.stringify({
        requests: [
          {
            insertText: {
              endOfSegmentLocation: { segmentId: '' },
              text: `\n${cleanText}\n`,
            },
          },
        ],
      }),
    }
  );
}

// ---------------------------------------------------------------------------
// Google Forms API (forms.googleapis.com/v1)
// ---------------------------------------------------------------------------

export interface WorkspaceFormDetails {
  formId: string;
  title: string;
  description?: string;
  responderUri?: string;
  itemsCount: number;
}

export interface WorkspaceFormResponseItem {
  responseId: string;
  lastSubmittedTime?: string;
  respondentEmail?: string;
  answersCount: number;
}

export async function listForms(): Promise<WorkspaceDriveFile[]> {
  return listDriveFiles({
    mimeType: 'application/vnd.google-apps.form',
    pageSize: 15,
  });
}

export async function getFormDetails(formId: string): Promise<WorkspaceFormDetails> {
  const safeFormId = encodeURIComponent(formId.trim());
  const data = await workspaceFetch<{
    formId: string;
    info?: { title?: string; description?: string; documentTitle?: string };
    responderUri?: string;
    items?: unknown[];
  }>(`https://forms.googleapis.com/v1/forms/${safeFormId}`);

  return {
    formId: data.formId,
    title: data.info?.title || data.info?.documentTitle || 'Untitled Form',
    description: data.info?.description,
    responderUri: data.responderUri,
    itemsCount: Array.isArray(data.items) ? data.items.length : 0,
  };
}

export async function listFormResponses(formId: string): Promise<WorkspaceFormResponseItem[]> {
  const safeFormId = encodeURIComponent(formId.trim());
  const data = await workspaceFetch<{
    responses?: Array<{
      responseId?: string;
      lastSubmittedTime?: string;
      respondentEmail?: string;
      answers?: Record<string, unknown>;
    }>;
  }>(`https://forms.googleapis.com/v1/forms/${safeFormId}/responses?pageSize=20`);

  const list = Array.isArray(data.responses) ? data.responses : [];
  return list.map((r) => ({
    responseId: r.responseId || '',
    lastSubmittedTime: r.lastSubmittedTime,
    respondentEmail: r.respondentEmail,
    answersCount: r.answers ? Object.keys(r.answers).length : 0,
  }));
}

export async function createForm(title: string): Promise<WorkspaceFormDetails> {
  const cleanTitle = title.trim() || 'Bitacorner Form';
  const data = await workspaceFetch<{
    formId: string;
    info?: { title?: string; documentTitle?: string };
    responderUri?: string;
    items?: unknown[];
  }>('https://forms.googleapis.com/v1/forms', {
    method: 'POST',
    body: JSON.stringify({
      info: {
        title: cleanTitle,
        documentTitle: cleanTitle,
      },
    }),
  });

  return {
    formId: data.formId,
    title: data.info?.title || cleanTitle,
    responderUri: data.responderUri,
    itemsCount: Array.isArray(data.items) ? data.items.length : 0,
  };
}

export async function addFormTextQuestion(
  formId: string,
  questionTitle: string,
  required = false
): Promise<void> {
  const safeFormId = encodeURIComponent(formId.trim());
  await workspaceFetch(
    `https://forms.googleapis.com/v1/forms/${safeFormId}:batchUpdate`,
    {
      method: 'POST',
      body: JSON.stringify({
        requests: [
          {
            createItem: {
              item: {
                title: questionTitle.trim(),
                questionItem: {
                  question: {
                    required,
                    textQuestion: { paragraph: false },
                  },
                },
              },
              location: { index: 0 },
            },
          },
        ],
      }),
    }
  );
}

// ---------------------------------------------------------------------------
// Google Calendar API (www.googleapis.com/calendar/v3)
// ---------------------------------------------------------------------------

export interface WorkspaceCalendarEvent {
  id: string;
  summary: string;
  description?: string;
  location?: string;
  htmlLink?: string;
  start?: string;
  end?: string;
}

export async function listCalendarEvents(): Promise<WorkspaceCalendarEvent[]> {
  const params = new URLSearchParams({
    singleEvents: 'true',
    orderBy: 'startTime',
    timeMin: new Date().toISOString(),
    maxResults: '15',
  });
  const data = await workspaceFetch<{
    items?: Array<{
      id: string;
      summary?: string;
      description?: string;
      location?: string;
      htmlLink?: string;
      start?: { dateTime?: string; date?: string };
      end?: { dateTime?: string; date?: string };
    }>;
  }>(`https://www.googleapis.com/calendar/v3/calendars/primary/events?${params.toString()}`);

  return (data.items ?? []).map((ev) => ({
    id: ev.id,
    summary: ev.summary || '(Untitled event)',
    description: ev.description,
    location: ev.location,
    htmlLink: ev.htmlLink,
    start: ev.start?.dateTime || ev.start?.date,
    end: ev.end?.dateTime || ev.end?.date,
  }));
}

export async function createCalendarEvent(input: {
  summary: string;
  location?: string;
  description?: string;
  startLocal: string;
  endLocal: string;
}): Promise<WorkspaceCalendarEvent> {
  const startDate = new Date(input.startLocal);
  const endDate = new Date(input.endLocal);
  const res = await workspaceFetch<{
    id: string;
    summary?: string;
    htmlLink?: string;
    start?: { dateTime?: string };
    end?: { dateTime?: string };
  }>('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
    method: 'POST',
    body: JSON.stringify({
      summary: input.summary.trim(),
      location: input.location?.trim() || undefined,
      description: input.description?.trim() || undefined,
      start: { dateTime: startDate.toISOString() },
      end: { dateTime: endDate.toISOString() },
    }),
  });
  return {
    id: res.id,
    summary: res.summary || input.summary.trim(),
    htmlLink: res.htmlLink,
    start: res.start?.dateTime,
    end: res.end?.dateTime,
  };
}

export async function deleteCalendarEvent(eventId: string): Promise<void> {
  const safeId = encodeURIComponent(eventId.trim());
  await workspaceFetch<void>(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events/${safeId}`,
    { method: 'DELETE' }
  );
}

// ---------------------------------------------------------------------------
// Google Contacts / People API (people.googleapis.com/v1)
// ---------------------------------------------------------------------------

export interface WorkspaceContact {
  resourceName: string;
  displayName: string;
  email?: string;
  phone?: string;
}

export async function listContacts(): Promise<WorkspaceContact[]> {
  const data = await workspaceFetch<{
    connections?: Array<{
      resourceName: string;
      names?: Array<{ displayName?: string }>;
      emailAddresses?: Array<{ value?: string }>;
      phoneNumbers?: Array<{ value?: string }>;
    }>;
  }>(
    'https://people.googleapis.com/v1/people/me/connections?personFields=names,emailAddresses,phoneNumbers&pageSize=25'
  );
  return (data.connections ?? []).map((c) => ({
    resourceName: c.resourceName,
    displayName: c.names?.[0]?.displayName || c.emailAddresses?.[0]?.value || 'Unnamed contact',
    email: c.emailAddresses?.[0]?.value,
    phone: c.phoneNumbers?.[0]?.value,
  }));
}

export async function createContact(input: {
  givenName: string;
  familyName?: string;
  email?: string;
  phone?: string;
}): Promise<WorkspaceContact> {
  const body: Record<string, unknown> = {
    names: [
      {
        givenName: input.givenName.trim(),
        familyName: input.familyName?.trim() || '',
      },
    ],
  };
  if (input.email?.trim()) {
    body.emailAddresses = [{ value: input.email.trim() }];
  }
  if (input.phone?.trim()) {
    body.phoneNumbers = [{ value: input.phone.trim() }];
  }
  const res = await workspaceFetch<{
    resourceName: string;
    names?: Array<{ displayName?: string }>;
    emailAddresses?: Array<{ value?: string }>;
    phoneNumbers?: Array<{ value?: string }>;
  }>('https://people.googleapis.com/v1/people:createContact', {
    method: 'POST',
    body: JSON.stringify(body),
  });
  return {
    resourceName: res.resourceName,
    displayName:
      res.names?.[0]?.displayName ||
      `${input.givenName.trim()} ${input.familyName?.trim() || ''}`.trim(),
    email: res.emailAddresses?.[0]?.value,
    phone: res.phoneNumbers?.[0]?.value,
  };
}

// ---------------------------------------------------------------------------
// Google Meet API (meet.googleapis.com/v2)
// ---------------------------------------------------------------------------

export interface WorkspaceMeetSpace {
  name: string;
  meetingUri: string;
  meetingCode?: string;
}

export async function createMeetSpace(): Promise<WorkspaceMeetSpace> {
  const res = await workspaceFetch<{
    name: string;
    meetingUri?: string;
    meetingCode?: string;
  }>('https://meet.googleapis.com/v2/spaces', {
    method: 'POST',
    body: JSON.stringify({}),
  });
  return {
    name: res.name,
    meetingUri: res.meetingUri || '',
    meetingCode: res.meetingCode,
  };
}

// ---------------------------------------------------------------------------
// Google Classroom API (classroom.googleapis.com/v1)
// ---------------------------------------------------------------------------

export interface WorkspaceCourse {
  id: string;
  name: string;
  section?: string;
  courseState?: string;
  alternateLink?: string;
}

export interface WorkspaceCourseAnnouncement {
  id: string;
  text: string;
  updateTime?: string;
}

export async function listCourses(): Promise<WorkspaceCourse[]> {
  const data = await workspaceFetch<{ courses?: WorkspaceCourse[] }>(
    'https://classroom.googleapis.com/v1/courses?pageSize=15'
  );
  return Array.isArray(data.courses) ? data.courses : [];
}

export async function listCourseAnnouncements(
  courseId: string
): Promise<WorkspaceCourseAnnouncement[]> {
  const safeCourseId = encodeURIComponent(courseId.trim());
  const data = await workspaceFetch<{ announcements?: WorkspaceCourseAnnouncement[] }>(
    `https://classroom.googleapis.com/v1/courses/${safeCourseId}/announcements?pageSize=10`
  );
  return Array.isArray(data.announcements) ? data.announcements : [];
}

export async function createCourseAnnouncement(
  courseId: string,
  text: string
): Promise<WorkspaceCourseAnnouncement> {
  const safeCourseId = encodeURIComponent(courseId.trim());
  return workspaceFetch<WorkspaceCourseAnnouncement>(
    `https://classroom.googleapis.com/v1/courses/${safeCourseId}/announcements`,
    {
      method: 'POST',
      body: JSON.stringify({ text: text.trim(), state: 'PUBLISHED' }),
    }
  );
}

// ---------------------------------------------------------------------------
// Gmail API (gmail.googleapis.com/gmail/v1)
// ---------------------------------------------------------------------------

export interface WorkspaceEmailSummary {
  id: string;
  subject: string;
  from: string;
  date: string;
  snippet: string;
}

function encodeUtf8Base64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (const b of bytes) {
    binary += String.fromCharCode(b);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export async function listGmailMessages(maxResults = 10): Promise<WorkspaceEmailSummary[]> {
  const listData = await workspaceFetch<{ messages?: Array<{ id: string }> }>(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=${maxResults}`
  );
  const items = Array.isArray(listData.messages) ? listData.messages.slice(0, maxResults) : [];
  const details = await Promise.all(
    items.map(async (m) => {
      const safeMsgId = encodeURIComponent(m.id.trim());
      const msg = await workspaceFetch<{
        id: string;
        snippet?: string;
        payload?: { headers?: Array<{ name?: string; value?: string }> };
      }>(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${safeMsgId}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`
      );
      const headerMap = new Map<string, string>();
      for (const h of msg.payload?.headers ?? []) {
        if (h.name && h.value) headerMap.set(h.name.toLowerCase(), h.value);
      }
      return {
        id: msg.id,
        subject: headerMap.get('subject') || '(No subject)',
        from: headerMap.get('from') || '',
        date: headerMap.get('date') || '',
        snippet: msg.snippet || '',
      };
    })
  );
  return details;
}

export async function sendGmailMessage(input: {
  to: string;
  subject: string;
  body: string;
}): Promise<{ id: string }> {
  const cleanTo = input.to.trim().replace(/[\r\n]+/g, '');
  const cleanSubject = input.subject.trim().replace(/[\r\n]+/g, ' ');
  const rawMessage = [
    `To: ${cleanTo}`,
    `Subject: ${cleanSubject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    '',
    input.body,
  ].join('\r\n');

  return workspaceFetch<{ id: string }>(
    'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
    {
      method: 'POST',
      body: JSON.stringify({
        raw: encodeUtf8Base64Url(rawMessage),
      }),
    }
  );
}

// ---------------------------------------------------------------------------
// Google Chat API (chat.googleapis.com/v1)
// ---------------------------------------------------------------------------

export interface WorkspaceChatSpace {
  name: string;
  displayName?: string;
  spaceType?: string;
}

export async function listChatSpaces(): Promise<WorkspaceChatSpace[]> {
  const data = await workspaceFetch<{ spaces?: WorkspaceChatSpace[] }>(
    'https://chat.googleapis.com/v1/spaces?pageSize=15'
  );
  return Array.isArray(data.spaces) ? data.spaces : [];
}

export async function sendChatSpaceMessage(spaceName: string, text: string): Promise<void> {
  const cleanSpace = spaceName.trim().replace(/^\/+/, '');
  const segments = cleanSpace.split('/').map((s) => encodeURIComponent(s));
  await workspaceFetch(`https://chat.googleapis.com/v1/${segments.join('/')}/messages`, {
    method: 'POST',
    body: JSON.stringify({ text: text.trim() }),
  });
}

// ---------------------------------------------------------------------------
// Google Sheets API (sheets.googleapis.com/v4)
// ---------------------------------------------------------------------------

export interface WorkspaceSpreadsheetDetails {
  spreadsheetId: string;
  title: string;
  spreadsheetUrl?: string;
  sheetTitles: string[];
  previewRows: string[][];
}

export async function listSpreadsheets(): Promise<WorkspaceDriveFile[]> {
  return listDriveFiles({
    mimeType: 'application/vnd.google-apps.spreadsheet',
    pageSize: 15,
  });
}

export async function getSpreadsheetDetails(
  spreadsheetId: string,
  preferredSheetTitle?: string
): Promise<WorkspaceSpreadsheetDetails> {
  const safeId = encodeURIComponent(spreadsheetId.trim());
  const meta = await workspaceFetch<{
    spreadsheetId: string;
    spreadsheetUrl?: string;
    properties?: { title?: string };
    sheets?: Array<{ properties?: { title?: string } }>;
  }>(`https://sheets.googleapis.com/v4/spreadsheets/${safeId}?fields=spreadsheetId,spreadsheetUrl,properties.title,sheets.properties.title`);

  const sheetTitles = (meta.sheets ?? [])
    .map((s) => s.properties?.title || '')
    .filter(Boolean);
  const activeTitle =
    preferredSheetTitle && sheetTitles.includes(preferredSheetTitle)
      ? preferredSheetTitle
      : sheetTitles[0] || '';

  let previewRows: string[][] = [];
  if (activeTitle) {
    const safeRange = encodeURIComponent(`'${activeTitle.replace(/'/g, "''")}'!A1:F15`);
    const valuesRes = await workspaceFetch<{ values?: string[][] }>(
      `https://sheets.googleapis.com/v4/spreadsheets/${safeId}/values/${safeRange}`
    ).catch(() => ({ values: [] }));
    previewRows = Array.isArray(valuesRes.values) ? valuesRes.values : [];
  }

  return {
    spreadsheetId: meta.spreadsheetId,
    title: meta.properties?.title || 'Untitled Spreadsheet',
    spreadsheetUrl: meta.spreadsheetUrl,
    sheetTitles,
    previewRows,
  };
}

export async function createSpreadsheet(title: string): Promise<WorkspaceSpreadsheetDetails> {
  const cleanTitle = title.trim() || 'Bitacorner Sheet';
  const meta = await workspaceFetch<{
    spreadsheetId: string;
    spreadsheetUrl?: string;
    properties?: { title?: string };
    sheets?: Array<{ properties?: { title?: string } }>;
  }>('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    body: JSON.stringify({ properties: { title: cleanTitle } }),
  });
  const sheetTitles = (meta.sheets ?? [])
    .map((s) => s.properties?.title || '')
    .filter(Boolean);
  return {
    spreadsheetId: meta.spreadsheetId,
    title: meta.properties?.title || cleanTitle,
    spreadsheetUrl: meta.spreadsheetUrl,
    sheetTitles,
    previewRows: [],
  };
}

export async function appendSpreadsheetRow(
  spreadsheetId: string,
  sheetTitle: string,
  rowValues: string[]
): Promise<void> {
  const safeId = encodeURIComponent(spreadsheetId.trim());
  const safeRange = encodeURIComponent(`'${sheetTitle.replace(/'/g, "''")}'!A1`);
  await workspaceFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${safeId}/values/${safeRange}:append?valueInputOption=USER_ENTERED`,
    {
      method: 'POST',
      body: JSON.stringify({ values: [rowValues] }),
    }
  );
}

export function renderOfficialGoogleSignInMarkup(buttonId: string): string {
  return `
    <button type="button" class="gsi-material-button" id="${buttonId}">
      <div class="gsi-material-button-state"></div>
      <div class="gsi-material-button-content-wrapper">
        <div class="gsi-material-button-icon">
          <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" style="display: block;">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
            <path fill="none" d="M0 0h48v48H0z"></path>
          </svg>
        </div>
        <span class="gsi-material-button-contents">Sign in with Google</span>
        <span style="display: none;">Sign in with Google</span>
      </div>
    </button>
  `;
}

