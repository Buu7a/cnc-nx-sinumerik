/* ==========================================================================
   GITHUB GIST CLOUD SYNC + JSON BACKUP ENGINE
   Pozwala synchronizować pełny stan aplikacji między komputerem, tabletem i telefonem
   przy użyciu prywatnego Gista na tym samym koncie GitHub, na którym stoi strona.
   ========================================================================== */
(function () {
  const SYNC_CFG_KEY = 'cnc_nx_sinumerik_sync_cfg_v1';
  const GIST_FILENAME = 'cnc-nx-sinumerik-hub-state.json';

  let cfg = {
    token: '',
    gistId: '',
    autoSync: true,
    lastSyncAt: null,
    status: 'local', // 'local' | 'synced' | 'syncing' | 'error'
    lastError: ''
  };

  let pushTimer = null;
  const statusListeners = new Set();

  function loadCfg() {
    try {
      const raw = localStorage.getItem(SYNC_CFG_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        cfg = { ...cfg, ...parsed, status: parsed.token && parsed.gistId ? 'synced' : 'local', lastError: '' };
      }
    } catch (e) {
      console.warn('Nie udało się wczytać konfiguracji synchronizacji:', e);
    }
  }

  function saveCfg() {
    try {
      localStorage.setItem(SYNC_CFG_KEY, JSON.stringify({
        token: cfg.token,
        gistId: cfg.gistId,
        autoSync: cfg.autoSync,
        lastSyncAt: cfg.lastSyncAt
      }));
    } catch (e) {
      console.warn('Błąd zapisu konfiguracji synchronizacji:', e);
    }
    notifyStatus();
  }

  function setStatus(status, errText = '') {
    cfg.status = status;
    cfg.lastError = errText;
    notifyStatus();
  }

  function notifyStatus() {
    statusListeners.forEach((fn) => {
      try { fn({ ...cfg }); } catch (e) { console.error(e); }
    });
  }

  function headers() {
    return {
      'Accept': 'application/vnd.github+json',
      'Authorization': `Bearer ${cfg.token.trim()}`,
      'Content-Type': 'application/json'
    };
  }

  async function findOrCreateGist() {
    if (!cfg.token.trim()) throw new Error('Wklej najpierw Personal Access Token z GitHuba (uprawnienie gist).');
    setStatus('syncing');

    // 1. Sprawdź czy użytkownik ma już Gista z plikiem aplikacji
    const listRes = await fetch('https://api.github.com/gists?per_page=60', { headers: headers() });
    if (!listRes.ok) {
      throw new Error(`Błąd autoryzacji GitHub (${listRes.status}). Sprawdź poprawność tokenu i uprawnienie "gist".`);
    }
    const gists = await listRes.json();
    const existing = gists.find((g) => g.files && g.files[GIST_FILENAME]);

    if (existing) {
      cfg.gistId = existing.id;
      saveCfg();
      await pullFromCloud(true);
      return { action: 'connected', gistId: existing.id };
    }

    // 2. Jeśli nie ma — utwórz nowy prywatny Gist z aktualnym stanem
    const createRes = await fetch('https://api.github.com/gists', {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({
        description: 'CNC / NX CAM / Sinumerik Knowledge Hub — Synchronizacja stanu między urządzeniami',
        public: false,
        files: {
          [GIST_FILENAME]: {
            content: JSON.stringify(window.CNCState.get(), null, 2)
          }
        }
      })
    });
    if (!createRes.ok) {
      throw new Error(`Nie udało się utworzyć Gista (${createRes.status}). Upewnij się, że token ma zaznaczone "gist".`);
    }
    const created = await createRes.json();
    cfg.gistId = created.id;
    cfg.lastSyncAt = new Date().toISOString();
    setStatus('synced');
    saveCfg();
    return { action: 'created', gistId: created.id };
  }

  async function pushToCloud() {
    if (!cfg.token.trim() || !cfg.gistId.trim()) return false;
    setStatus('syncing');
    try {
      const res = await fetch(`https://api.github.com/gists/${cfg.gistId.trim()}`, {
        method: 'PATCH',
        headers: headers(),
        body: JSON.stringify({
          files: {
            [GIST_FILENAME]: {
              content: JSON.stringify(window.CNCState.get(), null, 2)
            }
          }
        })
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      cfg.lastSyncAt = new Date().toISOString();
      setStatus('synced');
      saveCfg();
      return true;
    } catch (err) {
      setStatus('error', `Błąd wysyłania do Gist: ${err.message}`);
      return false;
    }
  }

  async function pullFromCloud(forceApply = false) {
    if (!cfg.token.trim() || !cfg.gistId.trim()) return false;
    setStatus('syncing');
    try {
      const res = await fetch(`https://api.github.com/gists/${cfg.gistId.trim()}`, {
        headers: headers(),
        cache: 'no-store'
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const gist = await res.json();
      const fileObj = gist.files && gist.files[GIST_FILENAME];
      if (!fileObj || !fileObj.content) {
        throw new Error('W podanym Giście nie znaleziono pliku stanu aplikacji.');
      }
      const remoteState = JSON.parse(fileObj.content);
      const localState = window.CNCState.get();

      const remoteTime = Date.parse(remoteState.updatedAt || 0) || 0;
      const localTime = Date.parse(localState.updatedAt || 0) || 0;

      if (forceApply || remoteTime > localTime) {
        window.CNCState.replaceAll(remoteState, true);
      } else if (localTime > remoteTime && cfg.autoSync) {
        await pushToCloud();
        return true;
      }

      cfg.lastSyncAt = new Date().toISOString();
      setStatus('synced');
      saveCfg();
      return true;
    } catch (err) {
      setStatus('error', `Błąd pobierania z Gist: ${err.message}`);
      return false;
    }
  }

  function schedulePush() {
    if (!cfg.autoSync || !cfg.token.trim() || !cfg.gistId.trim()) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(() => {
      pushToCloud();
    }, 2200);
  }

  function exportJsonFile() {
    const blob = new Blob([JSON.stringify(window.CNCState.get(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const stamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `cnc-hub-backup-${stamp}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function importJsonFile(file, onDone) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        window.CNCState.replaceAll(parsed, false);
        if (onDone) onDone(null);
      } catch (err) {
        if (onDone) onDone(err);
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  loadCfg();

  // Auto-pull on startup and when returning to browser tab on any Wi-Fi device
  window.addEventListener('DOMContentLoaded', () => {
    if (cfg.token && cfg.gistId && cfg.autoSync) {
      pullFromCloud(false);
    }
  });
  window.addEventListener('focus', () => {
    if (cfg.token && cfg.gistId && cfg.autoSync) {
      pullFromCloud(false);
    }
  });

  window.CNCSync = {
    getConfig() { return { ...cfg }; },
    setConfig(partial) {
      cfg = { ...cfg, ...partial };
      if (!cfg.token || !cfg.gistId) cfg.status = 'local';
      saveCfg();
    },
    disconnect() {
      cfg.token = '';
      cfg.gistId = '';
      cfg.status = 'local';
      cfg.lastError = '';
      saveCfg();
    },
    onStatusChange(fn) {
      statusListeners.add(fn);
      return () => statusListeners.delete(fn);
    },
    findOrCreateGist,
    pushToCloud,
    pullFromCloud,
    schedulePush,
    exportJsonFile,
    importJsonFile
  };
})();
