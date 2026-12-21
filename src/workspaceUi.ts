import {
  addFormTextQuestion,
  appendSpreadsheetRow,
  appendTextSlide,
  appendTextToDoc,
  clearWorkspaceAccessToken,
  connectWorkspaceWithGoogle,
  createCalendarEvent,
  createContact,
  createCourseAnnouncement,
  createDoc,
  createDriveTextFile,
  createForm,
  createMeetSpace,
  createPresentation,
  createSpreadsheet,
  createTask,
  deleteCalendarEvent,
  deleteDriveFile,
  deleteTask,
  getDocDetails,
  getFormDetails,
  getPresentation,
  getSpreadsheetDetails,
  isWorkspaceConnected,
  listCalendarEvents,
  listChatSpaces,
  listContacts,
  listCourseAnnouncements,
  listCourses,
  listDocs,
  listDriveFiles,
  listFormResponses,
  listForms,
  listGmailMessages,
  listPresentations,
  listSpreadsheets,
  listTaskLists,
  listTasks,
  renderOfficialGoogleSignInMarkup,
  sendChatSpaceMessage,
  sendGmailMessage,
  toggleTaskCompleted,
  WorkspaceApiError,
  WorkspaceAuthError,
  type WorkspaceCalendarEvent,
  type WorkspaceChatSpace,
  type WorkspaceContact,
  type WorkspaceCourse,
  type WorkspaceCourseAnnouncement,
  type WorkspaceDocSummary,
  type WorkspaceDriveFile,
  type WorkspaceEmailSummary,
  type WorkspaceFormDetails,
  type WorkspaceFormResponseItem,
  type WorkspaceMeetSpace,
  type WorkspacePresentationSummary,
  type WorkspaceSpreadsheetDetails,
  type WorkspaceTaskItem,
  type WorkspaceTaskList,
} from './workspace';

export type WorkspaceServiceTab =
  | 'Tasks'
  | 'Calendar'
  | 'Drive'
  | 'Docs'
  | 'Sheets'
  | 'Slides'
  | 'Forms'
  | 'Meet'
  | 'Contacts'
  | 'Gmail'
  | 'Classroom'
  | 'Chat';

export interface WorkspaceConfirmParams {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => Promise<void>;
}

export interface WorkspaceUiContext {
  container: HTMLElement;
  escapeHtml: (input: string) => string;
  toast: (message: string) => void;
  confirmAction: (params: WorkspaceConfirmParams) => void;
  onBack: () => void;
  titleLabel: string;
  onOpenInstantMeeting?: () => void;
  isAdmin?: boolean;
}

const SERVICE_TABS: readonly WorkspaceServiceTab[] = [
  'Tasks',
  'Calendar',
  'Drive',
  'Docs',
  'Sheets',
  'Slides',
  'Forms',
  'Meet',
  'Contacts',
  'Gmail',
  'Classroom',
  'Chat',
];

let activeServiceTab: WorkspaceServiceTab = 'Tasks';
let workspaceErrorBanner = '';
let selectedTaskListId = '';
let selectedDocId = '';
let selectedSpreadsheetId = '';
let selectedSheetTabName = '';
let selectedSlideId = '';
let selectedFormId = '';
let selectedCourseId = '';
let selectedChatSpaceName = '';
let lastCreatedMeet: WorkspaceMeetSpace | null = null;

export function setActiveWorkspaceTab(tab: WorkspaceServiceTab): void {
  activeServiceTab = tab;
  workspaceErrorBanner = '';
}

function defaultDateTimeRange(): { start: string; end: string } {
  const now = new Date();
  now.setMinutes(0, 0, 0);
  now.setHours(now.getHours() + 1);
  const later = new Date(now.getTime() + 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  const fmt = (d: Date) =>
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return { start: fmt(now), end: fmt(later) };
}

export async function renderWorkspaceHub(ctx: WorkspaceUiContext): Promise<void> {
  const esc = ctx.escapeHtml;
  const connected = isWorkspaceConnected();
  const visibleTabs = ctx.isAdmin
    ? SERVICE_TABS
    : SERVICE_TABS.filter((tab) => tab !== 'Drive');

  if (!ctx.isAdmin && activeServiceTab === 'Drive') {
    activeServiceTab = 'Tasks';
  }

  const headerHtml = `
    <div class="subpage-header">
      <button class="icon-btn" id="ws-back-btn" aria-label="Back">←</button>
      <div class="subpage-header-title">
        <b>${esc(ctx.titleLabel)}</b>
        <small>${visibleTabs.join(' · ')}</small>
      </div>
      ${connected ? `<button class="btn btn-compact" id="ws-lock-btn">Lock Token</button>` : ''}
    </div>
  `;

  if (!connected) {
    ctx.container.innerHTML = `
      ${headerHtml}
      <div style="padding:18px 0">
        ${
          workspaceErrorBanner
            ? `<div style="margin-bottom:12px;background:#fff4f3;border:1px solid #f4c7c3;color:#992822;border-radius:12px;padding:11px 13px;font-size:12px;font-weight:650">${esc(workspaceErrorBanner)}</div>`
            : ''
        }
        <div class="member">
          <div class="notice">
            Connect your Google Account to work directly with your Tasks, Calendar, Docs, Slides, Forms, Meet rooms, Contacts, Gmail, Classroom courses, and Chat spaces. Your Workspace token stays strictly in memory for this session only.
          </div>
          <div style="margin-top:14px;display:flex;flex-wrap:wrap;gap:10px;align-items:center">
            ${renderOfficialGoogleSignInMarkup('ws-google-signin-btn')}
            ${
              ctx.onOpenInstantMeeting
                ? `<button type="button" class="btn" id="ws-instant-meet-btn" style="min-height:44px">Create Meeting Link (No Sign-In)</button>`
                : ''
            }
          </div>
          <p class="subnote" style="margin-top:12px">
            Note: Google Keep is restricted to enterprise Workspace domains with admin delegation, so quick notes here save to Google Docs. Google Chat requires a Workspace business account & configured Chat app.
          </p>
        </div>
      </div>
    `;
    document.getElementById('ws-back-btn')?.addEventListener('click', ctx.onBack);
    document.getElementById('ws-instant-meet-btn')?.addEventListener('click', () => {
      ctx.onOpenInstantMeeting?.();
    });
    document.getElementById('ws-google-signin-btn')?.addEventListener('click', async () => {
      workspaceErrorBanner = '';
      try {
        await connectWorkspaceWithGoogle();
        ctx.toast('Google Workspace connected');
        await renderWorkspaceHub(ctx);
      } catch (err) {
        workspaceErrorBanner =
          err instanceof Error ? err.message : 'Unable to connect Google Workspace.';
        await renderWorkspaceHub(ctx);
      }
    });
    return;
  }

  const tabsHtml = `
    <div class="ws-tabs-bar" role="tablist" aria-label="Workspace services">
      ${visibleTabs.map(
        (tab) =>
          `<button type="button" class="ws-service-btn ${tab === activeServiceTab ? 'active' : ''}" data-ws-tab="${tab}">${tab}</button>`
      ).join('')}
    </div>
  `;

  ctx.container.innerHTML = `
    ${headerHtml}
    ${tabsHtml}
    ${
      workspaceErrorBanner
        ? `<div style="margin:10px 0 0;background:#fff4f3;border:1px solid #f4c7c3;color:#992822;border-radius:12px;padding:11px 13px;font-size:12px;font-weight:650">${esc(workspaceErrorBanner)}</div>`
        : ''
    }
    <div id="ws-service-body" style="padding:14px 0">
      <div style="color:#718078;font-size:13px;padding:24px 0;text-align:center">Loading ${esc(activeServiceTab)}...</div>
    </div>
  `;

  document.getElementById('ws-back-btn')?.addEventListener('click', ctx.onBack);
  document.getElementById('ws-lock-btn')?.addEventListener('click', () => {
    clearWorkspaceAccessToken();
    workspaceErrorBanner = '';
    ctx.toast('Workspace session token cleared from memory');
    void renderWorkspaceHub(ctx);
  });

  ctx.container.querySelectorAll<HTMLButtonElement>('[data-ws-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.wsTab as WorkspaceServiceTab;
      if (!next) return;
      activeServiceTab = next;
      workspaceErrorBanner = '';
      void renderWorkspaceHub(ctx);
    });
  });

  const bodyEl = document.getElementById('ws-service-body');
  if (!bodyEl) return;

  try {
    await renderActiveServiceContent(bodyEl, ctx);
  } catch (err: unknown) {
    if (err instanceof WorkspaceAuthError) {
      workspaceErrorBanner = err.message;
      await renderWorkspaceHub(ctx);
      return;
    }
    const msg = err instanceof Error ? err.message : 'Unable to load service data.';
    bodyEl.innerHTML = `
      <div class="member" style="border:1px solid #f4c7c3;background:#fff6f5">
        <div style="font-weight:750;color:#992822;font-size:13px">${esc(msg)}</div>
        <button class="btn" id="ws-retry-service" style="margin-top:10px">Retry</button>
      </div>
    `;
    document
      .getElementById('ws-retry-service')
      ?.addEventListener('click', () => void renderWorkspaceHub(ctx));
  }
}

async function renderActiveServiceContent(
  bodyEl: HTMLElement,
  ctx: WorkspaceUiContext
): Promise<void> {
  const esc = ctx.escapeHtml;

  switch (activeServiceTab) {
    case 'Tasks': {
      const lists: WorkspaceTaskList[] = await listTaskLists();
      if (!lists.length) {
        bodyEl.innerHTML = `<div class="empty"><h2>No Google Task lists found</h2></div>`;
        return;
      }
      if (!selectedTaskListId || !lists.some((l) => l.id === selectedTaskListId)) {
        selectedTaskListId = lists[0].id;
      }
      const tasks: WorkspaceTaskItem[] = await listTasks(selectedTaskListId);

      bodyEl.innerHTML = `
        <div class="ws-card">
          <label style="font-size:12px;font-weight:700;color:#5f6b64;display:block;margin-bottom:6px">Task List</label>
          <select id="ws-tasklist-select" class="ws-input">
            ${lists
              .map(
                (l) =>
                  `<option value="${esc(l.id)}" ${l.id === selectedTaskListId ? 'selected' : ''}>${esc(l.title)}</option>`
              )
              .join('')}
          </select>
          <form id="ws-task-create-form" style="display:grid;gap:8px;margin-top:12px">
            <input id="ws-task-title" class="ws-input" maxlength="140" placeholder="New task title..." required>
            <div style="display:flex;gap:8px">
              <input id="ws-task-due" type="date" class="ws-input" aria-label="Due date">
              <button type="submit" class="btn primary" style="white-space:nowrap">Add Task</button>
            </div>
          </form>
        </div>
        <div style="margin-top:12px">
          ${
            tasks.length
              ? tasks
                  .map(
                    (task) => `
                  <div class="ws-row">
                    <div style="flex:1;min-width:0">
                      <div style="font-weight:700;font-size:13px;${task.status === 'completed' ? 'text-decoration:line-through;color:#829089' : ''}">${esc(task.title)}</div>
                      ${task.due ? `<div style="font-size:11px;color:#718078">Due: ${esc(task.due.slice(0, 10))}</div>` : ''}
                    </div>
                    <button type="button" class="btn" data-toggle-task="${esc(task.id)}" data-completed="${task.status === 'completed' ? '1' : '0'}" style="padding:5px 9px;font-size:11px">
                      ${task.status === 'completed' ? 'Reopen' : 'Done'}
                    </button>
                    <button type="button" class="btn" data-delete-task="${esc(task.id)}" data-task-title="${esc(task.title)}" style="padding:5px 9px;font-size:11px;color:#b42318;border-color:#f0c7c3">Delete</button>
                  </div>`
                  )
                  .join('')
              : `<div class="subnote" style="text-align:center;padding:18px 0">No tasks in this list yet.</div>`
          }
        </div>
      `;

      document.getElementById('ws-tasklist-select')?.addEventListener('change', (e) => {
        selectedTaskListId = (e.target as HTMLSelectElement).value;
        void renderWorkspaceHub(ctx);
      });

      document.getElementById('ws-task-create-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = (document.getElementById('ws-task-title') as HTMLInputElement).value.trim();
        const dueDate = (document.getElementById('ws-task-due') as HTMLInputElement).value;
        if (!title) return;
        ctx.confirmAction({
          title: 'Create Google Task?',
          message: `Add "${title}" to your Google Tasks list?`,
          confirmLabel: 'Create Task',
          onConfirm: async () => {
            await createTask(selectedTaskListId, { title, dueDate });
            ctx.toast('Google Task created');
            await renderWorkspaceHub(ctx);
          },
        });
      });

      bodyEl.querySelectorAll<HTMLButtonElement>('[data-toggle-task]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const taskId = btn.dataset.toggleTask || '';
          const nextCompleted = btn.dataset.completed !== '1';
          ctx.confirmAction({
            title: nextCompleted ? 'Mark Task Complete?' : 'Reopen Task?',
            message: `${nextCompleted ? 'Mark this task as completed' : 'Move this task back to active'} in Google Tasks?`,
            confirmLabel: nextCompleted ? 'Mark Done' : 'Reopen Task',
            onConfirm: async () => {
              await toggleTaskCompleted(selectedTaskListId, taskId, nextCompleted);
              ctx.toast('Task status updated');
              await renderWorkspaceHub(ctx);
            },
          });
        });
      });

      bodyEl.querySelectorAll<HTMLButtonElement>('[data-delete-task]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const taskId = btn.dataset.deleteTask || '';
          const title = btn.dataset.taskTitle || 'this task';
          ctx.confirmAction({
            title: 'Delete Google Task?',
            message: `Permanently delete "${title}" from Google Tasks?`,
            confirmLabel: 'Delete Task',
            onConfirm: async () => {
              await deleteTask(selectedTaskListId, taskId);
              ctx.toast('Task deleted');
              await renderWorkspaceHub(ctx);
            },
          });
        });
      });
      return;
    }

    case 'Calendar': {
      const events: WorkspaceCalendarEvent[] = await listCalendarEvents();
      const range = defaultDateTimeRange();
      bodyEl.innerHTML = `
        <div class="ws-card">
          <div style="font-weight:750;font-size:13px;margin-bottom:8px">New Calendar Event</div>
          <form id="ws-cal-create-form" style="display:grid;gap:8px">
            <input id="ws-cal-summary" class="ws-input" maxlength="120" placeholder="Event title (e.g. Member meetup)..." required>
            <input id="ws-cal-location" class="ws-input" maxlength="120" placeholder="Location or Meet link (optional)">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
              <input id="ws-cal-start" type="datetime-local" class="ws-input" value="${esc(range.start)}" required>
              <input id="ws-cal-end" type="datetime-local" class="ws-input" value="${esc(range.end)}" required>
            </div>
            <button type="submit" class="btn primary">Create Event</button>
          </form>
        </div>
        <div style="margin-top:12px">
          <div style="font-size:12px;font-weight:750;color:#5f6b64;margin-bottom:6px">Upcoming Events</div>
          ${
            events.length
              ? events
                  .map(
                    (ev) => `
                  <div class="ws-row">
                    <div style="flex:1;min-width:0">
                      <div style="font-weight:700;font-size:13px">${esc(ev.summary)}</div>
                      <div style="font-size:11px;color:#718078">${esc(ev.start ? new Date(ev.start).toLocaleString() : '')}${ev.location ? ` · ${esc(ev.location)}` : ''}</div>
                    </div>
                    <button type="button" class="btn" data-delete-event="${esc(ev.id)}" data-event-title="${esc(ev.summary)}" style="padding:5px 9px;font-size:11px;color:#b42318;border-color:#f0c7c3">Delete</button>
                  </div>`
                  )
                  .join('')
              : `<div class="subnote" style="padding:14px 0">No upcoming events on your primary calendar.</div>`
          }
        </div>
      `;

      document.getElementById('ws-cal-create-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const summary = (document.getElementById('ws-cal-summary') as HTMLInputElement).value.trim();
        const location = (document.getElementById('ws-cal-location') as HTMLInputElement).value.trim();
        const startLocal = (document.getElementById('ws-cal-start') as HTMLInputElement).value;
        const endLocal = (document.getElementById('ws-cal-end') as HTMLInputElement).value;
        if (!summary || !startLocal || !endLocal) return;
        ctx.confirmAction({
          title: 'Create Calendar Event?',
          message: `Add "${summary}" to your primary Google Calendar?`,
          confirmLabel: 'Create Event',
          onConfirm: async () => {
            await createCalendarEvent({ summary, location, startLocal, endLocal });
            ctx.toast('Calendar event created');
            await renderWorkspaceHub(ctx);
          },
        });
      });

      bodyEl.querySelectorAll<HTMLButtonElement>('[data-delete-event]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const eventId = btn.dataset.deleteEvent || '';
          const title = btn.dataset.eventTitle || 'this event';
          ctx.confirmAction({
            title: 'Delete Calendar Event?',
            message: `Remove "${title}" from your primary Google Calendar?`,
            confirmLabel: 'Delete Event',
            onConfirm: async () => {
              await deleteCalendarEvent(eventId);
              ctx.toast('Calendar event deleted');
              await renderWorkspaceHub(ctx);
            },
          });
        });
      });
      return;
    }

    case 'Drive': {
      if (!ctx.isAdmin) {
        bodyEl.innerHTML = `<div class="subnote" style="padding:14px 0">Select a service tab above to get started.</div>`;
        return;
      }
      const files: WorkspaceDriveFile[] = await listDriveFiles({ pageSize: 15 });
      bodyEl.innerHTML = `
        <div class="ws-card">
          <div style="font-weight:750;font-size:13px;margin-bottom:8px">Save Quick Note to Google Drive</div>
          <form id="ws-drive-create-form" style="display:grid;gap:8px">
            <input id="ws-drive-name" class="ws-input" maxlength="100" placeholder="File name (e.g. Meeting Notes.txt)..." required>
            <textarea id="ws-drive-content" class="ws-input" style="min-height:70px;padding-top:10px" placeholder="Write note content..." required></textarea>
            <button type="submit" class="btn primary">Save to Google Drive</button>
          </form>
        </div>
        <div style="margin-top:12px">
          <div style="font-size:12px;font-weight:750;color:#5f6b64;margin-bottom:6px">Recent Google Drive Files</div>
          ${
            files.length
              ? files
                  .map(
                    (f) => `
                  <div class="ws-row">
                    <div style="flex:1;min-width:0">
                      <div style="font-weight:700;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(f.name)}</div>
                      <div style="font-size:11px;color:#718078">${esc(f.modifiedTime ? new Date(f.modifiedTime).toLocaleDateString() : '')}</div>
                    </div>
                    ${
                      f.webViewLink
                        ? `<a class="btn" href="${esc(f.webViewLink)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;padding:5px 9px;font-size:11px">Open</a>`
                        : ''
                    }
                    <button type="button" class="btn" data-delete-file="${esc(f.id)}" data-file-name="${esc(f.name)}" style="padding:5px 9px;font-size:11px;color:#b42318;border-color:#f0c7c3">Delete</button>
                  </div>`
                  )
                  .join('')
              : `<div class="subnote" style="padding:14px 0">No Drive files found.</div>`
          }
        </div>
      `;

      document.getElementById('ws-drive-create-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = (document.getElementById('ws-drive-name') as HTMLInputElement).value.trim();
        const content = (document.getElementById('ws-drive-content') as HTMLTextAreaElement).value;
        if (!name || !content) return;
        ctx.confirmAction({
          title: 'Create File in Google Drive?',
          message: `Create and upload "${name}" to your Google Drive?`,
          confirmLabel: 'Create File',
          onConfirm: async () => {
            await createDriveTextFile(name, content);
            ctx.toast('File created in Google Drive');
            await renderWorkspaceHub(ctx);
          },
        });
      });

      bodyEl.querySelectorAll<HTMLButtonElement>('[data-delete-file]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const fileId = btn.dataset.deleteFile || '';
          const name = btn.dataset.fileName || 'this file';
          ctx.confirmAction({
            title: 'Delete Google Drive File?',
            message: `Permanently delete "${name}" from your Google Drive? This cannot be undone.`,
            confirmLabel: 'Delete File',
            onConfirm: async () => {
              await deleteDriveFile(fileId);
              ctx.toast('File deleted from Google Drive');
              await renderWorkspaceHub(ctx);
            },
          });
        });
      });
      return;
    }

    case 'Docs': {
      const docs = await listDocs();
      if (!selectedDocId && docs.length) selectedDocId = docs[0].id;
      let docDetails: WorkspaceDocSummary | null = null;
      if (selectedDocId) {
        docDetails = await getDocDetails(selectedDocId).catch(() => null);
      }
      bodyEl.innerHTML = `
        <div class="ws-card">
          <div style="font-weight:750;font-size:13px;margin-bottom:8px">Create Google Doc</div>
          <form id="ws-doc-create-form" style="display:flex;gap:8px">
            <input id="ws-doc-title" class="ws-input" maxlength="100" placeholder="New document title..." required>
            <button type="submit" class="btn primary" style="white-space:nowrap">Create Doc</button>
          </form>
        </div>
        ${
          docs.length
            ? `<div class="ws-card" style="margin-top:10px">
                <label style="font-size:12px;font-weight:700;color:#5f6b64;display:block;margin-bottom:6px">Open Document</label>
                <select id="ws-doc-select" class="ws-input">
                  ${docs
                    .map(
                      (d) =>
                        `<option value="${esc(d.id)}" ${d.id === selectedDocId ? 'selected' : ''}>${esc(d.name)}</option>`
                    )
                    .join('')}
                </select>
                ${
                  docDetails
                    ? `<div style="margin-top:10px;background:#f8faf9;border-radius:8px;padding:10px;font-size:12px;color:#3f4b45;white-space:pre-wrap;max-height:140px;overflow:auto">${esc(docDetails.previewText || '(Empty document)')}</div>
                       <form id="ws-doc-append-form" style="display:grid;gap:8px;margin-top:10px">
                         <input id="ws-doc-append-text" class="ws-input" maxlength="400" placeholder="Append paragraph to "${esc(docDetails.title)}"..." required>
                         <button type="submit" class="btn">Append Text to Doc</button>
                       </form>`
                    : ''
                }
              </div>`
            : `<div class="subnote" style="margin-top:12px">No Google Docs found yet. Create one above.</div>`
        }
      `;

      document.getElementById('ws-doc-select')?.addEventListener('change', (e) => {
        selectedDocId = (e.target as HTMLSelectElement).value;
        void renderWorkspaceHub(ctx);
      });

      document.getElementById('ws-doc-create-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = (document.getElementById('ws-doc-title') as HTMLInputElement).value.trim();
        if (!title) return;
        ctx.confirmAction({
          title: 'Create Google Doc?',
          message: `Create a new Google Doc titled "${title}"?`,
          confirmLabel: 'Create Doc',
          onConfirm: async () => {
            const created = await createDoc(title);
            selectedDocId = created.documentId;
            ctx.toast('Google Doc created');
            await renderWorkspaceHub(ctx);
          },
        });
      });

      document.getElementById('ws-doc-append-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = (document.getElementById('ws-doc-append-text') as HTMLInputElement).value.trim();
        if (!text || !selectedDocId) return;
        ctx.confirmAction({
          title: 'Append Text to Google Doc?',
          message: `Insert this text into "${docDetails?.title || 'this Google Doc'}"?`,
          confirmLabel: 'Append Text',
          onConfirm: async () => {
            await appendTextToDoc(selectedDocId, text);
            ctx.toast('Google Doc updated');
            await renderWorkspaceHub(ctx);
          },
        });
      });
      return;
    }

    case 'Sheets': {
      const sheets = await listSpreadsheets();
      if (!selectedSpreadsheetId && sheets.length) selectedSpreadsheetId = sheets[0].id;
      let sheetDetails: WorkspaceSpreadsheetDetails | null = null;
      if (selectedSpreadsheetId) {
        sheetDetails = await getSpreadsheetDetails(
          selectedSpreadsheetId,
          selectedSheetTabName || undefined
        ).catch(() => null);
        if (sheetDetails?.sheetTitles.length && !sheetDetails.sheetTitles.includes(selectedSheetTabName)) {
          selectedSheetTabName = sheetDetails.sheetTitles[0];
        }
      }

      bodyEl.innerHTML = `
        <div class="ws-card">
          <div style="font-weight:750;font-size:13px;margin-bottom:8px">Create Google Spreadsheet</div>
          <form id="ws-sheet-create-form" style="display:flex;gap:8px">
            <input id="ws-sheet-title" class="ws-input" maxlength="100" placeholder="Spreadsheet title..." required>
            <button type="submit" class="btn primary" style="white-space:nowrap">Create Sheet</button>
          </form>
        </div>
        ${
          sheets.length
            ? `<div class="ws-card" style="margin-top:10px">
                <label style="font-size:12px;font-weight:700;color:#5f6b64;display:block;margin-bottom:6px">Select Spreadsheet</label>
                <select id="ws-sheet-select" class="ws-input">
                  ${sheets
                    .map(
                      (s) =>
                        `<option value="${esc(s.id)}" ${s.id === selectedSpreadsheetId ? 'selected' : ''}>${esc(s.name)}</option>`
                    )
                    .join('')}
                </select>
                ${
                  sheetDetails
                    ? `<div style="margin-top:8px">
                         <label style="font-size:11px;font-weight:700;color:#5f6b64;display:block;margin-bottom:4px">Sheet Tab</label>
                         <select id="ws-sheet-tab-select" class="ws-input">
                           ${sheetDetails.sheetTitles
                             .map(
                               (tab) =>
                                 `<option value="${esc(tab)}" ${tab === selectedSheetTabName ? 'selected' : ''}>${esc(tab)}</option>`
                             )
                             .join('')}
                         </select>
                       </div>
                       <div style="margin-top:10px;background:#f8faf9;border-radius:8px;padding:10px;font-size:11px;color:#3f4b45;overflow-x:auto">
                         ${
                           sheetDetails.previewRows.length
                             ? sheetDetails.previewRows
                                 .map((row) => `<div>${row.map((cell) => esc(cell)).join(' | ')}</div>`)
                                 .join('')
                             : '<div>(No rows in this sheet tab yet)</div>'
                         }
                       </div>
                       <form id="ws-sheet-append-form" style="display:grid;gap:8px;margin-top:10px">
                         <input id="ws-sheet-row-input" class="ws-input" maxlength="240" placeholder="Comma-separated cells (e.g. Name, Note, Done)..." required>
                         <button type="submit" class="btn">Append Row to "${esc(selectedSheetTabName || sheetDetails.sheetTitles[0] || '')}"</button>
                       </form>`
                    : ''
                }
              </div>`
            : `<div class="subnote" style="margin-top:12px">No Google Spreadsheets found yet. Create one above.</div>`
        }
      `;

      document.getElementById('ws-sheet-select')?.addEventListener('change', (e) => {
        selectedSpreadsheetId = (e.target as HTMLSelectElement).value;
        selectedSheetTabName = '';
        void renderWorkspaceHub(ctx);
      });

      document.getElementById('ws-sheet-tab-select')?.addEventListener('change', (e) => {
        selectedSheetTabName = (e.target as HTMLSelectElement).value;
        void renderWorkspaceHub(ctx);
      });

      document.getElementById('ws-sheet-create-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = (document.getElementById('ws-sheet-title') as HTMLInputElement).value.trim();
        if (!title) return;
        ctx.confirmAction({
          title: 'Create Google Spreadsheet?',
          message: `Create a new Google Sheet titled "${title}"?`,
          confirmLabel: 'Create Sheet',
          onConfirm: async () => {
            const created = await createSpreadsheet(title);
            selectedSpreadsheetId = created.spreadsheetId;
            selectedSheetTabName = created.sheetTitles[0] || '';
            ctx.toast('Google Spreadsheet created');
            await renderWorkspaceHub(ctx);
          },
        });
      });

      document.getElementById('ws-sheet-append-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const raw = (document.getElementById('ws-sheet-row-input') as HTMLInputElement).value.trim();
        const targetTab = selectedSheetTabName || sheetDetails?.sheetTitles[0] || '';
        if (!raw || !selectedSpreadsheetId || !targetTab) return;
        const cells = raw.split(',').map((c) => c.trim());
        ctx.confirmAction({
          title: 'Append Row to Google Sheet?',
          message: `Append ${cells.length} cell(s) to tab "${targetTab}" in "${sheetDetails?.title || 'this sheet'}"?`,
          confirmLabel: 'Append Row',
          onConfirm: async () => {
            await appendSpreadsheetRow(selectedSpreadsheetId, targetTab, cells);
            ctx.toast('Row appended to Google Sheet');
            await renderWorkspaceHub(ctx);
          },
        });
      });
      return;
    }

    case 'Slides': {
      const decks = await listPresentations();
      if (!selectedSlideId && decks.length) selectedSlideId = decks[0].id;
      let summary: WorkspacePresentationSummary | null = null;
      if (selectedSlideId) {
        summary = await getPresentation(selectedSlideId).catch(() => null);
      }

      bodyEl.innerHTML = `
        <div class="ws-card">
          <div style="font-weight:750;font-size:13px;margin-bottom:8px">Create Google Slides Presentation</div>
          <form id="ws-slide-create-form" style="display:flex;gap:8px">
            <input id="ws-slide-title" class="ws-input" maxlength="100" placeholder="Presentation title..." required>
            <button type="submit" class="btn primary" style="white-space:nowrap">Create Deck</button>
          </form>
        </div>
        ${
          decks.length
            ? `<div class="ws-card" style="margin-top:10px">
                <label style="font-size:12px;font-weight:700;color:#5f6b64;display:block;margin-bottom:6px">Select Presentation</label>
                <select id="ws-slide-select" class="ws-input">
                  ${decks
                    .map(
                      (d) =>
                        `<option value="${esc(d.id)}" ${d.id === selectedSlideId ? 'selected' : ''}>${esc(d.name)}</option>`
                    )
                    .join('')}
                </select>
                ${
                  summary
                    ? `<div style="margin-top:8px;font-size:12px;color:#5f6b64">Total slides: <b>${summary.slidesCount}</b></div>
                       <form id="ws-slide-add-form" style="display:grid;gap:8px;margin-top:10px">
                         <input id="ws-slide-heading" class="ws-input" maxlength="100" placeholder="New slide heading..." required>
                         <textarea id="ws-slide-body" class="ws-input" style="min-height:64px;padding-top:10px" placeholder="Slide body text..."></textarea>
                         <button type="submit" class="btn">Append Slide</button>
                       </form>`
                    : ''
                }
              </div>`
            : `<div class="subnote" style="margin-top:12px">No Google Slides decks found yet. Create one above.</div>`
        }
      `;

      document.getElementById('ws-slide-select')?.addEventListener('change', (e) => {
        selectedSlideId = (e.target as HTMLSelectElement).value;
        void renderWorkspaceHub(ctx);
      });

      document.getElementById('ws-slide-create-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = (document.getElementById('ws-slide-title') as HTMLInputElement).value.trim();
        if (!title) return;
        ctx.confirmAction({
          title: 'Create Presentation?',
          message: `Create a new Google Slides deck titled "${title}"?`,
          confirmLabel: 'Create Presentation',
          onConfirm: async () => {
            const created = await createPresentation(title);
            selectedSlideId = created.presentationId;
            ctx.toast('Google Slides deck created');
            await renderWorkspaceHub(ctx);
          },
        });
      });

      document.getElementById('ws-slide-add-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const heading = (document.getElementById('ws-slide-heading') as HTMLInputElement).value.trim();
        const body = (document.getElementById('ws-slide-body') as HTMLTextAreaElement).value.trim();
        if (!heading || !selectedSlideId) return;
        ctx.confirmAction({
          title: 'Add Slide to Presentation?',
          message: `Append a new slide titled "${heading}" to "${summary?.title || 'this deck'}"?`,
          confirmLabel: 'Add Slide',
          onConfirm: async () => {
            await appendTextSlide(selectedSlideId, heading, body);
            ctx.toast('Slide added to deck');
            await renderWorkspaceHub(ctx);
          },
        });
      });
      return;
    }

    case 'Forms': {
      const forms = await listForms();
      if (!selectedFormId && forms.length) selectedFormId = forms[0].id;
      let details: WorkspaceFormDetails | null = null;
      let responses: WorkspaceFormResponseItem[] = [];
      if (selectedFormId) {
        details = await getFormDetails(selectedFormId).catch(() => null);
        responses = await listFormResponses(selectedFormId).catch(() => []);
      }

      bodyEl.innerHTML = `
        <div class="ws-card">
          <div style="font-weight:750;font-size:13px;margin-bottom:8px">Create Google Form</div>
          <form id="ws-form-create" style="display:flex;gap:8px">
            <input id="ws-form-title" class="ws-input" maxlength="100" placeholder="Form title (e.g. Member Feedback)..." required>
            <button type="submit" class="btn primary" style="white-space:nowrap">Create Form</button>
          </form>
        </div>
        ${
          forms.length
            ? `<div class="ws-card" style="margin-top:10px">
                <label style="font-size:12px;font-weight:700;color:#5f6b64;display:block;margin-bottom:6px">Select Google Form</label>
                <select id="ws-form-select" class="ws-input">
                  ${forms
                    .map(
                      (f) =>
                        `<option value="${esc(f.id)}" ${f.id === selectedFormId ? 'selected' : ''}>${esc(f.name)}</option>`
                    )
                    .join('')}
                </select>
                ${
                  details
                    ? `<div style="margin-top:8px;font-size:12px;color:#3f4b45">
                         Questions/Items: <b>${details.itemsCount}</b> · Responses: <b>${responses.length}</b>
                         ${
                           details.responderUri
                             ? ` · <a href="${esc(details.responderUri)}" target="_blank" rel="noopener noreferrer" style="color:#327be8;font-weight:700">Open Live Form ↗</a>`
                             : ''
                         }
                       </div>
                       <form id="ws-form-addq" style="display:grid;gap:8px;margin-top:10px">
                         <input id="ws-form-qtitle" class="ws-input" maxlength="140" placeholder="Add a short-answer question..." required>
                         <button type="submit" class="btn">Add Question to Form</button>
                       </form>`
                    : ''
                }
              </div>`
            : `<div class="subnote" style="margin-top:12px">No Google Forms found yet. Create one above.</div>`
        }
      `;

      document.getElementById('ws-form-select')?.addEventListener('change', (e) => {
        selectedFormId = (e.target as HTMLSelectElement).value;
        void renderWorkspaceHub(ctx);
      });

      document.getElementById('ws-form-create')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = (document.getElementById('ws-form-title') as HTMLInputElement).value.trim();
        if (!title) return;
        ctx.confirmAction({
          title: 'Create Google Form?',
          message: `Create a new Google Form titled "${title}"?`,
          confirmLabel: 'Create Form',
          onConfirm: async () => {
            const created = await createForm(title);
            selectedFormId = created.formId;
            ctx.toast('Google Form created');
            await renderWorkspaceHub(ctx);
          },
        });
      });

      document.getElementById('ws-form-addq')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const qTitle = (document.getElementById('ws-form-qtitle') as HTMLInputElement).value.trim();
        if (!qTitle || !selectedFormId) return;
        ctx.confirmAction({
          title: 'Add Question to Google Form?',
          message: `Add question "${qTitle}" to "${details?.title || 'this form'}"?`,
          confirmLabel: 'Add Question',
          onConfirm: async () => {
            await addFormTextQuestion(selectedFormId, qTitle, false);
            ctx.toast('Question added to Form');
            await renderWorkspaceHub(ctx);
          },
        });
      });
      return;
    }

    case 'Meet': {
      bodyEl.innerHTML = `
        <div class="ws-card">
          <div style="font-weight:750;font-size:13px;margin-bottom:6px">Instant Google Meet Room</div>
          <p class="subnote" style="margin-top:0">Create a dedicated Google Meet video space to share with Bitacorner members, or generate a no-sign-in link right away.</p>
          <div style="display:flex;flex-wrap:wrap;gap:8px">
            <button type="button" class="btn primary" id="ws-meet-create-btn">Create Google Meet Space</button>
            ${
              ctx.onOpenInstantMeeting
                ? `<button type="button" class="btn" id="ws-meet-instant-btn">Instant Link (No Sign-In)</button>`
                : ''
            }
          </div>
          ${
            lastCreatedMeet
              ? `<div style="margin-top:12px;background:#f4fbf8;border:1px solid #cdebe0;border-radius:10px;padding:11px;font-size:12px">
                   <div><b>Meeting Link:</b> <a href="${esc(lastCreatedMeet.meetingUri)}" target="_blank" rel="noopener noreferrer" style="color:#0a7e57;font-weight:750">${esc(lastCreatedMeet.meetingUri)}</a></div>
                   ${lastCreatedMeet.meetingCode ? `<div style="margin-top:4px">Code: <b>${esc(lastCreatedMeet.meetingCode)}</b></div>` : ''}
                 </div>`
              : ''
          }
        </div>
      `;

      document.getElementById('ws-meet-instant-btn')?.addEventListener('click', () => {
        ctx.onOpenInstantMeeting?.();
      });
      document.getElementById('ws-meet-create-btn')?.addEventListener('click', () => {
        ctx.confirmAction({
          title: 'Create Google Meet Space?',
          message: 'Create a new Google Meet conference space under your Google account?',
          confirmLabel: 'Create Meet Room',
          onConfirm: async () => {
            lastCreatedMeet = await createMeetSpace();
            ctx.toast('Google Meet room ready');
            await renderWorkspaceHub(ctx);
          },
        });
      });
      return;
    }

    case 'Contacts': {
      const contacts: WorkspaceContact[] = await listContacts();
      bodyEl.innerHTML = `
        <div class="ws-card">
          <div style="font-weight:750;font-size:13px;margin-bottom:8px">Save New Google Contact</div>
          <form id="ws-contact-create-form" style="display:grid;gap:8px">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
              <input id="ws-contact-first" class="ws-input" maxlength="60" placeholder="First name" required>
              <input id="ws-contact-last" class="ws-input" maxlength="60" placeholder="Last name">
            </div>
            <input id="ws-contact-email" type="email" class="ws-input" maxlength="100" placeholder="Email address">
            <input id="ws-contact-phone" class="ws-input" maxlength="40" placeholder="Phone number">
            <button type="submit" class="btn primary">Add Contact</button>
          </form>
        </div>
        <div style="margin-top:12px">
          <div style="font-size:12px;font-weight:750;color:#5f6b64;margin-bottom:6px">Your Contacts (${contacts.length})</div>
          ${
            contacts.length
              ? contacts
                  .map(
                    (c) => `
                  <div class="ws-row">
                    <div style="flex:1;min-width:0">
                      <div style="font-weight:700;font-size:13px">${esc(c.displayName)}</div>
                      <div style="font-size:11px;color:#718078">${esc([c.email, c.phone].filter(Boolean).join(' · ') || 'No email/phone')}</div>
                    </div>
                  </div>`
                  )
                  .join('')
              : `<div class="subnote" style="padding:14px 0">No contacts returned.</div>`
          }
        </div>
      `;

      document.getElementById('ws-contact-create-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const givenName = (document.getElementById('ws-contact-first') as HTMLInputElement).value.trim();
        const familyName = (document.getElementById('ws-contact-last') as HTMLInputElement).value.trim();
        const email = (document.getElementById('ws-contact-email') as HTMLInputElement).value.trim();
        const phone = (document.getElementById('ws-contact-phone') as HTMLInputElement).value.trim();
        if (!givenName) return;
        ctx.confirmAction({
          title: 'Save Google Contact?',
          message: `Add "${givenName} ${familyName}".trim() to your Google Contacts?`,
          confirmLabel: 'Save Contact',
          onConfirm: async () => {
            await createContact({ givenName, familyName, email, phone });
            ctx.toast('Google Contact saved');
            await renderWorkspaceHub(ctx);
          },
        });
      });
      return;
    }

    case 'Gmail': {
      const emails: WorkspaceEmailSummary[] = await listGmailMessages(8);
      bodyEl.innerHTML = `
        <div class="ws-card">
          <div style="font-weight:750;font-size:13px;margin-bottom:8px">Send Email via Gmail</div>
          <form id="ws-gmail-send-form" style="display:grid;gap:8px">
            <input id="ws-gmail-to" type="email" class="ws-input" maxlength="120" placeholder="Recipient email..." required>
            <input id="ws-gmail-subject" class="ws-input" maxlength="140" placeholder="Subject..." required>
            <textarea id="ws-gmail-body" class="ws-input" style="min-height:70px;padding-top:10px" placeholder="Write message..." required></textarea>
            <button type="submit" class="btn primary">Send Email</button>
          </form>
        </div>
        <div style="margin-top:12px">
          <div style="font-size:12px;font-weight:750;color:#5f6b64;margin-bottom:6px">Recent Gmail Messages</div>
          ${
            emails.length
              ? emails
                  .map(
                    (m) => `
                  <div class="ws-row" style="flex-direction:column;align-items:flex-start;gap:3px">
                    <div style="font-weight:700;font-size:13px">${esc(m.subject)}</div>
                    <div style="font-size:11px;color:#5e6c64">${esc(m.from)}</div>
                    <div style="font-size:11px;color:#7b8881">${esc(m.snippet)}</div>
                  </div>`
                  )
                  .join('')
              : `<div class="subnote" style="padding:14px 0">No recent emails found.</div>`
          }
        </div>
      `;

      document.getElementById('ws-gmail-send-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const to = (document.getElementById('ws-gmail-to') as HTMLInputElement).value.trim();
        const subject = (document.getElementById('ws-gmail-subject') as HTMLInputElement).value.trim();
        const body = (document.getElementById('ws-gmail-body') as HTMLTextAreaElement).value;
        if (!to || !subject || !body.trim()) return;
        ctx.confirmAction({
          title: 'Send Email via Gmail?',
          message: `Send email with subject "${subject}" to "${to}"?`,
          confirmLabel: 'Send Email',
          onConfirm: async () => {
            await sendGmailMessage({ to, subject, body });
            ctx.toast('Email sent via Gmail');
            await renderWorkspaceHub(ctx);
          },
        });
      });
      return;
    }

    case 'Classroom': {
      const courses: WorkspaceCourse[] = await listCourses();
      if (!selectedCourseId && courses.length) selectedCourseId = courses[0].id;
      let announcements: WorkspaceCourseAnnouncement[] = [];
      if (selectedCourseId) {
        announcements = await listCourseAnnouncements(selectedCourseId).catch(() => []);
      }

      bodyEl.innerHTML = courses.length
        ? `
          <div class="ws-card">
            <label style="font-size:12px;font-weight:700;color:#5f6b64;display:block;margin-bottom:6px">Google Classroom Course</label>
            <select id="ws-course-select" class="ws-input">
              ${courses
                .map(
                  (c) =>
                    `<option value="${esc(c.id)}" ${c.id === selectedCourseId ? 'selected' : ''}>${esc(c.name)}${c.section ? ` (${esc(c.section)})` : ''}</option>`
                )
                .join('')}
            </select>
            <form id="ws-course-ann-form" style="display:grid;gap:8px;margin-top:10px">
              <textarea id="ws-course-ann-text" class="ws-input" style="min-height:60px;padding-top:10px" placeholder="Post class announcement..." required></textarea>
              <button type="submit" class="btn primary">Post Announcement</button>
            </form>
          </div>
          <div style="margin-top:12px">
            <div style="font-size:12px;font-weight:750;color:#5f6b64;margin-bottom:6px">Recent Class Announcements</div>
            ${
              announcements.length
                ? announcements
                    .map(
                      (a) => `
                    <div class="ws-row" style="flex-direction:column;align-items:flex-start">
                      <div style="font-size:13px">${esc(a.text)}</div>
                    </div>`
                    )
                    .join('')
                : `<div class="subnote" style="padding:12px 0">No announcements in this course yet.</div>`
            }
          </div>
        `
        : `<div class="empty"><h2>No Google Classroom courses found</h2><p>Your Classroom courses will appear here when enrolled or teaching.</p></div>`;

      document.getElementById('ws-course-select')?.addEventListener('change', (e) => {
        selectedCourseId = (e.target as HTMLSelectElement).value;
        void renderWorkspaceHub(ctx);
      });

      document.getElementById('ws-course-ann-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = (document.getElementById('ws-course-ann-text') as HTMLTextAreaElement).value.trim();
        if (!text || !selectedCourseId) return;
        ctx.confirmAction({
          title: 'Publish Classroom Announcement?',
          message: `Post this announcement to the selected Google Classroom course?`,
          confirmLabel: 'Publish',
          onConfirm: async () => {
            await createCourseAnnouncement(selectedCourseId, text);
            ctx.toast('Announcement published to Classroom');
            await renderWorkspaceHub(ctx);
          },
        });
      });
      return;
    }

    case 'Chat': {
      let spaces: WorkspaceChatSpace[] = [];
      let chatConfigNotice = '';
      try {
        spaces = await listChatSpaces();
      } catch (err: unknown) {
        if (err instanceof WorkspaceApiError && err.status === 404) {
          chatConfigNotice =
            'Google Chat requires a Business/Enterprise Workspace account and a configured Chat app in Google Cloud Console.';
        } else {
          throw err;
        }
      }

      if (chatConfigNotice) {
        bodyEl.innerHTML = `
          <div class="ws-card">
            <div style="font-weight:750;font-size:13px;color:#17211e">Google Chat Setup Needed</div>
            <p class="subnote" style="margin-top:6px">${esc(chatConfigNotice)}</p>
            <a class="btn" href="https://console.cloud.google.com/apis/api/chat.googleapis.com/hangouts-chat?project=boss-betting-50105" target="_blank" rel="noopener noreferrer" style="display:inline-block;text-decoration:none;margin-top:6px">Open Google Chat Configuration ↗</a>
          </div>
        `;
        return;
      }

      if (!selectedChatSpaceName && spaces.length) {
        selectedChatSpaceName = spaces[0].name;
      }

      bodyEl.innerHTML = spaces.length
        ? `
          <div class="ws-card">
            <label style="font-size:12px;font-weight:700;color:#5f6b64;display:block;margin-bottom:6px">Google Chat Space</label>
            <select id="ws-chat-space-select" class="ws-input">
              ${spaces
                .map(
                  (s) =>
                    `<option value="${esc(s.name)}" ${s.name === selectedChatSpaceName ? 'selected' : ''}>${esc(s.displayName || s.name)}</option>`
                )
                .join('')}
            </select>
            <form id="ws-chat-send-form" style="display:grid;gap:8px;margin-top:10px">
              <input id="ws-chat-msg" class="ws-input" maxlength="500" placeholder="Write a message to this Google Chat space..." required>
              <button type="submit" class="btn primary">Send to Google Chat</button>
            </form>
          </div>
        `
        : `<div class="empty"><h2>No Google Chat spaces found</h2><p>Requires a Google Workspace account with access to Google Chat spaces.</p></div>`;

      document.getElementById('ws-chat-space-select')?.addEventListener('change', (e) => {
        selectedChatSpaceName = (e.target as HTMLSelectElement).value;
      });

      document.getElementById('ws-chat-send-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = (document.getElementById('ws-chat-msg') as HTMLInputElement).value.trim();
        if (!text || !selectedChatSpaceName) return;
        ctx.confirmAction({
          title: 'Send Google Chat Message?',
          message: `Post this message to the selected Google Chat space?`,
          confirmLabel: 'Send Message',
          onConfirm: async () => {
            await sendChatSpaceMessage(selectedChatSpaceName, text);
            ctx.toast('Message sent to Google Chat');
            await renderWorkspaceHub(ctx);
          },
        });
      });
      return;
    }
  }
}
