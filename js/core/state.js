/* ==========================================================================
   CENTRALIZED STATE STORE (LocalStorage + Cloud Sync Hooks)
   ========================================================================== */
(function () {
  const STORAGE_KEY = 'cnc_nx_sinumerik_hub_state_v1';

  const DEFAULT_TOOLS = [
    { id: 't1', pocket: 1, type: 'endmill_index', name: 'FREZ_PLAN_D40 (ugt0202_001)', diameter: 40, cornerRadius: 0.8, length: 50, fluteLength: 12, flutes: 4, iso: 'P', vc: 240, fz: 0.10, notes: 'Planowanie powierzchni zgrubne/wykańczające' },
    { id: 't2', pocket: 2, type: 'endmill', name: 'FREZ_ZGR_D20_R0.8 (ugt0202_009)', diameter: 20, cornerRadius: 0.8, length: 65, fluteLength: 32, flutes: 3, iso: 'P', vc: 200, fz: 0.08, notes: 'Cavity Mill / Szybka obróbka zgrubna' },
    { id: 't3', pocket: 3, type: 'bullnose', name: 'FREZ_WALCOWY_D10_R1', diameter: 10, cornerRadius: 1.0, length: 72, fluteLength: 24, flutes: 4, iso: 'P', vc: 160, fz: 0.045, notes: 'Rest Milling / Półwykańczanie naroży' },
    { id: 't4', pocket: 4, type: 'bullnose', name: 'WALCOWY_D8_R2 (Z-Level)', diameter: 8, cornerRadius: 2.0, length: 97, fluteLength: 19, flutes: 4, iso: 'P', vc: 180, fz: 0.04, notes: 'Obróbka warstwicowa i Konturowanie obszaru' },
    { id: 't5', pocket: 5, type: 'chamfer', name: 'FAZOWNIK_D20_45st (ugt0205_001)', diameter: 20, cornerRadius: 0, length: 60, fluteLength: 10, flutes: 3, iso: 'P', vc: 120, fz: 0.04, notes: 'Fazowanie krawędzi 45°' },
    { id: 't6', pocket: 6, type: 'drill', name: 'WIERTLO_VHM_D8.5 (pod M10)', diameter: 8.5, cornerRadius: 0, length: 89, fluteLength: 55, flutes: 2, iso: 'P', vc: 90, fz: 0.09, notes: 'Wiercenie pod gwint M10x1.5 (CYCLE83)' },
    { id: 't7', pocket: 7, type: 'turn_rough', name: 'ROUGHING_T80 (CNMG 120408)', diameter: 0, cornerRadius: 0.8, length: 25, fluteLength: 12, flutes: 1, iso: 'P', vc: 220, fz: 0.25, notes: 'Toczenie zgrubne zewnętrzne κr=95°' },
    { id: 't8', pocket: 8, type: 'turn_finish', name: 'FINISHING_T35 (VNMG 160404)', diameter: 0, cornerRadius: 0.4, length: 25, fluteLength: 16, flutes: 1, iso: 'P', vc: 260, fz: 0.12, notes: 'Toczenie wykańczające i wybieranie resztek' }
  ];

  function createDefaultState() {
    return {
      version: 1,
      updatedAt: new Date().toISOString(),
      theme: {
        preset: 'obsidian',
        accentPrimary: '#00b8d9',
        accentSecondary: '#f59e0b',
        fontScale: 1.0,
        radiusMode: 'modern', // 'sharp' | 'modern' | 'soft'
        density: 'comfortable', // 'compact' | 'comfortable'
        nxLang: 'both', // 'both' | 'pl' | 'en'
        nxDialogStyle: 'explorer' // 'explorer' | 'classic'
      },
      bookmarks: [],
      notes: {}, // { [itemId]: { text, updatedAt } }
      customWiki: [
        {
          id: 'cw-welcome',
          category: 'Własne procedury',
          title: 'Checklista przed uruchomieniem programu na maszynie CNC',
          tags: ['checklista', 'bezpieczeństwo', 'warsztat', 'sinumerik'],
          summary: 'Przykładowy wpis własnej Wiki — możesz go edytować lub dodawać kolejne notatki i standardy warsztatowe.',
          content: '1. Sprawdź mocowanie detalu w imadle/uchwycie oraz dokręcenie łap.\n2. Zweryfikuj bazę `G54` w oknie `Parameters -> Work offset` (szczególnie oś Z!).\n3. Porównaj długości `L` i promienie `R` w tabeli narzędzi z kartą technologiczną z NX CAM.\n4. Ustaw pokrętło posuwu `FEED OVERRIDE` na `0%–10%`, włącz `SINGLE BLOCK (SBL)` oraz podgląd `DIST TO GO` (Droga do celu).\n5. Zweryfikuj pierwszy dojazd w osi Z na wysokości bezpiecznej (np. `Z50` / `Z2`).',
          codeExample: 'G40 G90 G17 G54 G71\nT="FREZ_ZGR_D20" D1\nM6\nS3180 M3 M8\nG0 X0 Y0\nG0 Z50 ; zatrzymaj i sprawdz DIST TO GO!',
          updatedAt: new Date().toISOString()
        }
      ],
      savedPrograms: [],
      simHistory: [],
      toolLibrary: DEFAULT_TOOLS,
      calcPresets: [],
      searchHistory: [],
      recentItems: [],
      trainingProgress: {
        completedSteps: {}, // { [labId_stepIdx]: true }
        quizBestScores: {}, // { [quizId]: { score, total, date } }
        flashcardsKnown: []
      }
    };
  }

  let state = createDefaultState();
  const listeners = new Set();

  function loadLocal() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        state = mergeWithDefaults(parsed);
      }
    } catch (err) {
      console.warn('Nie udało się wczytać stanu lokalnego:', err);
    }
  }

  function mergeWithDefaults(incoming) {
    const def = createDefaultState();
    if (!incoming || typeof incoming !== 'object') return def;
    return {
      ...def,
      ...incoming,
      theme: { ...def.theme, ...(incoming.theme || {}) },
      trainingProgress: { ...def.trainingProgress, ...(incoming.trainingProgress || {}) },
      bookmarks: Array.isArray(incoming.bookmarks) ? incoming.bookmarks : def.bookmarks,
      notes: incoming.notes && typeof incoming.notes === 'object' ? incoming.notes : def.notes,
      customWiki: Array.isArray(incoming.customWiki) ? incoming.customWiki : def.customWiki,
      savedPrograms: Array.isArray(incoming.savedPrograms) ? incoming.savedPrograms : def.savedPrograms,
      simHistory: Array.isArray(incoming.simHistory) ? incoming.simHistory : def.simHistory,
      toolLibrary: Array.isArray(incoming.toolLibrary) ? incoming.toolLibrary : def.toolLibrary,
      calcPresets: Array.isArray(incoming.calcPresets) ? incoming.calcPresets : def.calcPresets,
      searchHistory: Array.isArray(incoming.searchHistory) ? incoming.searchHistory : def.searchHistory,
      recentItems: Array.isArray(incoming.recentItems) ? incoming.recentItems : def.recentItems
    };
  }

  function saveLocal(skipCloudTrigger) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.warn('Błąd zapisu stanu w localStorage:', err);
    }
    listeners.forEach((fn) => {
      try { fn(state); } catch (e) { console.error(e); }
    });
    if (!skipCloudTrigger && window.CNCSync && typeof window.CNCSync.schedulePush === 'function') {
      window.CNCSync.schedulePush();
    }
  }

  loadLocal();

  window.CNCState = {
    get() {
      return state;
    },

    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },

    update(updater, options = {}) {
      if (typeof updater === 'function') {
        updater(state);
      } else if (updater && typeof updater === 'object') {
        state = { ...state, ...updater };
      }
      if (!options.preserveTimestamp) {
        state.updatedAt = new Date().toISOString();
      }
      saveLocal(Boolean(options.fromCloud));
    },

    replaceAll(newState, fromCloud = false) {
      state = mergeWithDefaults(newState);
      saveLocal(fromCloud);
      if (window.CNCTheme) window.CNCTheme.apply(state.theme);
      window.dispatchEvent(new CustomEvent('cnc-state-replaced'));
    },

    resetToDefaults() {
      state = createDefaultState();
      saveLocal(false);
      if (window.CNCTheme) window.CNCTheme.apply(state.theme);
    },

    // Helper: Bookmarks
    isBookmarked(id) {
      return state.bookmarks.some((b) => b.id === id);
    },

    toggleBookmark(item) {
      const idx = state.bookmarks.findIndex((b) => b.id === item.id);
      let added = false;
      this.update((s) => {
        if (idx >= 0) {
          s.bookmarks.splice(idx, 1);
        } else {
          s.bookmarks.unshift({ ...item, addedAt: new Date().toISOString() });
          added = true;
        }
      });
      return added;
    },

    // Helper: Personal Notes on any entity
    getNote(itemId) {
      return (state.notes[itemId] && state.notes[itemId].text) || '';
    },

    setNote(itemId, text) {
      this.update((s) => {
        const trimmed = (text || '').trim();
        if (!trimmed) {
          delete s.notes[itemId];
        } else {
          s.notes[itemId] = { text: trimmed, updatedAt: new Date().toISOString() };
        }
      });
    },

    // Helper: Search History & Recently Viewed
    addSearchQuery(query) {
      const q = (query || '').trim();
      if (q.length < 2) return;
      this.update((s) => {
        s.searchHistory = [q, ...s.searchHistory.filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, 20);
      });
    },

    clearSearchHistory() {
      this.update((s) => { s.searchHistory = []; });
    },

    addRecentItem(item) {
      if (!item || !item.id) return;
      this.update((s) => {
        s.recentItems = [
          { ...item, viewedAt: new Date().toISOString() },
          ...s.recentItems.filter((x) => x.id !== item.id)
        ].slice(0, 18);
      });
    }
  };
})();
