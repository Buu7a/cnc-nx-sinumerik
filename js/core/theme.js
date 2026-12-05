/* ==========================================================================
   DYNAMIC THEME & APPEARANCE ENGINE (WITH AUTOMATIC LIGHT/DARK CONTRAST)
   ========================================================================== */
(function () {
  const PRESETS = {
    obsidian: {
      name: 'Obsidian Dark (Domyślny)',
      isLight: false,
      bgApp: '#0b0f17',
      bgSidebar: '#101622',
      bgSurface: '#151d2c',
      bgSurface2: '#1c2638',
      bgSurface3: '#243047',
      bgInput: '#0d131f',
      bgCode: '#080c14',
      textCode: '#e2e8f0',
      borderCode: 'rgba(148, 163, 184, 0.24)',
      textMain: '#e6edf7',
      textMuted: '#94a3b8',
      textDim: '#64748b',
      border: 'rgba(148, 163, 184, 0.14)',
      borderStrong: 'rgba(148, 163, 184, 0.28)',
      topbarBg: 'rgba(16, 22, 34, 0.86)',
      shadowCard: '0 8px 24px rgba(0, 0, 0, 0.28)'
    },
    'siemens-petrol': {
      name: 'Siemens Petrol Dark (NX / Sinumerik)',
      isLight: false,
      bgApp: '#071318',
      bgSidebar: '#0b1c24',
      bgSurface: '#102631',
      bgSurface2: '#163342',
      bgSurface3: '#1e4254',
      bgInput: '#091820',
      bgCode: '#061015',
      textCode: '#e6f4f8',
      borderCode: 'rgba(125, 211, 252, 0.24)',
      textMain: '#e6f4f8',
      textMuted: '#93b8c6',
      textDim: '#5e8796',
      border: 'rgba(125, 211, 252, 0.14)',
      borderStrong: 'rgba(125, 211, 252, 0.28)',
      topbarBg: 'rgba(11, 28, 36, 0.88)',
      shadowCard: '0 8px 24px rgba(0, 0, 0, 0.32)'
    },
    'oled-black': {
      name: 'OLED Pure Black (Maksymalny kontrast)',
      isLight: false,
      bgApp: '#000000',
      bgSidebar: '#070709',
      bgSurface: '#0f1014',
      bgSurface2: '#171920',
      bgSurface3: '#222530',
      bgInput: '#050507',
      bgCode: '#050508',
      textCode: '#f8fafc',
      borderCode: 'rgba(255, 255, 255, 0.22)',
      textMain: '#f8fafc',
      textMuted: '#a1a1aa',
      textDim: '#71717a',
      border: 'rgba(255, 255, 255, 0.12)',
      borderStrong: 'rgba(255, 255, 255, 0.24)',
      topbarBg: 'rgba(7, 7, 9, 0.9)',
      shadowCard: '0 8px 24px rgba(0, 0, 0, 0.5)'
    },
    'graphite-steel': {
      name: 'Stalowy Grafit (Warsztatowy Ciemny)',
      isLight: false,
      bgApp: '#121417',
      bgSidebar: '#181b1f',
      bgSurface: '#20242a',
      bgSurface2: '#292e36',
      bgSurface3: '#343b46',
      bgInput: '#14171a',
      bgCode: '#0d0f12',
      textCode: '#f1f5f9',
      borderCode: 'rgba(255, 255, 255, 0.2)',
      textMain: '#f1f5f9',
      textMuted: '#9ca3af',
      textDim: '#6b7280',
      border: 'rgba(255, 255, 255, 0.11)',
      borderStrong: 'rgba(255, 255, 255, 0.22)',
      topbarBg: 'rgba(24, 27, 31, 0.88)',
      shadowCard: '0 8px 24px rgba(0, 0, 0, 0.28)'
    },
    'workshop-light': {
      name: 'Jasny Techniczny (Dobra czytelność w słońcu)',
      isLight: true,
      bgApp: '#eef2f6',
      bgSidebar: '#ffffff',
      bgSurface: '#ffffff',
      bgSurface2: '#f1f5f9',
      bgSurface3: '#e2e8f0',
      bgInput: '#f8fafc',
      bgCode: '#f1f5f9',
      textCode: '#0f172a',
      borderCode: '#cbd5e1',
      textMain: '#0f172a',
      textMuted: '#334155',
      textDim: '#475569',
      border: 'rgba(15, 23, 42, 0.14)',
      borderStrong: 'rgba(15, 23, 42, 0.28)',
      topbarBg: 'rgba(255, 255, 255, 0.92)',
      shadowCard: '0 2px 10px rgba(15, 23, 42, 0.06)'
    }
  };

  const ACCENT_SUGGESTIONS = [
    { name: 'Siemens Cyan', primary: '#00b8d9', secondary: '#f59e0b' },
    { name: 'Bursztyn CNC', primary: '#f59e0b', secondary: '#06b6d4' },
    { name: 'Szmaragd CAM', primary: '#10b981', secondary: '#3b82f6' },
    { name: 'Elektryczny Błękit', primary: '#3b82f6', secondary: '#a855f7' },
    { name: 'Neon Fiolet', primary: '#a855f7', secondary: '#ec4899' },
    { name: 'Czerwień Coromant', primary: '#ef4444', secondary: '#eab308' },
    { name: 'Limonka Przemysłowa', primary: '#84cc16', secondary: '#06b6d4' }
  ];

  function parseHexRgb(hex) {
    const clean = (hex || '#00b8d9').replace('#', '');
    if (clean.length !== 6) return [0, 184, 217];
    return [
      parseInt(clean.slice(0, 2), 16) || 0,
      parseInt(clean.slice(2, 4), 16) || 0,
      parseInt(clean.slice(4, 6), 16) || 0
    ];
  }

  function rgbToHex(r, g, b) {
    const c = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
    return `#${c(r)}${c(g)}${c(b)}`;
  }

  function relativeLuminance(r, g, b) {
    const lin = (v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  }

  // Automatycznie przyciemnia jasne/neonowe barwy akcentów w jasnym motywie,
  // aby napisy, odznaki i przyciski miały wysoki kontrast WCAG AA+ na białym tle!
  function ensureContrastForLightBg(hex, maxLum) {
    let [r, g, b] = parseHexRgb(hex);
    let lum = relativeLuminance(r, g, b);
    if (lum <= maxLum) return hex;
    let guard = 0;
    while (lum > maxLum && guard++ < 40) {
      r *= 0.91;
      g *= 0.91;
      b *= 0.91;
      lum = relativeLuminance(r, g, b);
    }
    return rgbToHex(r, g, b);
  }

  function hexToRgbString(hex) {
    const [r, g, b] = parseHexRgb(hex);
    return `${r}, ${g}, ${b}`;
  }

  function apply(themeCfg) {
    if (!themeCfg) return;
    const root = document.documentElement;
    const p = PRESETS[themeCfg.preset] || PRESETS.obsidian;

    root.setAttribute('data-theme-mode', p.isLight ? 'light' : 'dark');

    root.style.setProperty('--bg-app', p.bgApp);
    root.style.setProperty('--bg-sidebar', p.bgSidebar);
    root.style.setProperty('--bg-surface', p.bgSurface);
    root.style.setProperty('--bg-surface-2', p.bgSurface2);
    root.style.setProperty('--bg-surface-3', p.bgSurface3);
    root.style.setProperty('--bg-input', p.bgInput);
    root.style.setProperty('--bg-code', p.bgCode);
    root.style.setProperty('--text-code', p.textCode);
    root.style.setProperty('--border-code', p.borderCode);
    root.style.setProperty('--text-main', p.textMain);
    root.style.setProperty('--text-muted', p.textMuted);
    root.style.setProperty('--text-dim', p.textDim);
    root.style.setProperty('--border-color', p.border);
    root.style.setProperty('--border-strong', p.borderStrong);
    root.style.setProperty('--shadow-card', p.shadowCard);

    const topbar = document.querySelector('.topbar');
    if (topbar) topbar.style.background = p.topbarBg;

    const rawPri = themeCfg.accentPrimary || '#00b8d9';
    const rawSec = themeCfg.accentSecondary || '#f59e0b';
    const pri = p.isLight ? ensureContrastForLightBg(rawPri, 0.175) : rawPri;
    const sec = p.isLight ? ensureContrastForLightBg(rawSec, 0.165) : rawSec;

    const [pr, pg, pb] = parseHexRgb(pri);
    const priLum = relativeLuminance(pr, pg, pb);
    const onPri = priLum > 0.25 ? '#061018' : '#ffffff';

    root.style.setProperty('--accent-primary', pri);
    root.style.setProperty('--accent-primary-rgb', hexToRgbString(pri));
    root.style.setProperty('--on-accent-primary', onPri);
    root.style.setProperty('--accent-secondary', sec);
    root.style.setProperty('--accent-secondary-rgb', hexToRgbString(sec));

    const scale = Number(themeCfg.fontScale) || 1;
    root.style.setProperty('--font-scale', String(Math.min(1.25, Math.max(0.85, scale))));

    if (themeCfg.radiusMode === 'sharp') {
      root.style.setProperty('--radius-sm', '2px');
      root.style.setProperty('--radius-md', '4px');
      root.style.setProperty('--radius-lg', '6px');
    } else if (themeCfg.radiusMode === 'soft') {
      root.style.setProperty('--radius-sm', '10px');
      root.style.setProperty('--radius-md', '16px');
      root.style.setProperty('--radius-lg', '22px');
    } else {
      root.style.setProperty('--radius-sm', '6px');
      root.style.setProperty('--radius-md', '10px');
      root.style.setProperty('--radius-lg', '14px');
    }

    root.style.setProperty('--density-pad', themeCfg.density === 'compact' ? '0.72rem' : '1rem');

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', p.bgApp);
  }

  window.CNCTheme = {
    PRESETS,
    ACCENT_SUGGESTIONS,
    apply
  };
})();
