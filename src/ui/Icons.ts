import { UpgradeId } from '../game/GameState';
import { WeatherId } from '../game/Config';

/**
 * Custom hand-crafted inanimate SVG icon set for Harvest Pit 3D.
 * Strictly botanical, mineral, geometric, and mechanical symbols (zero faces/creatures).
 */
export const UPGRADE_ICONS: Record<UpgradeId, { color: string; bg: string; svg: string }> = {
  toolPower: {
    color: '#c85b18',
    bg: 'rgba(234, 125, 50, 0.16)',
    svg: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.1-3.1a5.5 5.5 0 0 1-7.4 7.4l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a5.5 5.5 0 0 1 7.4-7.4z"/></svg>`,
  },
  regrowth: {
    color: '#2d8a4e',
    bg: 'rgba(45, 138, 78, 0.16)',
    svg: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22v-9"/><path d="M12 13C12 8 16.5 4 21 4c0 5-3.5 9-9 9Z"/><path d="M12 15C12 10.5 8 7 3 7c0 4.5 3.5 8 9 8Z"/></svg>`,
  },
  berryTier: {
    color: '#c73659',
    bg: 'rgba(219, 64, 102, 0.15)',
    svg: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="14" r="4"/><circle cx="16" cy="15" r="4"/><circle cx="12.5" cy="9.5" r="3.5"/><path d="M12.5 6C13.5 3.5 16 2.5 18 3"/></svg>`,
  },
  pitPegs: {
    color: '#b87d14',
    bg: 'rgba(232, 179, 54, 0.2)',
    svg: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 3v2"/><path d="M12 19v2"/><path d="M3 12h2"/><path d="M19 12h2"/></svg>`,
  },
  pitBlades: {
    color: '#0284c7',
    bg: 'rgba(14, 165, 233, 0.18)',
    svg: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><path d="M12 4v16"/><path d="M4 12h16"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/></svg>`,
  },
  windmills: {
    color: '#2e7d9b',
    bg: 'rgba(46, 125, 155, 0.16)',
    svg: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="10" r="2"/><path d="M12 8V2l3 2-3 4Z"/><path d="M14 10h6l-2 3-4-3Z"/><path d="M12 12v6l-3-2 3-4Z"/><path d="M10 10H4l2-3 4 3Z"/><path d="M9 22l1.5-8h3L15 22H9Z"/></svg>`,
  },
  chutes: {
    color: '#8f592c',
    bg: 'rgba(156, 100, 52, 0.18)',
    svg: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6l18 9"/><path d="M3 11l18 9"/><path d="M9 9l2.5 1.3"/><path d="M14.5 11.8l2.5 1.3"/><path d="M6 15v5"/><path d="M17 20v-2"/></svg>`,
  },
  launchpads: {
    color: '#0d9488',
    bg: 'rgba(20, 184, 166, 0.18)',
    svg: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19h16"/><path d="M7 15h10"/><path d="M12 15V5"/><path d="m8 9 4-4 4 4"/></svg>`,
  },
  refinery: {
    color: '#d97706',
    bg: 'rgba(245, 158, 11, 0.2)',
    svg: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="5" rx="1"/><path d="M12 8v5"/><path d="M7 13h10v8H7z"/><path d="M9 17h6"/></svg>`,
  },
  mortar: {
    color: '#dc2626',
    bg: 'rgba(220, 38, 38, 0.16)',
    svg: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 17l9-9 4 4-9 9H5v-4z"/><circle cx="7" cy="19" r="2"/><path d="M16 4l4 4"/><path d="M19 3l2 2"/></svg>`,
  },
  railcarts: {
    color: '#7c3aed',
    bg: 'rgba(124, 58, 237, 0.16)',
    svg: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7h18l-2 9H5L3 7Z"/><circle cx="8" cy="19" r="2"/><circle cx="16" cy="19" r="2"/><path d="M2 21h20"/></svg>`,
  },
  expansion: {
    color: '#4c8234',
    bg: 'rgba(92, 156, 59, 0.17)',
    svg: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="16" rx="9" ry="4"/><ellipse cx="12" cy="11.5" rx="6.2" ry="2.8"/><ellipse cx="12" cy="7.5" rx="3.4" ry="1.6"/></svg>`,
  },
  overdrive: {
    color: '#d94d1e',
    bg: 'rgba(232, 92, 39, 0.17)',
    svg: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 4 14 11 14 10 22 20 10 13 10 13 2"/></svg>`,
  },
};

export const WEATHER_ICONS: Record<WeatherId, string> = {
  sunburst: `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="10" cy="10" r="4"/><path d="M10 2v2M10 16v2M2 10h2M16 10h2M4.3 4.3l1.4 1.4M14.3 14.3l1.4 1.4M15.7 4.3l-1.4 1.4M5.7 14.3l-1.4 1.4"/></svg>`,
  dew: `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 2.5C10 2.5 5 8.2 5 12a5 5 0 0 0 10 0c0-3.8-5-9.5-5-9.5Z"/></svg>`,
  breeze: `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 7h9a2 2 0 1 0-2-2"/><path d="M3 11h13a2 2 0 1 1-2 2"/><path d="M3 15h7"/></svg>`,
  crystalRain: `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="10 2 14 10 10 18 6 10 10 2"/></svg>`,
};

export const TOOL_TIER_ICONS: string[] = [
  `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20 14 10"/><path d="M12 8l4 4"/><path d="M15 5l4 4"/><path d="M17 3l4 4"/><path d="M11 7l6 6"/></svg>`,
  `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h11a3 3 0 1 0-3-3"/><path d="M3 12h15a3 3 0 1 1-3 3"/><path d="M3 16h8a2.5 2.5 0 1 1-2.5 2.5"/></svg>`,
  `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 12a2 2 0 1 0 2-2 4 4 0 1 0-4 4 6 6 0 1 0 6-6 8 8 0 1 0-8 8"/></svg>`,
  `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="2.5"/><path d="M7.8 7.8a6 6 0 0 1 8.4 0"/><path d="M16.2 16.2a6 6 0 0 1-8.4 0"/><path d="M4.9 4.9a10 10 0 0 1 14.2 0"/><path d="M19.1 19.1a10 10 0 0 1-14.2 0"/></svg>`,
];

export const POPUP_SPARKLE_SVG = `<svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor"><path d="M8 0l2.1 5.9L16 8l-5.9 2.1L8 16l-2.1-5.9L0 8l5.9-2.1z"/></svg>`;
export const POPUP_PEG_SVG = `<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2"><circle cx="8" cy="8" r="5"/><circle cx="8" cy="8" r="1.5" fill="currentColor"/></svg>`;
