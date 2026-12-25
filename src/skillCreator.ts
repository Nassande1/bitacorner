import { generateMeetingRoomId } from './meetingLinkUtils';

export interface SkillCreatorDeps {
  onOpenRoom: (roomId: string, title: string) => void;
  onToast: (message: string) => void;
}

type SkillLang = 'en' | 'lg' | 'sw';
type PreviewMode = 'card' | 'markdown' | 'json';
type MobilePane = 'edit' | 'preview';

export interface SkillStep {
  id: string;
  title: string;
  detail: string;
  tip: string;
}

export interface SkillDraft {
  id: string;
  slug: string;
  name: string;
  category: string;
  language: SkillLang;
  duration: string;
  description: string;
  prerequisites: string;
  triggers: string;
  steps: SkillStep[];
  updatedAt: number;
}

const STORAGE_KEY = 'bc_skill_creator_drafts_v1';

const LANG_LABELS: Record<SkillLang, string> = {
  en: 'English',
  lg: 'Luganda',
  sw: 'Kiswahili',
};

const CATEGORIES = [
  'Community & Meetups',
  'Design & Product',
  'Audio & Video',
  'Business & Pricing',
  'Tech & Coding',
  'Learning & Coaching',
];

function makeId(prefix = 's'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}`;
}

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'custom-skill'
  );
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const STARTER_TEMPLATES: ReadonlyArray<Omit<SkillDraft, 'id' | 'updatedAt'>> = [
  {
    slug: 'kampala-meetup-playbook',
    name: 'Host a Local Meetup',
    category: 'Community & Meetups',
    language: 'en',
    duration: '15 min setup',
    description:
      'Plan a welcoming courtyard or cafe meetup, pin the venue on Maps, invite members, and open a companion live room.',
    prerequisites: 'Venue spot, 1 Bitacorner room link, clear agenda',
    triggers: 'plan a meetup, host courtyard session, organize community event',
    steps: [
      {
        id: 'st_1',
        title: 'Pick venue & time window',
        detail: 'Choose a quiet, accessible spot with power outlets and share the Google Maps pin.',
        tip: 'Share both the pin and a landmark note for easy arrival.',
      },
      {
        id: 'st_2',
        title: 'Draft a crisp 3-point agenda',
        detail: 'Include intros, one practical demo or topic, and open Q&A so people know what to expect.',
        tip: 'Keep sessions between 60 and 90 minutes.',
      },
      {
        id: 'st_3',
        title: 'Open the companion video room',
        detail: 'Generate an instant Bitacorner link so remote members can follow the discussion and whiteboard.',
        tip: 'Pin the room link in the group chat 15 minutes before starting.',
      },
      {
        id: 'st_4',
        title: 'Share a quick recap on Timeline',
        detail: 'Post one photo, three key takeaways, and tag collaborators for follow-up chats.',
        tip: 'Invite attendees to drop notes in the comments.',
      },
    ],
  },
  {
    slug: 'freelance-pricing-guide',
    name: 'Price a Client Project',
    category: 'Business & Pricing',
    language: 'en',
    duration: '10 min',
    description:
      'Scope deliverables clearly, estimate buffer time, and send a confident quote clients actually understand.',
    prerequisites: 'Project brief, target timeline, hourly or day baseline',
    triggers: 'price a project, write a client quote, estimate freelance fee',
    steps: [
      {
        id: 'fp_1',
        title: 'List deliverables in plain language',
        detail: 'Break the work into 3–5 concrete outcomes instead of vague hours.',
        tip: 'Explicitly state what is out of scope.',
      },
      {
        id: 'fp_2',
        title: 'Add a realistic revision buffer',
        detail: 'Include two structured revision rounds and factor in feedback turnaround.',
        tip: 'Add 20% contingency for new or ambiguous projects.',
      },
      {
        id: 'fp_3',
        title: 'Present two clear options',
        detail: 'Offer a focused core scope alongside a fuller option so the client compares value, not cost alone.',
        tip: 'Attach a simple milestone schedule before starting.',
      },
    ],
  },
  {
    slug: 'studio-recording-checklist',
    name: 'Clean Studio Recording',
    category: 'Audio & Video',
    language: 'en',
    duration: '8 min',
    description:
      'Quick pre-record checklist for crisp voice, balanced lighting, and smooth Timeline or live room sessions.',
    prerequisites: 'Mic or headset, quiet corner, phone/laptop on power',
    triggers: 'record a session, studio checklist, check mic before live',
    steps: [
      {
        id: 'sr_1',
        title: 'Silence notifications & lock exposure',
        detail: 'Enable Do Not Disturb and place key light slightly behind the camera facing you.',
        tip: 'A window in front of you beats overhead ceiling light.',
      },
      {
        id: 'sr_2',
        title: 'Run a 10-second audio check',
        detail: 'Speak at normal volume and listen back for hum, echo, or clipping.',
        tip: 'Soft fabrics nearby reduce room echo instantly.',
      },
      {
        id: 'sr_3',
        title: 'Capture a clean intro slate',
        detail: 'Pause two seconds before your opening sentence so trimming the Timeline video is effortless.',
        tip: 'Share rough cuts in Chat for quick peer feedback.',
      },
    ],
  },
  {
    slug: 'luganda-skill-starter',
    name: 'Okutegeka Olukiiko',
    category: 'Community & Meetups',
    language: 'lg',
    duration: '10 min',
    description:
      'Enteekateeka ennyangu ey’okuyita abantu, okukola link y’olukiiko, n’okugaba ebibala ku Timeline.',
    prerequisites: 'Essimu oba kompyuta, ekifo ekirungi, mutwe gw’olukiiko',
    triggers: 'tegeka olukiiko, kola meetup, yita mikwano',
    steps: [
      {
        id: 'lg_1',
        title: 'Londa ekifo n’essaawa',
        detail: 'Kakasa nti abantu bamanyi ekifo era bateekeko Google Maps pin.',
        tip: 'Sooka okakase nti abantu bakkiriziganya ku budde.',
      },
      {
        id: 'lg_2',
        title: 'Kola link ya Bitacorner',
        detail: 'Tegeka room link ey’olukiiko abali ewala nabo beegatte.',
        tip: 'Gaba link eddakiika 15 nga temunnatandika.',
      },
      {
        id: 'lg_3',
        title: 'Gaba bye mulabye ku Timeline',
        detail: 'Teeka ekifaananyi oba vidiyo n’ebintu bisatu ebikulu bye mwayize.',
        tip: 'Saba abantu okulowoozaako mu comments.',
      },
    ],
  },
];

function cloneTemplate(tpl: Omit<SkillDraft, 'id' | 'updatedAt'>): SkillDraft {
  return {
    ...tpl,
    id: makeId('skill'),
    steps: tpl.steps.map((s) => ({ ...s, id: makeId('st') })),
    updatedAt: Date.now(),
  };
}

function createBlankDraft(): SkillDraft {
  return {
    id: makeId('skill'),
    slug: 'new-skill',
    name: '',
    category: CATEGORIES[0],
    language: 'en',
    duration: '10 min',
    description: '',
    prerequisites: '',
    triggers: '',
    steps: [{ id: makeId('st'), title: '', detail: '', tip: '' }],
    updatedAt: Date.now(),
  };
}

function loadSavedSkills(): SkillDraft[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as SkillDraft[]) : [];
  } catch {
    return [];
  }
}

function persistSavedSkills(list: SkillDraft[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 24)));
  } catch {
    // Ignore storage limits cleanly
  }
}

function buildSkillMarkdown(draft: SkillDraft): string {
  const safeSlug = slugify(draft.slug || draft.name || 'new-skill');
  const title = draft.name.trim() || 'Untitled Skill';
  const desc = (draft.description.trim() || 'Step-by-step reusable community skill.').replace(/\n+/g, ' ');
  const triggers = draft.triggers
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  const frontmatter = [
    '---',
    `name: ${safeSlug}`,
    `description: "${desc.replace(/"/g, '\\"')}"`,
    `category: "${draft.category}"`,
    `language: ${draft.language}`,
    `duration: "${draft.duration || '10 min'}"`,
    '---',
    '',
  ].join('\n');

  const lines: string[] = [
    `# ${title}`,
    '',
    desc,
    '',
    `- **Category:** ${draft.category}`,
    `- **Language:** ${LANG_LABELS[draft.language]}`,
    `- **Estimated Time:** ${draft.duration || '10 min'}`,
  ];

  if (draft.prerequisites.trim()) {
    lines.push(`- **Prerequisites:** ${draft.prerequisites.trim()}`);
  }
  if (triggers.length > 0) {
    lines.push(`- **Use when asking:** ${triggers.map((t) => `“${t}”`).join(', ')}`);
  }

  lines.push('', '## Steps', '');

  const validSteps = draft.steps.filter((s) => s.title.trim() || s.detail.trim());
  if (validSteps.length === 0) {
    lines.push('1. Add your first step in the Skill Creator editor.');
  } else {
    validSteps.forEach((step, idx) => {
      lines.push(`### ${idx + 1}. ${step.title.trim() || `Step ${idx + 1}`}`);
      if (step.detail.trim()) lines.push(step.detail.trim());
      if (step.tip.trim()) lines.push(`> Tip: ${step.tip.trim()}`);
      lines.push('');
    });
  }

  return `${frontmatter}${lines.join('\n').trim()}\n`;
}

function structureRoughNotes(raw: string): SkillStep[] {
  const lines = raw
    .split(/\r?\n/)
    .map((line) => line.replace(/^[\s\-*•\d.)]+/, '').trim())
    .filter(Boolean);
  if (lines.length === 0) return [];
  return lines.slice(0, 12).map((line) => {
    const colonIdx = line.indexOf(':');
    if (colonIdx > 2 && colonIdx < 48) {
      return {
        id: makeId('st'),
        title: line.slice(0, colonIdx).trim(),
        detail: line.slice(colonIdx + 1).trim(),
        tip: '',
      };
    }
    const words = line.split(/\s+/);
    return {
      id: makeId('st'),
      title: words.slice(0, 5).join(' ').replace(/[.,;]+$/, ''),
      detail: line,
      tip: '',
    };
  });
}

export function initSkillCreator(deps: SkillCreatorDeps): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  let backdropEl: HTMLElement | null = null;
  let draft: SkillDraft = cloneTemplate(STARTER_TEMPLATES[0]);
  let previewMode: PreviewMode = 'card';
  let mobilePane: MobilePane = 'edit';
  let checkedStepIds = new Set<string>();
  let notesOpen = false;
  let showLibrary = false;

  const onKeyDown = (ev: KeyboardEvent) => {
    if (ev.key === 'Escape' && backdropEl) {
      closeModal();
    }
  };

  const closeModal = () => {
    if (!backdropEl) return;
    backdropEl.remove();
    backdropEl = null;
    document.body.classList.remove('sc-modal-open');
    window.removeEventListener('keydown', onKeyDown);
  };

  const renderPreviewContent = (): string => {
    if (previewMode === 'markdown') {
      return `<pre class="sc-code-view"><code>${escapeHtml(buildSkillMarkdown(draft))}</code></pre>`;
    }
    if (previewMode === 'json') {
      const payload = {
        name: slugify(draft.slug || draft.name || 'new-skill'),
        title: draft.name.trim() || 'Untitled Skill',
        category: draft.category,
        language: draft.language,
        duration: draft.duration,
        description: draft.description,
        prerequisites: draft.prerequisites,
        triggers: draft.triggers
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        steps: draft.steps.map((s, idx) => ({
          order: idx + 1,
          title: s.title,
          detail: s.detail,
          ...(s.tip.trim() ? { tip: s.tip.trim() } : {}),
        })),
      };
      return `<pre class="sc-code-view"><code>${escapeHtml(JSON.stringify(payload, null, 2))}</code></pre>`;
    }

    const total = Math.max(draft.steps.length, 1);
    const done = draft.steps.filter((s) => checkedStepIds.has(s.id)).length;
    const pct = Math.round((done / total) * 100);
    const triggers = draft.triggers
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    return `
      <article class="sc-preview-card">
        <div class="sc-preview-cover">
          <div class="sc-preview-cover-meta">${escapeHtml(draft.category)} · ${escapeHtml(LANG_LABELS[draft.language])} · ${escapeHtml(draft.duration || '10 min')}</div>
          <h3>${escapeHtml(draft.name.trim() || 'Untitled Skill')}</h3>
          <p>${escapeHtml(draft.description.trim() || 'Add a crisp summary so members immediately see what this Skill helps them accomplish.')}</p>
        </div>

        <div class="sc-preview-body">
          <div class="sc-progress-head">
            <span>Interactive walkthrough</span>
            <span class="sc-tabular">${done}/${draft.steps.length} complete (${pct}%)</span>
          </div>
          <div class="sc-progress-track" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">
            <div class="sc-progress-fill" style="width:${pct}%"></div>
          </div>

          <ol class="sc-step-preview-list">
            ${draft.steps
              .map((s, i) => {
                const isDone = checkedStepIds.has(s.id);
                return `
                  <li class="sc-step-preview ${isDone ? 'is-done' : ''}">
                    <button type="button" class="sc-check-btn" data-sc-check="${s.id}" aria-pressed="${isDone}" aria-label="Toggle step ${i + 1}">
                      ${isDone ? '✓' : i + 1}
                    </button>
                    <div class="sc-step-preview-copy">
                      <div class="sc-step-preview-title">${escapeHtml(s.title.trim() || `Step ${i + 1}`)}</div>
                      ${s.detail.trim() ? `<p>${escapeHtml(s.detail)}</p>` : ''}
                      ${s.tip.trim() ? `<div class="sc-step-tip">Tip · ${escapeHtml(s.tip)}</div>` : ''}
                    </div>
                  </li>
                `;
              })
              .join('')}
          </ol>

          ${
            draft.prerequisites.trim()
              ? `<div class="sc-meta-block"><span class="sc-meta-label">Prerequisites</span><p>${escapeHtml(draft.prerequisites)}</p></div>`
              : ''
          }
          ${
            triggers.length > 0
              ? `<div class="sc-meta-block"><span class="sc-meta-label">Trigger phrases</span><p>${triggers.map((t) => `“${escapeHtml(t)}”`).join(' · ')}</p></div>`
              : ''
          }
        </div>
      </article>
    `;
  };

  const renderModal = () => {
    if (!backdropEl) return;
    const savedList = loadSavedSkills();
    const activeSlug = slugify(draft.slug || draft.name || 'new-skill');

    backdropEl.innerHTML = `
      <div class="sc-dialog" role="dialog" aria-modal="true" aria-labelledby="sc-heading">
        <header class="sc-header">
          <div>
            <h2 id="sc-heading">Skill Creator</h2>
            <p class="sc-subtitle">Turn what you know into a structured, shareable Bitacorner Skill card or SKILL.md package.</p>
          </div>
          <div class="sc-header-actions">
            <button type="button" class="btn" id="sc-toggle-library" aria-expanded="${showLibrary}">My Skills (${savedList.length})</button>
            <button type="button" class="btn" id="sc-close" aria-label="Close Skill Creator">✕</button>
          </div>
        </header>

        ${
          showLibrary
            ? `
              <section class="sc-library" aria-label="Saved skill drafts">
                <div class="sc-library-head">
                  <strong>Saved locally on this device</strong>
                  <button type="button" class="btn" id="sc-new-blank">New Blank</button>
                </div>
                ${
                  savedList.length === 0
                    ? `<p class="sc-empty-note">No saved skills yet. Click Save Draft below to keep your work on this device.</p>`
                    : `<div class="sc-library-grid">
                        ${savedList
                          .map(
                            (item) => `
                              <div class="sc-library-item">
                                <div>
                                  <div class="sc-library-title">${escapeHtml(item.name || 'Untitled Skill')}</div>
                                  <div class="sc-library-meta">${escapeHtml(item.category)} · ${escapeHtml(LANG_LABELS[item.language])} · ${item.steps.length} steps</div>
                                </div>
                                <div class="sc-library-btns">
                                  <button type="button" class="btn" data-sc-load="${item.id}">Open</button>
                                  <button type="button" class="btn" data-sc-delete="${item.id}" aria-label="Delete ${escapeHtml(item.name)}">Delete</button>
                                </div>
                              </div>
                            `
                          )
                          .join('')}
                      </div>`
                }
              </section>
            `
            : ''
        }

        <div class="sc-template-bar" role="group" aria-label="Starter templates">
          <span class="sc-bar-label">Start from</span>
          ${STARTER_TEMPLATES.map(
            (tpl, idx) =>
              `<button type="button" class="sc-tpl-btn ${draft.slug === tpl.slug ? 'is-active' : ''}" data-sc-tpl="${idx}">${escapeHtml(tpl.name)}</button>`
          ).join('')}
          <button type="button" class="sc-tpl-btn" data-sc-tpl="blank">Blank</button>
        </div>

        <div class="sc-mobile-switch" role="tablist" aria-label="Skill Creator view">
          <button type="button" role="tab" aria-selected="${mobilePane === 'edit'}" class="sc-pane-btn ${mobilePane === 'edit' ? 'is-active' : ''}" data-sc-pane="edit">Editor</button>
          <button type="button" role="tab" aria-selected="${mobilePane === 'preview'}" class="sc-pane-btn ${mobilePane === 'preview' ? 'is-active' : ''}" data-sc-pane="preview">Live Preview</button>
        </div>

        <div class="sc-workspace" data-mobile-pane="${mobilePane}">
          <section class="sc-editor-col" aria-label="Skill editor">
            <div class="sc-field-grid">
              <label class="sc-field">
                <span>Skill name</span>
                <input id="sc-name" type="text" maxlength="64" value="${escapeHtml(draft.name)}" placeholder="e.g. Host a Local Meetup">
              </label>
              <label class="sc-field">
                <span>Slug ID</span>
                <input id="sc-slug" type="text" maxlength="48" value="${escapeHtml(activeSlug)}" placeholder="host-a-local-meetup" class="sc-mono">
              </label>
            </div>

            <div class="sc-field-grid sc-field-grid-3">
              <label class="sc-field">
                <span>Category</span>
                <select id="sc-category">
                  ${CATEGORIES.map(
                    (cat) => `<option value="${escapeHtml(cat)}" ${draft.category === cat ? 'selected' : ''}>${escapeHtml(cat)}</option>`
                  ).join('')}
                </select>
              </label>
              <label class="sc-field">
                <span>Language</span>
                <select id="sc-language">
                  ${(Object.keys(LANG_LABELS) as SkillLang[])
                    .map(
                      (code) => `<option value="${code}" ${draft.language === code ? 'selected' : ''}>${LANG_LABELS[code]}</option>`
                    )
                    .join('')}
                </select>
              </label>
              <label class="sc-field">
                <span>Time</span>
                <input id="sc-duration" type="text" maxlength="24" value="${escapeHtml(draft.duration)}" placeholder="10 min">
              </label>
            </div>

            <label class="sc-field">
              <span>Summary (when to use this Skill)</span>
              <textarea id="sc-description" rows="2" maxlength="260" placeholder="Briefly describe what problem this Skill solves...">${escapeHtml(draft.description)}</textarea>
            </label>

            <div class="sc-notes-box">
              <button type="button" class="sc-notes-toggle" id="sc-notes-toggle" aria-expanded="${notesOpen}">
                <span>Paste rough notes to auto-structure steps</span>
                <span>${notesOpen ? '−' : '+'}</span>
              </button>
              ${
                notesOpen
                  ? `
                    <div class="sc-notes-body">
                      <textarea id="sc-rough-notes" rows="3" placeholder="1. Define goal: keep it short&#10;2. Share map pin before starting&#10;3. Capture a quick recap"></textarea>
                      <div class="sc-notes-foot">
                        <span class="sc-quiet-note">Structured locally on this device</span>
                        <button type="button" class="btn" id="sc-apply-notes">Build Steps</button>
                      </div>
                    </div>
                  `
                  : ''
              }
            </div>

            <div class="sc-steps-head">
              <strong>Steps (${draft.steps.length})</strong>
              <button type="button" class="btn" id="sc-add-step">+ Add step</button>
            </div>

            <div class="sc-steps-editor">
              ${draft.steps
                .map(
                  (step, idx) => `
                    <div class="sc-step-row" data-step-idx="${idx}">
                      <div class="sc-step-row-head">
                        <span class="sc-step-num">Step ${idx + 1}</span>
                        <div class="sc-step-row-actions">
                          <button type="button" class="sc-icon-btn" data-sc-move="${idx}:up" ${idx === 0 ? 'disabled' : ''} aria-label="Move step up">↑</button>
                          <button type="button" class="sc-icon-btn" data-sc-move="${idx}:down" ${idx === draft.steps.length - 1 ? 'disabled' : ''} aria-label="Move step down">↓</button>
                          <button type="button" class="sc-icon-btn" data-sc-remove="${idx}" ${draft.steps.length <= 1 ? 'disabled' : ''} aria-label="Remove step">×</button>
                        </div>
                      </div>
                      <input type="text" data-sc-step-field="title" data-sc-step-idx="${idx}" maxlength="70" value="${escapeHtml(step.title)}" placeholder="Step title">
                      <textarea rows="2" data-sc-step-field="detail" data-sc-step-idx="${idx}" maxlength="260" placeholder="Clear actionable instruction...">${escapeHtml(step.detail)}</textarea>
                      <input type="text" data-sc-step-field="tip" data-sc-step-idx="${idx}" maxlength="120" value="${escapeHtml(step.tip)}" placeholder="Optional tip">
                    </div>
                  `
                )
                .join('')}
            </div>

            <div class="sc-field-grid">
              <label class="sc-field">
                <span>Prerequisites</span>
                <input id="sc-prereq" type="text" maxlength="160" value="${escapeHtml(draft.prerequisites)}" placeholder="Tools, access, or notes needed">
              </label>
              <label class="sc-field">
                <span>Trigger phrases (comma-separated)</span>
                <input id="sc-triggers" type="text" maxlength="160" value="${escapeHtml(draft.triggers)}" placeholder="plan meetup, host session">
              </label>
            </div>
          </section>

          <section class="sc-preview-col" aria-label="Skill preview">
            <div class="sc-preview-tabs" role="tablist" aria-label="Output format">
              <button type="button" role="tab" aria-selected="${previewMode === 'card'}" class="sc-mode-btn ${previewMode === 'card' ? 'is-active' : ''}" data-sc-mode="card">Card Preview</button>
              <button type="button" role="tab" aria-selected="${previewMode === 'markdown'}" class="sc-mode-btn ${previewMode === 'markdown' ? 'is-active' : ''}" data-sc-mode="markdown">SKILL.md</button>
              <button type="button" role="tab" aria-selected="${previewMode === 'json'}" class="sc-mode-btn ${previewMode === 'json' ? 'is-active' : ''}" data-sc-mode="json">JSON</button>
            </div>
            <div class="sc-preview-stage" id="sc-preview-stage">
              ${renderPreviewContent()}
            </div>
          </section>
        </div>

        <footer class="sc-footer">
          <span class="sc-quiet-note">Drafts save locally in your browser · No external calls</span>
          <div class="sc-footer-actions">
            <button type="button" class="btn" id="sc-save-draft">Save Draft</button>
            <button type="button" class="btn" id="sc-copy-md">Copy SKILL.md</button>
            <button type="button" class="btn" id="sc-download-md">Download .md</button>
            <button type="button" class="btn primary" id="sc-start-room">Open Room</button>
          </div>
        </footer>
      </div>
    `;

    wireModalEvents();
  };

  const refreshPreviewOnly = () => {
    const stage = backdropEl?.querySelector('#sc-preview-stage');
    if (stage) {
      stage.innerHTML = renderPreviewContent();
      bindPreviewCheckButtons();
    }
  };

  const bindPreviewCheckButtons = () => {
    backdropEl?.querySelectorAll<HTMLButtonElement>('[data-sc-check]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.scCheck;
        if (!id) return;
        if (checkedStepIds.has(id)) checkedStepIds.delete(id);
        else checkedStepIds.add(id);
        refreshPreviewOnly();
        if (draft.steps.length > 0 && draft.steps.every((s) => checkedStepIds.has(s.id))) {
          deps.onToast('All steps completed!');
        }
      });
    });
  };

  const wireModalEvents = () => {
    if (!backdropEl) return;

    backdropEl.querySelector('#sc-close')?.addEventListener('click', closeModal);
    backdropEl.querySelector('#sc-toggle-library')?.addEventListener('click', () => {
      showLibrary = !showLibrary;
      renderModal();
    });
    backdropEl.querySelector('#sc-new-blank')?.addEventListener('click', () => {
      draft = createBlankDraft();
      checkedStepIds = new Set();
      showLibrary = false;
      renderModal();
    });

    backdropEl.querySelectorAll<HTMLButtonElement>('[data-sc-load]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.scLoad;
        const found = loadSavedSkills().find((s) => s.id === id);
        if (!found) return;
        draft = { ...found, steps: found.steps.map((st) => ({ ...st })) };
        checkedStepIds = new Set();
        showLibrary = false;
        renderModal();
        deps.onToast(`Loaded “${draft.name || 'Untitled Skill'}”`);
      });
    });

    backdropEl.querySelectorAll<HTMLButtonElement>('[data-sc-delete]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.scDelete;
        const next = loadSavedSkills().filter((s) => s.id !== id);
        persistSavedSkills(next);
        renderModal();
        deps.onToast('Draft deleted');
      });
    });

    backdropEl.querySelectorAll<HTMLButtonElement>('[data-sc-tpl]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const raw = btn.dataset.scTpl;
        if (raw === 'blank') {
          draft = createBlankDraft();
        } else {
          const tpl = STARTER_TEMPLATES[Number(raw)];
          if (tpl) draft = cloneTemplate(tpl);
        }
        checkedStepIds = new Set();
        renderModal();
      });
    });

    backdropEl.querySelectorAll<HTMLButtonElement>('[data-sc-pane]').forEach((btn) => {
      btn.addEventListener('click', () => {
        mobilePane = btn.dataset.scPane === 'preview' ? 'preview' : 'edit';
        renderModal();
      });
    });

    backdropEl.querySelectorAll<HTMLButtonElement>('[data-sc-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.scMode as PreviewMode | undefined;
        if (!mode) return;
        previewMode = mode;
        renderModal();
      });
    });

    const nameInput = backdropEl.querySelector('#sc-name') as HTMLInputElement | null;
    const slugInput = backdropEl.querySelector('#sc-slug') as HTMLInputElement | null;
    const catSelect = backdropEl.querySelector('#sc-category') as HTMLSelectElement | null;
    const langSelect = backdropEl.querySelector('#sc-language') as HTMLSelectElement | null;
    const durInput = backdropEl.querySelector('#sc-duration') as HTMLInputElement | null;
    const descInput = backdropEl.querySelector('#sc-description') as HTMLTextAreaElement | null;
    const prereqInput = backdropEl.querySelector('#sc-prereq') as HTMLInputElement | null;
    const trigInput = backdropEl.querySelector('#sc-triggers') as HTMLInputElement | null;

    nameInput?.addEventListener('input', () => {
      draft.name = nameInput.value;
      draft.slug = slugify(nameInput.value);
      if (slugInput) slugInput.value = draft.slug;
      refreshPreviewOnly();
    });
    slugInput?.addEventListener('input', () => {
      draft.slug = slugify(slugInput.value);
      refreshPreviewOnly();
    });
    catSelect?.addEventListener('change', () => {
      draft.category = catSelect.value;
      refreshPreviewOnly();
    });
    langSelect?.addEventListener('change', () => {
      draft.language = (langSelect.value as SkillLang) || 'en';
      refreshPreviewOnly();
    });
    durInput?.addEventListener('input', () => {
      draft.duration = durInput.value;
      refreshPreviewOnly();
    });
    descInput?.addEventListener('input', () => {
      draft.description = descInput.value;
      refreshPreviewOnly();
    });
    prereqInput?.addEventListener('input', () => {
      draft.prerequisites = prereqInput.value;
      refreshPreviewOnly();
    });
    trigInput?.addEventListener('input', () => {
      draft.triggers = trigInput.value;
      refreshPreviewOnly();
    });

    backdropEl.querySelector('#sc-notes-toggle')?.addEventListener('click', () => {
      notesOpen = !notesOpen;
      renderModal();
    });

    backdropEl.querySelector('#sc-apply-notes')?.addEventListener('click', () => {
      const box = backdropEl?.querySelector('#sc-rough-notes') as HTMLTextAreaElement | null;
      const parsed = structureRoughNotes(box?.value || '');
      if (parsed.length === 0) {
        deps.onToast('Paste at least one line of notes first.');
        return;
      }
      draft.steps = parsed;
      checkedStepIds = new Set();
      notesOpen = false;
      renderModal();
      deps.onToast(`Built ${parsed.length} structured steps`);
    });

    backdropEl.querySelector('#sc-add-step')?.addEventListener('click', () => {
      draft.steps.push({ id: makeId('st'), title: '', detail: '', tip: '' });
      renderModal();
    });

    backdropEl.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-sc-step-field]').forEach((el) => {
      el.addEventListener('input', () => {
        const idx = Number(el.dataset.scStepIdx);
        const field = el.dataset.scStepField as 'title' | 'detail' | 'tip';
        if (draft.steps[idx] && field) {
          draft.steps[idx][field] = el.value;
          refreshPreviewOnly();
        }
      });
    });

    backdropEl.querySelectorAll<HTMLButtonElement>('[data-sc-move]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [idxRaw, dir] = (btn.dataset.scMove || '').split(':');
        const idx = Number(idxRaw);
        const swap = dir === 'up' ? idx - 1 : idx + 1;
        if (swap < 0 || swap >= draft.steps.length) return;
        const temp = draft.steps[idx];
        draft.steps[idx] = draft.steps[swap];
        draft.steps[swap] = temp;
        renderModal();
      });
    });

    backdropEl.querySelectorAll<HTMLButtonElement>('[data-sc-remove]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (draft.steps.length <= 1) return;
        const idx = Number(btn.dataset.scRemove);
        const removed = draft.steps.splice(idx, 1)[0];
        if (removed) checkedStepIds.delete(removed.id);
        renderModal();
      });
    });

    backdropEl.querySelector('#sc-save-draft')?.addEventListener('click', () => {
      const updated = { ...draft, slug: slugify(draft.slug || draft.name), updatedAt: Date.now() };
      draft = updated;
      const list = loadSavedSkills().filter((s) => s.id !== updated.id);
      list.unshift(updated);
      persistSavedSkills(list);
      renderModal();
      deps.onToast(`Saved “${updated.name.trim() || 'Untitled Skill'}” locally`);
    });

    backdropEl.querySelector('#sc-copy-md')?.addEventListener('click', async () => {
      const md = buildSkillMarkdown(draft);
      try {
        await navigator.clipboard.writeText(md);
        deps.onToast('Copied SKILL.md to clipboard');
      } catch {
        previewMode = 'markdown';
        mobilePane = 'preview';
        renderModal();
        deps.onToast('Select and copy from SKILL.md view');
      }
    });

    backdropEl.querySelector('#sc-download-md')?.addEventListener('click', () => {
      const md = buildSkillMarkdown(draft);
      const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${slugify(draft.slug || draft.name || 'bitacorner-skill')}.md`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      deps.onToast('Downloaded SKILL.md');
    });

    backdropEl.querySelector('#sc-start-room')?.addEventListener('click', () => {
      const roomTitle = draft.name.trim() || 'Bitacorner Skill Session';
      closeModal();
      deps.onOpenRoom(generateMeetingRoomId(), roomTitle);
    });

    bindPreviewCheckButtons();
  };

  const openModal = () => {
    if (backdropEl) return;
    const overlay = document.createElement('div');
    overlay.className = 'sc-backdrop';
    overlay.addEventListener('click', (ev) => {
      if (ev.target === overlay) closeModal();
    });
    document.body.appendChild(overlay);
    document.body.classList.add('sc-modal-open');
    backdropEl = overlay;
    renderModal();
    window.addEventListener('keydown', onKeyDown);
  };

  document.addEventListener('click', (ev) => {
    const target = ev.target as HTMLElement | null;
    if (!target) return;
    if (target.closest('#aside-open-skill-creator, [data-open-skill-creator]')) {
      openModal();
    }
  });
}
