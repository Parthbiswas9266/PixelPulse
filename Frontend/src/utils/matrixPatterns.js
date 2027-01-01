export const MATRIX_SIZE = 8;
export const PIXEL_COUNT = 64;

export const STUDIO_SWATCHES = [
  '#38bdf8', // Sky Light
  '#0ea5e9', // Sky Bright
  '#3b82f6', // Blue
  '#6366f1', // Indigo
  '#a855f7', // Purple
  '#ec4899', // Pink
  '#f43f5e', // Rose
  '#f97316', // Orange
  '#facc15', // Yellow
  '#22c55e', // Green
  '#14b8a6', // Teal
  '#ffffff', // White
];

export const CHIME_STYLES = [
  'Soft Double Beep',
  'Retro Pixel Chime',
  'Ascending Triad',
  'Single Crisp Ping',
];

export function createEmptyFrame() {
  return Array(PIXEL_COUNT).fill('');
}

export function cloneFrame(frame) {
  return Array.isArray(frame)
    ? Array.from({ length: PIXEL_COUNT }, (_, i) => frame[i] || '')
    : createEmptyFrame();
}

/**
 * Encodes an 8x8 pixel array (64 entries) to a compact 384-char RGB hex string.
 */
export function encodeFrameToHex384(frame) {
  return Array.from({ length: PIXEL_COUNT }, (_, i) => {
    const color = (frame?.[i] || '').trim().replace('#', '');
    if (/^[0-9a-fA-F]{6}$/.test(color)) return color.toLowerCase();
    return '000000';
  }).join('');
}

/**
 * Decodes a 384-char RGB hex string back into a 64-entry color array.
 */
export function decodeHex384ToFrame(hexString) {
  if (!hexString || typeof hexString !== 'string' || hexString.length < 384) {
    return createEmptyFrame();
  }
  const frame = [];
  for (let i = 0; i < PIXEL_COUNT; i += 1) {
    const chunk = hexString.slice(i * 6, i * 6 + 6).toLowerCase();
    frame.push(chunk === '000000' ? '' : `#${chunk}`);
  }
  return frame;
}

function buildFromMap(rows, palette) {
  const frame = createEmptyFrame();
  for (let r = 0; r < Math.min(8, rows.length); r += 1) {
    const line = rows[r];
    for (let c = 0; c < Math.min(8, line.length); c += 1) {
      const ch = line[c];
      if (ch !== '.' && palette[ch]) {
        frame[r * 8 + c] = palette[ch];
      }
    }
  }
  return frame;
}

export const DEFAULT_SLOTS = [
  {
    id: 1,
    name: 'Pulse Core',
    fps: 2,
    frames: [
      buildFromMap(
        [
          '...bb...',
          '..bbbb..',
          '.bbabbb.',
          'bbabbabb',
          'bbaaaabb',
          '.bbabbb.',
          '..bbbb..',
          '...bb...',
        ],
        { a: '#38bdf8', b: '#0284c7' }
      ),
      buildFromMap(
        [
          '........',
          '...bb...',
          '..baab..',
          '.baccab.',
          '.baccab.',
          '..baab..',
          '...bb...',
          '........',
        ],
        { a: '#38bdf8', b: '#0284c7', c: '#7dd3fc' }
      ),
    ],
  },
  {
    id: 2,
    name: 'Beating Heart',
    fps: 2,
    frames: [
      buildFromMap(
        [
          '........',
          '.rr..rr.',
          'rrrrrrrr',
          'rrprrrrr',
          '.rrrrrr.',
          '..rrrr..',
          '...rr...',
          '........',
        ],
        { r: '#f43f5e', p: '#fda4af' }
      ),
      buildFromMap(
        [
          '........',
          '........',
          '..rr.rr.',
          '.rrrrrr.',
          '.rrrrrr.',
          '..rrrr..',
          '...rr...',
          '........',
        ],
        { r: '#e11d48' }
      ),
    ],
  },
  {
    id: 3,
    name: 'Green Alien',
    fps: 3,
    frames: [
      buildFromMap(
        [
          '.g....g.',
          '..g..g..',
          '.gggggg.',
          'gg.gg.gg',
          'gggggggg',
          'g.gggg.g',
          'g.g..g.g',
          '..gg.g..',
        ],
        { g: '#22c55e' }
      ),
      buildFromMap(
        [
          '..g..g..',
          'g..gg..g',
          'g.gggg.g',
          'gg.gg.gg',
          'gggggggg',
          '.gggggg.',
          '..g..g..',
          '.g....g.',
        ],
        { g: '#4ade80' }
      ),
    ],
  },
  {
    id: 4,
    name: 'Rain Cloud',
    fps: 2,
    frames: [
      buildFromMap(
        [
          '..wwww..',
          '.wwwwww.',
          'wwwwwwww',
          '.wwwwww.',
          '.c..c..c',
          '........',
          '..c..c..',
          '........',
        ],
        { w: '#e2e8f0', c: '#38bdf8' }
      ),
      buildFromMap(
        [
          '..wwww..',
          '.wwwwww.',
          'wwwwwwww',
          '.wwwwww.',
          '........',
          '.c..c..c',
          '........',
          '..c..c..',
        ],
        { w: '#cbd5e1', c: '#0ea5e9' }
      ),
    ],
  },
  {
    id: 5,
    name: 'Rocket Launch',
    fps: 3,
    frames: [
      buildFromMap(
        [
          '...ww...',
          '..wwww..',
          '..wbbw..',
          '..wwww..',
          '.rwwwwr.',
          '.r.ww.r.',
          '...oo...',
          '...yy...',
        ],
        { w: '#f8fafc', b: '#38bdf8', r: '#f43f5e', o: '#f97316', y: '#facc15' }
      ),
      buildFromMap(
        [
          '...ww...',
          '..wwww..',
          '..wbbw..',
          '..wwww..',
          '.rwwwwr.',
          '.r.ww.r.',
          '...yy...',
          '..o..o..',
        ],
        { w: '#f8fafc', b: '#0ea5e9', r: '#e11d48', o: '#f97316', y: '#fde047' }
      ),
    ],
  },
];

// Compact 2-column x 3-row digits for crisp 8x8 HH / MM clock rendering
// (mirrors the sky-cyan top / indigo bottom aesthetic in the mockups)
const CLOCK_GLYPHS_2X3 = {
  '0': ['11', '11', '11'],
  '1': ['01', '01', '01'],
  '2': ['11', '01', '10'],
  '3': ['11', '01', '11'],
  '4': ['10', '11', '01'],
  '5': ['10', '11', '01'],
  '6': ['10', '11', '11'],
  '7': ['11', '01', '01'],
  '8': ['11', '11', '11'],
  '9': ['11', '11', '01'],
};

const CLOCK_GLYPHS_3X3 = {
  '0': ['111', '101', '111'],
  '1': ['010', '010', '010'],
  '2': ['111', '011', '110'],
  '3': ['111', '011', '111'],
  '4': ['101', '111', '001'],
  '5': ['111', '110', '011'],
  '6': ['100', '111', '111'],
  '7': ['111', '001', '010'],
  '8': ['111', '111', '111'],
  '9': ['111', '111', '001'],
};

function drawGlyph(frame, glyph, startRow, startCol, color) {
  for (let r = 0; r < glyph.length; r += 1) {
    for (let c = 0; c < glyph[r].length; c += 1) {
      if (glyph[r][c] === '1') {
        const idx = (startRow + r) * 8 + (startCol + c);
        if (idx >= 0 && idx < 64) {
          frame[idx] = color;
        }
      }
    }
  }
}

/**
 * Computes current IST (UTC+05:30) hours/minutes/seconds regardless of host timezone.
 */
export function getIstParts(date = new Date(), is24Hour = true) {
  const utcMs = date.getTime() + date.getTimezoneOffset() * 60000;
  const ist = new Date(utcMs + 5.5 * 3600000);
  const rawHours = ist.getHours();
  const minutes = ist.getMinutes();
  const seconds = ist.getSeconds();
  const period = rawHours >= 12 ? 'PM' : 'AM';
  const displayHours = is24Hour ? rawHours : rawHours % 12 || 12;

  return {
    hh: String(displayHours).padStart(2, '0'),
    mm: String(minutes).padStart(2, '0'),
    ss: String(seconds).padStart(2, '0'),
    period,
    formatted: is24Hour
      ? `${String(rawHours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
      : `${String(displayHours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')} ${period}`,
  };
}

/**
 * Renders an 8x8 live IST clock frame:
 * - Hours on rows 0..2 in sky cyan (#38bdf8)
 * - Minutes on rows 4..6 in soft indigo (#818cf8)
 * - Subtle pulsing colon/seconds accent indicator
 */
export function renderClockFrame(date = new Date(), is24Hour = true) {
  const frame = createEmptyFrame();
  const { hh, mm, ss } = getIstParts(date, is24Hour);

  const hourColor = '#38bdf8';
  const minuteColor = '#818cf8';
  const blinkOn = Number(ss) % 2 === 0;

  const hLeft = CLOCK_GLYPHS_2X3[hh[0]] || CLOCK_GLYPHS_2X3['0'];
  const hRight = CLOCK_GLYPHS_2X3[hh[1]] || CLOCK_GLYPHS_2X3['0'];
  const mLeft = CLOCK_GLYPHS_3X3[mm[0]] || CLOCK_GLYPHS_3X3['0'];
  const mRight = CLOCK_GLYPHS_3X3[mm[1]] || CLOCK_GLYPHS_3X3['0'];

  // Slightly balanced spacing matching the mockup look
  drawGlyph(frame, hLeft, 0, 0, hourColor);
  drawGlyph(frame, hRight, 0, 3, hourColor);
  drawGlyph(frame, mLeft, 4, 0, minuteColor);
  drawGlyph(frame, mRight, 4, 5, minuteColor);

  // Use a clean 2-pixel side indicator on col 6-7 of hours for balance
  if (CLOCK_GLYPHS_2X3[hh[1]]) {
    drawGlyph(frame, hRight, 0, 6, blinkOn ? '#38bdf8' : '#0ea5e9');
    // Clear overlap at col 3-4 so we get crisp 3 distinct columns like mockup
    frame[0 * 8 + 3] = hRight[0][0] === '1' ? hourColor : '';
    frame[0 * 8 + 4] = hRight[0][1] === '1' ? hourColor : '';
  }

  return frame;
}

/**
 * Clean, deterministic 8x8 IST clock renderer (top HH in cyan, bottom MM in indigo)
 */
export function renderCleanClockFrame(date = new Date(), is24Hour = true) {
  const frame = createEmptyFrame();
  const { hh, mm } = getIstParts(date, is24Hour);

  const hourColor = '#38bdf8';
  const minColor = '#818cf8';

  // Top rows (0-2): 2 digits + 1-col breathing rhythm (matches screenshot aesthetic)
  drawGlyph(frame, CLOCK_GLYPHS_2X3[hh[0]] || CLOCK_GLYPHS_2X3['0'], 0, 0, hourColor);
  drawGlyph(frame, CLOCK_GLYPHS_2X3[hh[1]] || CLOCK_GLYPHS_2X3['0'], 0, 3, hourColor);
  // Subtle seconds pulse bar on cols 6-7 row 0..2
  const secProgress = Math.ceil((date.getSeconds() / 60) * 3);
  for (let r = 0; r < 3; r += 1) {
    if (r < secProgress) {
      frame[r * 8 + 6] = '#0ea5e9';
      frame[r * 8 + 7] = '#38bdf8';
    } else {
      frame[r * 8 + 6] = '#0284c7';
      frame[r * 8 + 7] = '#0ea5e9';
    }
  }

  // Bottom rows (4-6): minutes digits cleanly separated
  drawGlyph(frame, CLOCK_GLYPHS_2X3[mm[0]] || CLOCK_GLYPHS_2X3['0'], 4, 0, minColor);
  drawGlyph(frame, CLOCK_GLYPHS_2X3[mm[1]] || CLOCK_GLYPHS_2X3['0'], 4, 3, minColor);
  drawGlyph(frame, CLOCK_GLYPHS_2X3[String(date.getSeconds() % 10)], 4, 6, '#6366f1');

  return frame;
}

/**
 * Renders a Pomodoro countdown progress ring & center indicator in rose (#f43f5e).
 */
export function renderPomodoroFrame(secondsRemaining, totalSeconds = 1500, isRunning = false) {
  const frame = createEmptyFrame();
  const ratio = Math.max(0, Math.min(1, secondsRemaining / Math.max(1, totalSeconds)));
  const litRows = Math.ceil(ratio * 8);

  // Fill from bottom up like a sleek sandglass/bar
  for (let r = 7; r >= 8 - litRows; r -= 1) {
    for (let c = 1; c <= 6; c += 1) {
      const isTopEdge = r === 8 - litRows;
      frame[r * 8 + c] = isTopEdge && isRunning ? '#fda4af' : r % 2 === 0 ? '#f43f5e' : '#e11d48';
    }
  }

  // Corner focus LEDs
  const accent = isRunning ? '#fb7185' : '#9f1239';
  frame[0] = accent;
  frame[7] = accent;
  frame[56] = accent;
  frame[63] = accent;

  return frame;
}

/**
 * Formats seconds into compact uptime string (e.g. "4d 12h" or "12m 40s").
 */
export function formatUptime(seconds) {
  if (typeof seconds !== 'number' || Number.isNaN(seconds) || seconds < 0) {
    return '—';
  }
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m ${Math.floor(seconds % 60)}s`;
}

export function formatTimer(totalSec) {
  const s = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

/**
 * Generates an 8x8 animation from a text prompt for Sandbox demo mode.
 */
export function generateSandboxAnimation(prompt) {
  const p = (prompt || '').toLowerCase();

  if (p.includes('alien') || p.includes('green') || p.includes('space')) {
    return {
      name: 'Green Alien',
      fps: 3,
      frames: DEFAULT_SLOTS[2].frames.map(cloneFrame),
    };
  }
  if (p.includes('rain') || p.includes('cloud') || p.includes('weather')) {
    return {
      name: 'Rain Cloud',
      fps: 2,
      frames: DEFAULT_SLOTS[3].frames.map(cloneFrame),
    };
  }
  if (p.includes('rocket') || p.includes('launch') || p.includes('ship')) {
    return {
      name: 'Rocket Launch',
      fps: 3,
      frames: DEFAULT_SLOTS[4].frames.map(cloneFrame),
    };
  }
  if (p.includes('heart') || p.includes('love') || p.includes('pulse')) {
    return {
      name: 'Beating Heart',
      fps: 2,
      frames: DEFAULT_SLOTS[1].frames.map(cloneFrame),
    };
  }
  if (p.includes('smile') || p.includes('happy') || p.includes('face')) {
    return {
      name: 'Pixel Smile',
      fps: 2,
      frames: [
        buildFromMap(
          [
            '..yyyy..',
            '.yyyyyy.',
            'yy.yy.yy',
            'yyyyyyyy',
            'yy.yy.yy',
            'yyy..yyy',
            '.yyyyyy.',
            '..yyyy..',
          ],
          { y: '#facc15' }
        ),
        buildFromMap(
          [
            '..yyyy..',
            '.yyyyyy.',
            'yy.yy.yy',
            'yyyyyyyy',
            'y.yyyy.y',
            'yy....yy',
            '.yyyyyy.',
            '..yyyy..',
          ],
          { y: '#fde047' }
        ),
      ],
    };
  }
  if (p.includes('fire') || p.includes('flame')) {
    return {
      name: 'Warm Flame',
      fps: 4,
      frames: [
        buildFromMap(
          [
            '....r...',
            '...rr...',
            '..roor..',
            '.rooyor.',
            '.royyor.',
            'rrooyorr',
            '.rroorr.',
            '..rrrr..',
          ],
          { r: '#f43f5e', o: '#f97316', y: '#facc15' }
        ),
        buildFromMap(
          [
            '...r....',
            '...rr...',
            '..roor..',
            '.rooyor.',
            'rroyyorr',
            '.rooyor.',
            '.rroorr.',
            '..rrrr..',
          ],
          { r: '#e11d48', o: '#fb923c', y: '#fde047' }
        ),
      ],
    };
  }

  // Deterministic colorful wave fallback based on prompt hash
  let hash = 0;
  for (let i = 0; i < p.length; i += 1) {
    hash = (hash * 31 + p.charCodeAt(i)) % 10000;
  }
  const c1 = STUDIO_SWATCHES[hash % STUDIO_SWATCHES.length];
  const c2 = STUDIO_SWATCHES[(hash + 3) % STUDIO_SWATCHES.length];

  const makeWave = (shift) => {
    const f = createEmptyFrame();
    for (let x = 0; x < 8; x += 1) {
      const y = Math.round(3.5 + Math.sin((x + shift) * 0.85) * 2.2);
      f[y * 8 + x] = c1;
      if (y + 1 < 8) f[(y + 1) * 8 + x] = c2;
    }
    return f;
  };

  return {
    name: prompt.trim().slice(0, 18) || 'AI Pulse',
    fps: 3,
    frames: [makeWave(0), makeWave(2), makeWave(4)],
  };
}

/**
 * Generates a random 10-minute one-time pairing code formatted as XXXX-XXXX.
 */
export function generatePairingCodeString() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const pick = (len) =>
    Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `${pick(4)}-${pick(4)}`;
}

/**
 * Plays a gentle Web Audio API preview matching the selected GPIO 4 buzzer chime style.
 */
export function playChimePreview(style = 'Soft Double Beep') {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const beep = (freq, start, duration, gainVal = 0.08) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = style === 'Retro Pixel Chime' ? 'square' : 'sine';
      osc.frequency.setValueAtTime(freq, now + start);
      gain.gain.setValueAtTime(0.001, now + start);
      gain.gain.exponentialRampToValueAtTime(gainVal, now + start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + duration + 0.02);
    };

    if (style === 'Soft Double Beep') {
      beep(660, 0, 0.11, 0.08);
      beep(880, 0.14, 0.14, 0.08);
    } else if (style === 'Retro Pixel Chime') {
      beep(523.25, 0, 0.07, 0.04);
      beep(659.25, 0.08, 0.07, 0.04);
      beep(783.99, 0.16, 0.07, 0.04);
      beep(1046.5, 0.24, 0.16, 0.04);
    } else if (style === 'Ascending Triad') {
      beep(440, 0, 0.12, 0.07);
      beep(554.37, 0.12, 0.12, 0.07);
      beep(659.25, 0.24, 0.22, 0.07);
    } else {
      beep(987.77, 0, 0.16, 0.08);
    }
  } catch {
    // Audio playback may be blocked if user hasn't interacted yet.
  }
}
