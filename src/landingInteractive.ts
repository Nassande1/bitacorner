import { buildInstantMeetingUrl, cleanMeetingTitle, generateMeetingRoomId } from './meetingLinkUtils';

export interface LandingInteractiveDeps {
  onOpenMeetingModal: () => void;
  onOpenRoom: (roomId: string, title: string) => void;
  onOpenPreview: () => void;
  onSignIn: () => void;
  copyText: (text: string) => Promise<boolean>;
  onToast: (message: string) => void;
}

type StageTabId = 'whiteboard' | 'sparks' | 'link' | 'chat';
type BoardTemplate = 'blank' | 'mindmap' | 'weekly' | 'grid';
type LandingLang = 'en' | 'lg';

interface SparkItem {
  index: string;
  roomTitle: string;
  image: string;
  alt: string;
  copy: Record<LandingLang, { label: string; title: string; caption: string }>;
}

const SPARKS: ReadonlyArray<SparkItem> = [
  {
    index: '01',
    roomTitle: 'Kampala Courtyard Meetup',
    image: '/src/assets/images/spark_kampala_meetup_1797974241449.jpg',
    alt: 'Creators seated together at a sunlit Kampala courtyard meetup',
    copy: {
      en: {
        label: 'Courtyard Meetup',
        title: 'Kampala Courtyard Meetup',
        caption:
          'Bring local designers, founders, and makers together over coffee — pin the spot on Google Maps and share a live Bitacorner room link.',
      },
      lg: {
        label: 'Enkuŋŋaana y’e Kampala',
        title: 'Enkuŋŋaana y’Abakola e Kampala',
        caption:
          'Kuŋŋaanya abakozi, bannakampuni n’abakugu mu kifo kimu — teeka ekifo ku Google Maps ogabe ne link y’olukiiko mu Bitacorner.',
      },
    },
  },
  {
    index: '02',
    roomTitle: 'Acoustic Studio Jam',
    image: '/src/assets/images/spark_music_studio_1797974242211.jpg',
    alt: 'Two music creators collaborating in a bright wood-paneled home studio',
    copy: {
      en: {
        label: 'Studio Jam',
        title: 'Acoustic Studio Jam',
        caption:
          'Share rehearsal cuts, trade feedback in private video rooms, and publish up to 60-minute session videos right on your Timeline.',
      },
      lg: {
        label: 'Omuziki mu Studio',
        title: 'Okuteesa n’Okuyimba mu Studio',
        caption:
          'Gaba amaloboozi n’obudde bwa studio, yogere mu video rooms ez’ekyama, era oteeke vidiyo za ddakiika 60 ku Timeline.',
      },
    },
  },
  {
    index: '03',
    roomTitle: 'Weekend Design Sprint',
    image: '/src/assets/images/spark_design_sprint_1797974242038.jpg',
    alt: 'Tablet stylus sketching wireframes on a bright oak table',
    copy: {
      en: {
        label: 'Design Sprint',
        title: 'Weekend Design Sprint',
        caption:
          'Sketch flows together on the whiteboard, vote with quick reactions, and turn rough ideas into concrete next steps.',
      },
      lg: {
        label: 'Design Sprint',
        title: 'Design Sprint ya Wiikendi',
        caption:
          'Kuba ennyiriri n’ebiteeso wamu ku whiteboard, kwata reactions ez’amangu, era ofuule ebirowoozo ebintu bya ddala.',
      },
    },
  },
];

const LANDING_COPY: Record<
  LandingLang,
  {
    heroTitle: string;
    heroTagline: string;
    tryTitle: string;
    trySubtitle: string;
    tabs: Record<StageTabId, string>;
    templateLabel: string;
    templates: Record<BoardTemplate, string>;
    boardHint: string;
    undo: string;
    clear: string;
    startRealRoom: string;
    surprise: string;
    next: string;
    openSparkRoom: string;
    linkLabel: string;
    linkNote: string;
    linkAddressLabel: string;
    linkShareNote: string;
    regen: string;
    copyLink: string;
    copied: string;
    openRoomNow: string;
    chatEmpty: string;
    chatNote: string;
    chatPlaceholder: string;
    send: string;
    chatSignIn: string;
    soundOn: string;
    soundOff: string;
  }
> = {
  en: {
    heroTitle: 'Meet people who know.',
    heroTagline: 'Meet people. Share what you know. Grow together.',
    tryTitle: 'Try how Bitacorner feels',
    trySubtitle:
      'Sketch on the whiteboard, generate a real private meeting link, spin a meetup spark, or preview the composer right here.',
    tabs: {
      whiteboard: 'Whiteboard',
      sparks: 'Sparks',
      link: 'Meeting Link',
      chat: 'Direct Chat',
    },
    templateLabel: 'Template',
    templates: {
      blank: 'Blank',
      mindmap: 'Mind Map',
      weekly: 'Weekly Plan',
      grid: 'Sketch Grid',
    },
    boardHint: 'Draw with your finger, mouse, or stylus',
    undo: 'Undo',
    clear: 'Clear',
    startRealRoom: 'Start Real Room',
    surprise: 'Surprise Me',
    next: 'Next',
    openSparkRoom: 'Open Room for This',
    linkLabel: 'Meeting title',
    linkNote:
      'Generates a native Bitacorner video room link with guest access and in-app chat — no external meeting apps required.',
    linkAddressLabel: 'Live room address',
    linkShareNote: 'Share this link with friends to join directly inside Bitacorner.',
    regen: 'New Code',
    copyLink: 'Copy Link',
    copied: 'Copied',
    openRoomNow: 'Open Room Now',
    chatEmpty: 'Type a message or pick a starter below to preview the composer.',
    chatNote: 'Local preview — messages stay on this device until you sign in.',
    chatPlaceholder: 'Write a preview message…',
    send: 'Send',
    chatSignIn: 'Sign in to Chat Live',
    soundOn: 'Sound On',
    soundOff: 'Sound Off',
  },
  lg: {
    heroTitle: 'Sanga abantu abamanyi.',
    heroTagline: 'Sisinkana abantu. Gaba ky’omanyi. Kula wamu nabo.',
    tryTitle: 'Gezaako engeri Bitacorner gy’ewuliramu',
    trySubtitle:
      'Kuba ku whiteboard, kola link y’olukiiko eya ddala, kyusa meetup sparks, oba gezaako obubaka wano.',
    tabs: {
      whiteboard: 'Whiteboard',
      sparks: 'Sparks',
      link: 'Link y’Olukiiko',
      chat: 'Obubaka',
    },
    templateLabel: 'Ekika',
    templates: {
      blank: 'Kyerere',
      mindmap: 'Mind Map',
      weekly: 'Enteekateeka',
      grid: 'Grid',
    },
    boardHint: 'Kuba n’olugalo oba mouse wano',
    undo: 'Ddayo',
    clear: 'Sangula',
    startRealRoom: 'Tandika Olukiiko',
    surprise: 'Nnyumisaamu',
    next: 'Eddako',
    openSparkRoom: 'Ggulawo Olukiiko luno',
    linkLabel: 'Erinnya ly’olukiiko',
    linkNote:
      'Kikola link ya Bitacorner ey’olukiiko n’obubaka munda mu app — tewali Zoom oba link ndala.',
    linkAddressLabel: 'Endagiriro y’olukiiko',
    linkShareNote: 'Gaba link eno ne mikwano gyo bayingire butereevu mu Bitacorner.',
    regen: 'Code Empya',
    copyLink: 'Koppa Link',
    copied: 'Ekoppiddwa',
    openRoomNow: 'Ggulawo Kati',
    chatEmpty: 'Wandiika obubaka oba londa eky’okutandika wansi ogezeeko.',
    chatNote: 'Kino kya kugezesa — obubaka busigala ku ssimu eno okutuusa ng’oyingidde.',
    chatPlaceholder: 'Wandiika obubaka bw’okugezesa…',
    send: 'Weereza',
    chatSignIn: 'Yingira Oweereze Live',
    soundOn: 'Edoboozi On',
    soundOff: 'Edoboozi Off',
  },
};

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

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const supportsHover =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;

  let activeLang: LandingLang = 'en';
  let soundEnabled = true;
  let audioCtx: AudioContext | null = null;

  const playCue = (freq: number, durationMs = 70, gainPeak = 0.03) => {
    if (!soundEnabled || typeof window === 'undefined') return;
    try {
      const AC =
        window.AudioContext ||
        (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') {
        void audioCtx.resume().catch(() => undefined);
      }
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + durationMs / 1000 + 0.02);
    } catch {
      // Ignore blocked audio contexts cleanly
    }
  };

  // 1. Compositor-only scroll progress bar
  const progressBar = document.getElementById('landing-scroll-progress');
  const updateProgress = () => {
    if (!progressBar) return;
    const maxScroll = Math.max(1, loginScreen.scrollHeight - loginScreen.clientHeight);
    const ratio = Math.min(1, Math.max(0, loginScreen.scrollTop / maxScroll));
    progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
  };
  loginScreen.addEventListener('scroll', updateProgress, { passive: true });
  updateProgress();

  // 2. Subtle pointer light-tracking sheen on desktop fine pointers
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

  // 3. Scroll-reveal that always falls back to visible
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
    globalThis.setTimeout(() => {
      revealEls.forEach((el) => el.classList.add('is-revealed'));
    }, 1200);
  }

  // 4. Floating reaction bursts (capped, compositor-only)
  const spawnReaction = (emoji: string, target: 'board' | 'spark') => {
    playCue(target === 'board' ? 620 : 540, 80, 0.025);
    if (prefersReduced) return;
    const container = document.getElementById(
      target === 'board' ? 'stage-board-reactions' : 'stage-spark-reactions'
    );
    if (!container) return;
    while (container.childElementCount > 12) {
      container.firstElementChild?.remove();
    }
    const burst = document.createElement('span');
    burst.className = 'stage-floating-emoji';
    burst.textContent = emoji;
    const leftPct = 15 + Math.random() * 70;
    const driftPx = (Math.random() - 0.5) * 36;
    burst.style.left = `${leftPct.toFixed(1)}%`;
    burst.style.setProperty('--drift-x', `${driftPx.toFixed(1)}px`);
    container.appendChild(burst);
    globalThis.setTimeout(() => burst.remove(), 1150);
  };

  stageRoot.querySelectorAll<HTMLButtonElement>('[data-react]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const emoji = btn.dataset.react || '👏';
      const target = btn.dataset.reactTarget === 'spark' ? 'spark' : 'board';
      spawnReaction(emoji, target);
    });
  });

  // 5. Segmented Interactive Stage tabs with keyboard nav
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
    playCue(460, 55, 0.02);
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

  // 6. Interactive Whiteboard + Templates
  const canvas = document.getElementById('stage-whiteboard-canvas') as HTMLCanvasElement | null;
  const boardHint = document.getElementById('stage-board-hint');
  const clearBtn = document.getElementById('stage-board-clear');
  const undoBtn = document.getElementById('stage-board-undo');
  const launchRoomBtn = document.getElementById('stage-board-launch');
  const swatches = Array.from(stageRoot.querySelectorAll<HTMLButtonElement>('[data-ink-color]'));
  const templateBtns = Array.from(stageRoot.querySelectorAll<HTMLButtonElement>('[data-board-template]'));

  let activeColor = '#10b981';
  let activeSize = 4;
  let activeTemplate: BoardTemplate = 'blank';
  let drawing = false;
  let currentStroke: StrokeRecord | null = null;
  const strokes: StrokeRecord[] = [];

  const getCtx = () => canvas?.getContext('2d') ?? null;

  const drawTemplateLayer = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    if (activeTemplate === 'blank') return;
    ctx.save();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.18)';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.lineWidth = 1.5;
    const compact = w < 460;
    ctx.font = compact ? '600 10px "DM Sans", sans-serif' : '600 12px "DM Sans", sans-serif';
    ctx.textAlign = 'center';

    if (activeTemplate === 'mindmap') {
      const cx = w / 2;
      const cy = h / 2;
      const cw = compact ? 92 : 116;
      const ch = compact ? 36 : 44;
      const nw = compact ? 76 : 96;
      const nh = compact ? 30 : 36;
      const nodes = [
        { x: w * 0.22, y: h * 0.28, label: activeLang === 'lg' ? 'Ebirowoozo' : 'Ideas' },
        { x: w * 0.78, y: h * 0.28, label: activeLang === 'lg' ? 'Abantu' : 'People' },
        { x: w * 0.22, y: h * 0.74, label: activeLang === 'lg' ? 'Ekifo' : 'Location' },
        { x: w * 0.78, y: h * 0.74, label: activeLang === 'lg' ? 'Ekiddako' : 'Next Step' },
      ];
      ctx.beginPath();
      for (const n of nodes) {
        ctx.moveTo(cx, cy);
        ctx.lineTo(n.x, n.y);
      }
      ctx.stroke();
      ctx.fillStyle = 'rgba(16, 185, 129, 0.10)';
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.55)';
      ctx.beginPath();
      ctx.roundRect(cx - cw / 2, cy - ch / 2, cw, ch, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(6, 78, 59, 0.85)';
      ctx.fillText(activeLang === 'lg' ? 'Omulamwa' : 'Main Topic', cx, cy + 4);

      for (const n of nodes) {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
        ctx.beginPath();
        ctx.roundRect(n.x - nw / 2, n.y - nh / 2, nw, nh, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
        ctx.fillText(n.label, n.x, n.y + 4);
      }
    } else if (activeTemplate === 'weekly') {
      const cols =
        activeLang === 'lg'
          ? compact
            ? ['Bal', 'Lwk', 'Lws', 'Wknd']
            : ['Balaza', 'Lwakubiri', 'Lwakusatu', 'Wiikendi']
          : compact
            ? ['Mon–T', 'Wed', 'Thu–F', 'Wknd']
            : ['Mon–Tue', 'Wed', 'Thu–Fri', 'Weekend'];
      const pad = compact ? 10 : 16;
      const gap = compact ? 3 : 4;
      const colW = (w - pad * 2) / cols.length;
      for (let i = 0; i < cols.length; i++) {
        const x = pad + i * colW;
        ctx.strokeRect(x + gap, 18, colW - gap * 2, h - 36);
        ctx.fillText(cols[i], x + colW / 2, compact ? 36 : 38);
        ctx.beginPath();
        ctx.moveTo(x + gap, compact ? 44 : 48);
        ctx.lineTo(x + colW - gap, compact ? 44 : 48);
        ctx.stroke();
      }
    } else if (activeTemplate === 'grid') {
      const step = 36;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.1)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = step; x < w; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = step; y < h; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();
    }
    ctx.restore();
  };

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

    drawTemplateLayer(ctx, w, h);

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
      boardHint.classList.toggle('is-hidden', strokes.length > 0 || activeTemplate !== 'blank');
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
      playCue(520, 45, 0.02);
    });
  });

  templateBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.boardTemplate as BoardTemplate | undefined;
      if (!next) return;
      activeTemplate = next;
      templateBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      playCue(580, 60, 0.022);
      redrawStrokes();
    });
  });

  undoBtn?.addEventListener('click', () => {
    if (strokes.length === 0) return;
    strokes.pop();
    playCue(360, 45, 0.02);
    redrawStrokes();
  });

  clearBtn?.addEventListener('click', () => {
    strokes.length = 0;
    playCue(280, 65, 0.02);
    redrawStrokes();
  });

  launchRoomBtn?.addEventListener('click', () => {
    deps.onOpenMeetingModal();
  });

  // 7. Surprise Me Nano Banana Spark Gallery
  const storyImg = document.getElementById('stage-story-img') as HTMLImageElement | null;
  const storyTitle = document.getElementById('stage-story-title');
  const storyCaption = document.getElementById('stage-story-caption');
  const storyCounter = document.getElementById('stage-story-counter');
  const storyNext = document.getElementById('stage-story-next');
  const sparkSurprise = document.getElementById('stage-spark-surprise');
  const sparkOpenRoom = document.getElementById('stage-spark-open-room');
  const storyDots = Array.from(stageRoot.querySelectorAll<HTMLButtonElement>('[data-story-index]'));

  let storyIdx = 0;

  const renderSpark = (nextIdx: number, withCue = false) => {
    storyIdx = (nextIdx + SPARKS.length) % SPARKS.length;
    const item = SPARKS[storyIdx];
    const localized = item.copy[activeLang];
    if (storyImg) {
      storyImg.classList.add('is-swapping');
      globalThis.setTimeout(() => {
        storyImg.src = item.image;
        storyImg.alt = item.alt;
        storyImg.classList.remove('is-swapping');
      }, prefersReduced ? 0 : 110);
    }
    if (storyTitle) storyTitle.textContent = localized.title;
    if (storyCaption) storyCaption.textContent = localized.caption;
    if (storyCounter) storyCounter.textContent = `${item.index} / 0${SPARKS.length}`;
    storyDots.forEach((dot, i) => {
      const active = i === storyIdx;
      dot.classList.toggle('is-active', active);
      dot.setAttribute('aria-pressed', String(active));
      dot.textContent = SPARKS[i].copy[activeLang].label;
    });
    if (withCue) {
      playCue(660, 75, 0.025);
    }
  };

  storyNext?.addEventListener('click', () => renderSpark(storyIdx + 1, true));
  sparkSurprise?.addEventListener('click', () => {
    let pick = (storyIdx + 1 + Math.floor(Math.random() * (SPARKS.length - 1))) % SPARKS.length;
    if (pick === storyIdx) pick = (storyIdx + 1) % SPARKS.length;
    renderSpark(pick, true);
    spawnReaction('💡', 'spark');
  });
  storyDots.forEach((dot) => {
    dot.addEventListener('click', () => {
      const idx = Number(dot.dataset.storyIndex);
      if (Number.isFinite(idx)) renderSpark(idx, true);
    });
  });
  sparkOpenRoom?.addEventListener('click', () => {
    const item = SPARKS[storyIdx];
    const freshRoomId = generateMeetingRoomId();
    deps.onOpenRoom(freshRoomId, item.roomTitle);
  });

  // 8. Real Instant Meeting Link Builder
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
    if (linkOutput) linkOutput.textContent = url;
    return { url, title };
  };

  if (linkTitleInput) {
    renderBuiltLink();
    linkTitleInput.addEventListener('input', () => renderBuiltLink());
  }

  linkRegenBtn?.addEventListener('click', () => {
    currentRoomId = generateMeetingRoomId();
    playCue(540, 60, 0.02);
    renderBuiltLink();
  });

  linkCopyBtn?.addEventListener('click', async () => {
    const { url } = renderBuiltLink();
    const ok = await deps.copyText(url);
    if (ok && linkCopyBtn) {
      playCue(780, 90, 0.03);
      linkCopyBtn.textContent = LANDING_COPY[activeLang].copied;
      deps.onToast(activeLang === 'lg' ? 'Link ekoppiddwa.' : 'Meeting link copied.');
      globalThis.setTimeout(() => {
        if (linkCopyBtn) linkCopyBtn.textContent = LANDING_COPY[activeLang].copyLink;
      }, 1600);
    }
  });

  linkOpenBtn?.addEventListener('click', () => {
    const { title } = renderBuiltLink();
    deps.onOpenRoom(currentRoomId, title || 'Bitacorner Room');
  });

  // 9. Honest Local Direct Chat Composer Demo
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
    meta.textContent = activeLang === 'lg' ? 'Kuweerezebwa wano…' : 'Sending locally…';
    item.appendChild(body);
    item.appendChild(meta);
    chatList.appendChild(item);
    chatList.scrollTop = chatList.scrollHeight;
    playCue(640, 60, 0.022);

    globalThis.setTimeout(() => {
      meta.textContent =
        activeLang === 'lg'
          ? 'Kiragibwa ku ssimu eno · Yingira oweereze live'
          : 'Previewed on this device · Sign in to send live';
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
      appendDemoMessage(btn.dataset.chatPrompt || '');
    });
  });

  chatClear?.addEventListener('click', () => {
    if (!chatList) return;
    chatList.innerHTML = '';
    const empty = document.createElement('div');
    empty.className = 'stage-chat-empty';
    empty.id = 'stage-chat-empty';
    empty.textContent = LANDING_COPY[activeLang].chatEmpty;
    chatList.appendChild(empty);
  });

  chatSignIn?.addEventListener('click', () => deps.onSignIn());

  // 10. Language Toggle (English <-> Luganda) + Sound Toggle
  const soundToggle = document.getElementById('stage-sound-toggle');
  const langButtons = Array.from(loginScreen.querySelectorAll<HTMLButtonElement>('[data-landing-lang]'));

  const setText = (id: string, value: string) => {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  };

  const applyLanguage = (lang: LandingLang) => {
    activeLang = lang;
    const c = LANDING_COPY[lang];
    const heroTitle = loginScreen.querySelector('.landing-title');
    if (heroTitle) heroTitle.textContent = c.heroTitle;
    const heroTag = loginScreen.querySelector('.login-tagline');
    if (heroTag) heroTag.textContent = c.heroTagline;

    setText('landing-try-title', c.tryTitle);
    setText('landing-try-subtitle', c.trySubtitle);
    setText('stage-template-label', c.templateLabel);
    setText('stage-board-hint', c.boardHint);
    setText('stage-board-undo', c.undo);
    setText('stage-board-clear', c.clear);
    setText('stage-board-launch', c.startRealRoom);
    setText('stage-spark-surprise', c.surprise);
    setText('stage-story-next', c.next);
    setText('stage-spark-open-room', c.openSparkRoom);
    setText('stage-link-label', c.linkLabel);
    setText('stage-link-note', c.linkNote);
    setText('stage-link-address-label', c.linkAddressLabel);
    setText('stage-link-share-note', c.linkShareNote);
    setText('stage-link-regen', c.regen);
    setText('stage-link-copy', c.copyLink);
    setText('stage-link-open', c.openRoomNow);
    setText('stage-chat-empty', c.chatEmpty);
    setText('stage-chat-note', c.chatNote);
    setText('stage-chat-send', c.send);
    setText('stage-chat-clear', c.clear);
    setText('stage-chat-signin', c.chatSignIn);
    if (chatInput) chatInput.placeholder = c.chatPlaceholder;
    if (soundToggle) soundToggle.textContent = soundEnabled ? c.soundOn : c.soundOff;

    tabs.forEach((t) => {
      const key = t.dataset.stageTab as StageTabId | undefined;
      if (key) t.textContent = c.tabs[key];
    });
    templateBtns.forEach((b) => {
      const key = b.dataset.boardTemplate as BoardTemplate | undefined;
      if (key) b.textContent = c.templates[key];
    });
    langButtons.forEach((b) => {
      const active = b.dataset.landingLang === lang;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });

    renderSpark(storyIdx, false);
    redrawStrokes();
  };

  langButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const lang = btn.dataset.landingLang === 'lg' ? 'lg' : 'en';
      if (lang === activeLang) return;
      applyLanguage(lang);
      playCue(lang === 'lg' ? 720 : 540, 80, 0.028);
    });
  });

  soundToggle?.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    soundToggle.setAttribute('aria-pressed', String(soundEnabled));
    soundToggle.textContent = soundEnabled
      ? LANDING_COPY[activeLang].soundOn
      : LANDING_COPY[activeLang].soundOff;
    if (soundEnabled) playCue(680, 65, 0.025);
  });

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
