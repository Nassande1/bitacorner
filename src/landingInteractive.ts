import { buildInstantMeetingUrl, cleanMeetingTitle, generateMeetingRoomId } from './meetingLinkUtils';

export interface LandingInteractiveDeps {
  onOpenMeetingModal: () => void;
  onOpenRoom: (roomId: string, title: string) => void;
  onOpenPreview: () => void;
  onSignIn: () => void;
  copyText: (text: string) => Promise<boolean>;
  onToast: (message: string) => void;
}

type StageTabId = 'whiteboard' | 'link' | 'story' | 'chat';

const STORY_SLIDES = [
  {
    index: '01',
    title: 'Discover specialists ready to talk',
    caption: 'Filter by primary category, inspect availability, and move straight into a real conversation without leaving Bitacorner.',
    image: '/src/assets/images/bento_live_meetup_1797530508461.jpg',
    alt: 'Creators discussing work together at a wooden table',
  },
  {
    index: '02',
    title: 'Share up to 60-minute video stories',
    caption: 'Upload long-form timeline videos up to 4 GB, attach meetup locations on Google Maps, and gather RSVPs in one thread.',
    image: '/src/assets/images/bento_video_timeline_1797960305549.jpg',
    alt: 'Creator filming and editing a video story at a sunlit desk',
  },
  {
    index: '03',
    title: 'Meet in private rooms with a live board',
    caption: 'Launch Bitacorner video rooms with guest links, live chat, photo sharing, and a collaborative whiteboard from any device.',
    image: '/src/assets/images/bento_native_meetings_1797960305884.jpg',
    alt: 'Laptop video call and tablet whiteboard on a bright oak studio table',
  },
] as const;

interface StrokePoint {
  x: number;
  y: number;
}

interface StrokeRecord {
  color: string;
  size: number;
  points: StrokePoint[];
}

export function initLandingInteractive(deps: LandingInteractiveDeps): void {
  const loginScreen = document.getElementById('login-screen');
  const stageRoot = document.getElementById('landing-stage');
  if (!loginScreen || !stageRoot) return;

  // 1. Compositor-only scroll progress bar inside the landing topbar
  const progressBar = document.getElementById('landing-scroll-progress');
  const updateProgress = () => {
    if (!progressBar) return;
    const maxScroll = Math.max(1, loginScreen.scrollHeight - loginScreen.clientHeight);
    const ratio = Math.min(1, Math.max(0, loginScreen.scrollTop / maxScroll));
    progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
  };
  loginScreen.addEventListener('scroll', updateProgress, { passive: true });
  updateProgress();

  // 2. Subtle pointer light-tracking sheen for fine-pointer devices
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const supportsHover =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;

  if (!prefersReduced && supportsHover) {
    const sheenTargets = loginScreen.querySelectorAll<HTMLElement>('.bento-card, .landing-hero-media');
    sheenTargets.forEach((el) => {
      el.addEventListener('pointermove', (ev) => {
        const rect = el.getBoundingClientRect();
        const x = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * 100;
        const y = ((ev.clientY - rect.top) / Math.max(1, rect.height)) * 100;
        el.style.setProperty('--mx', `${x.toFixed(1)}%`);
        el.style.setProperty('--my', `${y.toFixed(1)}%`);
      });
    });
  }

  // 3. Scroll-reveal that degrades safely to immediately visible
  const revealEls = loginScreen.querySelectorAll<HTMLElement>(
    '.landing-bento .bento-card, .landing-stage, .landing-step, .landing-cta-band'
  );
  if (prefersReduced || typeof IntersectionObserver === 'undefined') {
    revealEls.forEach((el) => el.classList.add('is-revealed'));
  } else {
    revealEls.forEach((el) => el.classList.add('reveal-ready'));
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            io.unobserve(entry.target);
          }
        }
      },
      { root: loginScreen, threshold: 0.12 }
    );
    revealEls.forEach((el) => io.observe(el));
    // Guarantee visibility even if scroll container behaves differently on short screens
    globalThis.setTimeout(() => {
      revealEls.forEach((el) => el.classList.add('is-revealed'));
    }, 1200);
  }

  // 4. Segmented Interactive Stage tabs with keyboard navigation
  const tabs = Array.from(stageRoot.querySelectorAll<HTMLButtonElement>('[data-stage-tab]'));
  const panels = Array.from(stageRoot.querySelectorAll<HTMLElement>('[data-stage-panel]'));

  const activateTab = (target: StageTabId, focusTab = false) => {
    for (const tab of tabs) {
      const active = tab.dataset.stageTab === target;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      if (active && focusTab) tab.focus();
    }
    for (const panel of panels) {
      const active = panel.dataset.stagePanel === target;
      panel.hidden = !active;
      panel.classList.toggle('is-active', active);
    }
    if (target === 'whiteboard') {
      requestAnimationFrame(() => resizeCanvas());
    }
  };

  tabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => {
      const id = tab.dataset.stageTab as StageTabId | undefined;
      if (id) activateTab(id);
    });
    tab.addEventListener('keydown', (ev) => {
      let nextIdx = idx;
      if (ev.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
      else if (ev.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
      else if (ev.key === 'Home') nextIdx = 0;
      else if (ev.key === 'End') nextIdx = tabs.length - 1;
      else return;
      ev.preventDefault();
      const nextId = tabs[nextIdx]?.dataset.stageTab as StageTabId | undefined;
      if (nextId) activateTab(nextId, true);
    });
  });

  // 5. Interactive Mini Whiteboard (Pointer Events: mouse + pen + touch)
  const canvas = document.getElementById('stage-whiteboard-canvas') as HTMLCanvasElement | null;
  const boardHint = document.getElementById('stage-board-hint');
  const clearBtn = document.getElementById('stage-board-clear');
  const undoBtn = document.getElementById('stage-board-undo');
  const launchRoomBtn = document.getElementById('stage-board-launch');
  const swatches = Array.from(stageRoot.querySelectorAll<HTMLButtonElement>('[data-ink-color]'));

  let activeColor = '#10b981';
  let activeSize = 4;
  let drawing = false;
  let currentStroke: StrokeRecord | null = null;
  const strokes: StrokeRecord[] = [];

  const getCtx = () => canvas?.getContext('2d') ?? null;

  const redrawStrokes = () => {
    if (!canvas) return;
    const ctx = getCtx();
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.width / dpr;
    const h = canvas.height / dpr;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    for (const s of strokes) {
      if (s.points.length === 0) continue;
      ctx.strokeStyle = s.color;
      ctx.fillStyle = s.color;
      ctx.lineWidth = s.size;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (s.points.length === 1) {
        const p = s.points[0];
        ctx.beginPath();
        ctx.arc(p.x * w, p.y * h, s.size / 2, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      ctx.beginPath();
      ctx.moveTo(s.points[0].x * w, s.points[0].y * h);
      for (let i = 1; i < s.points.length - 1; i++) {
        const curr = s.points[i];
        const next = s.points[i + 1];
        const mx = ((curr.x + next.x) / 2) * w;
        const my = ((curr.y + next.y) / 2) * h;
        ctx.quadraticCurveTo(curr.x * w, curr.y * h, mx, my);
      }
      const last = s.points[s.points.length - 1];
      ctx.lineTo(last.x * w, last.y * h);
      ctx.stroke();
    }
    ctx.restore();
    if (boardHint) {
      boardHint.classList.toggle('is-hidden', strokes.length > 0);
    }
  };

  const resizeCanvas = () => {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    redrawStrokes();
  };

  const getNormalizedPoint = (ev: PointerEvent): StrokePoint | null => {
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: Math.min(1, Math.max(0, (ev.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (ev.clientY - rect.top) / rect.height)),
    };
  };

  if (canvas) {
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    canvas.addEventListener('pointerdown', (ev) => {
      const pt = getNormalizedPoint(ev);
      if (!pt) return;
      drawing = true;
      canvas.setPointerCapture?.(ev.pointerId);
      currentStroke = { color: activeColor, size: activeSize, points: [pt] };
      strokes.push(currentStroke);
      redrawStrokes();
    });
    canvas.addEventListener('pointermove', (ev) => {
      if (!drawing || !currentStroke) return;
      const pt = getNormalizedPoint(ev);
      if (!pt) return;
      currentStroke.points.push(pt);
      redrawStrokes();
    });
    const stopDrawing = (ev: PointerEvent) => {
      if (!drawing) return;
      drawing = false;
      currentStroke = null;
      canvas.releasePointerCapture?.(ev.pointerId);
    };
    canvas.addEventListener('pointerup', stopDrawing);
    canvas.addEventListener('pointercancel', stopDrawing);
  }

  swatches.forEach((btn) => {
    btn.addEventListener('click', () => {
      const color = btn.dataset.inkColor;
      if (!color) return;
      activeColor = color;
      activeSize = btn.dataset.inkSize ? Number(btn.dataset.inkSize) || 4 : 4;
      swatches.forEach((s) => {
        const selected = s === btn;
        s.classList.toggle('is-selected', selected);
        s.setAttribute('aria-pressed', String(selected));
      });
    });
  });

  undoBtn?.addEventListener('click', () => {
    if (strokes.length === 0) return;
    strokes.pop();
    redrawStrokes();
  });

  clearBtn?.addEventListener('click', () => {
    strokes.length = 0;
    redrawStrokes();
  });

  launchRoomBtn?.addEventListener('click', () => {
    deps.onOpenMeetingModal();
  });

  // 6. Real Instant Meeting Link Builder
  const linkTitleInput = document.getElementById('stage-link-title') as HTMLInputElement | null;
  const linkOutput = document.getElementById('stage-link-output');
  const linkRegenBtn = document.getElementById('stage-link-regen');
  const linkCopyBtn = document.getElementById('stage-link-copy');
  const linkOpenBtn = document.getElementById('stage-link-open');

  let currentRoomId = generateMeetingRoomId();

  const renderBuiltLink = () => {
    const title = cleanMeetingTitle(linkTitleInput?.value || '');
    const origin = typeof window !== 'undefined' ? window.location.origin : undefined;
    const url = buildInstantMeetingUrl(currentRoomId, title, origin);
    if (linkOutput) {
      linkOutput.textContent = url;
    }
    return { url, title };
  };

  if (linkTitleInput) {
    renderBuiltLink();
    linkTitleInput.addEventListener('input', () => renderBuiltLink());
  }

  linkRegenBtn?.addEventListener('click', () => {
    currentRoomId = generateMeetingRoomId();
    renderBuiltLink();
  });

  linkCopyBtn?.addEventListener('click', async () => {
    const { url } = renderBuiltLink();
    const ok = await deps.copyText(url);
    if (ok && linkCopyBtn) {
      const prev = linkCopyBtn.textContent;
      linkCopyBtn.textContent = 'Copied';
      deps.onToast('Meeting link copied.');
      globalThis.setTimeout(() => {
        if (linkCopyBtn.textContent === 'Copied') {
          linkCopyBtn.textContent = prev || 'Copy link';
        }
      }, 1600);
    }
  });

  linkOpenBtn?.addEventListener('click', () => {
    const { title } = renderBuiltLink();
    deps.onOpenRoom(currentRoomId, title || 'Bitacorner Room');
  });

  // 7. Interactive Video Story Preview (uses existing generated assets only)
  const storyImg = document.getElementById('stage-story-img') as HTMLImageElement | null;
  const storyTitle = document.getElementById('stage-story-title');
  const storyCaption = document.getElementById('stage-story-caption');
  const storyCounter = document.getElementById('stage-story-counter');
  const storyPrev = document.getElementById('stage-story-prev');
  const storyNext = document.getElementById('stage-story-next');
  const storyExplore = document.getElementById('stage-story-explore');
  const storyDots = Array.from(stageRoot.querySelectorAll<HTMLButtonElement>('[data-story-index]'));

  let storyIdx = 0;

  const renderStorySlide = (nextIdx: number) => {
    storyIdx = (nextIdx + STORY_SLIDES.length) % STORY_SLIDES.length;
    const slide = STORY_SLIDES[storyIdx];
    if (storyImg) {
      storyImg.classList.add('is-swapping');
      globalThis.setTimeout(() => {
        storyImg.src = slide.image;
        storyImg.alt = slide.alt;
        storyImg.classList.remove('is-swapping');
      }, prefersReduced ? 0 : 110);
    }
    if (storyTitle) storyTitle.textContent = slide.title;
    if (storyCaption) storyCaption.textContent = slide.caption;
    if (storyCounter) storyCounter.textContent = `${slide.index} / 0${STORY_SLIDES.length}`;
    storyDots.forEach((dot, i) => {
      const active = i === storyIdx;
      dot.classList.toggle('is-active', active);
      dot.setAttribute('aria-pressed', String(active));
    });
  };

  storyPrev?.addEventListener('click', () => renderStorySlide(storyIdx - 1));
  storyNext?.addEventListener('click', () => renderStorySlide(storyIdx + 1));
  storyDots.forEach((dot) => {
    dot.addEventListener('click', () => {
      const idx = Number(dot.dataset.storyIndex);
      if (Number.isFinite(idx)) renderStorySlide(idx);
    });
  });
  storyExplore?.addEventListener('click', () => deps.onOpenPreview());

  // 8. Honest Local Direct Chat Composer Demo
  const chatForm = document.getElementById('stage-chat-form') as HTMLFormElement | null;
  const chatInput = document.getElementById('stage-chat-input') as HTMLInputElement | null;
  const chatList = document.getElementById('stage-chat-list');
  const chatClear = document.getElementById('stage-chat-clear');
  const chatSignIn = document.getElementById('stage-chat-signin');
  const quickPrompts = Array.from(stageRoot.querySelectorAll<HTMLButtonElement>('[data-chat-prompt]'));

  const appendDemoMessage = (text: string) => {
    if (!chatList) return;
    const clean = text.replace(/\s+/g, ' ').trim();
    if (!clean) return;

    const empty = chatList.querySelector('.stage-chat-empty');
    if (empty) empty.remove();

    const item = document.createElement('div');
    item.className = 'stage-chat-bubble';
    const body = document.createElement('div');
    body.className = 'stage-chat-text';
    body.textContent = clean;
    const meta = document.createElement('div');
    meta.className = 'stage-chat-meta';
    meta.textContent = 'Sending locally…';
    item.appendChild(body);
    item.appendChild(meta);
    chatList.appendChild(item);
    chatList.scrollTop = chatList.scrollHeight;

    globalThis.setTimeout(() => {
      meta.textContent = 'Previewed on this device · Sign in to send live';
    }, 320);
  };

  chatForm?.addEventListener('submit', (ev) => {
    ev.preventDefault();
    if (!chatInput) return;
    appendDemoMessage(chatInput.value);
    chatInput.value = '';
    chatInput.focus();
  });

  quickPrompts.forEach((btn) => {
    btn.addEventListener('click', () => {
      const prompt = btn.dataset.chatPrompt || '';
      appendDemoMessage(prompt);
    });
  });

  chatClear?.addEventListener('click', () => {
    if (!chatList) return;
    chatList.innerHTML = '';
    const empty = document.createElement('div');
    empty.className = 'stage-chat-empty';
    empty.textContent = 'Type a message or pick a starter below to preview the composer.';
    chatList.appendChild(empty);
  });

  chatSignIn?.addEventListener('click', () => deps.onSignIn());

  // Keep landing progress accurate whenever the landing screen becomes visible again
  const observer = new MutationObserver(() => {
    if (!loginScreen.classList.contains('hidden')) {
      requestAnimationFrame(() => {
        updateProgress();
        resizeCanvas();
      });
    }
  });
  observer.observe(loginScreen, { attributes: true, attributeFilter: ['class'] });
}
