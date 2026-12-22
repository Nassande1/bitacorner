import { generateMeetingRoomId } from './meetingLinkUtils';

export interface AppDelightDeps {
  onOpenRoom: (roomId: string, title: string) => void;
  onToast: (message: string) => void;
}

type DelightLang = 'en' | 'lg';
type SketchTemplate = 'blank' | 'mindmap' | 'weekly' | 'grid';

interface DelightPrefs {
  lang: DelightLang;
  sound: boolean;
}

interface CornerSparkItem {
  id: string;
  roomTitle: string;
  image: string;
  alt: string;
  copy: Record<DelightLang, { label: string; title: string; prompt: string }>;
}

const PREFS_KEY = 'bc_delight_prefs_v1';

const CORNER_SPARKS: ReadonlyArray<CornerSparkItem> = [
  {
    id: 'kampala',
    roomTitle: 'Kampala Courtyard Meetup',
    image: '/src/assets/images/spark_kampala_meetup_1797974241449.jpg',
    alt: 'Creators gathered at a sunlit Kampala courtyard meetup',
    copy: {
      en: {
        label: 'Meetup',
        title: 'Kampala Courtyard Meetup',
        prompt: 'What local spot would you pick for coffee and ideas this week?',
      },
      lg: {
        label: 'Enkuŋŋaana',
        title: 'Enkuŋŋaana y’e Kampala',
        prompt: 'Kifo ki ky’ewandironze okusisinkana abantu mukuŋŋaane wiiki eno?',
      },
    },
  },
  {
    id: 'studio',
    roomTitle: 'Acoustic Studio Jam',
    image: '/src/assets/images/spark_music_studio_1797974242211.jpg',
    alt: 'Two creators collaborating inside a warm wood-paneled studio',
    copy: {
      en: {
        label: 'Studio',
        title: 'Acoustic Studio Jam',
        prompt: 'Got a draft song, podcast, or demo ready for quick feedback?',
      },
      lg: {
        label: 'Studio',
        title: 'Omuziki mu Studio',
        prompt: 'Olina akayimba oba demo gy’oyagala mikwano gyo bawulireko?',
      },
    },
  },
  {
    id: 'sprint',
    roomTitle: 'Weekend Design Sprint',
    image: '/src/assets/images/spark_design_sprint_1797974242038.jpg',
    alt: 'Wireframes and coffee cups on a sunlit oak table',
    copy: {
      en: {
        label: 'Sprint',
        title: 'Weekend Design Sprint',
        prompt: 'Sketch one bold idea on the board and share a live room link.',
      },
      lg: {
        label: 'Sprint',
        title: 'Design Sprint ya Wiikendi',
        prompt: 'Kuba ekirowoozo kimu ku whiteboard ogabe link y’olukiiko.',
      },
    },
  },
];

const COPY: Record<
  DelightLang,
  {
    sparkHeading: string;
    surprise: string;
    sketch: string;
    startRoom: string;
    soundOn: string;
    soundOff: string;
    sketchTitle: string;
    sketchSubtitle: string;
    sketchHint: string;
    templates: Record<SketchTemplate, string>;
    undo: string;
    clear: string;
    savePng: string;
    savedToast: string;
    close: string;
    openSparkRoom: string;
  }
> = {
  en: {
    sparkHeading: 'Corner Spark',
    surprise: 'Surprise',
    sketch: 'Sketch Pad',
    startRoom: 'Open Room',
    soundOn: 'Sound On',
    soundOff: 'Sound Off',
    sketchTitle: 'Quick Sketch Pad',
    sketchSubtitle: 'Draw an idea, pick a layout, save a PNG, or jump straight into a live room.',
    sketchHint: 'Draw with your finger, mouse, or stylus',
    templates: {
      blank: 'Blank',
      mindmap: 'Mind Map',
      weekly: 'Weekly Plan',
      grid: 'Grid',
    },
    undo: 'Undo',
    clear: 'Clear',
    savePng: 'Save PNG',
    savedToast: 'Sketch saved as PNG',
    close: 'Close',
    openSparkRoom: 'Start Live Room',
  },
  lg: {
    sparkHeading: 'Ekirowoozo ky’Olunaku',
    surprise: 'Kyusa',
    sketch: 'Kuba',
    startRoom: 'Olukiiko',
    soundOn: 'Edoboozi On',
    soundOff: 'Edoboozi Off',
    sketchTitle: 'Quick Sketch Pad',
    sketchSubtitle: 'Kuba ekirowoozo, londa ekika, tereka ekifaananyi, oba tandika olukiiko.',
    sketchHint: 'Kuba n’olugalo oba mouse wano',
    templates: {
      blank: 'Kyerere',
      mindmap: 'Mind Map',
      weekly: 'Enteekateeka',
      grid: 'Grid',
    },
    undo: 'Ddayo',
    clear: 'Sangula',
    savePng: 'Tereka PNG',
    savedToast: 'Ekifaananyi kiterekeddwa nga PNG',
    close: 'Ggalawo',
    openSparkRoom: 'Tandika Olukiiko',
  },
};

function loadPrefs(): DelightPrefs {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DelightPrefs>;
      return {
        lang: parsed.lang === 'lg' ? 'lg' : 'en',
        sound: typeof parsed.sound === 'boolean' ? parsed.sound : true,
      };
    }
  } catch {
    // Ignore storage issues
  }
  return { lang: 'en', sound: true };
}

function savePrefs(prefs: DelightPrefs): void {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage issues
  }
}

interface StrokePoint {
  x: number;
  y: number;
}

interface StrokeRecord {
  color: string;
  size: number;
  points: StrokePoint[];
}

export function initAppDelight(deps: AppDelightDeps): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const prefs = loadPrefs();
  let sparkIndex = Math.floor(Math.random() * CORNER_SPARKS.length);
  let audioCtx: AudioContext | null = null;

  const playCue = (freq: number, durationMs = 65, gainPeak = 0.025) => {
    if (!prefs.sound) return;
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

  const spawnBurst = (layer: HTMLElement | null, emoji: string, count = 4) => {
    if (!layer || prefersReduced) return;
    const maxNodes = 12;
    while (layer.children.length >= maxNodes) {
      layer.firstElementChild?.remove();
    }
    const items = Math.max(1, Math.min(count, 6));
    for (let i = 0; i < items; i++) {
      const span = document.createElement('span');
      span.className = 'inside-floating-emoji';
      span.textContent = emoji;
      span.style.left = `${22 + Math.random() * 56}%`;
      span.style.bottom = `${10 + Math.random() * 16}%`;
      span.style.animationDelay = `${i * 55}ms`;
      span.style.setProperty('--drift-x', `${Math.round((Math.random() - 0.5) * 44)}px`);
      layer.appendChild(span);
      window.setTimeout(() => span.remove(), 1150);
    }
  };

  const spawnViewportBurst = (anchorEl: HTMLElement | null, emoji: string) => {
    if (prefersReduced || !anchorEl) return;
    const rect = anchorEl.getBoundingClientRect();
    let overlay = document.getElementById('inside-fx-layer');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'inside-fx-layer';
      overlay.className = 'inside-fx-layer';
      overlay.setAttribute('aria-hidden', 'true');
      document.body.appendChild(overlay);
    }
    for (let i = 0; i < 3; i++) {
      const span = document.createElement('span');
      span.className = 'inside-floating-emoji inside-floating-emoji-fixed';
      span.textContent = emoji;
      span.style.left = `${Math.round(rect.left + rect.width / 2 + (Math.random() - 0.5) * 28)}px`;
      span.style.top = `${Math.round(rect.top + Math.max(8, rect.height / 2))}px`;
      span.style.animationDelay = `${i * 45}ms`;
      span.style.setProperty('--drift-x', `${Math.round((Math.random() - 0.5) * 40)}px`);
      overlay.appendChild(span);
      window.setTimeout(() => span.remove(), 1050);
    }
  };

  // --- Corner Spark right-rail card ---
  const sparkHost = document.getElementById('aside-spark-card');

  const renderSparkCard = () => {
    if (!sparkHost) return;
    const c = COPY[prefs.lang];
    const item = CORNER_SPARKS[sparkIndex];
    const localized = item.copy[prefs.lang];

    sparkHost.innerHTML = `
      <div class="aside-spark-head">
        <h3>${c.sparkHeading}</h3>
        <div class="aside-spark-toggles">
          <button type="button" class="aside-mini-toggle" data-delight-lang="${prefs.lang === 'en' ? 'lg' : 'en'}" aria-label="Switch language">
            ${prefs.lang === 'en' ? 'LG' : 'EN'}
          </button>
          <button type="button" class="aside-mini-toggle ${prefs.sound ? 'is-on' : ''}" data-delight-sound aria-pressed="${prefs.sound}" aria-label="${prefs.sound ? c.soundOn : c.soundOff}" title="${prefs.sound ? c.soundOn : c.soundOff}">
            ${prefs.sound ? '♪' : '×'}
          </button>
        </div>
      </div>
      <div class="aside-spark-media">
        <img src="${item.image}" alt="${item.alt}" referrerpolicy="no-referrer" loading="lazy" onerror="this.style.display='none'">
        <div class="inside-reaction-layer" id="aside-spark-reactions" aria-hidden="true"></div>
        <div class="aside-spark-scrim">
          <div class="aside-spark-meta">${localized.label} · 0${sparkIndex + 1}/0${CORNER_SPARKS.length}</div>
          <div class="aside-spark-title">${localized.title}</div>
        </div>
      </div>
      <p class="aside-spark-prompt">${localized.prompt}</p>
      <div class="aside-spark-react-row" role="group" aria-label="Quick reactions">
        <button type="button" class="aside-react-btn" data-spark-react="👏" aria-label="Clap">👏</button>
        <button type="button" class="aside-react-btn" data-spark-react="💡" aria-label="Idea">💡</button>
        <button type="button" class="aside-react-btn" data-spark-react="🔥" aria-label="Fire">🔥</button>
        <button type="button" class="aside-mini-action" id="aside-spark-surprise">${c.surprise}</button>
      </div>
      <div class="aside-spark-ctas">
        <button type="button" class="btn" id="aside-spark-sketch">${c.sketch}</button>
        <button type="button" class="btn primary" id="aside-spark-room">${c.startRoom}</button>
      </div>
    `;

    sparkHost.querySelector('[data-delight-lang]')?.addEventListener('click', () => {
      prefs.lang = prefs.lang === 'en' ? 'lg' : 'en';
      savePrefs(prefs);
      playCue(prefs.lang === 'lg' ? 620 : 500, 55, 0.02);
      renderSparkCard();
    });

    sparkHost.querySelector('[data-delight-sound]')?.addEventListener('click', () => {
      prefs.sound = !prefs.sound;
      savePrefs(prefs);
      if (prefs.sound) playCue(660, 60, 0.025);
      renderSparkCard();
    });

    sparkHost.querySelectorAll<HTMLButtonElement>('[data-spark-react]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const emoji = btn.dataset.sparkReact || '👏';
        const layer = document.getElementById('aside-spark-reactions');
        spawnBurst(layer, emoji, 4);
        playCue(emoji === '🔥' ? 640 : emoji === '💡' ? 740 : 520, 65, 0.022);
      });
    });

    document.getElementById('aside-spark-surprise')?.addEventListener('click', () => {
      let next = sparkIndex;
      while (next === sparkIndex && CORNER_SPARKS.length > 1) {
        next = Math.floor(Math.random() * CORNER_SPARKS.length);
      }
      sparkIndex = next;
      playCue(580, 75, 0.024);
      renderSparkCard();
      spawnBurst(document.getElementById('aside-spark-reactions'), '✨', 3);
    });

    document.getElementById('aside-spark-sketch')?.addEventListener('click', () => {
      playCue(540, 50, 0.02);
      openSketchModal();
    });

    document.getElementById('aside-spark-room')?.addEventListener('click', () => {
      playCue(680, 65, 0.025);
      deps.onOpenRoom(generateMeetingRoomId(), item.roomTitle);
    });
  };

  renderSparkCard();

  // --- Quick Sketch Pad Modal (accessible on desktop & mobile) ---
  let sketchModalEl: HTMLElement | null = null;
  let sketchTemplate: SketchTemplate = 'mindmap';
  let sketchColor = '#10b981';
  let sketchSize = 4;
  const strokes: StrokeRecord[] = [];
  let isDrawing = false;
  let currentStroke: StrokeRecord | null = null;

  const drawSketchTemplate = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    if (sketchTemplate === 'blank') return;
    const isDark = document.documentElement.getAttribute('data-resolved-theme') === 'dark';
    ctx.save();
    ctx.strokeStyle = isDark ? 'rgba(238, 244, 241, 0.24)' : 'rgba(15, 23, 42, 0.18)';
    ctx.fillStyle = isDark ? 'rgba(238, 244, 241, 0.78)' : 'rgba(15, 23, 42, 0.48)';
    ctx.lineWidth = 1.5;
    const compact = w < 460;
    ctx.font = compact ? '600 10px system-ui, sans-serif' : '600 12px system-ui, sans-serif';
    ctx.textAlign = 'center';

    if (sketchTemplate === 'mindmap') {
      const cx = w / 2;
      const cy = h / 2;
      const cw = compact ? 92 : 116;
      const ch = compact ? 36 : 44;
      const nw = compact ? 74 : 96;
      const nh = compact ? 30 : 36;
      const nodes = [
        { x: w * 0.22, y: h * 0.26, label: prefs.lang === 'lg' ? 'Ebirowoozo' : 'Ideas' },
        { x: w * 0.78, y: h * 0.26, label: prefs.lang === 'lg' ? 'Abantu' : 'People' },
        { x: w * 0.22, y: h * 0.76, label: prefs.lang === 'lg' ? 'Ekifo' : 'Location' },
        { x: w * 0.78, y: h * 0.76, label: prefs.lang === 'lg' ? 'Ekiddako' : 'Next Step' },
      ];
      ctx.beginPath();
      for (const n of nodes) {
        ctx.moveTo(cx, cy);
        ctx.lineTo(n.x, n.y);
      }
      ctx.stroke();

      ctx.fillStyle = isDark ? 'rgba(16, 185, 129, 0.22)' : 'rgba(16, 185, 129, 0.11)';
      ctx.strokeStyle = isDark ? 'rgba(52, 211, 153, 0.7)' : 'rgba(16, 185, 129, 0.55)';
      ctx.beginPath();
      ctx.roundRect(cx - cw / 2, cy - ch / 2, cw, ch, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isDark ? '#a7f3d0' : 'rgba(6, 78, 59, 0.88)';
      ctx.fillText(prefs.lang === 'lg' ? 'Omulamwa' : 'Main Topic', cx, cy + 4);

      for (const n of nodes) {
        ctx.fillStyle = isDark ? '#1a2520' : '#ffffff';
        ctx.strokeStyle = isDark ? 'rgba(238, 244, 241, 0.28)' : 'rgba(15, 23, 42, 0.22)';
        ctx.beginPath();
        ctx.roundRect(n.x - nw / 2, n.y - nh / 2, nw, nh, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = isDark ? '#eef4f1' : 'rgba(15, 23, 42, 0.7)';
        ctx.fillText(n.label, n.x, n.y + 4);
      }
    } else if (sketchTemplate === 'weekly') {
      const cols =
        prefs.lang === 'lg'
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
    } else if (sketchTemplate === 'grid') {
      const step = 32;
      ctx.strokeStyle = isDark ? 'rgba(238, 244, 241, 0.12)' : 'rgba(15, 23, 42, 0.09)';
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

  const renderCanvasStrokes = (canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const isDark = document.documentElement.getAttribute('data-resolved-theme') === 'dark';
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.width / dpr;
    const h = canvas.height / dpr;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = isDark ? '#15201b' : '#fafdfb';
    ctx.fillRect(0, 0, w, h);

    // Subtle paper dot grid
    ctx.fillStyle = isDark ? 'rgba(238, 244, 241, 0.12)' : 'rgba(15, 23, 42, 0.08)';
    for (let x = 20; x < w; x += 24) {
      for (let y = 20; y < h; y += 24) {
        ctx.fillRect(x, y, 1.5, 1.5);
      }
    }

    drawSketchTemplate(ctx, w, h);

    for (const s of strokes) {
      if (s.points.length === 0) continue;
      ctx.strokeStyle = s.color;
      ctx.fillStyle = s.color;
      ctx.lineWidth = s.size;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (s.points.length === 1) {
        ctx.beginPath();
        ctx.arc(s.points[0].x * w, s.points[0].y * h, s.size / 2, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      ctx.beginPath();
      ctx.moveTo(s.points[0].x * w, s.points[0].y * h);
      for (let i = 1; i < s.points.length - 1; i++) {
        const curr = s.points[i];
        const next = s.points[i + 1];
        ctx.quadraticCurveTo(curr.x * w, curr.y * h, ((curr.x + next.x) / 2) * w, ((curr.y + next.y) / 2) * h);
      }
      const last = s.points[s.points.length - 1];
      ctx.lineTo(last.x * w, last.y * h);
      ctx.stroke();
    }
    ctx.restore();
    const hint = sketchModalEl?.querySelector('#corner-sketch-hint');
    if (hint) {
      hint.classList.toggle('is-hidden', strokes.length > 0 || sketchTemplate !== 'blank');
    }
  };

  const closeSketchModal = () => {
    if (!sketchModalEl) return;
    sketchModalEl.remove();
    sketchModalEl = null;
  };

  const openSketchModal = () => {
    if (sketchModalEl) return;
    const c = COPY[prefs.lang];
    const overlay = document.createElement('div');
    overlay.className = 'corner-sketch-backdrop';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', c.sketchTitle);

    overlay.innerHTML = `
      <div class="corner-sketch-dialog">
        <div class="corner-sketch-head">
          <div>
            <h2>${c.sketchTitle}</h2>
            <p>${c.sketchSubtitle}</p>
          </div>
          <button type="button" class="btn" id="corner-sketch-close" aria-label="${c.close}">✕</button>
        </div>
        <div class="stage-template-row" role="group" aria-label="Sketch templates">
          <button type="button" class="stage-template-btn ${sketchTemplate === 'blank' ? 'is-active' : ''}" data-sk-tmpl="blank">${c.templates.blank}</button>
          <button type="button" class="stage-template-btn ${sketchTemplate === 'mindmap' ? 'is-active' : ''}" data-sk-tmpl="mindmap">${c.templates.mindmap}</button>
          <button type="button" class="stage-template-btn ${sketchTemplate === 'weekly' ? 'is-active' : ''}" data-sk-tmpl="weekly">${c.templates.weekly}</button>
          <button type="button" class="stage-template-btn ${sketchTemplate === 'grid' ? 'is-active' : ''}" data-sk-tmpl="grid">${c.templates.grid}</button>
        </div>
        <div class="corner-sketch-board-wrap">
          <canvas id="corner-sketch-canvas" class="corner-sketch-canvas" aria-label="${c.sketchTitle}"></canvas>
          <div class="stage-board-hint" id="corner-sketch-hint">${c.sketchHint}</div>
          <div class="inside-reaction-layer" id="corner-sketch-reactions" aria-hidden="true"></div>
        </div>
        <div class="stage-toolbar">
          <div class="stage-swatches" role="group" aria-label="Ink colors">
            <button type="button" class="stage-swatch ${sketchColor === '#10b981' ? 'is-selected' : ''}" data-sk-ink="#10b981" data-sk-size="4" aria-label="Emerald" style="--swatch:#10b981"></button>
            <button type="button" class="stage-swatch ${sketchColor === '#0f172a' ? 'is-selected' : ''}" data-sk-ink="#0f172a" data-sk-size="4" aria-label="Dark" style="--swatch:#0f172a"></button>
            <button type="button" class="stage-swatch ${sketchColor === '#2563eb' ? 'is-selected' : ''}" data-sk-ink="#2563eb" data-sk-size="4" aria-label="Blue" style="--swatch:#2563eb"></button>
            <button type="button" class="stage-swatch ${sketchColor === '#d97706' ? 'is-selected' : ''}" data-sk-ink="#d97706" data-sk-size="5" aria-label="Amber" style="--swatch:#d97706"></button>
            <div class="stage-react-group" role="group" aria-label="Reactions">
              <button type="button" class="stage-react-btn" data-sk-react="👏" aria-label="Clap">👏</button>
              <button type="button" class="stage-react-btn" data-sk-react="💡" aria-label="Idea">💡</button>
              <button type="button" class="stage-react-btn" data-sk-react="🔥" aria-label="Fire">🔥</button>
            </div>
          </div>
          <div class="stage-toolbar-actions">
            <button type="button" class="btn" id="corner-sketch-undo">${c.undo}</button>
            <button type="button" class="btn" id="corner-sketch-clear">${c.clear}</button>
            <button type="button" class="btn" id="corner-sketch-save">${c.savePng}</button>
            <button type="button" class="btn primary" id="corner-sketch-room">${c.openSparkRoom}</button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    sketchModalEl = overlay;

    const canvas = overlay.querySelector('#corner-sketch-canvas') as HTMLCanvasElement;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      renderCanvasStrokes(canvas);
    };
    window.requestAnimationFrame(resize);

    const getPt = (ev: PointerEvent): StrokePoint | null => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      return {
        x: Math.min(1, Math.max(0, (ev.clientX - rect.left) / rect.width)),
        y: Math.min(1, Math.max(0, (ev.clientY - rect.top) / rect.height)),
      };
    };

    canvas.addEventListener('pointerdown', (ev) => {
      const pt = getPt(ev);
      if (!pt) return;
      isDrawing = true;
      canvas.setPointerCapture?.(ev.pointerId);
      currentStroke = { color: sketchColor, size: sketchSize, points: [pt] };
      strokes.push(currentStroke);
      renderCanvasStrokes(canvas);
    });
    canvas.addEventListener('pointermove', (ev) => {
      if (!isDrawing || !currentStroke) return;
      const pt = getPt(ev);
      if (!pt) return;
      currentStroke.points.push(pt);
      renderCanvasStrokes(canvas);
    });
    const endDraw = (ev: PointerEvent) => {
      if (!isDrawing) return;
      isDrawing = false;
      currentStroke = null;
      canvas.releasePointerCapture?.(ev.pointerId);
    };
    canvas.addEventListener('pointerup', endDraw);
    canvas.addEventListener('pointercancel', endDraw);

    overlay.querySelectorAll<HTMLButtonElement>('[data-sk-tmpl]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.dataset.skTmpl as SketchTemplate | undefined;
        if (!next) return;
        sketchTemplate = next;
        overlay.querySelectorAll('[data-sk-tmpl]').forEach((b) => {
          b.classList.toggle('is-active', b === btn);
        });
        playCue(580, 50, 0.02);
        renderCanvasStrokes(canvas);
      });
    });

    overlay.querySelectorAll<HTMLButtonElement>('[data-sk-ink]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sketchColor = btn.dataset.skInk || '#10b981';
        sketchSize = Number(btn.dataset.skSize) || 4;
        overlay.querySelectorAll('[data-sk-ink]').forEach((b) => {
          b.classList.toggle('is-selected', b === btn);
        });
        playCue(520, 40, 0.018);
      });
    });

    overlay.querySelectorAll<HTMLButtonElement>('[data-sk-react]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const emoji = btn.dataset.skReact || '👏';
        spawnBurst(overlay.querySelector('#corner-sketch-reactions'), emoji, 4);
        playCue(emoji === '🔥' ? 660 : emoji === '💡' ? 760 : 520, 60, 0.022);
      });
    });

    overlay.querySelector('#corner-sketch-undo')?.addEventListener('click', () => {
      if (strokes.length === 0) return;
      strokes.pop();
      playCue(360, 45, 0.018);
      renderCanvasStrokes(canvas);
    });

    overlay.querySelector('#corner-sketch-clear')?.addEventListener('click', () => {
      strokes.length = 0;
      playCue(280, 55, 0.018);
      renderCanvasStrokes(canvas);
    });

    overlay.querySelector('#corner-sketch-save')?.addEventListener('click', () => {
      try {
        const url = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.download = `bitacorner-sketch-${Date.now()}.png`;
        link.href = url;
        link.click();
        playCue(720, 70, 0.025);
        deps.onToast(c.savedToast);
      } catch {
        deps.onToast('Could not export sketch.');
      }
    });

    overlay.querySelector('#corner-sketch-room')?.addEventListener('click', () => {
      const item = CORNER_SPARKS[sparkIndex];
      closeSketchModal();
      deps.onOpenRoom(generateMeetingRoomId(), item.roomTitle);
    });

    overlay.querySelector('#corner-sketch-close')?.addEventListener('click', closeSketchModal);
    overlay.addEventListener('click', (ev) => {
      if (ev.target === overlay) closeSketchModal();
    });
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape' && sketchModalEl) {
        closeSketchModal();
        window.removeEventListener('keydown', onKey);
      }
    };
    window.addEventListener('keydown', onKey);
  };

  // Wire right-rail Quick Sketch shortcut button
  document.getElementById('aside-open-sketch')?.addEventListener('click', () => {
    playCue(540, 50, 0.02);
    openSketchModal();
  });

  // Global delegated micro-interactions inside the app (tab transitions + celebratory bursts)
  const triggerContentEnter = () => {
    if (prefersReduced) return;
    const content = document.getElementById('content');
    if (!content) return;
    content.classList.remove('inside-view-enter');
    void content.offsetWidth;
    content.classList.add('inside-view-enter');
  };

  document.addEventListener('click', (ev) => {
    const target = ev.target as HTMLElement | null;
    if (!target) return;

    const tabBtn = target.closest<HTMLElement>('.tab[data-tab]');
    if (tabBtn) {
      playCue(480, 42, 0.015);
      window.setTimeout(triggerContentEnter, 0);
      return;
    }

    const mobileSketch = target.closest<HTMLElement>('[data-open-corner-sketch]');
    if (mobileSketch) {
      playCue(540, 50, 0.02);
      openSketchModal();
      return;
    }

    const mobileSpark = target.closest<HTMLElement>('[data-surprise-spark-room]');
    if (mobileSpark) {
      let next = sparkIndex;
      while (next === sparkIndex && CORNER_SPARKS.length > 1) {
        next = Math.floor(Math.random() * CORNER_SPARKS.length);
      }
      sparkIndex = next;
      const item = CORNER_SPARKS[sparkIndex];
      playCue(640, 65, 0.024);
      spawnViewportBurst(mobileSpark, '✨');
      deps.onToast(item.copy[prefs.lang].title);
      renderSparkCard();
      return;
    }

    const likeBtn = target.closest<HTMLElement>('[data-like]');
    if (likeBtn) {
      spawnViewportBurst(likeBtn, '❤️');
      playCue(660, 55, 0.02);
      return;
    }

    const inviteBtn = target.closest<HTMLElement>('#aside-invite-btn, #search-invite-friends-btn');
    if (inviteBtn) {
      spawnViewportBurst(inviteBtn, '🎉');
      playCue(590, 60, 0.02);
    }
  });
}
