// Israeli seasons: a soft color per month (approved palette), a matching
// "ink" color for the month title, and a very subtle animated layer
// (snow / petals / summer glints / falling leaves) for a little atmosphere.
import { useMemo } from 'react';

// Default month colors: "Earth & clay" — soft, close to the background.
// Winter stone-blue, spring sage, summer soft clay, autumn brown (Jan..Dec).
export const DEFAULT_MONTH_BG = ['#e1e6ec', '#e3e8e6', '#e2e9db', '#e7ebd8', '#ece9d6', '#f2e6d5', '#f3dfd2', '#f1dbd1', '#ede2d2', '#e8dccf', '#e5ded4', '#e4e7ea'];

// The person can pick their own color per month (Year view → color dot).
let custom: (string | null)[] = [];
export function setCustomMonthColors(list: (string | null)[] | undefined) {
  custom = list ?? [];
}

export type Season = 'winter' | 'spring' | 'summer' | 'autumn';
export function seasonOf(month: number): Season {
  if (month === 11 || month <= 1) return 'winter';
  if (month <= 4) return 'spring';
  if (month <= 7) return 'summer';
  return 'autumn';
}

// ---------------------------------------------------------------- color math

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export function mix(a: string, b: string, t: number) {
  const A = hex(a);
  const B = hex(b);
  return '#' + A.map((x, i) => Math.round(x + (B[i] - x) * t).toString(16).padStart(2, '0')).join('');
}

export function hexToHsl(h: string): [number, number, number] {
  const [r, g, b] = hex(h).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const sat = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const hue = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [hue * 60, sat, l];
}

export function hslToHex(h: number, s: number, l: number): string {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return '#' + [f(0), f(8), f(4)].map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
}

/** A readable "ink" in the same hue as a soft color: day numbers, Hebrew dates, titles. */
export function inkOf(bg: string, level: 'strong' | 'medium' | 'title' | 'titleDark'): string {
  const [h, s] = hexToHsl(bg);
  const sat = Math.min(0.55, Math.max(0.22, s * 1.4 + 0.12));
  const l = { strong: 0.28, medium: 0.42, title: 0.36, titleDark: 0.8 }[level];
  return hslToHex(h, sat, l);
}

// ---------------------------------------------------------------- per month / per day

/** A month's own color (custom if the person chose one). */
export function monthColor(month: number, _dark?: boolean) {
  return custom[month] || DEFAULT_MONTH_BG[month];
}
export function monthInk(month: number, dark: boolean) {
  return inkOf(monthColor(month), dark ? 'titleDark' : 'title');
}

const BLEND_DAYS = 4;
/**
 * A day's color: its month's own color, gently blending toward the
 * neighbouring month over the last / first 4 days. The last day of a month
 * and the 1st of the next meet at the same halfway color, so it flows.
 */
export function dayColor(d: Date, _dark?: boolean) {
  const m = d.getMonth();
  const n = new Date(d.getFullYear(), m + 1, 0).getDate();
  const day = d.getDate();
  const own = monthColor(m);
  const toEnd = n - day; // 0 on the last day
  if (toEnd < BLEND_DAYS) return mix(own, monthColor((m + 1) % 12), 0.5 * (1 - toEnd / BLEND_DAYS));
  const fromStart = day - 1; // 0 on the 1st
  if (fromStart < BLEND_DAYS) return mix(own, monthColor((m + 11) % 12), 0.5 * (1 - fromStart / BLEND_DAYS));
  return own;
}

// ---------------------------------------------------------------- particles

const SHAPES: Record<Season, string[]> = {
  // Thin, minimal flakes (owner, Nov 29: no fat cartoon flakes).
  winter: [
    `<g stroke="#a9c1de" stroke-width=".7" stroke-linecap="round" fill="none">${[0, 60, 120].map((a) => `<g transform="rotate(${a} 12 12)"><path d="M12 3v18M12 6.2l-1.4-1.3M12 6.2l1.4-1.3M12 17.8l-1.4 1.3M12 17.8l1.4 1.3"/></g>`).join('')}</g>`,
    `<g stroke="#b4cae4" stroke-width=".6" stroke-linecap="round">${[0, 60, 120].map((a) => `<path transform="rotate(${a} 12 12)" d="M12 5v14"/>`).join('')}</g>`,
  ],
  spring: [
    '<path d="M12 3c5 3 6 9 0 18C6 12 7 6 12 3z" fill="#efbccb"/>',
    '<path d="M4 20C4 10 10 4 20 4c0 10-6 16-16 16z" fill="#b3cfa6"/><path d="M4 20L16 8" stroke="#8fae86" stroke-width="1.2"/>',
  ],
  // Only leaves and snowflakes, no dots (owner, Nov 29): summer = fresh green leaves.
  summer: [
    `<defs><linearGradient id="lfS" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#8fae6a"/><stop offset="1" stop-color="#c3d79a"/></linearGradient></defs><path d="M3.5 20.5C3 12 8.5 4.5 20.5 3.5 20 12 13.5 19.8 3.5 20.5z" fill="url(#lfS)"/><g fill="none" stroke="#5f7a44" stroke-opacity=".32" stroke-width=".45" stroke-linecap="round"><path d="M3.5 20.5L18.5 5.5M8 16l-.4-4M8 16l4 .3M11.5 12.5l-.2-4M11.5 12.5l4 .1"/></g>`,
    `<defs><linearGradient id="lfT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8cf8a"/><stop offset="1" stop-color="#86a663"/></linearGradient></defs><path d="M12 2.5c4.5 3.5 5.5 9.5 0 17-5.5-7.5-4.5-13.5 0-17z" fill="url(#lfT)"/><path d="M12 21.5V5" stroke="#5f7a44" stroke-opacity=".35" stroke-width=".45" stroke-linecap="round"/>`,
  ],
  // Realistic but gentle leaves (owner, Nov 29): maple, oak, birch; soft colour shading + fine veins.
  autumn: [
    `<defs><linearGradient id="lfA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6b072"/><stop offset=".55" stop-color="#d48a5e"/><stop offset="1" stop-color="#b66e52"/></linearGradient></defs><path d="M12 1.6l1.5 3.6 2.6-1.3-.6 3.9 3.6-.9-1.2 2.6 3.3 1.3-3.2 2.3.9 1.8-4-.6.4 3.7-3.3-2.1L12 20l-.9-3.6-3.3 2.1.4-3.7-4 .6.9-1.8-3.2-2.3 3.3-1.3-1.2-2.6 3.6.9-.6-3.9 2.6 1.3z" fill="url(#lfA)"/><g fill="none" stroke="#8a4a30" stroke-opacity=".35" stroke-width=".45" stroke-linecap="round"><path d="M12 20V5.4M12 12.4l-5.6-3.2M12 12.4l5.6-3.2M12 15l-4.4 1.6M12 15l4.4 1.6"/></g><path d="M12 19.6v3" stroke="#8a5a3e" stroke-width=".7" stroke-linecap="round"/>`,
    `<defs><linearGradient id="lfB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dcbf7c"/><stop offset="1" stop-color="#b98652"/></linearGradient></defs><path d="M12 2c1.4 1 1.1 2.4 2.4 2.8 1.6.5 2.2-.6 3 .5.8 1.2-.8 2 .1 3.1 1 1.2 2.4.6 2.4 2 0 1.5-1.6 1.3-1.8 2.6-.2 1.4 1.2 2.1.2 3.1-1 1-2-.4-3 .6-.9.9-.2 2.4-1.6 2.8-.8.3-1.3-.4-1.7-.4s-.9.7-1.7.4c-1.4-.4-.7-1.9-1.6-2.8-1-1-2 .4-3-.6-1-1 .4-1.7.2-3.1-.2-1.3-1.8-1.1-1.8-2.6 0-1.4 1.4-.8 2.4-2 .9-1.1-.7-1.9.1-3.1.8-1.1 1.4 0 3-.5C10.9 4.4 10.6 3 12 2z" fill="url(#lfB)"/><g fill="none" stroke="#7a5a30" stroke-opacity=".32" stroke-width=".45" stroke-linecap="round"><path d="M12 21.5V3.5M12 8l-3.2-1.6M12 8l3.2-1.6M12 12l-4.5-1.4M12 12l4.5-1.4M12 16l-3.6-.6M12 16l3.6-.6"/></g>`,
    `<defs><linearGradient id="lfC" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#d0a05a"/><stop offset=".6" stop-color="#e3c477"/><stop offset="1" stop-color="#ecd99a"/></linearGradient></defs><path d="M3.5 20.5C3 12 8.5 4.5 20.5 3.5 20 12 13.5 19.8 3.5 20.5z" fill="url(#lfC)"/><g fill="none" stroke="#8a6a32" stroke-opacity=".32" stroke-width=".45" stroke-linecap="round"><path d="M3.5 20.5L18.5 5.5M8 16l-.4-4M8 16l4 .3M11.5 12.5l-.2-4M11.5 12.5l4 .1M15 9l0-3M15 9l3 0"/></g>`,
  ],
};

/** Deterministic pseudo-random numbers so particles don't jump on re-render. */
function rand(seed: number) {
  let x = seed;
  return () => {
    x = (x * 9301 + 49297) % 233280;
    return x / 233280;
  };
}

export function SeasonLayer({ month, count = 26 }: { month: number; count?: number }) {
  const season = seasonOf(month);
  const items = useMemo(() => {
    const r = rand(month * 97 + 13);
    return Array.from({ length: count }, (_, i) => ({
      i,
      left: r() * 100,
      // Two depths (owner, Nov 29): far ones smaller, more blurred, 15% faster than before;
      // near ones bigger, less blurred, 20% faster. Never zero blur.
      near: i % 2 === 0,
      size: (9 + r() * 9) * 1.035 * (i % 2 === 0 ? 1.1 : 0.85),
      dur: ((18 + r() * 16) * 0.9 * 0.98) / (i % 2 === 0 ? 1.2 : 1.15),
      delay: -r() * 30,
      sway: 8 + r() * 22,
      shape: SHAPES[season][i % SHAPES[season].length],
    }));
  }, [month, count, season]);
  return (
    <div className={`season-layer season-${season}`} aria-hidden="true">
      {items.map((p) => (
        <span
          key={p.i}
          className={`particle ${p.near ? 'near' : 'far'}`}
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size,
            animationDuration: `${p.dur}s`,
            animationDelay: `${p.delay}s`,
            ['--sway' as string]: `${p.sway}px`,
          }}
        >
          <svg viewBox="0 0 24 24" width="100%" height="100%" dangerouslySetInnerHTML={{ __html: p.shape }} />
        </span>
      ))}
    </div>
  );
}

/**
 * Weather vibe as the furthest-back layer of the main area: soft (a tiny blur), dim
 * particles drifting down the whole height (summer motes float up). Pages and
 * the calendar sit on top, so it only peeks out around them.
 */
export function SeasonBackdrop({ month, count = 44 }: { month: number; count?: number }) {
  const season = seasonOf(month);
  const items = useMemo(() => {
    const r = rand(month * 131 + 7);
    return Array.from({ length: count }, (_, i) => ({
      i,
      left: r() * 100,
      near: i % 2 === 0,
      size: (10 + r() * 10) * 1.035 * (i % 2 === 0 ? 1.1 : 0.85),
      dur: ((26 + r() * 22) * 0.98) / (i % 2 === 0 ? 1.2 : 1.15),
      delay: -r() * 48,
      sway: 14 + r() * 30,
      spin: r() < 0.5 ? -1 : 1,
      shape: SHAPES[season][i % SHAPES[season].length],
    }));
  }, [month, count, season]);
  return (
    <div className={`season-bg season-${season}`} aria-hidden="true">
      {items.map((p) => (
        <span
          key={p.i}
          className={`bg-particle ${p.near ? 'near' : 'far'}`}
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size,
            animationDuration: `${p.dur}s`,
            animationDelay: `${p.delay}s`,
            ['--sway' as string]: `${p.sway}px`,
          }}
        >
          {/* The spin is on a wrapper: a spinning <svg> itself can't run on the GPU. */}
          <i className={p.spin < 0 ? 'bg-spin ccw' : 'bg-spin'} style={{ animationDuration: `${p.dur / 3}s`, animationDelay: `${p.delay}s` }}>
            <svg viewBox="0 0 24 24" width="100%" height="100%" dangerouslySetInnerHTML={{ __html: p.shape }} />
          </i>
        </span>
      ))}
    </div>
  );
}
