/* ==========================================================================
   GŁÓWNY KONTROLER APLIKACJI (SPA ROUTER, GLOBAL SEARCH, MODUŁY WIKI I USTAWIEŃ)
   ========================================================================== */
(function () {
  let currentRoute = 'dashboard';
  let pendingSimulatorPayload = null;

  // Stan lokalny widoków podrzędnych
  const uiState = {
    nxSubTab: 'ops', // 'ops' | 'fund' | 'map'
    nxCatFilter: 'all',
    nxSelectedOpId: 'op-cavity-mill',
    nxSelectedNodeId: 'main',
    nxParamSearch: '',

    sinuSubTab: 'panel', // 'panel' | 'cycles' | 'wop' | 'gcodes'
    sinuAreaId: 'machine',
    sinuSkIndex: 0,
    sinuMcpKeyId: 'auto',
    sinuCycleFilter: 'all',
    sinuSelectedCycleId: 'cycle83',
    sinuWopMode: 'shopmill', // 'shopmill' | 'shopturn'
    sinuGcodeFilter: '',

    machSubTab: 'decoder', // 'decoder' | 'holders' | 'threads' | 'processes' | 'iso' | 'theory' | 'tables'
    decoderMode: 'insert', // 'insert' | 'holder_ext' | 'boring' | 'wheel'
    isoCodeSelected: ['C', 'N', 'M', 'G', '12', '04', '08', 'PM'],
    isoActiveSlot: 0,
    holderExtSelected: ['P', 'C', 'L', 'N', 'L', '25', '25', 'M', '12'],
    holderExtActiveSlot: 0,
    boringSelected: ['E', '16', 'R', 'S', 'C', 'L', 'C', 'R', '09'],
    boringActiveSlot: 0,
    wheelSelected: ['1', '250×25×76.2', '99A', '60', 'K', '7', 'V (35 m/s)'],
    wheelActiveSlot: 0,
    toolGeomCalc: {
      d: 20,
      deltaH: 0.6,
      gamma0: 6,
      alpha0: 7,
      pitch: 2.5
    },
    threadFilter: '',
    threadFamFilter: 'M',
    pitchTableDialMode: 'rad', // 'rad' | 'dia' | 'comp'
    passCalc: {
      selectedThreadId: 'th-m20',
      label: 'M20 (P=2.5 mm)',
      mode: 'ext', // 'ext' | 'int'
      d: 20.0,
      pitch: 2.5,
      angle: 60,
      boreD1: 17.294,
      customH3: 1.534,
      matFactor: 1.0,
      passes: 10,
      springPasses: 2,
      method: 'const_area', // 'const_area' | 'const_depth'
      zStart: 3,
      zEnd: -28,
      cncDialect: 'sinumerik' // 'sinumerik' | 'fanuc'
    },

    calcSubTab: 'mill',
    trainSubTab: 'wiki', // 'wiki' | 'labs' | 'quiz'
    quizAnswers: {},
    quizSubmitted: false
  };

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Bezpieczny literal JS wewnatrz atrybutu onclick='...'
  function jsAttr(str) {
    return escapeHtml(String(str ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'"));
  }

  function formatInlineMd(str) {
    return escapeHtml(str)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`]+)`/g, '<code class="form-mono" style="background:var(--bg-input); padding:0.1rem 0.35rem; border-radius:4px; color:var(--accent-primary);">$1</code>');
  }

  function toast(msg) {
    const host = document.getElementById('toastContainer');
    if (!host) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    host.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  function updateSidebarBadges() {
    const s = window.CNCState.get();
    const bEl = document.getElementById('badgeBookmarks');
    if (bEl) bEl.textContent = String(s.bookmarks.length);
    const nxEl = document.getElementById('badgeNxOps');
    if (nxEl && window.CNCData?.nxCam) nxEl.textContent = String(window.CNCData.nxCam.operations.length);
  }

  function updateSyncIndicator(cfg) {
    const dot = document.getElementById('syncDot');
    const lbl = document.getElementById('syncLabel');
    const sub = document.getElementById('syncSubLabel');
    if (!dot || !lbl || !sub) return;
    dot.className = 'sync-dot';
    if (cfg.status === 'synced') {
      dot.classList.add('synced');
      lbl.textContent = 'Zsynchronizowano (Gist)';
      sub.textContent = cfg.lastSyncAt ? `Ostatnio: ${new Date(cfg.lastSyncAt).toLocaleTimeString('pl-PL')}` : `Gist: ${cfg.gistId.slice(0, 8)}...`;
    } else if (cfg.status === 'syncing') {
      dot.classList.add('syncing');
      lbl.textContent = 'Synchronizacja...';
      sub.textContent = 'Łączenie z GitHub Gist API';
    } else if (cfg.status === 'error') {
      dot.classList.add('error');
      lbl.textContent = 'Błąd synchronizacji';
      sub.textContent = cfg.lastError || 'Sprawdź token w Ustawieniach';
    } else {
      lbl.textContent = 'Pamięć lokalna';
      sub.textContent = 'Kliknij, by włączyć chmurę GitHub';
    }
  }

  // ==========================================================================
  // WIDGET OSOBISTEJ NOTATKI I ZAKŁADKI (DOSTĘPNY PRZY KAŻDYM WPISIE!)
  // ==========================================================================
  function renderBookmarkButton(item) {
    const active = window.CNCState.isBookmarked(item.id);
    const payload = encodeURIComponent(JSON.stringify(item)).replace(/'/g, '%27');
    return `
      <button class="btn btn-sm ${active ? 'btn-secondary' : ''}" onclick="CNCApp.toggleBookmarkEncoded('${payload}')">
        ${active ? '⭐ W zakładkach' : '☆ Dodaj zakładkę'}
      </button>
    `;
  }

  function renderPersonalNoteWidget(itemId, labelTitle) {
    const existing = window.CNCState.getNote(itemId);
    return `
      <div class="card" style="margin-top:1rem; background:var(--bg-surface-2); border-style:dashed;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.45rem;">
          <strong style="font-size:0.84rem;">📝 Twoja prywatna notatka warsztatowa (${escapeHtml(labelTitle)})</strong>
          <span style="font-size:0.73rem; color:var(--text-dim);">Synchronizowana między urządzeniami</span>
        </div>
        <textarea id="noteInput_${escapeHtml(itemId)}" class="form-textarea" rows="2" style="width:100%; font-size:0.84rem;" placeholder="Dopisz własne parametry z warsztatu, numer narzędzia na Twojej maszynie, pułapki postprocesora...">${escapeHtml(existing)}</textarea>
        <div style="margin-top:0.45rem; display:flex; justify-content:flex-end;">
          <button class="btn btn-sm btn-primary" onclick="CNCApp.saveNote('${escapeHtml(itemId)}')">💾 Zapisz notatkę</button>
        </div>
      </div>
    `;
  }

  // ==========================================================================
  // 1. WIDOK: PULPIT & ZAKŁADKI (DASHBOARD)
  // ==========================================================================
  function renderDashboard(container) {
    const s = window.CNCState.get();
    const syncCfg = window.CNCSync.getConfig();
    const noteKeys = Object.keys(s.notes || {});

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">🏠 Centrum Wiedzy & Szkolenia: CNC · NX CAM · Sinumerik</h1>
          <p class="page-desc">Twoja osobista, interaktywna encyklopedia obróbki skrawaniem, projektowania w Siemens NX CAM (NX 2412 + Klasyczny) oraz programowania i symulacji 3D Sinumerik (SinuTrain / ShopMill / ShopTurn).</p>
        </div>
        <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
          <button class="btn btn-primary" onclick="CNCApp.navigate('simulator')">🧊 Otwórz Symulator 3D</button>
          <button class="btn btn-secondary" onclick="CNCApp.openThreadsHub()">🔩 Kompendium Gwintów & Przejazdów</button>
          <button class="btn btn-secondary" onclick="CNCApp.openNewWikiModal()">＋ Dodaj własny wpis Wiki</button>
        </div>
      </div>

      <!-- Kafelki szybkiego dostępu do głównych działów -->
      <div class="grid-4" style="margin-bottom:1.25rem;">
        <div class="card card-hover" style="cursor:pointer;" onclick="CNCApp.navigate('nxcam')">
          <div style="font-size:1.5rem; margin-bottom:0.3rem;">💠</div>
          <div style="font-weight:800; font-size:1.02rem;">Siemens NX CAM</div>
          <div style="font-size:0.82rem; color:var(--text-muted); margin-top:0.2rem;">${window.CNCData.nxCam.operations.length} operacji + interaktywne drzewko Eksploratora (Bazowy, Poziomy, Strategia, Ruchy pomocnicze) w PL/EN.</div>
        </div>
        <div class="card card-hover" style="cursor:pointer;" onclick="CNCApp.navigate('sinumerik')">
          <div style="font-size:1.5rem; margin-bottom:0.3rem;">🎛️</div>
          <div style="font-weight:800; font-size:1.02rem;">Sinumerik & SinuTrain</div>
          <div style="font-size:0.82rem; color:var(--text-muted); margin-top:0.2rem;">Klikalny panel sterowania Siemensa, encyklopedia i generator cykli CYCLE81–97, ShopMill i ShopTurn.</div>
        </div>
        <div class="card card-hover" style="cursor:pointer;" onclick="CNCApp.navigate('simulator')">
          <div style="font-size:1.5rem; margin-bottom:0.3rem;">🧊</div>
          <div style="font-weight:800; font-size:1.02rem;">Symulator 3D G-Code</div>
          <div style="font-size:0.82rem; color:var(--text-muted); margin-top:0.2rem;">Bryłowe usuwanie materiału 3D (Frezarka + Tokarka), praca krokowa SBL i wykrywanie alarmów Sinumerik.</div>
        </div>
        <div class="card card-hover" style="cursor:pointer;" onclick="CNCApp.navigate('calculators')">
          <div style="font-size:1.5rem; margin-bottom:0.3rem;">🧮</div>
          <div style="font-weight:800; font-size:1.02rem;">Obróbka & Kalkulatory</div>
          <div style="font-size:0.82rem; color:var(--text-muted); margin-top:0.2rem;">4 dekodery ISO (płytki, noże, wytaczaki, ściernice), badania oprawek HSM, metrologia SGP, 8 kalkulatorów (zc, G2.5, Taylor, ROI) i gwinty.</div>
        </div>
      </div>

      ${!syncCfg.token ? `
        <div class="callout callout-warn" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.75rem; margin-bottom:1.25rem;">
          <div>
            <strong>☁️ Chcesz widzieć ten sam stan (zakładki, notatki, historię wyszukiwań, programy i kolory) na telefonie, tablecie i laptopie po Wi-Fi?</strong><br/>
            Połącz bezpłatną synchronizację <strong>GitHub Gist Sync</strong> na tym samym koncie GitHub, na którym umieścisz aplikację!
          </div>
          <button class="btn btn-sm btn-primary" onclick="CNCApp.navigate('settings')">Skonfiguruj w 30 sekund →</button>
        </div>
      ` : ''}

      <div class="grid-3">
        <!-- ZAKŁADKI / ULUBIONE -->
        <div class="card">
          <div class="card-title">
            <span>⭐ Twoje Zakładki (${s.bookmarks.length})</span>
          </div>
          ${s.bookmarks.length === 0
            ? `<p style="font-size:0.84rem; color:var(--text-muted);">Brak zapisanych zakładek. Kliknij „☆ Dodaj zakładkę” przy dowolnej operacji NX, cyklu Sinumerik lub artykule, aby przypiąć go tutaj.</p>`
            : s.bookmarks.map((b) => `
                <div style="padding:0.55rem 0; border-bottom:1px solid var(--border-color); display:flex; justify-content:space-between; align-items:center; gap:0.5rem;">
                  <div style="cursor:pointer;" onclick="CNCApp.openDeepItem('${escapeHtml(b.route)}', '${escapeHtml(b.subType || '')}', '${escapeHtml(b.targetId || '')}')">
                    <span class="badge badge-primary" style="font-size:0.66rem;">${escapeHtml(b.category)}</span>
                    <div style="font-weight:600; font-size:0.88rem; margin-top:0.15rem;">${escapeHtml(b.title)}</div>
                  </div>
                  <button class="btn btn-sm btn-icon" title="Usuń z zakładek" onclick="CNCApp.removeBookmarkById('${escapeHtml(b.id)}')">✕</button>
                </div>
              `).join('')}
        </div>

        <!-- OSTATNIO PRZEGLĄDANE & HISTORIA WYSZUKIWAŃ -->
        <div class="card">
          <div class="card-title">
            <span>🕒 Ostatnio przeglądane i szukane</span>
            ${s.searchHistory.length ? `<button class="btn btn-sm" onclick="CNCState.clearSearchHistory(); CNCApp.render();">Wyczyść</button>` : ''}
          </div>
          ${s.searchHistory.length > 0 ? `
            <div style="margin-bottom:0.8rem;">
              <div style="font-size:0.73rem; color:var(--text-dim); font-weight:700; text-transform:uppercase; margin-bottom:0.35rem;">Ostatnie wyszukiwania:</div>
              <div style="display:flex; flex-wrap:wrap; gap:0.35rem;">
                ${s.searchHistory.slice(0, 10).map((q) => `
                  <span class="badge" style="cursor:pointer;" onclick="CNCApp.triggerSearch('${jsAttr(q)}')">🔍 ${escapeHtml(q)}</span>
                `).join('')}
              </div>
            </div>
          ` : ''}

          <div style="font-size:0.73rem; color:var(--text-dim); font-weight:700; text-transform:uppercase; margin-bottom:0.35rem;">Ostatnio otwierane tematy:</div>
          ${s.recentItems.length === 0
            ? `<p style="font-size:0.83rem; color:var(--text-muted);">Przeglądane operacje NX i cykle Sinumerik pojawią się automatycznie na tej liście na wszystkich Twoich urządzeniach.</p>`
            : s.recentItems.slice(0, 6).map((r) => `
                <div style="padding:0.42rem 0; border-bottom:1px solid var(--border-color); cursor:pointer; font-size:0.84rem;" onclick="CNCApp.openDeepItem('${escapeHtml(r.route)}', '${escapeHtml(r.subType || '')}', '${escapeHtml(r.targetId || '')}')">
                  <span style="color:var(--accent-primary); font-weight:600;">${escapeHtml(r.category)}:</span> ${escapeHtml(r.title)}
                </div>
              `).join('')}
        </div>

        <!-- WŁASNE WPISY WIKI & NOTATKI -->
        <div class="card">
          <div class="card-title">
            <span>📚 Własna Wiki (${s.customWiki.length}) & Notatki (${noteKeys.length})</span>
            <button class="btn btn-sm btn-secondary" onclick="CNCApp.openNewWikiModal()">＋ Nowy</button>
          </div>
          ${s.customWiki.slice(0, 4).map((w) => `
            <div style="padding:0.5rem 0; border-bottom:1px solid var(--border-color); cursor:pointer;" onclick="CNCApp.navigate('training'); CNCApp.setTrainTab('wiki');">
              <div style="font-weight:600; font-size:0.88rem;">${escapeHtml(w.title)}</div>
              <div style="font-size:0.78rem; color:var(--text-muted);">${escapeHtml(w.summary || '')}</div>
            </div>
          `).join('')}
          ${s.savedPrograms.length > 0 ? `
            <div style="margin-top:0.75rem; font-size:0.8rem; color:var(--text-muted);">
              💾 Zapisane własne programy G-code: <strong>${s.savedPrograms.length}</strong>
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  // ==========================================================================
  // 2. WIDOK: SIEMENS NX CAM (KOMPENDIUM + DRZEWKO EKSPLORATORA PL/EN)
  // ==========================================================================
  function formatNxTitle(pl, en, langMode) {
    if (langMode === 'pl') return pl;
    if (langMode === 'en') return en;
    return `${pl} (${en})`;
  }

  function renderNxCam(container) {
    const nx = window.CNCData.nxCam;
    const theme = window.CNCState.get().theme;
    const lang = theme.nxLang || 'both';
    const dlgStyle = theme.nxDialogStyle || 'explorer';

    const filteredOps = uiState.nxCatFilter === 'all'
      ? nx.operations
      : nx.operations.filter((op) => op.category === uiState.nxCatFilter);

    let activeOp = nx.operations.find((o) => o.id === uiState.nxSelectedOpId) || filteredOps[0] || nx.operations[0];
    if (!filteredOps.some((o) => o.id === activeOp.id) && filteredOps.length > 0) {
      activeOp = filteredOps[0];
      uiState.nxSelectedOpId = activeOp.id;
    }

    let activeNode = activeOp.explorerNodes.find((n) => n.id === uiState.nxSelectedNodeId) || activeOp.explorerNodes[0];

    // Filtrowanie parametrów wewnątrz okna operacji NX!
    const pQuery = uiState.nxParamSearch.trim().toLowerCase();
    let matchingParamsAcrossAllNodes = [];
    if (pQuery.length >= 2) {
      activeOp.explorerNodes.forEach((nd) => {
        nd.groups.forEach((gr) => {
          gr.params.forEach((p) => {
            const hay = `${p.pl} ${p.en} ${p.values} ${p.desc} ${p.rec}`.toLowerCase();
            if (hay.includes(pQuery)) {
              matchingParamsAcrossAllNodes.push({ node: nd, group: gr, param: p });
            }
          });
        });
      });
    }

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">💠 Siemens NX CAM — Operacje i Drzewko Ustawień</h1>
          <p class="page-desc">Kompletna dokumentacja operacji frezarskich 2.5D/3D/5X, wiertarskich i tokarskich wraz z interaktywnym oknem Eksploratora NX 2412 (opis każdej zakładki i każdego parametru bez szukania w sieci).</p>
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:0.55rem; align-items:center;">
          <div>
            <div style="font-size:0.68rem; color:var(--text-dim); margin-bottom:2px;">Język nazw NX CAM:</div>
            <div class="seg-group">
              <button class="seg-btn ${lang === 'both' ? 'active' : ''}" onclick="CNCApp.setNxPrefs('both', null)">PL + EN</button>
              <button class="seg-btn ${lang === 'pl' ? 'active' : ''}" onclick="CNCApp.setNxPrefs('pl', null)">Tylko PL</button>
              <button class="seg-btn ${lang === 'en' ? 'active' : ''}" onclick="CNCApp.setNxPrefs('en', null)">Tylko EN</button>
            </div>
          </div>
          <div>
            <div style="font-size:0.68rem; color:var(--text-dim); margin-bottom:2px;">Układ okna operacji:</div>
            <div class="seg-group">
              <button class="seg-btn ${dlgStyle === 'explorer' ? 'active' : ''}" onclick="CNCApp.setNxPrefs(null, 'explorer')">Nowy Eksplorator (NX 2412)</button>
              <button class="seg-btn ${dlgStyle === 'classic' ? 'active' : ''}" onclick="CNCApp.setNxPrefs(null, 'classic')">+ Ścieżki Klasyczne</button>
            </div>
          </div>
        </div>
      </div>

      <div class="tabs-bar">
        <button class="tab-btn ${uiState.nxSubTab === 'ops' ? 'active' : ''}" onclick="CNCApp.setNxSubTab('ops')">🛠️ Katalog Operacji & Okno Ustawień (${nx.operations.length})</button>
        <button class="tab-btn ${uiState.nxSubTab === 'fund' ? 'active' : ''}" onclick="CNCApp.setNxSubTab('fund')">🧭 Setup: WORKPIECE, MCS, 3D IPW & Nawigatory</button>
        <button class="tab-btn ${uiState.nxSubTab === 'map' ? 'active' : ''}" onclick="CNCApp.setNxSubTab('map')">🔄 Mapa: Nowy NX 2412 ↔ Stary Interfejs NX</button>
      </div>

      ${uiState.nxSubTab === 'ops' ? `
        <!-- Filtr grup typów operacji NX -->
        <div style="display:flex; flex-wrap:wrap; gap:0.4rem; margin-bottom:0.9rem;">
          ${[
            ['all', 'Wszystkie typy'],
            ['mill_planar', 'mill_planar (2.5D Planarne)'],
            ['mill_contour', 'mill_contour (3D / Zgrubne / Powierzchnie)'],
            ['hole_making', 'hole_making (Otwory i Gwinty)'],
            ['turning', 'turning (Toczenie CNC)'],
            ['mill_multi-axis', 'mill_multi-axis (4 / 5-Osiowe)'],
            ['cam_legacy', 'Fazowanie i Gratowanie'],
            ['probing', 'probing (Sondy Pomiarowe i GMC)']
          ].map(([catId, catName]) => `
            <button class="btn btn-sm ${uiState.nxCatFilter === catId ? 'btn-primary' : ''}" onclick="CNCApp.setNxCat('${catId}')">${catName}</button>
          `).join('')}
        </div>

        <!-- Lista kafelków operacji w wybranej kategorii -->
        <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(235px, 1fr)); gap:0.55rem; margin-bottom:1.15rem;">
          ${filteredOps.map((op) => {
            const isSel = op.id === activeOp.id;
            return `
              <div class="card" style="padding:0.68rem 0.85rem; cursor:pointer; border-color:${isSel ? 'var(--accent-primary)' : 'var(--border-color)'}; background:${isSel ? 'rgba(var(--accent-primary-rgb), 0.11)' : 'var(--bg-surface)'};" onclick="CNCApp.selectNxOp('${op.id}')">
                <div style="display:flex; align-items:center; gap:0.45rem; font-weight:700; font-size:0.86rem;">
                  <span>${op.icon}</span>
                  <span>${escapeHtml(formatNxTitle(op.namePl, op.nameEn, lang))}</span>
                </div>
                <div style="font-size:0.71rem; color:var(--text-dim); font-family:var(--font-mono); margin-top:0.2rem;">${escapeHtml(op.category)} → ${escapeHtml(op.subtypeCode)}</div>
              </div>
            `;
          }).join('')}
        </div>

        <!-- KARTA OPISU WYBRANEJ OPERACJI -->
        <div class="card" style="margin-bottom:1.1rem;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:0.75rem; flex-wrap:wrap; margin-bottom:0.7rem;">
            <div>
              <span class="badge badge-primary badge-mono">${escapeHtml(activeOp.category)} / ${escapeHtml(activeOp.subtypeCode)}</span>
              <h2 style="margin:0.35rem 0 0; font-size:1.3rem;">${activeOp.icon} ${escapeHtml(formatNxTitle(activeOp.namePl, activeOp.nameEn, lang))}</h2>
            </div>
            ${renderBookmarkButton({
              id: activeOp.id,
              category: 'NX CAM',
              title: `${activeOp.namePl} (${activeOp.nameEn})`,
              route: 'nxcam',
              subType: 'op',
              targetId: activeOp.id
            })}
          </div>

          <div class="grid-2" style="gap:0.9rem; margin-bottom:0.75rem;">
            <div style="background:var(--bg-surface-2); padding:0.8rem; border-radius:var(--radius-sm);">
              <div style="font-weight:700; font-size:0.82rem; color:var(--accent-primary); margin-bottom:0.25rem;">🎯 Do czego najlepiej wykorzystać?</div>
              <div style="font-size:0.87rem;">${escapeHtml(activeOp.bestFor)}</div>
            </div>
            <div style="background:var(--bg-surface-2); padding:0.8rem; border-radius:var(--radius-sm);">
              <div style="font-weight:700; font-size:0.82rem; color:var(--accent-secondary); margin-bottom:0.25rem;">⚙️ Co robi i jak działa ścieżka?</div>
              <div style="font-size:0.87rem;">${escapeHtml(activeOp.whatItDoes)}</div>
            </div>
          </div>

          <div style="font-size:0.85rem; margin-bottom:0.55rem;"><strong>🔧 Zalecane narzędzia:</strong> <span style="color:var(--text-muted);">${escapeHtml(activeOp.tools)}</span></div>

          <div class="callout callout-warn" style="margin-bottom:0;">
            <strong>💡 Wskazówki praktyczne i pułapki z instrukcji NX CAM:</strong>
            <ul style="margin:0.35rem 0 0; padding-left:1.2rem;">
              ${activeOp.tipsAndTraps.map((t) => `<li style="margin-bottom:0.25rem;">${escapeHtml(t)}</li>`).join('')}
            </ul>
          </div>
        </div>

        <!-- INTERAKTYWNE OKNO DIALOGOWE OPERACJI NX CAM (DRZEWKO PO LEWEJ + WSZYSTKIE PARAMETRY PO PRAWEJ!) -->
        <div class="nx-dialog-window">
          <div class="nx-dialog-titlebar">
            <span>⚙️ Okno parametrów NX CAM: ${escapeHtml(formatNxTitle(activeOp.namePl, activeOp.nameEn, lang))}</span>
            <span style="font-size:0.75rem; opacity:0.85; font-family:var(--font-mono);">Kliknij dowolny węzeł z lewego drzewka lub filtruj parametry</span>
          </div>

          <div class="nx-dialog-body">
            <!-- LEWE DRZEWKO EKSPLORATORA NX 2412 -->
            <div class="nx-explorer-tree">
              <input
                type="search"
                class="form-input"
                style="font-size:0.78rem; padding:0.38rem 0.55rem; margin-bottom:0.35rem;"
                placeholder="🔍 Szukaj w tej operacji..."
                value="${escapeHtml(uiState.nxParamSearch)}"
                oninput="CNCApp.setNxParamSearch(this.value)"
              />
              ${activeOp.explorerNodes.map((nd) => `
                <div class="nx-tree-node ${!pQuery && nd.id === activeNode.id ? 'active' : ''}" onclick="CNCApp.selectNxNode('${nd.id}')">
                  <span>▸</span>
                  <span>${escapeHtml(formatNxTitle(nd.pl, nd.en, lang))}</span>
                </div>
              `).join('')}
            </div>

            <!-- PRAWA CZĘŚĆ Z DOKŁADNYM OPISEM WSZYSTKICH OPCJI W DANEJ ZAKŁADCE -->
            <div class="nx-params-pane">
              ${pQuery.length >= 2 ? `
                <div style="margin-bottom:0.8rem; font-weight:700; color:var(--accent-primary);">
                  Wyniki wyszukiwania parametru „${escapeHtml(uiState.nxParamSearch)}” we wszystkich zakładkach (${matchingParamsAcrossAllNodes.length}):
                </div>
                ${matchingParamsAcrossAllNodes.length === 0
                  ? `<p style="color:var(--text-muted);">Nie znaleziono takiego parametru w bieżącej operacji.</p>`
                  : matchingParamsAcrossAllNodes.map(({ node, group, param }) => `
                      <div class="nx-param-group">
                        <div class="nx-param-group-header">
                          <span>${escapeHtml(node.pl)} (${escapeHtml(node.en)}) → ${escapeHtml(group.titlePl)}</span>
                        </div>
                        <div class="nx-param-row">
                          <div>
                            <div class="nx-param-name">${escapeHtml(formatNxTitle(param.pl, param.en, lang))}</div>
                            <span class="nx-param-en">Wartości: ${escapeHtml(param.values)}</span>
                          </div>
                          <div>
                            <div class="nx-param-desc">${escapeHtml(param.desc)}</div>
                            <span class="nx-param-rec">✓ Zalecane: ${escapeHtml(param.rec)}</span>
                          </div>
                        </div>
                      </div>
                    `).join('')}
              ` : `
                <div style="margin-bottom:0.9rem; padding-bottom:0.7rem; border-bottom:1px solid var(--border-color);">
                  <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
                    <h3 style="margin:0; font-size:1.1rem;">📂 Węzeł: ${escapeHtml(formatNxTitle(activeNode.pl, activeNode.en, lang))}</h3>
                    ${dlgStyle === 'classic' || lang === 'both'
                      ? `<span class="badge badge-mono" title="Lokalizacja tej grupy w klasycznym oknie dialogowym starszego NX">Klasyczny NX: ${escapeHtml(activeNode.classicEn)}</span>`
                      : ''}
                  </div>
                  <p style="margin:0.35rem 0 0; font-size:0.86rem; color:var(--text-muted);">${escapeHtml(activeNode.summary)}</p>
                </div>

                ${activeNode.groups.map((gr) => `
                  <div class="nx-param-group">
                    <div class="nx-param-group-header">
                      <span>▾ ${escapeHtml(formatNxTitle(gr.titlePl, gr.titleEn, lang))}</span>
                    </div>
                    ${gr.params.map((p) => `
                      <div class="nx-param-row">
                        <div>
                          <div class="nx-param-name">${escapeHtml(lang === 'en' ? p.en : p.pl)}</div>
                          ${lang !== 'pl' ? `<span class="nx-param-en">EN: ${escapeHtml(p.en)}</span>` : ''}
                          <span class="nx-param-en" style="color:var(--accent-primary); margin-top:0.2rem;">Opcje: ${escapeHtml(p.values)}</span>
                        </div>
                        <div>
                          <div class="nx-param-desc">${escapeHtml(p.desc)}</div>
                          <span class="nx-param-rec">✓ Zalecenie: ${escapeHtml(p.rec)}</span>
                        </div>
                      </div>
                    `).join('')}
                  </div>
                `).join('')}
              `}
            </div>
          </div>
        </div>

        ${renderPersonalNoteWidget(activeOp.id, activeOp.namePl)}
      ` : ''}

      ${uiState.nxSubTab === 'fund' ? `
        <div class="grid-2">
          ${nx.fundamentals.map((f) => `
            <div class="card">
              <div style="display:flex; justify-content:space-between; align-items:start; gap:0.5rem; margin-bottom:0.5rem;">
                <div>
                  <span class="badge badge-primary">${escapeHtml(f.badge)}</span>
                  <h3 style="margin:0.35rem 0 0; font-size:1.08rem;">${escapeHtml(formatNxTitle(f.titlePl, f.titleEn, lang))}</h3>
                </div>
                ${renderBookmarkButton({ id: f.id, category: 'NX Setup', title: f.titlePl, route: 'nxcam', subType: 'fund', targetId: f.id })}
              </div>
              <p style="font-size:0.87rem; color:var(--text-muted);">${escapeHtml(f.summary)}</p>
              <ul style="padding-left:1.15rem; font-size:0.86rem; display:flex; flex-direction:column; gap:0.45rem;">
                ${f.details.map((d) => `<li>${formatInlineMd(d)}</li>`).join('')}
              </ul>
              ${renderPersonalNoteWidget(f.id, f.titlePl)}
            </div>
          `).join('')}
        </div>
      ` : ''}

      ${uiState.nxSubTab === 'map' ? `
        <div class="card">
          <div class="card-title">🔄 Porównanie: Nowe Drzewko Eksploratora (NX 2212 / 2412) ↔ Klasyczne Okno Dialogowe (NX 12 / 1899)</div>
          <p style="font-size:0.86rem; color:var(--text-muted); margin-top:0;"> przydatne, gdy w pracy lub na tutorialu na YouTube widzisz klasyczny interfejs z przyciskami <em>Cutting Parameters / Non Cutting Moves</em>, a pracujesz na nowym interfejsie Eksploratora NX 2412 (lub odwrotnie).</p>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Węzeł w NX 2412 (Polski)</th>
                  <th>Węzeł w NX 2412 (Angielski)</th>
                  <th>Gdzie to było w Klasycznym NX?</th>
                  <th>Zawartość i rola technologiczna</th>
                </tr>
              </thead>
              <tbody>
                ${nx.uiMapping.map((m) => `
                  <tr>
                    <td><strong>${escapeHtml(m.explorerPl)}</strong></td>
                    <td class="form-mono">${escapeHtml(m.explorerEn)}</td>
                    <td class="form-mono" style="color:var(--accent-secondary);">${escapeHtml(m.classicPath)}</td>
                    <td style="color:var(--text-muted);">${escapeHtml(m.role)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      ` : ''}
    `;
  }

  // ==========================================================================
  // 3. WIDOK: SINUMERIK & SINUTRAIN (PANEL + CYKLE + SHOPMILL/SHOPTURN + KODY G)
  // ==========================================================================
  function renderSinumerik(container) {
    const panelData = window.CNCData.sinumerikPanel;
    const cycles = window.CNCData.sinumerikCycles;
    const wop = window.CNCData.shopMillTurn;

    const activeArea = panelData.operatingAreas.find((a) => a.id === uiState.sinuAreaId) || panelData.operatingAreas[0];
    const activeSk = activeArea.vSoftkeys[uiState.sinuSkIndex] || activeArea.vSoftkeys[0];
    const activeMcp = panelData.mcpKeys.find((k) => k.id === uiState.sinuMcpKeyId) || panelData.mcpKeys[0];

    const filteredCycles = uiState.sinuCycleFilter === 'all'
      ? cycles
      : cycles.filter((c) => c.group === uiState.sinuCycleFilter);
    const activeCycle = cycles.find((c) => c.id === uiState.sinuSelectedCycleId) || filteredCycles[0] || cycles[0];

    const gFilter = uiState.sinuGcodeFilter.trim().toLowerCase();
    const filteredGcodes = gFilter
      ? panelData.gcodes.filter((g) => `${g.code} ${g.group} ${g.title} ${g.syntax} ${g.desc}`.toLowerCase().includes(gFilter))
      : panelData.gcodes;

    const wopList = uiState.sinuWopMode === 'shopmill' ? wop.shopMill : wop.shopTurn;

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">🎛️ Sinumerik & SinuTrain — Panel, Cykle, ShopMill i ShopTurn</h1>
          <p class="page-desc">Interaktywna makieta panelu sterowania Siemens Sinumerik Operate (828D / 840D sl) oraz klasycznego HMI, pełny katalog cykli z generatorem kodu oraz opis każdego okienka w ShopMill i ShopTurn.</p>
        </div>
      </div>

      <div class="tabs-bar">
        <button class="tab-btn ${uiState.sinuSubTab === 'panel' ? 'active' : ''}" onclick="CNCApp.setSinuTab('panel')">🖥️ Panel SinuTrain (Klikalne Okna & Przyciski)</button>
        <button class="tab-btn ${uiState.sinuSubTab === 'cycles' ? 'active' : ''}" onclick="CNCApp.setSinuTab('cycles')">🔁 Cykle Sinumerik + Generator (${cycles.length})</button>
        <button class="tab-btn ${uiState.sinuSubTab === 'wop' ? 'active' : ''}" onclick="CNCApp.setSinuTab('wop')">🛠️ ShopMill & ShopTurn (Okienka WOP)</button>
        <button class="tab-btn ${uiState.sinuSubTab === 'gcodes' ? 'active' : ''}" onclick="CNCApp.setSinuTab('gcodes')">📖 Kody G, M i Składnia Sinumerik</button>
      </div>

      ${uiState.sinuSubTab === 'panel' ? `
        <div class="callout" style="margin-top:0; margin-bottom:1rem;">
          👆 <strong>Klikaj bezpośrednio w dolne obszary ekranu SinuTrain</strong> (Machine, Parameters, Program...), <strong>boczne przyciski softkey</strong> po prawej stronie ekranu oraz <strong>klawisze pulpitu maszynowego MCP</strong> na dole, aby przeczytać dokładny opis działania każdego okna!
        </div>

        <!-- INTERAKTYWNA MAKIETA EKRANU SINUTRAIN / SINUMERIK OPERATE -->
        <div class="sinu-frame" style="margin-bottom:1.15rem;">
          <!-- Górny pasek statusu Sinumerik -->
          <div class="sinu-topbar">
            <div class="sinu-top-cell"><strong>⚡ SIEMENS</strong> | ${escapeHtml(activeArea.modeBadge)}</div>
            <div class="sinu-top-cell">CHAN1 | SBL / ROV</div>
            <div class="sinu-top-cell">NC/WKS/MATRYCA_1/ZADANIE.MPF</div>
            <div class="sinu-top-cell" style="border-right:none;">Brak aktywnych alarmów</div>
          </div>

          <div class="sinu-screen-grid">
            <!-- Główna zawartość ekranu zależna od wybranego obszaru -->
            <div class="sinu-main-display">
              <div style="background:#0284c7; color:#fff; padding:0.42rem 0.7rem; font-weight:700; font-size:0.86rem; border-radius:3px; display:flex; justify-content:space-between;">
                <span>Obszar: ${escapeHtml(activeArea.label)} — ${escapeHtml(activeArea.labelPl)}</span>
                <span style="font-size:0.74rem; opacity:0.9;">Klasyczny HMI: ${escapeHtml(activeArea.classicLabel)}</span>
              </div>
              <div style="font-size:0.84rem; color:#1e293b; line-height:1.45;">${escapeHtml(activeArea.overview)}</div>

              <div class="grid-2" style="gap:0.55rem;">
                ${activeArea.screenBlocks.map((b) => `
                  <div class="sinu-dro-box">
                    <div style="font-weight:700; font-size:0.8rem; color:#0369a1; margin-bottom:0.2rem;">▪ ${escapeHtml(b.title)}</div>
                    <div style="font-size:0.77rem; color:#334155; font-family:var(--font-sans);">${formatInlineMd(b.desc)}</div>
                  </div>
                `).join('')}
              </div>

              <!-- Szczegóły wybranego bocznego klawisza Softkey -->
              <div style="margin-top:auto; background:#fffbeb; border:2px solid #f59e0b; border-radius:4px; padding:0.65rem 0.8rem; color:#1e293b;">
                <div style="font-weight:800; font-size:0.86rem; color:#b45309;">👉 Wybrany przycisk boczny: [${escapeHtml(activeSk.label.replace('\n', ' '))}] — ${escapeHtml(activeSk.title)}</div>
                <div style="font-size:0.82rem; margin-top:0.25rem;">${formatInlineMd(activeSk.desc)}</div>
              </div>
            </div>

            <!-- Pionowe klawisze Softkey (po prawej stronie ekranu Siemensa) -->
            <div class="sinu-v-softkeys">
              ${Array.from({ length: 8 }).map((_, idx) => {
                const sk = activeArea.vSoftkeys[idx];
                if (!sk) return `<div class="sinu-sk" style="opacity:0.4; cursor:default;">—</div>`;
                return `
                  <button class="sinu-sk ${idx === uiState.sinuSkIndex ? 'active' : ''}" onclick="CNCApp.selectSinuSk(${idx})">
                    ${escapeHtml(sk.label).replace('\n', '<br/>')}
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          <!-- Poziome dolne klawisze obszarów operacyjnych (Operating Areas) -->
          <div class="sinu-h-softkeys">
            ${panelData.operatingAreas.map((ar) => `
              <button class="sinu-sk ${ar.id === activeArea.id ? 'active' : ''}" onclick="CNCApp.selectSinuArea('${ar.id}')">
                ${escapeHtml(ar.label)}
              </button>
            `).join('')}
            <div class="sinu-sk" onclick="CNCApp.setSinuTab('wop')">ShopMill /<br/>ShopTurn</div>
            <div class="sinu-sk" onclick="CNCApp.navigate('simulator')">3D Sim<br/>Execute</div>
          </div>

          <!-- Dolny Pulpit Maszynowy Operatora MCP -->
          <div class="sinu-mcp-bar">
            <span style="font-size:0.74rem; color:#9ca3af; font-weight:700; margin-right:0.35rem;">PULPIT MCP:</span>
            ${panelData.mcpKeys.map((mk) => `
              <button class="mcp-key ${mk.type === 'start' ? 'start' : mk.type === 'stop' ? 'stop' : ''} ${mk.id === activeMcp.id ? 'active' : ''}" onclick="CNCApp.selectSinuMcp('${mk.id}')">
                ${escapeHtml(mk.label)}
              </button>
            `).join('')}
          </div>
        </div>

        <div class="card">
          <div style="font-weight:700; color:var(--accent-primary); margin-bottom:0.25rem;">🎛️ Działanie wybranego klawisza pulpitu MCP: [${escapeHtml(activeMcp.label)}]</div>
          <div style="font-size:0.88rem;">${escapeHtml(activeMcp.desc)}</div>
        </div>
      ` : ''}

      ${uiState.sinuSubTab === 'cycles' ? `
        <div style="display:flex; gap:0.45rem; flex-wrap:wrap; margin-bottom:0.9rem;">
          <button class="btn btn-sm ${uiState.sinuCycleFilter === 'all' ? 'btn-primary' : ''}" onclick="CNCApp.setSinuCycleFilter('all')">Wszystkie cykle</button>
          <button class="btn btn-sm ${uiState.sinuCycleFilter === 'drilling' ? 'btn-primary' : ''}" onclick="CNCApp.setSinuCycleFilter('drilling')">🔩 Wiercenie, Gwintowanie & Szyki</button>
          <button class="btn btn-sm ${uiState.sinuCycleFilter === 'milling' ? 'btn-primary' : ''}" onclick="CNCApp.setSinuCycleFilter('milling')">🌀 Cykle Frezarskie & 3D HSM</button>
          <button class="btn btn-sm ${uiState.sinuCycleFilter === 'turning' ? 'btn-primary' : ''}" onclick="CNCApp.setSinuCycleFilter('turning')">🔄 Cykle Tokarskie</button>
          <button class="btn btn-sm ${uiState.sinuCycleFilter === 'probing' ? 'btn-primary' : ''}" onclick="CNCApp.setSinuCycleFilter('probing')">📡 Cykle Pomiarowe Sondą 3D</button>
        </div>

        <div class="grid-3" style="margin-bottom:1.1rem; grid-template-columns:repeat(auto-fill, minmax(225px, 1fr)); gap:0.55rem;">
          ${filteredCycles.map((c) => `
            <div class="card" style="padding:0.65rem 0.85rem; cursor:pointer; border-color:${c.id === activeCycle.id ? 'var(--accent-primary)' : 'var(--border-color)'}; background:${c.id === activeCycle.id ? 'rgba(var(--accent-primary-rgb),0.12)' : 'var(--bg-surface)'};" onclick="CNCApp.selectSinuCycle('${c.id}')">
              <div class="form-mono" style="font-weight:800; color:var(--accent-primary); font-size:0.92rem;">${escapeHtml(c.code)}</div>
              <div style="font-size:0.8rem; color:var(--text-main); margin-top:0.15rem;">${escapeHtml(c.title)}</div>
            </div>
          `).join('')}
        </div>

        <div class="card">
          <div style="display:flex; justify-content:space-between; align-items:start; flex-wrap:wrap; gap:0.75rem; margin-bottom:0.65rem;">
            <div>
              <span class="badge badge-primary">${escapeHtml(activeCycle.groupLabel)}</span>
              <h2 style="margin:0.3rem 0 0; font-size:1.3rem;" class="form-mono">${escapeHtml(activeCycle.code)} — ${escapeHtml(activeCycle.title)}</h2>
            </div>
            <div style="display:flex; gap:0.45rem; flex-wrap:wrap;">
              <button class="btn btn-sm btn-primary" onclick="CNCApp.sendCycleExampleToSim('${activeCycle.id}')">▶ Przetestuj przykład w Symulatorze 3D</button>
              ${renderBookmarkButton({ id: activeCycle.id, category: 'Sinumerik Cykl', title: `${activeCycle.code} — ${activeCycle.title}`, route: 'sinumerik', subType: 'cycle', targetId: activeCycle.id })}
            </div>
          </div>

          <div style="background:var(--bg-input); padding:0.6rem 0.85rem; border-radius:var(--radius-sm); border:1px solid var(--border-strong); font-family:var(--font-mono); font-size:0.84rem; color:var(--accent-secondary); margin-bottom:0.75rem;">
            Składnia: ${escapeHtml(activeCycle.syntax)}
          </div>

          <p style="font-size:0.88rem;">${formatInlineMd(activeCycle.summary)}</p>
          <div class="callout callout-warn">💡 <strong>Wskazówka technologiczna:</strong> ${formatInlineMd(activeCycle.tips)}</div>

          <!-- INTERAKTYWNY TABELARYCZNY GENERATOR WYWOŁANIA CYKLU -->
          <h3 style="font-size:1rem; margin:1.1rem 0 0.55rem;">⚡ Interaktywna tabela wszystkich parametrów + Generator bloku NC</h3>
          <div class="table-wrap" style="margin-bottom:0.85rem;">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Parametr</th>
                  <th>Wartość do generatora</th>
                  <th>Jednostka / Zakres</th>
                  <th>Dokładny opis znaczenia w Sinumeriku</th>
                </tr>
              </thead>
              <tbody>
                ${activeCycle.params.map((p, idx) => `
                  <tr>
                    <td class="form-mono"><strong style="color:var(--accent-primary);">${escapeHtml(p.name)}</strong><div style="font-family:var(--font-sans); font-size:0.75rem; color:var(--text-main);">${escapeHtml(p.label)}</div></td>
                    <td><input type="text" class="form-input form-mono cyc-gen-input" data-idx="${idx}" style="width:120px; padding:0.32rem 0.5rem; font-size:0.82rem;" value="${escapeHtml(p.def)}" oninput="CNCApp.updateCycleGenerator('${activeCycle.id}')" /></td>
                    <td class="form-mono" style="font-size:0.78rem; color:var(--text-muted);">${escapeHtml(p.unit)}</td>
                    <td style="font-size:0.83rem; color:var(--text-muted);">${formatInlineMd(p.desc)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>

          <div style="background:var(--bg-input); padding:0.8rem; border-radius:var(--radius-sm); border:1px solid var(--accent-primary); display:flex; justify-content:space-between; align-items:center; gap:0.75rem; flex-wrap:wrap;">
            <code id="generatedCycleCall" class="form-mono" style="font-size:0.88rem; color:var(--accent-primary); word-break:break-all;"></code>
            <button class="btn btn-sm btn-secondary" onclick="CNCApp.copyGeneratedCycle()">📋 Kopiuj wywołanie cyklu</button>
          </div>

          <h4 style="margin:1rem 0 0.4rem; font-size:0.9rem;">Przykładowy kompletny program z użyciem ${escapeHtml(activeCycle.code)}:</h4>
          <pre style="background:var(--bg-code); color:var(--text-code); padding:0.85rem; border-radius:var(--radius-sm); border:1px solid var(--border-code); font-family:var(--font-mono); font-size:0.82rem; overflow-x:auto; margin:0;">${escapeHtml(activeCycle.example)}</pre>

          ${renderPersonalNoteWidget(activeCycle.id, activeCycle.code)}
        </div>
      ` : ''}

      ${uiState.sinuSubTab === 'wop' ? `
        <div class="card" style="margin-bottom:1.1rem;">
          <div class="card-title">
            <span>Zasady programowania warsztatowego WOP (ShopMill & ShopTurn)</span>
            <div class="seg-group">
              <button class="seg-btn ${uiState.sinuWopMode === 'shopmill' ? 'active' : ''}" onclick="CNCApp.setWopMode('shopmill')">🟦 ShopMill (Frezarka)</button>
              <button class="seg-btn ${uiState.sinuWopMode === 'shopturn' ? 'active' : ''}" onclick="CNCApp.setWopMode('shopturn')">🔄 ShopTurn (Tokarka)</button>
            </div>
          </div>
          <p style="font-size:0.87rem; color:var(--text-muted); margin-top:0;">${formatInlineMd(wop.concepts.intro)}</p>
          <div class="grid-2" style="gap:0.85rem;">
            <div style="background:var(--bg-surface-2); padding:0.75rem; border-radius:var(--radius-sm);">
              <strong style="font-size:0.84rem; color:var(--accent-primary);">3-częściowa budowa programu WOP:</strong>
              <ul style="margin:0.35rem 0 0; padding-left:1.15rem; font-size:0.82rem;">
                ${wop.concepts.structure.map((s) => `<li style="margin-bottom:0.3rem;"><strong>${escapeHtml(s.step)}:</strong> ${formatInlineMd(s.desc)}</li>`).join('')}
              </ul>
            </div>
            <div style="background:var(--bg-surface-2); padding:0.75rem; border-radius:var(--radius-sm);">
              <strong style="font-size:0.84rem; color:var(--accent-secondary);">Stałe klawisze boczne w każdym okienku:</strong>
              <ul style="margin:0.35rem 0 0; padding-left:1.15rem; font-size:0.82rem;">
                ${wop.concepts.softkeys.map((k) => `<li style="margin-bottom:0.3rem;"><strong>${escapeHtml(k.key)}:</strong> ${formatInlineMd(k.desc)}</li>`).join('')}
              </ul>
            </div>
          </div>
        </div>

        <div style="display:flex; flex-direction:column; gap:1rem;">
          ${wopList.map((win) => `
            <div class="card">
              <div style="display:flex; justify-content:space-between; align-items:start; gap:0.5rem; flex-wrap:wrap;">
                <div>
                  <span class="badge badge-secondary">${escapeHtml(win.tab)}</span>
                  <h3 style="margin:0.3rem 0 0.2rem; font-size:1.12rem;">${escapeHtml(win.title)}</h3>
                  <div style="font-size:0.82rem; color:var(--text-muted); margin-bottom:0.65rem;">${escapeHtml(win.subtitle)} — <em>${escapeHtml(win.whenToUse)}</em></div>
                </div>
                ${renderBookmarkButton({ id: win.id, category: uiState.sinuWopMode === 'shopmill' ? 'ShopMill' : 'ShopTurn', title: win.title, route: 'sinumerik', subType: 'wop', targetId: win.id })}
              </div>
              <div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th style="width:24%;">Pole / Parametr okienka</th>
                      <th style="width:18%;">Jednostki / Opcje</th>
                      <th>Szczegółowy opis działania i zalecenia</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${win.fields.map((f) => `
                      <tr>
                        <td><strong class="form-mono" style="color:var(--accent-primary);">${escapeHtml(f.param)}</strong></td>
                        <td class="form-mono" style="font-size:0.78rem; color:var(--accent-secondary);">${escapeHtml(f.unit)}</td>
                        <td style="font-size:0.84rem;">${formatInlineMd(f.desc)}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
              ${renderPersonalNoteWidget(win.id, win.title)}
            </div>
          `).join('')}
        </div>
      ` : ''}

      ${uiState.sinuSubTab === 'gcodes' ? `
        <div class="card" style="margin-bottom:1rem;">
          <input
            type="search"
            class="form-input"
            style="width:100%;"
            placeholder="🔍 Filtruj kody G, M i komendy Sinumerika (np. CR=, RND=, ANG=, G41, G96, LIMS, G111, TRANS, MCALL)..."
            value="${escapeHtml(uiState.sinuGcodeFilter)}"
            oninput="CNCApp.setSinuGcodeFilter(this.value)"
          />
        </div>
        <div class="grid-2">
          ${filteredGcodes.map((g) => `
            <div class="card">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.35rem;">
                <span class="form-mono" style="font-size:1.05rem; font-weight:800; color:var(--accent-primary);">${escapeHtml(g.code)}</span>
                <span class="badge">${escapeHtml(g.group)}</span>
              </div>
              <div style="font-weight:700; font-size:0.92rem; margin-bottom:0.35rem;">${escapeHtml(g.title)}</div>
              <pre style="background:var(--bg-input); padding:0.45rem 0.65rem; border-radius:4px; font-family:var(--font-mono); font-size:0.79rem; color:var(--accent-secondary); margin:0 0 0.45rem; overflow-x:auto;">${escapeHtml(g.syntax)}</pre>
              <div style="font-size:0.84rem; color:var(--text-muted);">${formatInlineMd(g.desc)}</div>
            </div>
          `).join('')}
        </div>
      ` : ''}
    `;

    if (uiState.sinuSubTab === 'cycles') {
      CNCApp.updateCycleGenerator(activeCycle.id);
    }
  }

  // ==========================================================================
  // 4. WIDOK: OBRÓBKA SKRAWANIEM, DEKODER ISO PŁYTEK I TABELE
  // ==========================================================================
  function renderMachining(container) {
    const mach = window.CNCData.machining;
    const adv = window.CNCData.machiningAdv || {};
    const thDb = window.CNCData.threads;
    const activeSlotObj = mach.isoInsertSlots[uiState.isoActiveSlot] || mach.isoInsertSlots[0];
    const fullIsoCode = `${uiState.isoCodeSelected.slice(0, 4).join('')} ${uiState.isoCodeSelected.slice(4, 7).join('')}-${uiState.isoCodeSelected[7]}`;

    const extSlots = adv.holderExtSlots || [];
    const activeExtObj = extSlots[uiState.holderExtActiveSlot] || extSlots[0];
    const fullExtCode = `${uiState.holderExtSelected.slice(0, 5).join('')} ${uiState.holderExtSelected[5]}${uiState.holderExtSelected[6]}${uiState.holderExtSelected[7]} ${uiState.holderExtSelected[8]}`;

    const borSlots = adv.boringBarSlots || [];
    const activeBorObj = borSlots[uiState.boringActiveSlot] || borSlots[0];
    const fullBorCode = `${uiState.boringSelected.slice(0, 3).join('')}-${uiState.boringSelected.slice(3, 8).join('')} ${uiState.boringSelected[8]}`;

    const whlSlots = adv.grindingWheelSlots || [];
    const activeWhlObj = whlSlots[uiState.wheelActiveSlot] || whlSlots[0];
    const fullWhlCode = `${uiState.wheelSelected[0]} - ${uiState.wheelSelected[1]} - ${uiState.wheelSelected[2]} ${uiState.wheelSelected[3]} ${uiState.wheelSelected[4]} ${uiState.wheelSelected[5]} ${uiState.wheelSelected[6]}`;

    // Obliczenia układu roboczego geometrii ostrza (Δh powyżej/poniżej osi + kąt wzniosu gwintu)
    const tgc = uiState.toolGeomCalc;
    const sinTau = Math.max(-0.95, Math.min(0.95, (2 * Number(tgc.deltaH || 0)) / Math.max(1, Number(tgc.d || 20))));
    const tauDeg = (Math.asin(sinTau) * 180) / Math.PI;
    const gammaWork = Number(tgc.gamma0 || 0) + tauDeg;
    const alphaWork = Number(tgc.alpha0 || 0) - tauDeg;
    const d2Est = Math.max(1, Number(tgc.d || 20) - 0.65 * Number(tgc.pitch || 1.5));
    const helixPsiDeg = (Math.atan(Number(tgc.pitch || 1.5) / (Math.PI * d2Est)) * 180) / Math.PI;

    const thFilter = uiState.threadFilter.trim().toLowerCase();
    const allThreads = thDb ? thDb.list : [];
    const filteredThreads = allThreads.filter((t) => {
      if (uiState.threadFamFilter !== 'ALL' && t.family !== uiState.threadFamFilter) return false;
      if (!thFilter) return true;
      const hay = `${t.size} ${t.typeLabel} ${t.d} ${t.pitch} ${t.tpi ? t.tpi + ' tpi' : ''} ${t.note || ''}`.toLowerCase();
      return hay.includes(thFilter);
    });

    const pc = uiState.passCalc;
    const passRes = thDb ? thDb.calculateThreadPasses(pc) : null;

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">⚙️ Obróbka Skrawaniem, Oprawki, Gwinty, SGP & Procesy</h1>
          <p class="page-desc">Kompletna encyklopedia inżynierska (Sandvik, Politechnika Poznańska, Schunk, Olszak, Storch, Zaleski, Meldner, Agapiou): 4 interaktywne dekodery ISO, twarde badania oprawek i złączy HSM, ${allThreads.length} gwintów z rozpiską przejazdów, geometria ostrza PN-ISO 3002-1, metrologia SGP (Abbott-Firestone) oraz obróbka otworów H7, lufowa, ścierna i erozyjna.</p>
        </div>
        <button class="btn btn-primary btn-sm" onclick="CNCApp.navigate('calculators')">🧮 Przejdź do Kalkulatorów →</button>
      </div>

      <div class="tabs-bar">
        <button class="tab-btn ${uiState.machSubTab === 'decoder' ? 'active' : ''}" onclick="CNCApp.setMachTab('decoder')">🔍 Dekodery ISO (4w1)</button>
        <button class="tab-btn ${uiState.machSubTab === 'holders' ? 'active' : ''}" onclick="CNCApp.setMachTab('holders')">🔧 Oprawki, Stożki HSM & Sondy</button>
        <button class="tab-btn ${uiState.machSubTab === 'threads' ? 'active' : ''}" onclick="CNCApp.setMachTab('threads')">🔩 Gwinty & Przejazdy (${allThreads.length})</button>
        <button class="tab-btn ${uiState.machSubTab === 'processes' ? 'active' : ''}" onclick="CNCApp.setMachTab('processes')">📐 Geometria Ostrza & Procesy (H7 / Szlif / EDM)</button>
        <button class="tab-btn ${uiState.machSubTab === 'iso' ? 'active' : ''}" onclick="CNCApp.setMachTab('iso')">🟦 Materiały ISO (P–H)</button>
        <button class="tab-btn ${uiState.machSubTab === 'theory' ? 'active' : ''}" onclick="CNCApp.setMachTab('theory')">📘 Teoria, Zużycie & Chłodziwa</button>
        <button class="tab-btn ${uiState.machSubTab === 'tables' ? 'active' : ''}" onclick="CNCApp.setMachTab('tables')">📊 Pasowania, Metrologia SGP & DIN</button>
      </div>

      ${uiState.machSubTab === 'decoder' ? `
        <div style="display:flex; flex-wrap:wrap; gap:0.45rem; margin-bottom:0.95rem;">
          <button class="btn btn-sm ${uiState.decoderMode === 'insert' ? 'btn-primary' : ''}" onclick="CNCApp.setDecoderMode('insert')">🔶 1. Płytki Tokarskie (ISO 1832)</button>
          <button class="btn btn-sm ${uiState.decoderMode === 'holder_ext' ? 'btn-primary' : ''}" onclick="CNCApp.setDecoderMode('holder_ext')">🔪 2. Noże Zewnętrzne (ISO 5608)</button>
          <button class="btn btn-sm ${uiState.decoderMode === 'boring' ? 'btn-primary' : ''}" onclick="CNCApp.setDecoderMode('boring')">🕳️ 3. Wytaczaki Wewnętrzne (ISO)</button>
          <button class="btn btn-sm ${uiState.decoderMode === 'wheel' ? 'btn-primary' : ''}" onclick="CNCApp.setDecoderMode('wheel')">💿 4. Ściernice Spojone (PN-ISO 525)</button>
        </div>

        ${uiState.decoderMode === 'insert' ? `
          <div class="card" style="margin-bottom:1.1rem;">
            <div class="card-title">
              <span>Interaktywny Dekoder Płytek Tokarskich wg ISO 1832: <code style="color:var(--accent-primary); font-size:1.1rem;">${escapeHtml(fullIsoCode)}</code></span>
              <div style="display:flex; gap:0.35rem; flex-wrap:wrap;">
                <button class="btn btn-sm" onclick="CNCApp.loadIsoPreset(['C','N','M','G','12','04','08','PM'])">CNMG 120408-PM (Zgrubna Stal)</button>
                <button class="btn btn-sm" onclick="CNCApp.loadIsoPreset(['C','C','G','T','09','T3','08','AM'])">CCGT 09T308-AM (Alu PA6)</button>
                <button class="btn btn-sm" onclick="CNCApp.loadIsoPreset(['V','N','M','G','16','04','04','PF'])">VNMG 160404-PF (Wykańczak 35°)</button>
                <button class="btn btn-sm" onclick="CNCApp.loadIsoPreset(['D','C','M','T','11','T3','04','MM'])">DCMT 11T304-MM (Wytaczak 55°)</button>
              </div>
            </div>
            <p style="font-size:0.84rem; color:var(--text-muted); margin-top:0;">Kliknij dowolną pozycję kodu poniżej, aby zmienić symbol i odczytać pełną interpretację inżynierską:</p>
            <div class="iso-code-slots">
              ${mach.isoInsertSlots.map((slot, idx) => `
                <div class="iso-slot ${idx === uiState.isoActiveSlot ? 'active' : ''}" onclick="CNCApp.selectIsoSlot(${idx})">
                  <div class="iso-slot-char">${escapeHtml(uiState.isoCodeSelected[idx])}</div>
                  <div class="iso-slot-num">Poz. ${slot.pos}</div>
                </div>
              `).join('')}
            </div>
            <div style="background:var(--bg-surface-2); padding:0.9rem; border-radius:var(--radius-sm); border:1px solid var(--border-strong); margin-bottom:1rem;">
              <div style="font-weight:700; color:var(--accent-primary); margin-bottom:0.5rem;">Edycja pozycji: ${escapeHtml(activeSlotObj.title)}</div>
              <div style="display:flex; flex-direction:column; gap:0.4rem;">
                ${Object.entries(activeSlotObj.options).map(([sym, desc]) => {
                  const chosen = uiState.isoCodeSelected[uiState.isoActiveSlot] === sym;
                  return `
                    <div style="padding:0.48rem 0.7rem; border-radius:4px; cursor:pointer; border:1px solid ${chosen ? 'var(--accent-primary)' : 'var(--border-color)'}; background:${chosen ? 'rgba(var(--accent-primary-rgb),0.14)' : 'var(--bg-surface)'}; font-size:0.84rem;" onclick="CNCApp.setIsoSlotChar(${uiState.isoActiveSlot}, '${sym}')">
                      <strong class="form-mono" style="color:var(--accent-secondary); margin-right:0.5rem;">[${sym}]</strong> ${escapeHtml(desc)}
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
            <div style="background:var(--bg-input); padding:0.85rem; border-radius:var(--radius-sm); border:1px solid var(--border-color); font-size:0.84rem;">
              <strong>📋 Pełne rozszyfrowanie płytki <code>${escapeHtml(fullIsoCode)}</code>:</strong>
              <ul style="margin:0.4rem 0 0; padding-left:1.2rem;">
                ${mach.isoInsertSlots.map((sl, i) => {
                  const ch = uiState.isoCodeSelected[i];
                  return `<li><strong>${escapeHtml(sl.title.slice(3))} [${ch}]:</strong> ${escapeHtml(sl.options[ch] || '')}</li>`;
                }).join('')}
              </ul>
            </div>
          </div>
        ` : ''}

        ${uiState.decoderMode === 'holder_ext' && activeExtObj ? `
          <div class="card">
            <div class="card-title">
              <span>Interaktywny Dekoder Noży Zewnętrznych wg ISO 5608: <code style="color:var(--accent-primary); font-size:1.1rem;">${escapeHtml(fullExtCode)}</code></span>
              <div style="display:flex; gap:0.35rem; flex-wrap:wrap;">
                <button class="btn btn-sm" onclick="CNCApp.loadAdvPreset('holder_ext',['P','C','L','N','L','25','25','M','12'])">PCLNL 2525M 12 (Zgrubny CNC za osią)</button>
                <button class="btn btn-sm" onclick="CNCApp.loadAdvPreset('holder_ext',['S','D','J','C','R','20','20','K','11'])">SDJCR 2020K 11 (Profilowy 55°)</button>
                <button class="btn btn-sm" onclick="CNCApp.loadAdvPreset('holder_ext',['S','V','J','B','L','25','25','M','16'])">SVJBL 2525M 16 (Wykańczak 35°)</button>
                <button class="btn btn-sm" onclick="CNCApp.loadAdvPreset('holder_ext',['M','W','L','N','R','25','25','M','08'])">MWLNR 2525M 08 (Trygon WNMG)</button>
              </div>
            </div>
            <p style="font-size:0.84rem; color:var(--text-muted); margin-top:0;">Kliknij dowolny człon kodu oprawki zewnętrznej (wg <em>Meldner, Darlewski — Narzędzia skrawające</em> oraz ISO 5608):</p>
            <div class="iso-code-slots">
              ${extSlots.map((slot, idx) => `
                <div class="iso-slot ${idx === uiState.holderExtActiveSlot ? 'active' : ''}" onclick="CNCApp.selectAdvSlot('holder_ext', ${idx})">
                  <div class="iso-slot-char">${escapeHtml(uiState.holderExtSelected[idx])}</div>
                  <div class="iso-slot-num">Poz. ${slot.pos}</div>
                </div>
              `).join('')}
            </div>
            <div style="background:var(--bg-surface-2); padding:0.9rem; border-radius:var(--radius-sm); border:1px solid var(--border-strong); margin-bottom:1rem;">
              <div style="font-weight:700; color:var(--accent-primary); margin-bottom:0.5rem;">Edycja pozycji: ${escapeHtml(activeExtObj.title)}</div>
              <div style="display:flex; flex-direction:column; gap:0.4rem;">
                ${Object.entries(activeExtObj.options).map(([sym, desc]) => {
                  const chosen = uiState.holderExtSelected[uiState.holderExtActiveSlot] === sym;
                  return `
                    <div style="padding:0.48rem 0.7rem; border-radius:4px; cursor:pointer; border:1px solid ${chosen ? 'var(--accent-primary)' : 'var(--border-color)'}; background:${chosen ? 'rgba(var(--accent-primary-rgb),0.14)' : 'var(--bg-surface)'}; font-size:0.84rem;" onclick="CNCApp.setAdvSlotChar('holder_ext', ${uiState.holderExtActiveSlot}, '${jsAttr(sym)}')">
                      <strong class="form-mono" style="color:var(--accent-secondary); margin-right:0.5rem;">[${escapeHtml(sym)}]</strong> ${escapeHtml(desc)}
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
            <div style="background:var(--bg-input); padding:0.85rem; border-radius:var(--radius-sm); border:1px solid var(--border-color); font-size:0.84rem;">
              <strong>📋 Pełna specyfikacja oprawki <code>${escapeHtml(fullExtCode)}</code>:</strong>
              <ul style="margin:0.4rem 0 0; padding-left:1.2rem;">
                ${extSlots.map((sl, i) => {
                  const ch = uiState.holderExtSelected[i];
                  return `<li><strong>${escapeHtml(sl.title.slice(3))} [${escapeHtml(ch)}]:</strong> ${escapeHtml(sl.options[ch] || '')}</li>`;
                }).join('')}
              </ul>
            </div>
          </div>
        ` : ''}

        ${uiState.decoderMode === 'boring' && activeBorObj ? (() => {
          const matKey = uiState.boringSelected[0];
          const diaMm = Number(uiState.boringSelected[1]) || 16;
          const maxLd = (matKey === 'F') ? 10 : ((matKey === 'E' || matKey === 'C') ? 6 : 4);
          const minHole = Math.ceil(diaMm * 1.25);
          return `
            <div class="card">
              <div class="card-title">
                <span>Interaktywny Dekoder Wytaczaków Wewnętrznych ISO: <code style="color:var(--accent-primary); font-size:1.1rem;">${escapeHtml(fullBorCode)}</code></span>
                <div style="display:flex; gap:0.35rem; flex-wrap:wrap;">
                  <button class="btn btn-sm" onclick="CNCApp.loadAdvPreset('boring',['E','16','R','S','C','L','C','R','09'])">E16R-SCLCR 09 (Węglik VHM do 6×D)</button>
                  <button class="btn btn-sm" onclick="CNCApp.loadAdvPreset('boring',['A','25','T','P','C','L','N','R','12'])">A25T-PCLNR 12 (Stal z chłodziwem)</button>
                  <button class="btn btn-sm" onclick="CNCApp.loadAdvPreset('boring',['S','12','M','S','D','U','C','R','07'])">S12M-SDUCR 07 (Profilowy 55°)</button>
                  <button class="btn btn-sm" onclick="CNCApp.loadAdvPreset('boring',['F','32','U','D','D','U','N','R','11'])">F32U-DDUNR 11 (Silent Tools 10×D!)</button>
                </div>
              </div>
              <div class="callout callout-success" style="margin-top:0; margin-bottom:0.85rem; font-size:0.83rem;">
                📐 <strong>Parametry montażowe wybranego wytaczaka Ø${diaMm} mm (${escapeHtml(matKey)}):</strong> Maksymalny zalecany wysięg bez drgań: <strong>L_max ≈ ${maxLd * diaMm} mm (${maxLd}×d)</strong> &nbsp;|&nbsp; Minimalna średnica wytaczanego otworu: <strong>D_min ≈ Ø${minHole} mm</strong> &nbsp;|&nbsp; Zalecana długość zaciśnięcia w tulei dzielonej: <strong>q ≥ ${Math.round(diaMm * 3)}–${Math.round(diaMm * 4)} mm (3–4×d)</strong>.
              </div>
              <div class="iso-code-slots">
                ${borSlots.map((slot, idx) => `
                  <div class="iso-slot ${idx === uiState.boringActiveSlot ? 'active' : ''}" onclick="CNCApp.selectAdvSlot('boring', ${idx})">
                    <div class="iso-slot-char">${escapeHtml(uiState.boringSelected[idx])}</div>
                    <div class="iso-slot-num">Poz. ${slot.pos}</div>
                  </div>
                `).join('')}
              </div>
              <div style="background:var(--bg-surface-2); padding:0.9rem; border-radius:var(--radius-sm); border:1px solid var(--border-strong); margin-bottom:1rem;">
                <div style="font-weight:700; color:var(--accent-primary); margin-bottom:0.5rem;">Edycja pozycji: ${escapeHtml(activeBorObj.title)}</div>
                <div style="display:flex; flex-direction:column; gap:0.4rem;">
                  ${Object.entries(activeBorObj.options).map(([sym, desc]) => {
                    const chosen = uiState.boringSelected[uiState.boringActiveSlot] === sym;
                    return `
                      <div style="padding:0.48rem 0.7rem; border-radius:4px; cursor:pointer; border:1px solid ${chosen ? 'var(--accent-primary)' : 'var(--border-color)'}; background:${chosen ? 'rgba(var(--accent-primary-rgb),0.14)' : 'var(--bg-surface)'}; font-size:0.84rem;" onclick="CNCApp.setAdvSlotChar('boring', ${uiState.boringActiveSlot}, '${jsAttr(sym)}')">
                        <strong class="form-mono" style="color:var(--accent-secondary); margin-right:0.5rem;">[${escapeHtml(sym)}]</strong> ${escapeHtml(desc)}
                      </div>
                    `;
                  }).join('')}
                </div>
              </div>
              <div style="background:var(--bg-input); padding:0.85rem; border-radius:var(--radius-sm); border:1px solid var(--border-color); font-size:0.84rem;">
                <strong>📋 Pełna specyfikacja wytaczaka <code>${escapeHtml(fullBorCode)}</code>:</strong>
                <ul style="margin:0.4rem 0 0; padding-left:1.2rem;">
                  ${borSlots.map((sl, i) => {
                    const ch = uiState.boringSelected[i];
                    return `<li><strong>${escapeHtml(sl.title.slice(3))} [${escapeHtml(ch)}]:</strong> ${escapeHtml(sl.options[ch] || '')}</li>`;
                  }).join('')}
                </ul>
              </div>
            </div>
          `;
        })() : ''}

        ${uiState.decoderMode === 'wheel' && activeWhlObj ? (() => {
          const structN = Number(uiState.wheelSelected[5]) || 7;
          const vzPct = 62 - 2 * structN;
          const dims = uiState.wheelSelected[1].split('×');
          const wheelDia = Number(dims[0]) || 250;
          const vsMatch = /(\d+)\s*m\/s/.exec(uiState.wheelSelected[6]);
          const vsMax = vsMatch ? Number(vsMatch[1]) : 35;
          const maxRpmWheel = Math.floor((vsMax * 60000) / (Math.PI * wheelDia));
          return `
            <div class="card">
              <div class="card-title">
                <span>Interaktywny Dekoder Ściernic Spojonych wg PN-ISO 525: <code style="color:var(--accent-primary); font-size:1.02rem;">${escapeHtml(fullWhlCode)}</code></span>
                <div style="display:flex; gap:0.35rem; flex-wrap:wrap;">
                  <button class="btn btn-sm" onclick="CNCApp.loadAdvPreset('wheel',['1','250×25×76.2','99A','60','K','7','V (35 m/s)'])">99A 60 K 7 V (Stal hartowana — płaszczyzny)</button>
                  <button class="btn btn-sm" onclick="CNCApp.loadAdvPreset('wheel',['1','350×40×127','SG','80','J','12','V (50 m/s)'])">SG 80 J 12 V (Creep-Feed / Inconel)</button>
                  <button class="btn btn-sm" onclick="CNCApp.loadAdvPreset('wheel',['11','150×10×32','PKD','120','P','5','B (63 m/s)'])">Garnek PKD 120 B (Ostrzenie VHM)</button>
                  <button class="btn btn-sm" onclick="CNCApp.loadAdvPreset('wheel',['12','150×10×32','CBN','120','K','7','B (63 m/s)'])">Talerz CBN 120 B (Ostrzenie HSS)</button>
                </div>
              </div>
              <div class="callout callout-warn" style="margin-top:0; margin-bottom:0.85rem; font-size:0.83rem;">
                ⚙️ <strong>Obliczenia dla wybranej ściernicy Ø${wheelDia} mm:</strong> Objętościowy udział ziaren ściernych wg wzoru Storcha <code>Vz = 62 - 2·N</code> wynosi <strong>${vzPct}%</strong> (reszta to spoiwo i pory na wióry/chłodziwo) &nbsp;|&nbsp; Dopuszczalne maksymalne obroty wrzeciona szlifierki dla <code>vs = ${vsMax} m/s</code>: <strong>n_max = ${maxRpmWheel} obr/min</strong> (zakaz przekraczania ze względu na rozerwanie ściernicy!).
              </div>
              <div class="iso-code-slots">
                ${whlSlots.map((slot, idx) => `
                  <div class="iso-slot ${idx === uiState.wheelActiveSlot ? 'active' : ''}" onclick="CNCApp.selectAdvSlot('wheel', ${idx})" style="min-width:86px;">
                    <div class="iso-slot-char" style="font-size:0.92rem;">${escapeHtml(uiState.wheelSelected[idx])}</div>
                    <div class="iso-slot-num">Poz. ${slot.pos}</div>
                  </div>
                `).join('')}
              </div>
              <div style="background:var(--bg-surface-2); padding:0.9rem; border-radius:var(--radius-sm); border:1px solid var(--border-strong); margin-bottom:1rem;">
                <div style="font-weight:700; color:var(--accent-primary); margin-bottom:0.5rem;">Edycja pozycji: ${escapeHtml(activeWhlObj.title)}</div>
                <div style="display:flex; flex-direction:column; gap:0.4rem;">
                  ${Object.entries(activeWhlObj.options).map(([sym, desc]) => {
                    const chosen = uiState.wheelSelected[uiState.wheelActiveSlot] === sym;
                    return `
                      <div style="padding:0.48rem 0.7rem; border-radius:4px; cursor:pointer; border:1px solid ${chosen ? 'var(--accent-primary)' : 'var(--border-color)'}; background:${chosen ? 'rgba(var(--accent-primary-rgb),0.14)' : 'var(--bg-surface)'}; font-size:0.84rem;" onclick="CNCApp.setAdvSlotChar('wheel', ${uiState.wheelActiveSlot}, '${jsAttr(sym)}')">
                        <strong class="form-mono" style="color:var(--accent-secondary); margin-right:0.5rem;">[${escapeHtml(sym)}]</strong> ${escapeHtml(desc)}
                      </div>
                    `;
                  }).join('')}
                </div>
              </div>
              <div style="background:var(--bg-input); padding:0.85rem; border-radius:var(--radius-sm); border:1px solid var(--border-color); font-size:0.84rem;">
                <strong>📋 Pełne rozszyfrowanie ściernicy <code>${escapeHtml(fullWhlCode)}</code>:</strong>
                <ul style="margin:0.4rem 0 0; padding-left:1.2rem;">
                  ${whlSlots.map((sl, i) => {
                    const ch = uiState.wheelSelected[i];
                    return `<li><strong>${escapeHtml(sl.title.slice(3))} [${escapeHtml(ch)}]:</strong> ${escapeHtml(sl.options[ch] || '')}</li>`;
                  }).join('')}
                </ul>
              </div>
            </div>
          `;
        })() : ''}
      ` : ''}

      ${uiState.machSubTab === 'holders' ? `
        <div class="callout" style="margin-top:0; margin-bottom:1rem; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.75rem;">
          <div>
            ⚖️ <strong>Chcesz policzyć czas zwrotu zakupu oprawki hydraulicznej (ROI), ugięcie narzędzia na wysięgu lub dopuszczalne niewyważenie <code>G2.5 [g·mm]</code> przy wysokich obrotach HSM?</strong>
          </div>
          <div style="display:flex; gap:0.45rem; flex-wrap:wrap;">
            <button class="btn btn-sm btn-primary" onclick="CNCApp.openCalcSubTab('taylor_econ')">💰 Kalkulator ROI Oprawki →</button>
            <button class="btn btn-sm btn-secondary" onclick="CNCApp.openCalcSubTab('hsm_balance')">⚖️ Wyważenie HSM G2.5 →</button>
          </div>
        </div>

        <!-- 2A. TWARDE WYNIKI BADAŃ OPRAWEK (POLITECHNIKA POZNAŃSKA & SCHUNK) -->
        <div class="card" style="margin-bottom:1.15rem;">
          <div class="card-title">
            <span>🔬 Badania Trwałości Ostrza, Tłumienia Drgań i Ekonomiki Oprawek (Politechnika Poznańska — Z. Nowakowski & Schunk)</span>
            <span class="badge badge-primary">Frez VHM Ø10 TiAlN w stali 16MnCr5 / 56 HRC</span>
          </div>
          <p style="font-size:0.84rem; color:var(--text-muted); margin-top:0;">
            Wyniki testów eksploatacyjnych do kryterium stępienia <code>VB = 0.30 mm</code> (centrum <code>DMU 60 monoBLOCK HSK-A63</code>, Politechnika Poznańska) oraz analizy kosztów minuty skrawania wg <em>Schunk</em>:
          </p>

          <!-- Wizualny wykres słupkowy trwałości T [min] -->
          <div style="background:var(--bg-surface-2); padding:0.9rem; border-radius:var(--radius-sm); border:1px solid var(--border-color); margin-bottom:1rem;">
            <div style="font-size:0.8rem; font-weight:700; margin-bottom:0.55rem; color:var(--text-main);">📊 Porównanie trwałości tego samego frezu VHM Ø10 w zależności od oprawki (badania PP):</div>
            ${[
              { label: 'Oprawka Hydrauliczna (TENDO — komora olejowa ξ≈0.071)', min: 314, ra: '0.78 µm', col: '#10b981' },
              { label: 'Oprawka Termoskurczowa (Shrink-Fit — monolit ξ≈0.017)', min: 213, ra: '0.90 µm', col: '#0ea5e9' },
              { label: 'Oprawka Precyzyjna Tulejkowa 8° z łożyskiem TiN (Slim Chuck)', min: 185, ra: '0.88 µm', col: '#6366f1' },
              { label: 'Standardowa Tulejka Zaciskowa ER25 (kąt 16°)', min: 133, ra: '0.99 µm', col: '#f59e0b' },
              { label: 'Oprawka Weldon (śruba boczna DIN 1835B — bicie ~22 µm!)', min: 80, ra: '1.69 µm', col: '#ef4444' }
            ].map((b) => `
              <div style="margin-bottom:0.5rem;">
                <div style="display:flex; justify-content:space-between; font-size:0.79rem; margin-bottom:2px;">
                  <span><strong>${escapeHtml(b.label)}</strong></span>
                  <span class="form-mono"><strong>T = ${b.min} min</strong> &nbsp;|&nbsp; Ra = ${b.ra}</span>
                </div>
                <div style="height:10px; background:var(--bg-input); border-radius:99px; overflow:hidden;">
                  <div style="height:100%; width:${Math.round((b.min / 314) * 100)}%; background:${b.col};"></div>
                </div>
              </div>
            `).join('')}
          </div>

          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Typ oprawki</th>
                  <th>Bicie na 3×d</th>
                  <th>Trwałość PP / Schunk</th>
                  <th>Koszt (Schunk)</th>
                  <th>Sztywność k / Tłumienie ξ</th>
                  <th>Ugięcie w 56 HRC</th>
                  <th>Wnioski konstrukcyjne i warsztatowe</th>
                </tr>
              </thead>
              <tbody>
                ${(adv.holderBenchmarks || []).map((h) => `
                  <tr>
                    <td><strong style="color:var(--accent-primary);">${escapeHtml(h.name)}</strong></td>
                    <td class="form-mono">${escapeHtml(h.runout3d)}</td>
                    <td class="form-mono"><strong>${h.toolLifePP ? h.toolLifePP + ' min (PP)' : '—'}</strong>${h.toolLifeSchunk ? `<br/><small>${h.toolLifeSchunk} min (Sch.)</small>` : ''}</td>
                    <td class="form-mono">${escapeHtml(h.costEurMin)}</td>
                    <td class="form-mono" style="font-size:0.78rem;">${escapeHtml(h.stiffnessK)}<br/>${escapeHtml(h.dampingXi)}</td>
                    <td class="form-mono">${escapeHtml(h.deflection56HRC)}</td>
                    <td style="font-size:0.8rem; color:var(--text-muted); min-width:260px;">${escapeHtml(h.verdict)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- 2B. ZŁĄCZA DWUPOWIERZCHNIOWE I SYSTEMY MODUŁOWE -->
        <div class="card" style="margin-bottom:1.15rem;">
          <div class="card-title">🔗 Złącza Wrzecionowe Dwupowierzchniowe (Dual-Contact 7:24, HSK, Capto, KM) i Głowice Modułowe (BTS / BMT)</div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>System złącza</th>
                  <th>Norma</th>
                  <th>Rodzaj bazowania i styku</th>
                  <th>Zakres obrotów HSM</th>
                  <th>Powtarzalność</th>
                  <th>Charakterystyka inżynierska (badania Nowakowskiego, Agapiou i Smitha)</th>
                </tr>
              </thead>
              <tbody>
                ${(adv.spindleInterfaces || []).map((sp) => `
                  <tr>
                    <td><strong style="color:var(--accent-primary);">${escapeHtml(sp.code)}</strong></td>
                    <td class="form-mono" style="font-size:0.78rem;">${escapeHtml(sp.standard)}</td>
                    <td style="font-size:0.81rem;">${escapeHtml(sp.contact)}</td>
                    <td class="form-mono"><strong>${escapeHtml(sp.maxRpm)}</strong></td>
                    <td class="form-mono" style="font-size:0.79rem;">${escapeHtml(sp.repeatability)}</td>
                    <td style="font-size:0.8rem; color:var(--text-muted); min-width:270px;">${escapeHtml(sp.details)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- 2C. POMIAR NARZĘDZI (PRESETTING) I GOSPODARKA NARZĘDZIOWA -->
        <div class="grid-3">
          ${(adv.toolManagementCards || []).map((c) => `
            <div class="card">
              <div style="margin-bottom:0.45rem;"><span class="badge badge-primary">${escapeHtml(c.badge)}</span></div>
              <h3 style="margin:0 0 0.55rem; font-size:1.02rem;">${escapeHtml(c.title)}</h3>
              <ul style="padding-left:1.15rem; margin:0; font-size:0.84rem; display:flex; flex-direction:column; gap:0.5rem;">
                ${c.points.map((pt) => `<li>${formatInlineMd(pt)}</li>`).join('')}
              </ul>
            </div>
          `).join('')}
        </div>
      ` : ''}

      ${uiState.machSubTab === 'processes' ? `
        <!-- 5. GEOMETRIA OSTRZA WG PN-ISO 3002-1 + INTERAKTYWNY KALKULATOR Δh POWYŻEJ/PONIŻEJ OSI -->
        <div class="card" style="margin-bottom:1.15rem;">
          <div class="card-title">
            <span>📐 Geometria Ostrza wg PN-ISO 3002-1: Układ Narzędzia vs Układ Roboczy (Wpływ ustawienia ±Δh w osi tokarki!)</span>
            <span class="badge badge-mono">Olszak Rozdz. 3 & Storch Rozdz. 2</span>
          </div>
          <p style="font-size:0.84rem; color:var(--text-muted); margin-top:0;">
            Kąty wyszlifowane na płytce (<code>γo</code>, <code>αo</code>, <code>βo</code>) obowiązują tylko wtedy, gdy ostrze leży <strong>idealnie w osi obrotu wałka</strong>, a ruch posuwowy jest pomijalnie mały. Sprawdź na schemacie i symulatorze poniżej, co dzieje się na małych średnicach, gdy nóż jest powyżej lub poniżej osi!
          </p>

          ${adv.renderToolGeometrySvg ? adv.renderToolGeometrySvg() : ''}

          <div style="background:var(--bg-surface-2); padding:0.9rem; border-radius:var(--radius-sm); border:1px solid var(--border-strong); margin-top:0.95rem;">
            <div style="font-weight:700; margin-bottom:0.6rem; font-size:0.88rem;">🎛️ Symulator Kątów Roboczych (Ustawienie wysokości ostrza ±Δh oraz Kąt wzniosu linii śrubowej gwintu ψ — dobór podkładki klinowej):</div>
            <div class="grid-4" style="gap:0.7rem; margin-bottom:0.75rem;">
              <div class="form-group">
                <label class="form-label">Średnica toczenia / gwintu D [mm]</label>
                <input type="number" class="form-input form-mono" value="${tgc.d}" min="2" step="1" onchange="CNCApp.updateToolGeomCalc('d', Number(this.value))" />
              </div>
              <div class="form-group">
                <label class="form-label">Odchyłka wysokości ostrza Δh [mm] (+ nad osią)</label>
                <input type="number" class="form-input form-mono" value="${tgc.deltaH}" step="0.1" onchange="CNCApp.updateToolGeomCalc('deltaH', Number(this.value))" />
              </div>
              <div class="form-group">
                <label class="form-label">Kąty katalogowe γo / αo [°]</label>
                <div class="grid-2" style="gap:0.35rem;">
                  <input type="number" class="form-input form-mono" value="${tgc.gamma0}" step="1" title="Kąt natarcia γo" onchange="CNCApp.updateToolGeomCalc('gamma0', Number(this.value))" />
                  <input type="number" class="form-input form-mono" value="${tgc.alpha0}" step="1" title="Kąt przyłożenia αo" onchange="CNCApp.updateToolGeomCalc('alpha0', Number(this.value))" />
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">Skok gwintu P [mm] (pod podkładkę)</label>
                <input type="number" class="form-input form-mono" value="${tgc.pitch}" min="0.25" step="0.25" onchange="CNCApp.updateToolGeomCalc('pitch', Number(this.value))" />
              </div>
            </div>

            <div class="grid-3" style="gap:0.7rem; font-size:0.83rem;">
              <div style="background:var(--bg-input); padding:0.7rem; border-radius:var(--radius-sm); border:1px solid var(--border-color);">
                <div style="color:var(--text-muted); font-size:0.75rem;">Zmiana kąta od wysokości Δh (τ)</div>
                <div class="form-mono" style="font-size:1.15rem; font-weight:800; color:var(--accent-primary);">τ = ${tauDeg >= 0 ? '+' : ''}${tauDeg.toFixed(2)}°</div>
                <div style="font-size:0.76rem; color:var(--text-muted);">Roboczy natarcia: <strong>γ_oe = ${gammaWork.toFixed(2)}°</strong></div>
              </div>
              <div style="background:var(--bg-input); padding:0.7rem; border-radius:var(--radius-sm); border:1px solid ${alphaWork < 2.0 ? 'var(--color-danger)' : 'var(--border-color)'};">
                <div style="color:var(--text-muted); font-size:0.75rem;">Roboczy kąt przyłożenia α_oe</div>
                <div class="form-mono" style="font-size:1.15rem; font-weight:800; color:${alphaWork < 2.0 ? 'var(--color-danger)' : 'var(--color-success)'};">α_oe = ${alphaWork.toFixed(2)}°</div>
                <div style="font-size:0.76rem; color:${alphaWork < 2.0 ? 'var(--color-danger)' : 'var(--text-muted)'};">${alphaWork <= 0 ? '🚨 ZEROWY LUZ — piętka płytki trze o wałek!' : (alphaWork < 2.5 ? '⚠️ Niebezpiecznie mały luz przyłożenia (<2.5°)!' : '✅ Prawidłowy luz przyłożenia (brak tarcia).')}</div>
              </div>
              <div style="background:var(--bg-input); padding:0.7rem; border-radius:var(--radius-sm); border:1px solid var(--border-color);">
                <div style="color:var(--text-muted); font-size:0.75rem;">Kąt wzniosu gwintu ψ (Ø${tgc.d}×${tgc.pitch})</div>
                <div class="form-mono" style="font-size:1.15rem; font-weight:800; color:var(--accent-secondary);">ψ = ${helixPsiDeg.toFixed(2)}°</div>
                <div style="font-size:0.76rem; color:var(--text-muted);">Zalecana podkładka klinowa pod płytkę: <strong>${Math.max(0, Math.min(4, Math.round(helixPsiDeg)))}°</strong> (std. oprawka ma 1°)</div>
              </div>
            </div>
          </div>
        </div>

        <!-- 6A & 6B. TABELE NADDATKÓW NA ROZWIERCANIE H7 ORAZ SZLIFOWANIE WAŁKÓW -->
        <div class="grid-2" style="margin-bottom:1.15rem;">
          <div class="card">
            <div class="card-title">🕳️ Tabela Naddatków na Rozwiercanie pod Pasowania H7 (na średnicę ΔD)</div>
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Zakres Ø otworu</th>
                    <th>Naddatek ΔD (Stal/Inox)</th>
                    <th>Naddatek ΔD (Alu/Żeliwo)</th>
                    <th>Przykładowe wiertło pod H7</th>
                    <th>Vc (HSS / VHM) & fn</th>
                  </tr>
                </thead>
                <tbody>
                  ${(adv.reamingAllowancesH7 || []).map((r) => `
                    <tr>
                      <td class="form-mono"><strong>${escapeHtml(r.range)}</strong></td>
                      <td class="form-mono" style="color:var(--accent-primary);"><strong>${escapeHtml(r.deltaDiaSteel)}</strong></td>
                      <td class="form-mono">${escapeHtml(r.deltaDiaAlu)}</td>
                      <td style="font-size:0.79rem;"><strong>${escapeHtml(r.exampleH7)}</strong></td>
                      <td class="form-mono" style="font-size:0.76rem;">HSS: ${escapeHtml(r.vcHss)}<br/>VHM: ${escapeHtml(r.vcVhm)}<br/>fn: ${escapeHtml(r.fn)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <div class="card">
            <div class="card-title">💿 Naddatki na Szlifowanie Kłowe Wałków po Toczeniu / Hartowaniu (na średnicę ΔD)</div>
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Średnica czopa</th>
                    <th>Krótki (L/D &lt; 4)</th>
                    <th>Średni (L/D 4–10)</th>
                    <th>Smukły (L/D &gt; 10)</th>
                    <th>Wskazówka technologiczna</th>
                  </tr>
                </thead>
                <tbody>
                  ${(adv.grindingAllowancesTable || []).map((g) => `
                    <tr>
                      <td class="form-mono"><strong>${escapeHtml(g.diaRange)}</strong></td>
                      <td class="form-mono">${escapeHtml(g.lenShort)}</td>
                      <td class="form-mono" style="color:var(--accent-primary);"><strong>${escapeHtml(g.lenMed)}</strong></td>
                      <td class="form-mono">${escapeHtml(g.lenLong)}</td>
                      <td style="font-size:0.78rem; color:var(--text-muted);">${escapeHtml(g.note)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- 6A–6C. KOMPENDIUM PROCESÓW ZAAWANSOWANYCH (LUFOWE, HONOWANIE, NAGNIATANIE, PRZECIĄGANIE, UZĘBIENIA, EDM/ECM/AWJ) -->
        <div style="display:flex; flex-direction:column; gap:1rem;">
          ${(adv.advancedProcessGuides || []).map((art) => `
            <div class="card">
              <div style="display:flex; justify-content:space-between; align-items:start; gap:0.5rem;">
                <div>
                  <span class="badge badge-primary">${escapeHtml(art.category)}</span>
                  <h3 style="margin:0.3rem 0 0.25rem; font-size:1.1rem;">${escapeHtml(art.title)}</h3>
                </div>
                ${renderBookmarkButton({ id: art.id, category: 'Procesy Obróbki', title: art.title, route: 'machining', subType: 'processes', targetId: art.id })}
              </div>
              <p style="font-size:0.85rem; color:var(--text-muted); margin-top:0;">${escapeHtml(art.summary)}</p>
              <ul style="padding-left:1.2rem; font-size:0.86rem; display:flex; flex-direction:column; gap:0.5rem;">
                ${art.points.map((pt) => `<li>${formatInlineMd(pt)}</li>`).join('')}
              </ul>
              ${renderPersonalNoteWidget(art.id, art.title)}
            </div>
          `).join('')}
        </div>
      ` : ''}

      ${uiState.machSubTab === 'iso' ? `
        <div class="grid-2">
          ${mach.isoMaterials.map((m) => `
            <div class="card" style="border-top:4px solid ${m.color};">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.45rem;">
                <span style="font-size:1.15rem; font-weight:800; color:${m.color};">Grupa ISO ${m.code}</span>
                <span class="badge badge-mono">kc1 ≈ ${m.kc1} N/mm²</span>
              </div>
              <div style="font-weight:700; margin-bottom:0.35rem;">${escapeHtml(m.name)}</div>
              <div style="font-size:0.81rem; color:var(--text-muted); margin-bottom:0.65rem;"><strong>Przykłady:</strong> ${escapeHtml(m.examples)}</div>
              <table class="data-table" style="margin-bottom:0.65rem;">
                <tbody>
                  <tr><td>Toczenie węglikiem (Vc | fn średnie)</td><td class="form-mono"><strong>${escapeHtml(m.vcTurn)}</strong> | ${m.fnTurnMed} mm/obr</td></tr>
                  <tr><td>Frezowanie VHM (Vc | fz orient. Ø10)</td><td class="form-mono"><strong>${escapeHtml(m.vcMillVhm)}</strong> | ${m.fzMill10} mm/z</td></tr>
                  <tr><td>Wiercenie HSS / VHM (Vc)</td><td class="form-mono"><strong>${escapeHtml(m.vcDrillHss)}</strong></td></tr>
                </tbody>
              </table>
              <div style="font-size:0.83rem; color:var(--text-muted);">${escapeHtml(m.notes)}</div>
            </div>
          `).join('')}
        </div>
      ` : ''}

      ${uiState.machSubTab === 'theory' ? `
        <div style="display:flex; flex-direction:column; gap:1rem;">
          ${mach.articles.map((art) => `
            <div class="card">
              <div style="display:flex; justify-content:space-between; align-items:start; gap:0.5rem;">
                <div>
                  <span class="badge badge-primary">${escapeHtml(art.category)}</span>
                  <h3 style="margin:0.3rem 0 0.25rem; font-size:1.12rem;">${escapeHtml(art.title)}</h3>
                </div>
                ${renderBookmarkButton({ id: art.id, category: 'Obróbka', title: art.title, route: 'machining', subType: 'theory', targetId: art.id })}
              </div>
              <p style="font-size:0.86rem; color:var(--text-muted); margin-top:0;">${escapeHtml(art.summary)}</p>
              <ul style="padding-left:1.2rem; font-size:0.87rem; display:flex; flex-direction:column; gap:0.5rem;">
                ${art.points.map((pt) => `<li>${formatInlineMd(pt)}</li>`).join('')}
              </ul>
              ${renderPersonalNoteWidget(art.id, art.title)}
            </div>
          `).join('')}
        </div>
      ` : ''}

      ${uiState.machSubTab === 'threads' && thDb ? `
        <!-- 1. INTERAKTYWNY KALKULATOR I ROZPISKA PRZEJAZDÓW RĘCZNEGO GWINTOWANIA -->
        <div class="card" id="threadPassCalcCard" style="margin-bottom:1.15rem; border-color:var(--accent-primary);">
          <div class="card-title">
            <span>🔪 Rozpiska Przejazdów Ręcznego Nacinania Gwintu (Tokarka Konwencjonalna + Ręczny CNC <code>G33</code> / <code>G32</code>)</span>
            <span class="badge badge-primary badge-mono">Wybrany: ${escapeHtml(pc.label)}</span>
          </div>
          <p style="font-size:0.84rem; color:var(--text-muted); margin-top:0;">
            Wybierz dowolny gwint z listy (lub kliknij <strong>„📐 Rozpisz”</strong> w pełnej encyklopedii poniżej), aby otrzymać dokładną głębokość wcięcia dla każdego kolejnego przejazdu <code>1..N</code> — osobno dla <strong>skali na promień</strong>, <strong>noniusza na średnicę</strong>, <strong>sanek górnych skręconych pod kątem</strong> oraz <strong>współrzędnych CNC <code>X</code></strong>!
          </p>

          <div class="grid-4" style="gap:0.7rem; margin-bottom:0.85rem;">
            <div class="form-group">
              <label class="form-label">Szybki wybór gwintu z bazy (${allThreads.length})</label>
              <select class="form-select" onchange="CNCApp.loadThreadToPassCalc(this.value, false)">
                ${allThreads.map((t) => `
                  <option value="${escapeHtml(t.id)}" ${t.id === pc.selectedThreadId ? 'selected' : ''}>
                    ${escapeHtml(t.size)} (d=${t.d} mm, P=${t.pitch} mm${t.tpi ? ', ' + t.tpi + ' TPI' : ''}, ${t.angle}°)
                  </option>
                `).join('')}
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">Rodzaj obróbki</label>
              <select class="form-select" onchange="CNCApp.updatePassCalcField('mode', this.value)">
                <option value="ext" ${pc.mode === 'ext' ? 'selected' : ''}>🔩 Gwint zewnętrzny (Wałek / Śruba)</option>
                <option value="int" ${pc.mode === 'int' ? 'selected' : ''}>🕳️ Gwint wewnętrzny (Otwór / Nakrętka)</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">Materiał detalu (dobiera ilość przejazdów)</label>
              <select class="form-select" onchange="CNCApp.updatePassCalcField('matFactor', Number(this.value))">
                <option value="0.75" ${pc.matFactor === 0.75 ? 'selected' : ''}>Aluminium / Mosiądz / Tworzywa (-25% przej.)</option>
                <option value="1" ${pc.matFactor === 1 ? 'selected' : ''}>Stal węglowa i stopowa ISO P / Żeliwo (Standard)</option>
                <option value="1.3" ${pc.matFactor === 1.3 ? 'selected' : ''}>Stal nierdzewna Inox ISO M / Tytan (+30% przej.)</option>
                <option value="1.55" ${pc.matFactor === 1.55 ? 'selected' : ''}>Stal ulepszana / twarda >38 HRC (+55% przej.)</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">Strategia podziału głębokości</label>
              <select class="form-select" onchange="CNCApp.updatePassCalcField('method', this.value)">
                <option value="const_area" ${pc.method === 'const_area' ? 'selected' : ''}>Malejąca głębokość (Stały przekrój — Zalecane!)</option>
                <option value="const_depth" ${pc.method === 'const_depth' ? 'selected' : ''}>Równe warstwy (Stały dosuw co przejazd)</option>
              </select>
            </div>
          </div>

          <!-- Ręczna korekta wymiarów / własny gwint niestandardowy -->
          <div class="grid-4" style="gap:0.7rem; margin-bottom:0.95rem;">
            <div class="form-group">
              <label class="form-label">Średnica nominalna d [mm]</label>
              <input type="number" class="form-input form-mono" step="0.1" min="1" value="${pc.d}" onchange="CNCApp.updatePassCalcField('d', Number(this.value))" />
            </div>
            <div class="form-group">
              <label class="form-label">Skok P [mm]</label>
              <input type="number" class="form-input form-mono" step="0.05" min="0.2" value="${pc.pitch}" onchange="CNCApp.updatePassCalcField('pitch', Number(this.value))" />
            </div>
            <div class="form-group">
              <label class="form-label">Kąt zarysu α [°]</label>
              <select class="form-select" onchange="CNCApp.updatePassCalcField('angle', Number(this.value))">
                <option value="60" ${pc.angle === 60 ? 'selected' : ''}>60° (Metryczny M/MF, UNC/UNF, NPT)</option>
                <option value="55" ${pc.angle === 55 ? 'selected' : ''}>55° (Whitworth G, R, BSW, BSF)</option>
                <option value="30" ${pc.angle === 30 ? 'selected' : ''}>30° (Trapezowy Tr ISO / Okrągły Rd)</option>
                <option value="29" ${pc.angle === 29 ? 'selected' : ''}>29° (Calowy ACME)</option>
                <option value="33" ${pc.angle === 33 ? 'selected' : ''}>30°/3° (Trapezowy oporowy S)</option>
                <option value="80" ${pc.angle === 80 ? 'selected' : ''}>80° (Pancerzowy PG DIN 40430)</option>
              </select>
            </div>
            <div class="grid-2" style="gap:0.45rem;">
              <div class="form-group">
                <label class="form-label">Przejazdy rob. N</label>
                <input type="number" class="form-input form-mono" min="2" max="45" step="1" value="${pc.passes}" onchange="CNCApp.updatePassCalcField('passes', Number(this.value))" />
              </div>
              <div class="form-group">
                <label class="form-label">+ Zerowe (0.00)</label>
                <input type="number" class="form-input form-mono" min="0" max="5" step="1" value="${pc.springPasses}" onchange="CNCApp.updatePassCalcField('springPasses', Number(this.value))" />
              </div>
            </div>
          </div>

          <!-- Kafelki przygotowania półfabrykatu pod gwint na maszynie -->
          <div class="grid-4" style="gap:0.7rem; margin-bottom:0.95rem;">
            <div style="background:var(--bg-input); padding:0.7rem 0.85rem; border-radius:var(--radius-sm); border:1px solid var(--border-strong);">
              <div style="font-size:0.73rem; color:var(--text-muted);">${pc.mode === 'ext' ? '1. Zatocz wałek PRZED gwintowaniem na:' : '1. Wytocz otwór PRZED gwintowaniem na:'}</div>
              <div class="form-mono" style="font-size:1.25rem; font-weight:800; color:var(--accent-primary);">Ø ${passRes.recTurnDia.toFixed(2)} mm</div>
              <div style="font-size:0.72rem; color:var(--text-dim);">${pc.mode === 'ext' ? `Pomniejszony o ~0.08·P (spęczanie grzbietu!)` : `Otwór rdzeniowy nakrętki D1`}</div>
            </div>
            <div style="background:var(--bg-input); padding:0.7rem 0.85rem; border-radius:var(--radius-sm); border:1px solid var(--border-strong);">
              <div style="font-size:0.73rem; color:var(--text-muted);">2. Całkowita głębokość wcięcia</div>
              <div class="form-mono" style="font-size:1.25rem; font-weight:800; color:var(--accent-secondary);">${passRes.actualRadialTravel.toFixed(3)} mm <small style="font-size:0.76rem;">(promień)</small></div>
              <div style="font-size:0.72rem; color:var(--text-dim);">Na średnicy (2·h3): <strong>${(passRes.actualRadialTravel * 2).toFixed(3)} mm</strong></div>
            </div>
            <div style="background:var(--bg-input); padding:0.7rem 0.85rem; border-radius:var(--radius-sm); border:1px solid var(--border-strong);">
              <div style="font-size:0.73rem; color:var(--text-muted);">3. Końcowy wymiar X dna gwintu</div>
              <div class="form-mono" style="font-size:1.25rem; font-weight:800; color:var(--color-success);">X = ${passRes.finalXDia.toFixed(3)} mm</div>
              <div style="font-size:0.72rem; color:var(--text-dim);">Fazka wejściowa: <strong>${(pc.pitch * 1.1).toFixed(1)}×45°</strong></div>
            </div>
            <div style="background:var(--bg-input); padding:0.7rem 0.85rem; border-radius:var(--radius-sm); border:1px solid var(--border-strong);">
              <div style="font-size:0.73rem; color:var(--text-muted);">4. Sanki górne (konwenc.) / Obroty G97</div>
              <div class="form-mono" style="font-size:1.18rem; font-weight:800;">∠ ${passRes.compoundAngle}° &nbsp;|&nbsp; S${passRes.rpmRec}</div>
              <div style="font-size:0.72rem; color:var(--text-dim);">Zawsze stałe obroty! Nie ruszaj override S!</div>
            </div>
          </div>

          <!-- GRAFIKA TECHNICZNA SVG: CO OZNACZA KAŻDY WYMIAR W ROZPISCE PRZEJAZDÓW -->
          ${thDb.renderPassDiagramHtml ? thDb.renderPassDiagramHtml(passRes, pc) : ''}

          <!-- TABELA PRZEJAZD PO PRZEJEŹDZIE -->
          <div class="table-wrap" style="margin-bottom:0.95rem;">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Przejazd</th>
                  <th>Dosuw na PROMIEŃ Δap [mm]</th>
                  <th>Dosuw na ŚREDNICĘ ΔØ [mm]</th>
                  <th>Dosuw SANEK SKOŚNYCH (${passRes.compoundAngle}°) Δs [mm]</th>
                  <th>Głębokość narastająco (promień / Ø)</th>
                  <th>Współrzędna CNC X / Średnica po przejeździe</th>
                </tr>
              </thead>
              <tbody>
                ${passRes.rows.map((r) => `
                  <tr style="${r.isSpring ? 'opacity:0.82; background:rgba(16,185,129,0.07);' : ''}">
                    <td class="form-mono">
                      <strong>#${r.passNo}</strong>
                      ${r.isSpring ? `<span class="badge" style="margin-left:0.35rem; font-size:0.68rem;">Zerowy "na czysto"</span>` : (r.passNo === passRes.workingPasses ? `<span class="badge badge-primary" style="margin-left:0.35rem; font-size:0.68rem;">Wykańczający</span>` : '')}
                    </td>
                    <td class="form-mono"><strong style="color:var(--accent-primary);">+${r.deltaRad.toFixed(2)} mm</strong></td>
                    <td class="form-mono"><strong style="color:var(--accent-secondary);">+${r.deltaDia.toFixed(2)} mm</strong></td>
                    <td class="form-mono">+${r.deltaCompound.toFixed(2)} mm <span style="font-size:0.73rem; color:var(--text-dim);">(suma: ${r.cumCompound.toFixed(2)})</span></td>
                    <td class="form-mono">${r.cumRad.toFixed(2)} mm / ${r.cumDia.toFixed(2)} mm</td>
                    <td class="form-mono"><strong style="color:var(--color-success);">X ${r.xCoord.toFixed(3)} mm</strong></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>

          <!-- WYGENEROWANY RĘCZNY KOD G33 / G32 PRZEJAZD PO PRZEJEŹDZIE -->
          <div style="background:var(--bg-surface-2); padding:0.8rem; border-radius:var(--radius-sm); border:1px solid var(--border-color);">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.55rem;">
              <div style="display:flex; align-items:center; gap:0.65rem; flex-wrap:wrap;">
                <strong style="font-size:0.86rem;">💻 Gotowy program ręcznego gwintowania przejazd po przejeździe:</strong>
                <div class="seg-group">
                  <button class="seg-btn ${pc.cncDialect === 'sinumerik' ? 'active' : ''}" onclick="CNCApp.updatePassCalcField('cncDialect', 'sinumerik')">Sinumerik (G33 K...)</button>
                  <button class="seg-btn ${pc.cncDialect === 'fanuc' ? 'active' : ''}" onclick="CNCApp.updatePassCalcField('cncDialect', 'fanuc')">Fanuc / Haas (G32 F...)</button>
                </div>
                <span style="font-size:0.78rem; color:var(--text-muted);">Z_start: <input type="number" class="form-input form-mono" style="width:66px; display:inline-block; padding:0.2rem 0.35rem;" value="${pc.zStart}" onchange="CNCApp.updatePassCalcField('zStart', Number(this.value))" /> &nbsp;Z_koniec: <input type="number" class="form-input form-mono" style="width:74px; display:inline-block; padding:0.2rem 0.35rem;" value="${pc.zEnd}" onchange="CNCApp.updatePassCalcField('zEnd', Number(this.value))" /></span>
              </div>
              <div style="display:flex; gap:0.45rem; flex-wrap:wrap;">
                <button class="btn btn-sm btn-secondary" onclick="CNCApp.copyThreadPassGcode()">📋 Kopiuj G-code</button>
                ${pc.mode === 'ext' ? `<button class="btn btn-sm btn-primary" onclick="CNCApp.sendThreadPassToSim()">▶ Symuluj przejazdy w 3D (Tokarka)</button>` : ''}
              </div>
            </div>
            <pre id="threadPassGcodePre" style="background:var(--bg-code); color:var(--text-code); padding:0.75rem; border-radius:var(--radius-sm); border:1px solid var(--border-code); font-family:var(--font-mono); font-size:0.8rem; max-height:230px; overflow:auto; margin:0;">${escapeHtml(pc.cncDialect === 'sinumerik' ? passRes.gcodeSinumerik : passRes.gcodeFanuc)}</pre>
          </div>
        </div>

        <!-- 2. KATALOGOWA TABELA PRZEJAZDÓW WG SKOKU P (0.5 – 6.0 mm) — SZYBKA ŚCIĄGA WARSZTATOWA -->
        <div class="card" style="margin-bottom:1.15rem;">
          <div class="card-title">
            <span>📋 Katalogowa Tabela Przejazdów i Głębokości Wcięć wg Skoku (0.50 – 6.00 mm i TPI)</span>
            <div class="seg-group">
              <button class="seg-btn ${uiState.pitchTableDialMode === 'rad' ? 'active' : ''}" onclick="CNCApp.setPitchTableDial('rad')">Na promień (Δap)</button>
              <button class="seg-btn ${uiState.pitchTableDialMode === 'dia' ? 'active' : ''}" onclick="CNCApp.setPitchTableDial('dia')">Na średnicę (ΔØ = 2·Δap)</button>
              <button class="seg-btn ${uiState.pitchTableDialMode === 'comp' ? 'active' : ''}" onclick="CNCApp.setPitchTableDial('comp')">Sanki skośne 29° (Δs)</button>
            </div>
          </div>
          <p style="font-size:0.83rem; color:var(--text-muted); margin-top:0;">
            Uniwersalna tabela warsztatowa dla gwintów zewnętrznych w stali (60°/55°). Przełącz powyżej sposób wyskalowania pokrętła Twojej maszyny (na promień, na średnicę lub sanki górne skręcone o 29°), aby odczytać gotowe wartości kolejnych przybrań w milimetrach:
          </p>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Skok P [mm]</th>
                  <th>Odpowiednik calowy</th>
                  <th>Pełna głęb. (promień / Ø)</th>
                  <th>Ilość przejazdów</th>
                  <th>Kolejne przybrania przejazd po przejeździe (${uiState.pitchTableDialMode === 'rad' ? 'NA PROMIEŃ Δap' : uiState.pitchTableDialMode === 'dia' ? 'NA ŚREDNICĘ ΔØ' : 'SANKI SKOŚNE 29° Δs'}) [mm]</th>
                  <th>Typowe zastosowanie</th>
                </tr>
              </thead>
              <tbody>
                ${thDb.pitchPassTable.map((row) => {
                  const mult = uiState.pitchTableDialMode === 'dia' ? 2.0 : (uiState.pitchTableDialMode === 'comp' ? (1 / Math.cos((29 * Math.PI) / 180)) : 1.0);
                  return `
                    <tr>
                      <td class="form-mono"><strong style="color:var(--accent-primary); font-size:0.94rem;">${row.pitch.toFixed(row.pitch % 0.05 !== 0 ? 3 : 2)} mm</strong></td>
                      <td class="form-mono" style="font-size:0.78rem;">${escapeHtml(row.tpiApprox)}</td>
                      <td class="form-mono">${row.h3Rad.toFixed(2)} / <strong>${row.h3Dia.toFixed(2)}</strong> mm</td>
                      <td class="form-mono"><strong>${row.passesCount} rob.</strong> + ${row.springPasses}×0.00</td>
                      <td>
                        <div style="display:flex; flex-wrap:wrap; gap:0.26rem;">
                          ${row.radialSteps.map((st, idx) => `
                            <span class="badge badge-mono" style="font-size:0.74rem; padding:0.15rem 0.4rem; background:var(--bg-input); border:1px solid var(--border-strong);">
                              <span style="color:var(--text-dim);">${idx + 1}:</span> <strong style="color:var(--accent-secondary);">${(st * mult).toFixed(2)}</strong>
                            </span>
                          `).join('')}
                        </div>
                      </td>
                      <td style="font-size:0.78rem; color:var(--text-muted);">${escapeHtml(row.note)}</td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- 3. METODY WCINANIA NOŻA I ZŁOTE ZASADY KONWENCJONALNE / CNC -->
        <div class="grid-3" style="margin-bottom:1.15rem;">
          ${thDb.infeedMethods.map((m) => `
            <div class="card">
              <span class="badge badge-primary" style="margin-bottom:0.35rem;">${escapeHtml(m.badge)}</span>
              <div style="font-weight:700; font-size:0.93rem; margin-bottom:0.35rem;">${escapeHtml(m.title)}</div>
              <div style="font-size:0.82rem; color:var(--text-muted); line-height:1.52;">${formatInlineMd(m.desc)}</div>
            </div>
          `).join('')}
        </div>

        <div class="callout callout-warn" style="margin-bottom:1.15rem;">
          ⚠️ <strong>3 żelazne zasady warsztatowe przy ręcznym nacinaniu gwintu:</strong>
          <strong>(1) Tokarka konwencjonalna:</strong> jeśli skok nacinanego gwintu NIE dzieli bez reszty skoku śruby pociągowej tokarki (np. nacinasz <code>M12×1.75</code> lub gwint calowy na śrubie pociągowej <code>P=6 mm</code>), <strong>NIGDY nie rozpinaj nakrętki dzielonej (zamka suportu)!</strong> Po dojechaniu do podcięcia wycofaj nóż w X, zatrzymaj wrzeciono i wróć na początek <strong>lewymi obrotami silnika wrzeciona</strong> na zapiętym zamku!
          <strong>(2) Kasowanie luzu (Backlash):</strong> zawsze podjeżdżaj pokrętłem X w stronę materiału z tego samego kierunku; jeśli przekręcisz o działkę za daleko, cofnij o pół obrotu i podjedź ponownie.
          <strong>(3) Tokarka CNC:</strong> nigdy nie zmieniaj obrotów wrzeciona potencjometrem <code>Spindle Override %</code> pomiędzy kolejnymi przejazdami <code>G33</code>/<code>CYCLE97</code> (zmiana prędkości zmienia opóźnienie serwonapędu osi Z i „rozjedzie” nitkę gwintu!).
        </div>

        <!-- 4. PODZIAŁ GWINTÓW NA OSOBNE ZAKŁADKI WG NORM -->
        <div class="card">
          <div class="card-title">
            <span>🔩 Katalog Gwintów wg Norm — Wybrana zakładka (${filteredThreads.length} pozycji)</span>
            <input
              type="search"
              id="threadSearchInput"
              class="form-input"
              style="max-width:330px; padding:0.36rem 0.65rem; font-size:0.82rem;"
              placeholder="🔍 Szukaj w gwintach (np. M14x1.25, G 1/2, NPT, Tr 20, PG 16)..."
              value="${escapeHtml(uiState.threadFilter)}"
              oninput="CNCApp.setThreadFilter(this.value)"
            />
          </div>

          <!-- Pasek osobnych zakładek rodzajów gwintów (w tym osobno M normatywne i MF drobnozwojne!) -->
          <div class="tabs-bar" style="margin-bottom:0.9rem;">
            ${thDb.families.map(([fCode, fName]) => `
              <button class="tab-btn ${uiState.threadFamFilter === fCode ? 'active' : ''}" onclick="CNCApp.setThreadFamFilter('${fCode}')">${escapeHtml(fName)}</button>
            `).join('')}
          </div>

          ${thFilter && filteredThreads.length === 0 && uiState.threadFamFilter !== 'ALL' ? `
            <div class="callout" style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; flex-wrap:wrap; margin-top:0;">
              <span>Brak wyników dla „<strong>${escapeHtml(uiState.threadFilter)}</strong>” w bieżącej zakładce.</span>
              <button class="btn btn-sm btn-primary" onclick="CNCApp.setThreadFamFilter('ALL')">🔎 Przeszukaj wszystkie ${allThreads.length} gwintów →</button>
            </div>
          ` : ''}

          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Oznaczenie gwintu</th>
                  <th>Norma / Kąt</th>
                  <th>Średn. zewn. d [mm]</th>
                  <th>Skok P [mm] / TPI</th>
                  <th>Podziałowa d2 [mm]</th>
                  <th>Rdzeń wałka d3 / Otwór D1</th>
                  <th>Wys. zarysu h3 [mm]</th>
                  <th>Wiertło: Nacinany / Wygniatany</th>
                  <th>Przejazdy</th>
                </tr>
              </thead>
              <tbody>
                ${filteredThreads.map((t) => `
                  <tr>
                    <td class="form-mono">
                      <strong style="color:var(--accent-primary); font-size:0.9rem;">${escapeHtml(t.size)}</strong>
                      ${t.note ? `<div style="font-family:var(--font-sans); font-size:0.71rem; color:var(--text-dim); margin-top:2px;">${escapeHtml(t.note)}</div>` : ''}
                    </td>
                    <td style="font-size:0.78rem;">
                      <div>${escapeHtml(t.typeLabel)}</div>
                      <span class="badge badge-mono" style="font-size:0.68rem;">∠ ${escapeHtml(t.angleStr)}</span>
                    </td>
                    <td class="form-mono"><strong>${t.d.toFixed(t.d % 0.1 !== 0 ? 3 : 2)}</strong></td>
                    <td class="form-mono">
                      <strong>${t.pitch} mm</strong>
                      ${t.tpi ? `<div style="font-size:0.72rem; color:var(--accent-secondary);">${t.tpi} zwojów/cal</div>` : ''}
                    </td>
                    <td class="form-mono">${t.d2.toFixed(3)}</td>
                    <td class="form-mono" style="font-size:0.79rem;">d3: ${t.d3.toFixed(2)}<br/>D1: ${t.D1.toFixed(2)}</td>
                    <td class="form-mono"><strong>${t.h3.toFixed(3)}</strong></td>
                    <td class="form-mono">
                      <strong style="color:var(--color-success);">Ø ${t.drillCut.toFixed(2)} mm</strong>
                      ${t.drillForm ? `<div style="font-size:0.72rem; color:var(--text-muted);">Wygniat.: Ø ${t.drillForm.toFixed(2)}</div>` : ''}
                    </td>
                    <td>
                      <button class="btn btn-sm btn-secondary" onclick="CNCApp.loadThreadToPassCalc('${escapeHtml(t.id)}', true)">📐 Rozpisz</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      ` : ''}

      ${uiState.machSubTab === 'tables' ? `
        <div class="callout" style="margin-top:0; margin-bottom:1.1rem; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.75rem;">
          <div>
            🔩 <strong>Szukasz wymiarów gwintów M, MF, KM, G (BSPP), R/BSPT, NPT, UNC, UNF, BSW, Trapezowych Tr/ACME, PG, Rd oraz Tabeli Przejazdów Tokarskich?</strong><br/>
            Znajdziesz je w nowej zakładce obok: <strong>Kompendium Gwintów & Tabela Przejazdów (${allThreads.length} rozmiarów)</strong>!
          </div>
          <button class="btn btn-sm btn-primary" onclick="CNCApp.setMachTab('threads')">Otwórz Kompendium Gwintów & Przejazdów →</button>
        </div>

        <div class="grid-2">
          <div class="card">
            <div class="card-title">📏 Tolerancje ogólne nietolerowanych wymiarów wg ISO 2768-1</div>
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr><th>Zakres wymiarów nominalnych</th><th>f (dokładna)</th><th>m (średnia — standard!)</th><th>c (zgrubna)</th></tr>
                </thead>
                <tbody>
                  ${mach.iso2768.map((r) => `
                    <tr>
                      <td>${escapeHtml(r.range)}</td>
                      <td class="form-mono">${escapeHtml(r.f)}</td>
                      <td class="form-mono"><strong style="color:var(--accent-primary);">${escapeHtml(r.m)}</strong></td>
                      <td class="form-mono">${escapeHtml(r.c)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <div class="card">
            <div class="card-title">〰️ Przelicznik chropowatości powierzchni Ra ↔ Rz ↔ Proces</div>
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr><th>Ra</th><th>Rz (orient.)</th><th>Klasa</th><th>Typowa obróbka</th></tr>
                </thead>
                <tbody>
                  ${mach.roughness.map((r) => `
                    <tr>
                      <td class="form-mono"><strong>${escapeHtml(r.ra)}</strong></td>
                      <td class="form-mono">${escapeHtml(r.rz)}</td>
                      <td class="form-mono">${escapeHtml(r.classN)}</td>
                      <td style="font-size:0.8rem; color:var(--text-muted);">${escapeHtml(r.process)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div class="card" style="margin-top:1.1rem;">
          <div class="card-title">🔪 Znormalizowane podcięcia obróbkowe DIN 509 (Forma E i F) oraz wyjścia gwintów DIN 76</div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Norma i Oznaczenie</th>
                  <th>Zakres średnic / gwint</th>
                  <th>Promień naroża r</th>
                  <th>Głębokość t1 / Średnica dna</th>
                  <th>Szerokość f / g1</th>
                  <th>Zastosowanie</th>
                </tr>
              </thead>
              <tbody>
                ${(mach.undercutsDin || []).map((u) => `
                  <tr>
                    <td class="form-mono"><strong style="color:var(--accent-primary);">${escapeHtml(u.std)}</strong></td>
                    <td>${escapeHtml(u.diaRange)}</td>
                    <td class="form-mono">${escapeHtml(u.r)}</td>
                    <td class="form-mono"><strong>${escapeHtml(u.t1)}</strong></td>
                    <td class="form-mono">${escapeHtml(u.widthF)}</td>
                    <td style="font-size:0.8rem; color:var(--text-muted);">${escapeHtml(u.usage)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- 4A. METROLOGIA WARSTWY WIERZCHNIEJ (SGP) & KRZYWA ABBOTTA-FIRESTONE'A -->
        <div class="card" style="margin-top:1.15rem;">
          <div class="card-title">
            <span>🔬 Metrologia Warstwy Wierzchniej (SGP): Krzywa Abbotta-Firestone'a (Rpk / Rk / Rvk) i Parametry ISO 4287 / 25178</span>
            <span class="badge badge-primary">Zaleski & Matuszak</span>
          </div>
          <p style="font-size:0.84rem; color:var(--text-muted); margin-top:0;">
            Sam parametr <code>Ra</code> jest wartością uśrednioną i nie mówi nic o kształcie grzbietów ani zdolności utrzymywania filmu olejowego! Zobacz porównanie profilu po toczeniu (<code>Rsk &gt; 0</code>) z profilem <em>plateau</em> po honowaniu (<code>Rsk &lt; 0</code>) oraz interpretację parametrów rdzenia <code>Rpk, Rk, Rvk</code>:
          </p>
          ${adv.renderAbbottFirestoneSvg ? adv.renderAbbottFirestoneSvg() : ''}

          <div class="table-wrap" style="margin-top:0.95rem;">
            <table class="data-table">
              <thead>
                <tr><th>Parametry</th><th>Norma</th><th>Grupa cech</th><th>Interpretacja technologiczna i konstrukcyjna</th></tr>
              </thead>
              <tbody>
                ${(adv.sgpParameters || []).map((p) => `
                  <tr>
                    <td class="form-mono"><strong style="color:var(--accent-primary);">${escapeHtml(p.sym)}</strong></td>
                    <td class="form-mono" style="font-size:0.78rem;">${escapeHtml(p.norm)}</td>
                    <td style="font-size:0.81rem;"><strong>${escapeHtml(p.group)}</strong></td>
                    <td style="font-size:0.81rem; color:var(--text-muted);">${escapeHtml(p.desc)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- 4B. USTAWIENIA PROFILOGRAFOMETRU WARSZTATOWEGO (ISO 4288) ORAZ KIERUNKOWOŚĆ STRUKTURY (ISO 1302) -->
        <div style="display:flex; flex-direction:column; gap:1.15rem; margin-top:1.15rem;">
          <div class="card">
            <div class="card-title">📟 Ustawienia Profilografometru na Warsztacie: Dobór Filtru λc (lr) wg PN-EN ISO 4288</div>
            <p style="font-size:0.8rem; color:var(--text-muted); margin-top:0;">Zawsze prowadź igłę pomiarową <strong>prostopadle do śladów obróbki</strong>! Zły filtr <code>λc</code> całkowicie zafałszuje wynik pomiaru:</p>
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr><th>Oczekiwane Ra</th><th>Oczekiwane Rz</th><th>Filtr λc (= lr)</th><th>Odcinek ln (5·lr)</th><th>Droga igły lt</th><th>Typowe procesy</th></tr>
                </thead>
                <tbody>
                  ${(adv.profilometerCutoffTable || []).map((c) => `
                    <tr>
                      <td class="form-mono"><strong>${escapeHtml(c.raRange)}</strong></td>
                      <td class="form-mono" style="font-size:0.77rem;">${escapeHtml(c.rzRange)}</td>
                      <td class="form-mono" style="color:var(--accent-primary);"><strong>${escapeHtml(c.lc)}</strong></td>
                      <td class="form-mono">${escapeHtml(c.ln)}</td>
                      <td class="form-mono" style="font-size:0.78rem;">${escapeHtml(c.lt)}</td>
                      <td style="font-size:0.77rem; color:var(--text-muted);">${escapeHtml(c.example)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <div class="card">
            <div class="card-title">🧭 Symbole Kierunkowości Struktury Geometrycznej Powierzchni (ISO 1302)</div>
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr><th>Symbol</th><th>Kierunek śladów</th><th>Proces wytwarzania</th><th>Znaczenie eksploatacyjne</th></tr>
                </thead>
                <tbody>
                  ${(adv.surfaceLaySymbols || []).map((s) => `
                    <tr>
                      <td class="form-mono" style="font-size:1.1rem; text-align:center;"><strong style="color:var(--accent-secondary);">${escapeHtml(s.sym)}</strong></td>
                      <td><strong>${escapeHtml(s.name)}</strong></td>
                      <td style="font-size:0.79rem;">${escapeHtml(s.process)}</td>
                      <td style="font-size:0.78rem; color:var(--text-muted);">${escapeHtml(s.note)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- 4C. STAN FIZYCZNY WARSTWY WIERZCHNIEJ I NAPRĘŻENIA WŁASNE -->
        <div class="card" style="margin-top:1.15rem;">
          <div class="card-title">🛡️ Stan Fizyczny Warstwy Wierzchniej: Umocnienie Zgniotowe i Naprężenia Własne (-σ vs +σ)</div>
          <div class="grid-2" style="font-size:0.84rem; gap:1rem;">
            <div style="background:var(--bg-surface-2); padding:0.85rem; border-radius:var(--radius-sm); border-left:4px solid var(--color-success);">
              <strong style="color:var(--color-success);">✅ Model mechaniczny (na zimno) → Naprężenia ŚCISKAJĄCE (-σ):</strong>
              <p style="margin:0.4rem 0 0; color:var(--text-muted);">
                Powstają podczas <strong>nagniatania tocznego/ślizgowego, kulowania (shot-peeningu)</strong> oraz łagodnego skrawania ostrym narzędziem z dominacją odkształcenia plastycznego na zimno. Ściskający „płaszcz” w warstwie wierzchniej zamyka mikro-pęknięcia powierzchniowe i <strong>zwiększa wytrzymałość zmęczeniową wałów, korbowodów i kół zębatych o 30–60%</strong>!
              </p>
            </div>
            <div style="background:var(--bg-surface-2); padding:0.85rem; border-radius:var(--radius-sm); border-left:4px solid var(--color-danger);">
              <strong style="color:var(--color-danger);">🚨 Model cieplny (przegrzanie) → Naprężenia ROZCIĄGAJĄCE (+σ) i Przypalenia:</strong>
              <p style="margin:0.4rem 0 0; color:var(--text-muted);">
                Powstają przy <strong>zbyt twardej/zalepionej ściernicy bez chłodzenia, stępionym frezie VHM (VB &gt; 0.35 mm) oraz elektrodrążeniu EDM</strong>. Gwałtowne nagrzanie cienkiej warstewki i jej skurcz przy stygnięciu na chłodnym rdzeniu pozostawia groźne <strong>naprężenia rozciągające (+σ)</strong>, kruchą nieodpuszczoną „białą warstwę” martenzytyczną oraz siatkę mikropęknięć szlifierskich (wykrywanych metodą szumu Barkhausena lub trawieniem nitalem)!
              </p>
            </div>
          </div>
        </div>
      ` : ''}
    `;
  }

  // ==========================================================================
  // 5. WIDOK: SZKOLENIA, QUIZY & WŁASNA WIKI (ROZBUDOWA W PRZYSZŁOŚCI!)
  // ==========================================================================
  function renderTraining(container) {
    const tr = window.CNCData.training;
    const s = window.CNCState.get();
    const completed = s.trainingProgress.completedSteps || {};

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">🎓 Szkolenia, Egzamin & Własna Baza Wiki</h1>
          <p class="page-desc">Praktyczne scenariusze ćwiczeniowe z checklistą postępu (NX CAM Zajęcia 01–09 oraz Sinumerik Instrukcje 1–6), interaktywny quiz sprawdzający wiedzę oraz edytor Twoich własnych artykułów Wiki.</p>
        </div>
        <button class="btn btn-primary btn-sm" onclick="CNCApp.openNewWikiModal()">＋ Dodaj własny artykuł Wiki</button>
      </div>

      <div class="tabs-bar">
        <button class="tab-btn ${uiState.trainSubTab === 'wiki' ? 'active' : ''}" onclick="CNCApp.setTrainTab('wiki')">📚 Własna Rozbudowywana Wiki (${s.customWiki.length})</button>
        <button class="tab-btn ${uiState.trainSubTab === 'labs' ? 'active' : ''}" onclick="CNCApp.setTrainTab('labs')">🧪 Laboratoria i Ćwiczenia Krok po Kroku (${tr.labs.length})</button>
        <button class="tab-btn ${uiState.trainSubTab === 'quiz' ? 'active' : ''}" onclick="CNCApp.setTrainTab('quiz')">🏆 Quiz Sprawdzający (${tr.quiz.length} pytań)</button>
      </div>

      ${uiState.trainSubTab === 'wiki' ? `
        <div class="callout" style="margin-top:0; margin-bottom:1rem;">
          ✍️ <strong>Otwarta architektura na przyszłe modyfikacje:</strong> Możesz w każdej chwili dodawać tu własne instrukcje stanowiskowe, makra, kody postprocesorów, notatki ze szkoleń czy specyfikę konkretnej obrabiarki bezpośrednio z przeglądarki — wszystko zapisze się i zsynchronizuje między Twoimi urządzeniami!
        </div>
        <div style="display:flex; flex-direction:column; gap:1rem;">
          ${s.customWiki.length === 0
            ? `<div class="card"><p style="color:var(--text-muted);">Brak własnych artykułów. Kliknij „＋ Dodaj własny artykuł Wiki”.</p></div>`
            : s.customWiki.map((w) => `
                <div class="card">
                  <div style="display:flex; justify-content:space-between; align-items:start; gap:0.75rem; flex-wrap:wrap;">
                    <div>
                      <span class="badge badge-primary">${escapeHtml(w.category)}</span>
                      ${(w.tags || []).map((tg) => `<span class="badge" style="margin-left:0.25rem;">#${escapeHtml(tg)}</span>`).join('')}
                      <h3 style="margin:0.35rem 0 0.25rem;">${escapeHtml(w.title)}</h3>
                    </div>
                    <div style="display:flex; gap:0.4rem;">
                      <button class="btn btn-sm" onclick="CNCApp.openEditWikiModal('${escapeHtml(w.id)}')">✏️ Edytuj</button>
                      <button class="btn btn-sm btn-danger" onclick="CNCApp.deleteWikiEntry('${escapeHtml(w.id)}')">Usuń</button>
                    </div>
                  </div>
                  ${w.summary ? `<p style="font-size:0.86rem; color:var(--text-muted); margin-top:0;">${escapeHtml(w.summary)}</p>` : ''}
                  <div style="font-size:0.88rem; white-space:pre-line; line-height:1.6;">${formatInlineMd(w.content)}</div>
                  ${w.codeExample ? `<pre style="background:var(--bg-code); color:var(--text-code); padding:0.75rem; border-radius:var(--radius-sm); border:1px solid var(--border-code); font-family:var(--font-mono); font-size:0.82rem; margin-top:0.75rem; overflow-x:auto;">${escapeHtml(w.codeExample)}</pre>` : ''}
                </div>
              `).join('')}
        </div>
      ` : ''}

      ${uiState.trainSubTab === 'labs' ? `
        <div style="display:flex; flex-direction:column; gap:1rem;">
          ${tr.labs.map((lab) => {
            const doneCount = lab.steps.filter((_, idx) => completed[`${lab.id}_${idx}`]).length;
            const pct = Math.round((doneCount / lab.steps.length) * 100);
            return `
              <div class="card">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.45rem;">
                  <span class="badge badge-primary">${escapeHtml(lab.track)}</span>
                  <span class="badge badge-mono">Postęp: ${doneCount}/${lab.steps.length} (${pct}%)</span>
                </div>
                <h3 style="margin:0 0 0.3rem; font-size:1.08rem;">${escapeHtml(lab.title)}</h3>
                <p style="font-size:0.85rem; color:var(--text-muted); margin-top:0;"><strong>Cel:</strong> ${escapeHtml(lab.goal)}</p>
                <div style="height:6px; background:var(--bg-input); border-radius:99px; overflow:hidden; margin-bottom:0.8rem;">
                  <div style="height:100%; width:${pct}%; background:var(--accent-primary); transition:width 0.2s;"></div>
                </div>
                <div style="display:flex; flex-direction:column; gap:0.45rem;">
                  ${lab.steps.map((stText, idx) => {
                    const key = `${lab.id}_${idx}`;
                    const isDone = Boolean(completed[key]);
                    return `
                      <label style="display:flex; gap:0.65rem; align-items:flex-start; padding:0.5rem 0.65rem; border-radius:var(--radius-sm); background:var(--bg-surface-2); cursor:pointer; font-size:0.86rem; opacity:${isDone ? '0.72' : '1'};">
                        <input type="checkbox" ${isDone ? 'checked' : ''} onchange="CNCApp.toggleLabStep('${key}', this.checked)" style="margin-top:0.22rem; accent-color:var(--accent-primary);" />
                        <span style="${isDone ? 'text-decoration:line-through;' : ''}"><strong>Krok ${idx + 1}:</strong> ${formatInlineMd(stText)}</span>
                      </label>
                    `;
                  }).join('')}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      ` : ''}

      ${uiState.trainSubTab === 'quiz' ? (() => {
        let score = 0;
        tr.quiz.forEach((q) => {
          if (uiState.quizAnswers[q.id] === q.correct) score++;
        });
        const best = s.trainingProgress.quizBestScores?.main;
        return `
          <div class="card" style="margin-bottom:1rem; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.75rem;">
            <div>
              <strong>Sprawdź wiedzę praktyczną z NX CAM, Sinumerika i Obróbki Skrawaniem</strong>
              ${best ? `<div style="font-size:0.8rem; color:var(--accent-primary);">Twój najlepszy zapisany wynik: ${best.score}/${best.total} pkt</div>` : ''}
            </div>
            <div style="display:flex; gap:0.5rem;">
              <button class="btn btn-primary btn-sm" onclick="CNCApp.submitQuiz()">✓ Sprawdź odpowiedzi</button>
              <button class="btn btn-sm" onclick="CNCApp.resetQuiz()">↺ Wyczyść quiz</button>
            </div>
          </div>

          ${uiState.quizSubmitted ? `
            <div class="callout ${score >= Math.ceil(tr.quiz.length * 0.75) ? 'callout-success' : 'callout-warn'}" style="font-size:1rem; margin-bottom:1rem;">
              🎯 <strong>Twój wynik: ${score} / ${tr.quiz.length} punktów (${Math.round((score / tr.quiz.length) * 100)}%)!</strong>
            </div>
          ` : ''}

          <div style="display:flex; flex-direction:column; gap:0.9rem;">
            ${tr.quiz.map((q, qIdx) => {
              const sel = uiState.quizAnswers[q.id];
              return `
                <div class="card">
                  <div style="margin-bottom:0.5rem;"><span class="badge">${escapeHtml(q.category)}</span> <strong style="margin-left:0.35rem;">Pytanie ${qIdx + 1}:</strong> ${escapeHtml(q.q)}</div>
                  <div style="display:flex; flex-direction:column; gap:0.4rem;">
                    ${q.options.map((optText, oIdx) => {
                      let borderCol = sel === oIdx ? 'var(--accent-primary)' : 'var(--border-color)';
                      let bgCol = sel === oIdx ? 'rgba(var(--accent-primary-rgb),0.13)' : 'var(--bg-surface-2)';
                      if (uiState.quizSubmitted) {
                        if (oIdx === q.correct) { borderCol = 'var(--color-success)'; bgCol = 'rgba(16,185,129,0.16)'; }
                        else if (sel === oIdx && oIdx !== q.correct) { borderCol = 'var(--color-danger)'; bgCol = 'rgba(239,68,68,0.16)'; }
                      }
                      return `
                        <div style="padding:0.55rem 0.75rem; border-radius:var(--radius-sm); border:1px solid ${borderCol}; background:${bgCol}; cursor:pointer; font-size:0.86rem;" onclick="CNCApp.answerQuiz('${q.id}', ${oIdx})">
                          ${escapeHtml(optText)}
                        </div>
                      `;
                    }).join('')}
                  </div>
                  ${uiState.quizSubmitted ? `
                    <div class="callout" style="margin-bottom:0; margin-top:0.65rem; font-size:0.83rem;">
                      💡 <strong>Wyjaśnienie:</strong> ${escapeHtml(q.explanation)}
                    </div>
                  ` : ''}
                </div>
              `;
            }).join('')}
          </div>
        `;
      })() : ''}
    `;
  }

  // ==========================================================================
  // 6. WIDOK: PERSONALIZACJA WYGLĄDU, SYNCHRONIZACJA GIST & GITHUB PAGES GUIDE
  // ==========================================================================
  function renderSettings(container) {
    const s = window.CNCState.get();
    const t = s.theme;
    const syncCfg = window.CNCSync.getConfig();

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">🎨 Wygląd, Kolory & Synchronizacja Między Urządzeniami</h1>
          <p class="page-desc">Dostosuj ciemny motyw oraz własne kolory akcentów na żywo, skonfiguruj darmową chmurę GitHub Gist Sync i sprawdź instrukcję publikacji na GitHub Pages.</p>
        </div>
      </div>

      <div class="grid-2" style="margin-bottom:1.15rem;">
        <!-- KREATOR MOTYWU I KOLORÓW -->
        <div class="card">
          <div class="card-title">🎨 Personalizacja Motywu i Kolorów Dodatkowych (na żywo)</div>

          <div class="form-group" style="margin-bottom:0.85rem;">
            <label class="form-label">Motyw bazowy tła (4 ciemne warianty + 1 jasny)</label>
            <select class="form-select" onchange="CNCApp.updateThemeField('preset', this.value)">
              ${Object.entries(window.CNCTheme.PRESETS).map(([key, p]) => `
                <option value="${key}" ${t.preset === key ? 'selected' : ''}>${escapeHtml(p.name)}</option>
              `).join('')}
            </select>
          </div>

          <div style="margin-bottom:0.85rem;">
            <label class="form-label" style="margin-bottom:0.4rem;">Gotowe zestawy kolorów dodatkowych (kliknij, aby wypróbować):</label>
            <div style="display:flex; flex-wrap:wrap; gap:0.45rem;">
              ${window.CNCTheme.ACCENT_SUGGESTIONS.map((sug) => `
                <button class="btn btn-sm" onclick="CNCApp.setAccentPair('${sug.primary}', '${sug.secondary}')" style="border-color:${sug.primary};">
                  <span style="width:12px; height:12px; border-radius:50%; background:${sug.primary}; display:inline-block;"></span>
                  <span style="width:12px; height:12px; border-radius:50%; background:${sug.secondary}; display:inline-block;"></span>
                  <span>${escapeHtml(sug.name)}</span>
                </button>
              `).join('')}
            </div>
          </div>

          <div class="grid-2" style="gap:0.75rem; margin-bottom:0.85rem;">
            <div class="form-group">
              <label class="form-label">Własny kolor główny (Primary)</label>
              <div style="display:flex; gap:0.45rem; align-items:center;">
                <input type="color" id="clrPriPicker" value="${escapeHtml(t.accentPrimary)}" oninput="CNCApp.updateThemeField('accentPrimary', this.value)" style="width:44px; height:36px; border:none; background:transparent; cursor:pointer;" />
                <input type="text" id="clrPriText" class="form-input form-mono" value="${escapeHtml(t.accentPrimary)}" onchange="CNCApp.updateThemeField('accentPrimary', this.value)" style="width:100%;" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Własny kolor dodatkowy (Secondary)</label>
              <div style="display:flex; gap:0.45rem; align-items:center;">
                <input type="color" id="clrSecPicker" value="${escapeHtml(t.accentSecondary)}" oninput="CNCApp.updateThemeField('accentSecondary', this.value)" style="width:44px; height:36px; border:none; background:transparent; cursor:pointer;" />
                <input type="text" id="clrSecText" class="form-input form-mono" value="${escapeHtml(t.accentSecondary)}" onchange="CNCApp.updateThemeField('accentSecondary', this.value)" style="width:100%;" />
              </div>
            </div>
          </div>

          <div class="grid-3" style="gap:0.75rem;">
            <div class="form-group">
              <label class="form-label" id="lblFontScale">Skala czcionki (${Math.round((t.fontScale || 1) * 100)}%)</label>
              <input type="range" min="0.88" max="1.18" step="0.02" value="${t.fontScale || 1}" oninput="CNCApp.updateThemeField('fontScale', Number(this.value))" style="accent-color:var(--accent-primary);" />
            </div>
            <div class="form-group">
              <label class="form-label">Zaokrąglenie kart</label>
              <select class="form-select" onchange="CNCApp.updateThemeField('radiusMode', this.value)">
                <option value="sharp" ${t.radiusMode === 'sharp' ? 'selected' : ''}>Ostre techniczne</option>
                <option value="modern" ${t.radiusMode === 'modern' ? 'selected' : ''}>Nowoczesne (Domyślne)</option>
                <option value="soft" ${t.radiusMode === 'soft' ? 'selected' : ''}>Miękkie zaokrąglone</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Gęstość układu</label>
              <select class="form-select" onchange="CNCApp.updateThemeField('density', this.value)">
                <option value="comfortable" ${t.density === 'comfortable' ? 'selected' : ''}>Komfortowy</option>
                <option value="compact" ${t.density === 'compact' ? 'selected' : ''}>Kompaktowy</option>
              </select>
            </div>
          </div>
        </div>

        <!-- SYNCHRONIZACJA GITHUB GIST MIĘDZY URZĄDZENIAMI -->
        <div class="card">
          <div class="card-title">☁️ Synchronizacja Między Urządzeniami (GitHub Gist Sync)</div>
          <p style="font-size:0.83rem; color:var(--text-muted); margin-top:0;">
            Ponieważ GitHub Pages serwuje statyczne pliki, aplikacja zapisuje cały Twój stan (zakładki, notatki, historię wyszukiwań, programy G-code, magazyn narzędzi, postęp quizów i wybrany motyw) w <strong>prywatnym pliku Gist na Twoim koncie GitHub</strong>. Token wpisujesz raz na każdym urządzeniu (jest trzymany wyłącznie w pamięci tego urządzenia).
          </p>

          <div class="form-group" style="margin-bottom:0.65rem;">
            <label class="form-label">
              <span>1. GitHub Personal Access Token (z uprawnieniem <code>gist</code>)</span>
              <a href="https://github.com/settings/tokens/new?description=CNC-NX-Sinumerik-Hub&scopes=gist" target="_blank" rel="noopener" style="color:var(--accent-primary);">Wygeneruj token na GitHubie ↗</a>
            </label>
            <input type="password" id="syncTokenInput" class="form-input form-mono" placeholder="ghp_xxxxxxxxxxxxxxxxxxxx" value="${escapeHtml(syncCfg.token)}" />
          </div>

          <div class="form-group" style="margin-bottom:0.75rem;">
            <label class="form-label">2. ID Gista (wypełni się AUTOMATYCZNIE po kliknięciu przycisku poniżej!)</label>
            <input type="text" id="syncGistIdInput" class="form-input form-mono" placeholder="Zostaw puste — wykryjemy lub utworzymy automatycznie" value="${escapeHtml(syncCfg.gistId)}" />
          </div>

          <div style="display:flex; flex-wrap:wrap; gap:0.45rem; margin-bottom:0.85rem;">
            <button class="btn btn-primary btn-sm" onclick="CNCApp.connectGistSync()">🔗 Połącz / Znajdź lub utwórz Gist</button>
            <button class="btn btn-sm" onclick="CNCApp.manualPushSync()">⬆️ Wyślij teraz</button>
            <button class="btn btn-sm" onclick="CNCApp.manualPullSync()">⬇️ Pobierz teraz</button>
            ${syncCfg.token ? `<button class="btn btn-sm btn-danger" onclick="CNCSync.disconnect(); CNCApp.render();">Rozłącz</button>` : ''}
          </div>

          <hr style="border:none; border-top:1px solid var(--border-color); margin:0.85rem 0;" />

          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
            <span style="font-size:0.82rem; font-weight:600;">Kopia zapasowa offline (plik .JSON):</span>
            <div style="display:flex; gap:0.45rem;">
              <button class="btn btn-sm" onclick="CNCSync.exportJsonFile()">📥 Eksportuj JSON</button>
              <label class="btn btn-sm" style="cursor:pointer;">
                📤 Importuj JSON
                <input type="file" accept=".json" hidden onchange="CNCApp.handleJsonImport(this)" />
              </label>
            </div>
          </div>
        </div>
      </div>

      <!-- INSTRUKCJA WDROŻENIA I AKTUALIZACJI NA GITHUB PAGES PO WI-FI -->
      <div class="grid-2">
        <div class="card">
          <div class="card-title">🚀 1. Pierwsze umieszczenie aplikacji na GitHub Pages</div>
          <ol style="font-size:0.85rem; line-height:1.65; padding-left:1.25rem; margin:0;">
            <li>Zaloguj się na <strong>github.com</strong> i utwórz repozytorium (np. <code>cnc-nx-sinumerik-hub</code>).</li>
            <li>Prześlij pliki aplikacji: <code>index.html</code>, <code>manifest.json</code>, <code>sw.js</code> oraz całe foldery <code>css/</code> i <code>js/</code> <em>(NIE wrzucaj folderów <code>materialy/</code> ani <code>Materiały dodatkowe/</code> — zawierają ciężkie pliki PDF powyżej limitu 100 MB!)</em>.</li>
            <li>Wejdź w <strong>Settings → Pages</strong>, w <strong>Branch</strong> wybierz <code>main</code> / <code>/(root)</code> i kliknij <strong>Save</strong>.</li>
            <li>Po ~60 s strona działa pod <code>https://TWOJ-LOGIN.github.io/cnc-nx-sinumerik-hub/</code> na każdym urządzeniu po Wi-Fi!</li>
          </ol>
        </div>
        <div class="card" style="border-color:var(--accent-secondary);">
          <div class="card-title">🔄 2. Jak zaktualizować stronę na GitHubie po zmianach w plikach?</div>
          <ol style="font-size:0.85rem; line-height:1.65; padding-left:1.25rem; margin:0;">
            <li>Otwórz swoje repozytorium na <strong>github.com</strong>. Jeśli wgrywasz z poziomu głównego widoku repozytorium: kliknij <strong>Add file → Upload files</strong> i przeciągnij zmienione pliki (lub całe foldery <code>js</code> i <code>css</code> oraz <code>index.html</code> i <code>sw.js</code> — GitHub sam nadpisze istniejące pliki we właściwych podfolderach!).</li>
            <li>Alternatywnie możesz wejść bezpośrednio do podfolderu (np. kliknij na GitHubie <code>js</code> → <code>data</code>), kliknąć <strong>Add file → Upload files</strong> i wrzucić sam nowy/zmieniony plik (np. <code>threads.js</code>).</li>
            <li>Na dole kliknij zielony przycisk <strong>Commit changes</strong>. Odczekaj ok. 45–60 sekund aż ikona budowania zmieni się na zielony znaczek ✓.</li>
            <li>Otwórz swoją stronę i naciśnij <strong><code>Ctrl + F5</code></strong> (na telefonie odśwież kartę dwa razy), aby przeglądarka pobrała nową wersję pamięci podręcznej PWA! Twoje zakładki, notatki i Gist Sync pozostają nietknięte.</li>
          </ol>
        </div>
      </div>
    `;
  }

  // ==========================================================================
  // GLOBALNA WYSZUKIWARKA INSTANT SEARCH (Ctrl + K)
  // ==========================================================================
  function searchEverything(rawQuery) {
    const q = (rawQuery || '').trim().toLowerCase();
    if (q.length < 2) return [];
    const results = [];
    const seenParams = new Set();

    // 1. Operacje NX CAM + ich wewnętrzne parametry Eksploratora!
    (window.CNCData?.nxCam?.operations || []).forEach((op) => {
      const opText = `${op.namePl} ${op.nameEn} ${op.subtypeCode} ${op.bestFor} ${op.whatItDoes}`.toLowerCase();
      if (opText.includes(q)) {
        results.push({
          cat: 'NX Operacja',
          title: `${op.namePl} (${op.nameEn})`,
          snippet: op.bestFor.slice(0, 110) + '...',
          action: () => {
            uiState.nxSubTab = 'ops';
            uiState.nxCatFilter = 'all';
            uiState.nxSelectedOpId = op.id;
            uiState.nxParamSearch = '';
            navigate('nxcam');
          }
        });
      }
      op.explorerNodes.forEach((nd) => {
        nd.groups.forEach((gr) => {
          gr.params.forEach((p) => {
            const dedupeKey = `${p.pl}|${p.desc}`;
            if (`${p.pl} ${p.en} ${p.desc} ${p.values}`.toLowerCase().includes(q) && !seenParams.has(dedupeKey)) {
              seenParams.add(dedupeKey);
              results.push({
                cat: `NX Opcja (${nd.pl})`,
                title: `${p.pl} / ${p.en} — w: ${op.namePl}`,
                snippet: p.desc.slice(0, 115) + '...',
                action: () => {
                  uiState.nxSubTab = 'ops';
                  uiState.nxCatFilter = 'all';
                  uiState.nxSelectedOpId = op.id;
                  uiState.nxSelectedNodeId = nd.id;
                  uiState.nxParamSearch = '';
                  navigate('nxcam');
                }
              });
            }
          });
        });
      });
    });

    // 2. Cykle Sinumerik
    (window.CNCData?.sinumerikCycles || []).forEach((c) => {
      const pNames = c.params.map((p) => `${p.name} ${p.label}`).join(' ');
      if (`${c.code} ${c.title} ${c.summary} ${pNames}`.toLowerCase().includes(q)) {
        results.push({
          cat: 'Sinumerik Cykl',
          title: `${c.code} — ${c.title}`,
          snippet: c.syntax,
          action: () => {
            uiState.sinuSubTab = 'cycles';
            uiState.sinuCycleFilter = 'all';
            uiState.sinuSelectedCycleId = c.id;
            navigate('sinumerik');
          }
        });
      }
    });

    // 3. Kody G/M Sinumerik
    (window.CNCData?.sinumerikPanel?.gcodes || []).forEach((g) => {
      if (`${g.code} ${g.title} ${g.desc}`.toLowerCase().includes(q)) {
        results.push({
          cat: 'Sinumerik G-Code',
          title: `${g.code} — ${g.title}`,
          snippet: g.desc.slice(0, 110) + '...',
          action: () => {
            uiState.sinuSubTab = 'gcodes';
            uiState.sinuGcodeFilter = rawQuery.trim();
            navigate('sinumerik');
          }
        });
      }
    });

    // 4. ShopMill & ShopTurn
    ['shopMill', 'shopTurn'].forEach((modeKey) => {
      (window.CNCData?.shopMillTurn?.[modeKey] || []).forEach((w) => {
        const fTxt = w.fields.map((f) => `${f.param} ${f.desc}`).join(' ');
        if (`${w.title} ${w.subtitle} ${fTxt}`.toLowerCase().includes(q)) {
          results.push({
            cat: modeKey === 'shopMill' ? 'ShopMill' : 'ShopTurn',
            title: w.title,
            snippet: w.subtitle,
            action: () => {
              uiState.sinuSubTab = 'wop';
              uiState.sinuWopMode = modeKey === 'shopMill' ? 'shopmill' : 'shopturn';
              navigate('sinumerik');
            }
          });
        }
      });
    });

    // 5. Gwinty (wszystkie normy + rozpiska przejazdów!)
    (window.CNCData?.threads?.list || []).forEach((th) => {
      if (`${th.size} ${th.typeLabel} ${th.pitch} ${th.tpi ? th.tpi + ' tpi' : ''} ${th.note || ''} gwint przejazdy`.toLowerCase().includes(q)) {
        results.push({
          cat: 'Gwint & Przejazdy',
          title: `${th.size} — ${th.typeLabel}`,
          snippet: `d=${th.d} mm, P=${th.pitch} mm${th.tpi ? ' (' + th.tpi + ' TPI)' : ''}, Wiertło: Ø${th.drillCut.toFixed(2)} mm, h3=${th.h3} mm`,
          action: () => {
            uiState.machSubTab = 'threads';
            uiState.threadFamFilter = th.family || 'M';
            uiState.threadFilter = '';
            navigate('machining');
            CNCApp.loadThreadToPassCalc(th.id, true);
          }
        });
      }
    });

    // 6. Obróbka skrawaniem, Oprawki HSM, Dekodery ISO, Metrologia SGP, Procesy i Nowe Kalkulatory
    (window.CNCData?.machining?.articles || []).forEach((a) => {
      if (`${a.title} ${a.summary} ${a.points.join(' ')}`.toLowerCase().includes(q)) {
        results.push({
          cat: 'Obróbka Skrawaniem',
          title: a.title,
          snippet: a.summary,
          action: () => {
            uiState.machSubTab = 'theory';
            navigate('machining');
          }
        });
      }
    });

    const adv = window.CNCData?.machiningAdv;
    if (adv) {
      (adv.holderBenchmarks || []).forEach((h) => {
        if (`${h.name} ${h.verdict} oprawka bicie trwalosc schunk tendo tribos weldon er`.toLowerCase().includes(q)) {
          results.push({
            cat: 'Oprawki & Badania',
            title: h.name,
            snippet: `Bicie: ${h.runout3d} | Trwałość: ${h.toolLifePP ? h.toolLifePP + ' min' : h.toolLifeSchunk + ' min'} | ${h.costEurMin}`,
            action: () => { uiState.machSubTab = 'holders'; navigate('machining'); }
          });
        }
      });

      (adv.spindleInterfaces || []).forEach((sp) => {
        if (`${sp.code} ${sp.standard} ${sp.contact} ${sp.details} stozek wrzeciono dual contact`.toLowerCase().includes(q)) {
          results.push({
            cat: 'Złącze Wrzeciona',
            title: `${sp.code} (${sp.standard})`,
            snippet: `${sp.contact} — ${sp.maxRpm}`,
            action: () => { uiState.machSubTab = 'holders'; navigate('machining'); }
          });
        }
      });

      (adv.toolManagementCards || []).forEach((tm) => {
        if (`${tm.title} ${tm.badge} ${tm.points.join(' ')} sonda laser presetter zoller rfid sister`.toLowerCase().includes(q)) {
          results.push({
            cat: 'Pomiar Narzędzi',
            title: tm.title,
            snippet: tm.badge,
            action: () => { uiState.machSubTab = 'holders'; navigate('machining'); }
          });
        }
      });

      (adv.advancedProcessGuides || []).forEach((pg) => {
        if (`${pg.title} ${pg.summary} ${pg.points.join(' ')}`.toLowerCase().includes(q)) {
          results.push({
            cat: 'Procesy Obróbki',
            title: pg.title,
            snippet: pg.summary,
            action: () => { uiState.machSubTab = 'processes'; navigate('machining'); }
          });
        }
      });

      (adv.sgpParameters || []).forEach((sp) => {
        if (`${sp.sym} ${sp.norm} ${sp.group} ${sp.desc} abbott firestone chropowatosc profilografometr lambda`.toLowerCase().includes(q)) {
          results.push({
            cat: 'Metrologia SGP',
            title: `${sp.sym} (${sp.norm}) — ${sp.group}`,
            snippet: sp.desc.slice(0, 115) + '...',
            action: () => { uiState.machSubTab = 'tables'; navigate('machining'); }
          });
        }
      });

      [
        { kw: 'pclnr pclnl sdjcr svjbl mwlnr dekoder nozy oprawek zewnetrznych iso 5608', title: 'Dekoder Noży Tokarskich Zewnętrznych ISO 5608 (np. PCLNL 2525M 12)', mode: 'holder_ext' },
        { kw: 's20s a25t e16r f32u sducr sclcr dekoder wytaczakow wewnetrznych silent tools', title: 'Dekoder Wytaczaków Wewnętrznych ISO (np. E16R-SCLCR 09)', mode: 'boring' },
        { kw: 'sciernica sciernice pn-iso 525 99a 95a cbn pkd elektrokorund twardosc struktura spoiwo', title: 'Dekoder Ściernic Spojonych PN-ISO 525 (np. 99A 60 K 7 V)', mode: 'wheel' }
      ].forEach((dItem) => {
        if (dItem.kw.includes(q)) {
          results.push({
            cat: 'Dekoder ISO',
            title: dItem.title,
            snippet: 'Interaktywne rozszyfrowanie każdego symbolu oznaczenia narzędzia wg normy ISO',
            action: () => { uiState.machSubTab = 'decoder'; uiState.decoderMode = dItem.mode; navigate('machining'); }
          });
        }
      });

      if ('geometria ostrza pn-iso 3002 kat natarcia przylozenia przystawienia powyzej osi podkladka klinowa'.includes(q)) {
        results.push({
          cat: 'Geometria Ostrza',
          title: 'Geometria Ostrza PN-ISO 3002-1 & Symulator wysokości ostrza ±Δh w osi tokarki',
          snippet: 'Układ narzędzia vs układ roboczy, schemat SVG oraz dobór podkładek klinowych pod gwinty',
          action: () => { uiState.machSubTab = 'processes'; navigate('machining'); }
        });
      }
    }

    // Szybkie skróty wyszukiwarki do nowych kalkulatorów inżynierskich
    [
      { kw: 'liczba czynnych ostrzy zc ugiecie frezu wytaczaka wysieg drgania stabilnosc', title: 'Kalkulator Stabilności Frezowania (zc) & Ugięcia Narzędzia na Wysięgu (L/D)', tab: 'stability' },
      { kw: 'wywazenie wywazanie hsm g2.5 g6.3 iso 1940 niewywazenie sila odsrodkowa', title: 'Kalkulator Wyważenia Oprawek HSM wg ISO 1940-1 (G2.5 / G6.3)', tab: 'hsm_balance' },
      { kw: 'taylor trwalosc ostrza ekonomiczna predkosc skrawania roi zwrot oprawki', title: 'Kalkulator Trwałości Ostrza (Wzór Taylora) & Zwrotu Oprawki (ROI)', tab: 'taylor_econ' },
      { kw: 'dobieg narzedzia ld czas maszynowy cyklu operacji normowanie serii', title: 'Kalkulator Dobiegu Narzędzia (ld) i Czasu Maszynowego Operacji (tm)', tab: 'cycle_time' }
    ].forEach((cItem) => {
      if (cItem.kw.includes(q)) {
        results.push({
          cat: 'Kalkulator CNC',
          title: cItem.title,
          snippet: 'Otwórz interaktywny kalkulator inżynierski',
          action: () => { uiState.calcSubTab = cItem.tab; navigate('calculators'); }
        });
      }
    });

    (window.CNCState.get().customWiki || []).forEach((cw) => {
      if (`${cw.title} ${cw.summary} ${cw.content} ${(cw.tags || []).join(' ')}`.toLowerCase().includes(q)) {
        results.push({
          cat: 'Własna Wiki',
          title: cw.title,
          snippet: cw.summary || cw.content.slice(0, 100),
          action: () => {
            uiState.trainSubTab = 'wiki';
            navigate('training');
          }
        });
      }
    });

    return results.slice(0, 18);
  }

  let currentSearchResults = [];

  function initGlobalSearch() {
    const input = document.getElementById('globalSearchInput');
    const dropdown = document.getElementById('searchDropdown');
    if (!input || !dropdown) return;

    const renderDropdown = () => {
      const q = input.value.trim();
      if (q.length < 2) {
        const hist = window.CNCState.get().searchHistory || [];
        if (hist.length === 0) {
          dropdown.classList.remove('open');
          return;
        }
        dropdown.innerHTML = `
          <div style="padding:0.45rem 0.85rem; font-size:0.72rem; color:var(--text-dim); font-weight:700; text-transform:uppercase;">Ostatnie wyszukiwania</div>
          ${hist.slice(0, 8).map((hq) => `
            <div class="search-result-item" onclick="CNCApp.triggerSearch('${jsAttr(hq)}')">
              <div class="search-result-title">🕒 ${escapeHtml(hq)}</div>
            </div>
          `).join('')}
        `;
        dropdown.classList.add('open');
        return;
      }

      currentSearchResults = searchEverything(q);
      if (currentSearchResults.length === 0) {
        dropdown.innerHTML = `<div style="padding:0.9rem; font-size:0.85rem; color:var(--text-muted);">Brak wyników dla „${escapeHtml(q)}”.</div>`;
      } else {
        dropdown.innerHTML = currentSearchResults.map((r, idx) => `
          <div class="search-result-item" onclick="CNCApp.pickSearchResult(${idx})">
            <div class="search-result-top">
              <span class="search-cat-tag">${escapeHtml(r.cat)}</span>
              <span class="search-result-title">${escapeHtml(r.title)}</span>
            </div>
            <div class="search-result-snippet">${escapeHtml(r.snippet)}</div>
          </div>
        `).join('');
      }
      dropdown.classList.add('open');
    };

    input.addEventListener('focus', renderDropdown);
    input.addEventListener('input', renderDropdown);
    document.addEventListener('click', (e) => {
      if (!document.getElementById('globalSearchWrap')?.contains(e.target)) {
        dropdown.classList.remove('open');
      }
    });
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        input.focus();
        input.select();
      } else if (e.key === 'Escape') {
        dropdown.classList.remove('open');
        CNCApp.closeModal();
      }
    });
  }

  // ==========================================================================
  // MODAL DODAWANIA / EDYCJI WŁASNEGO WPISU WIKI
  // ==========================================================================
  function openWikiModal(existingId) {
    const existing = existingId
      ? (window.CNCState.get().customWiki || []).find((x) => x.id === existingId)
      : null;

    const modal = document.getElementById('appModal');
    const box = document.getElementById('appModalContent');
    box.innerHTML = `
      <h2 style="margin:0 0 0.85rem; font-size:1.2rem;">${existing ? '✏️ Edytuj wpis własnej Wiki' : '＋ Dodaj nowy wpis do własnej Wiki'}</h2>
      <div style="display:flex; flex-direction:column; gap:0.75rem;">
        <div class="grid-2" style="gap:0.75rem;">
          <div class="form-group">
            <label class="form-label">Kategoria (np. NX CAM, Sinumerik, Maszyna VF-2)</label>
            <input type="text" id="mwCat" class="form-input" value="${escapeHtml(existing?.category || 'Własne notatki')}" />
          </div>
          <div class="form-group">
            <label class="form-label">Tagi po przecinku</label>
            <input type="text" id="mwTags" class="form-input" value="${escapeHtml((existing?.tags || []).join(', '))}" placeholder="np. postprocesor, sonda, stal" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Tytuł artykułu / procedury</label>
          <input type="text" id="mwTitle" class="form-input" value="${escapeHtml(existing?.title || '')}" placeholder="np. Bazowanie sondą Renishaw w Sinumerik Operate" />
        </div>
        <div class="form-group">
          <label class="form-label">Krótkie podsumowanie</label>
          <input type="text" id="mwSummary" class="form-input" value="${escapeHtml(existing?.summary || '')}" />
        </div>
        <div class="form-group">
          <label class="form-label">Treść merytoryczna (obsługuje **pogrubienia** i \`kod\`)</label>
          <textarea id="mwContent" class="form-textarea" rows="6">${escapeHtml(existing?.content || '')}</textarea>
        </div>
        <div class="form-group">
          <label class="form-label">Przykładowy kod G-code / Makro (opcjonalnie)</label>
          <textarea id="mwCode" class="form-textarea form-mono" rows="4">${escapeHtml(existing?.codeExample || '')}</textarea>
        </div>
        <div style="display:flex; justify-content:flex-end; gap:0.5rem; margin-top:0.4rem;">
          <button class="btn" onclick="CNCApp.closeModal()">Anuluj</button>
          <button class="btn btn-primary" onclick="CNCApp.saveWikiModal('${existing ? escapeHtml(existing.id) : ''}')">💾 Zapisz w bazie wiedzy</button>
        </div>
      </div>
    `;
    modal.classList.add('open');
  }

  // ==========================================================================
  // ROUTING Z ZAPAMIĘTYWANIEM AKTYWNEJ ZAKŁADKI PO ODŚWIEŻENIU (#HASH + LOCALSTORAGE)
  // ==========================================================================
  const NAV_STORAGE_KEY = 'cnc_hub_nav_state_v1';
  const VALID_ROUTES = ['dashboard', 'nxcam', 'sinumerik', 'machining', 'simulator', 'calculators', 'training', 'settings'];

  function buildCurrentHash() {
    if (currentRoute === 'nxcam') {
      return uiState.nxSubTab === 'ops'
        ? `#nxcam/ops/${uiState.nxSelectedOpId}`
        : `#nxcam/${uiState.nxSubTab}`;
    }
    if (currentRoute === 'sinumerik') {
      if (uiState.sinuSubTab === 'cycles') return `#sinumerik/cycles/${uiState.sinuSelectedCycleId}`;
      if (uiState.sinuSubTab === 'wop') return `#sinumerik/wop/${uiState.sinuWopMode}`;
      return `#sinumerik/${uiState.sinuSubTab}`;
    }
    if (currentRoute === 'machining') {
      if (uiState.machSubTab === 'threads') return `#machining/threads/${uiState.threadFamFilter}`;
      if (uiState.machSubTab === 'decoder') return `#machining/decoder/${uiState.decoderMode}`;
      return `#machining/${uiState.machSubTab}`;
    }
    if (currentRoute === 'calculators') return `#calculators/${uiState.calcSubTab}`;
    if (currentRoute === 'training') return `#training/${uiState.trainSubTab}`;
    return `#${currentRoute}`;
  }

  function persistNavState(pushHistoryEntry) {
    const newHash = buildCurrentHash();
    try {
      localStorage.setItem(NAV_STORAGE_KEY, JSON.stringify({
        route: currentRoute,
        nxSubTab: uiState.nxSubTab,
        nxSelectedOpId: uiState.nxSelectedOpId,
        sinuSubTab: uiState.sinuSubTab,
        sinuSelectedCycleId: uiState.sinuSelectedCycleId,
        sinuWopMode: uiState.sinuWopMode,
        machSubTab: uiState.machSubTab,
        decoderMode: uiState.decoderMode,
        threadFamFilter: uiState.threadFamFilter,
        calcSubTab: uiState.calcSubTab,
        trainSubTab: uiState.trainSubTab
      }));
    } catch (_) { /* ignore storage quota */ }

    if (window.location.hash !== newHash) {
      if (pushHistoryEntry && window.history && window.history.pushState) {
        window.history.pushState(null, '', newHash);
      } else if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', newHash);
      } else {
        window.location.hash = newHash;
      }
    }
  }

  function applyHashToState(hashStr) {
    const clean = String(hashStr || '').replace(/^#\/?/, '').trim();
    if (!clean) return false;
    const parts = clean.split('/');
    const rt = parts[0];
    if (!VALID_ROUTES.includes(rt)) return false;

    currentRoute = rt;
    if (rt === 'nxcam' && parts[1]) {
      uiState.nxSubTab = parts[1];
      if (parts[1] === 'ops' && parts[2]) uiState.nxSelectedOpId = parts[2];
    } else if (rt === 'sinumerik' && parts[1]) {
      uiState.sinuSubTab = parts[1];
      if (parts[1] === 'cycles' && parts[2]) uiState.sinuSelectedCycleId = parts[2];
      if (parts[1] === 'wop' && parts[2]) uiState.sinuWopMode = parts[2];
    } else if (rt === 'machining' && parts[1]) {
      uiState.machSubTab = parts[1];
      if (parts[1] === 'threads' && parts[2]) uiState.threadFamFilter = parts[2];
      if (parts[1] === 'decoder' && parts[2]) uiState.decoderMode = parts[2];
    } else if (rt === 'calculators' && parts[1]) {
      uiState.calcSubTab = parts[1];
    } else if (rt === 'training' && parts[1]) {
      uiState.trainSubTab = parts[1];
    }
    return true;
  }

  function restoreInitialNavState() {
    if (window.location.hash && window.location.hash.length > 1) {
      if (applyHashToState(window.location.hash)) return;
    }
    try {
      const raw = localStorage.getItem(NAV_STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved && VALID_ROUTES.includes(saved.route)) {
        currentRoute = saved.route;
        if (saved.nxSubTab) uiState.nxSubTab = saved.nxSubTab;
        if (saved.nxSelectedOpId) uiState.nxSelectedOpId = saved.nxSelectedOpId;
        if (saved.sinuSubTab) uiState.sinuSubTab = saved.sinuSubTab;
        if (saved.sinuSelectedCycleId) uiState.sinuSelectedCycleId = saved.sinuSelectedCycleId;
        if (saved.sinuWopMode) uiState.sinuWopMode = saved.sinuWopMode;
        if (saved.machSubTab) uiState.machSubTab = saved.machSubTab;
        if (saved.decoderMode) uiState.decoderMode = saved.decoderMode;
        if (saved.threadFamFilter) uiState.threadFamFilter = saved.threadFamFilter;
        if (saved.calcSubTab) uiState.calcSubTab = saved.calcSubTab;
        if (saved.trainSubTab) uiState.trainSubTab = saved.trainSubTab;
      }
    } catch (_) { /* ignore */ }
  }

  function syncSidebarActiveItem() {
    document.querySelectorAll('#sidebarNav .nav-item').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-route') === currentRoute);
    });
  }

  function navigate(route) {
    const changedRoute = currentRoute !== route;
    currentRoute = route;
    syncSidebarActiveItem();
    document.getElementById('sidebar')?.classList.remove('open');
    persistNavState(changedRoute);
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function render() {
    syncSidebarActiveItem();
    persistNavState(false);
    updateSidebarBadges();
    const host = document.getElementById('appContent');
    if (!host) return;

    if (currentRoute === 'dashboard') renderDashboard(host);
    else if (currentRoute === 'nxcam') renderNxCam(host);
    else if (currentRoute === 'sinumerik') renderSinumerik(host);
    else if (currentRoute === 'machining') renderMachining(host);
    else if (currentRoute === 'simulator') {
      const payload = pendingSimulatorPayload;
      pendingSimulatorPayload = null;
      window.CNCSimulator3D.mount(host, payload);
    }
    else if (currentRoute === 'calculators') window.CNCCalculators.mount(host);
    else if (currentRoute === 'training') renderTraining(host);
    else if (currentRoute === 'settings') renderSettings(host);

    // Renderowanie wzorów matematycznych ($...$ / $$...$$) przez KaTeX (jeśli CDN dostępny)
    if (currentRoute !== 'simulator' && typeof window.renderMathInElement === 'function') {
      try {
        window.renderMathInElement(host, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '$', right: '$', display: false }
          ],
          throwOnError: false
        });
      } catch (_) { /* brak KaTeX - wzory zostają jako tekst */ }
    }
  }

  // ==========================================================================
  // PUBLICZNE API KONTROLERA (window.CNCApp)
  // ==========================================================================
  window.CNCApp = {
    navigate,
    render,
    toast,

    toggleSidebar() {
      document.getElementById('sidebar')?.classList.toggle('open');
    },

    closeModal() {
      document.getElementById('appModal')?.classList.remove('open');
    },

    // Zakładki i Notatki
    toggleBookmarkEncoded(encoded) {
      const item = JSON.parse(decodeURIComponent(encoded));
      const added = window.CNCState.toggleBookmark(item);
      toast(added ? 'Dodano do zakładek!' : 'Usunięto z zakładek.');
      render();
    },

    removeBookmarkById(id) {
      window.CNCState.toggleBookmark({ id });
      render();
    },

    saveNote(itemId) {
      const el = document.getElementById(`noteInput_${itemId}`);
      if (!el) return;
      window.CNCState.setNote(itemId, el.value);
      toast('Zapisano osobistą notatkę!');
      updateSidebarBadges();
    },

    openDeepItem(route, subType, targetId) {
      if (route === 'nxcam') {
        if (subType === 'op') { uiState.nxSubTab = 'ops'; uiState.nxCatFilter = 'all'; uiState.nxSelectedOpId = targetId; }
        else if (subType === 'fund') { uiState.nxSubTab = 'fund'; }
      } else if (route === 'sinumerik') {
        if (subType === 'cycle') { uiState.sinuSubTab = 'cycles'; uiState.sinuCycleFilter = 'all'; uiState.sinuSelectedCycleId = targetId; }
        else if (subType === 'wop') { uiState.sinuSubTab = 'wop'; }
      } else if (route === 'machining') {
        if (subType === 'theory') uiState.machSubTab = 'theory';
        else if (subType === 'processes') uiState.machSubTab = 'processes';
        else if (subType === 'holders') uiState.machSubTab = 'holders';
      }
      navigate(route);
    },

    // Wyszukiwarka
    triggerSearch(q) {
      const input = document.getElementById('globalSearchInput');
      if (!input) return;
      input.value = q;
      input.focus();
      input.dispatchEvent(new Event('input'));
    },

    pickSearchResult(idx) {
      const res = currentSearchResults[idx];
      if (!res) return;
      const input = document.getElementById('globalSearchInput');
      if (input && input.value.trim()) {
        window.CNCState.addSearchQuery(input.value.trim());
      }
      document.getElementById('searchDropdown')?.classList.remove('open');
      res.action();
    },

    // NX CAM akcje
    setNxPrefs(lang, dlgStyle) {
      window.CNCState.update((s) => {
        if (lang) s.theme.nxLang = lang;
        if (dlgStyle) s.theme.nxDialogStyle = dlgStyle;
      });
      render();
    },
    setNxSubTab(tab) { uiState.nxSubTab = tab; render(); },
    setNxCat(cat) { uiState.nxCatFilter = cat; uiState.nxParamSearch = ''; render(); },
    selectNxOp(opId) {
      uiState.nxSelectedOpId = opId;
      uiState.nxSelectedNodeId = 'main';
      uiState.nxParamSearch = '';
      const op = window.CNCData.nxCam.operations.find((x) => x.id === opId);
      if (op) {
        window.CNCState.addRecentItem({ id: op.id, category: 'NX CAM', title: `${op.namePl} (${op.nameEn})`, route: 'nxcam', subType: 'op', targetId: op.id });
      }
      render();
    },
    selectNxNode(nodeId) { uiState.nxSelectedNodeId = nodeId; uiState.nxParamSearch = ''; render(); },
    setNxParamSearch(val) {
      uiState.nxParamSearch = val;
      render();
      const inp = document.querySelector('.nx-explorer-tree input[type="search"]');
      if (inp) { inp.focus(); inp.setSelectionRange(val.length, val.length); }
    },

    // Sinumerik akcje
    setSinuTab(tab) { uiState.sinuSubTab = tab; render(); },
    selectSinuArea(areaId) { uiState.sinuAreaId = areaId; uiState.sinuSkIndex = 0; render(); },
    selectSinuSk(idx) { uiState.sinuSkIndex = idx; render(); },
    selectSinuMcp(keyId) { uiState.sinuMcpKeyId = keyId; render(); },
    setSinuCycleFilter(f) { uiState.sinuCycleFilter = f; render(); },
    selectSinuCycle(cId) {
      uiState.sinuSelectedCycleId = cId;
      const c = window.CNCData.sinumerikCycles.find((x) => x.id === cId);
      if (c) {
        window.CNCState.addRecentItem({ id: c.id, category: 'Sinumerik', title: `${c.code} — ${c.title}`, route: 'sinumerik', subType: 'cycle', targetId: c.id });
      }
      render();
    },
    updateCycleGenerator(cId) {
      const c = window.CNCData.sinumerikCycles.find((x) => x.id === cId);
      const out = document.getElementById('generatedCycleCall');
      if (!c || !out) return;
      const inputs = Array.from(document.querySelectorAll('.cyc-gen-input')).map((el) => el.value.trim());
      const baseCode = c.genName || c.code.split(' ')[0];
      const prefix = c.modalSupport ? 'MCALL ' : '';
      out.textContent = `${prefix}${baseCode}(${inputs.join(', ')})`;
    },
    copyGeneratedCycle() {
      const txt = document.getElementById('generatedCycleCall')?.textContent || '';
      if (navigator.clipboard && txt) {
        navigator.clipboard.writeText(txt);
        toast('Skopiowano wywołanie cyklu do schowka!');
      }
    },
    sendCycleExampleToSim(cId) {
      const c = window.CNCData.sinumerikCycles.find((x) => x.id === cId);
      if (!c) return;
      const isLathe = c.group === 'turning';
      let blank;
      if (!isLathe) blank = { lx: 150, ly: 120, lz: 30, ox: 0, oy: 0, oz: -30 };
      else if (c.id === 'cycle93_97') blank = { diameter: 16, length: 40, zFront: 0 };
      else blank = { diameter: 54, length: 75, zFront: 0.5 };
      pendingSimulatorPayload = { code: c.example, mode: isLathe ? 'lathe' : 'mill', blank };
      navigate('simulator');
    },
    setWopMode(m) { uiState.sinuWopMode = m; render(); },
    setSinuGcodeFilter(val) {
      uiState.sinuGcodeFilter = val;
      render();
      const inp = document.querySelector('#appContent input[type="search"]');
      if (inp) { inp.focus(); inp.setSelectionRange(val.length, val.length); }
    },

    // Obróbka skrawaniem, Dekodery ISO, Oprawki, Geometria i Gwinty akcje
    setMachTab(t) { uiState.machSubTab = t; render(); },
    setDecoderMode(m) { uiState.decoderMode = m; render(); },
    selectAdvSlot(mode, idx) {
      if (mode === 'holder_ext') uiState.holderExtActiveSlot = idx;
      else if (mode === 'boring') uiState.boringActiveSlot = idx;
      else if (mode === 'wheel') uiState.wheelActiveSlot = idx;
      render();
    },
    setAdvSlotChar(mode, idx, val) {
      if (mode === 'holder_ext') uiState.holderExtSelected[idx] = val;
      else if (mode === 'boring') uiState.boringSelected[idx] = val;
      else if (mode === 'wheel') uiState.wheelSelected[idx] = val;
      render();
    },
    loadAdvPreset(mode, arr) {
      if (mode === 'holder_ext') uiState.holderExtSelected = [...arr];
      else if (mode === 'boring') uiState.boringSelected = [...arr];
      else if (mode === 'wheel') uiState.wheelSelected = [...arr];
      render();
    },
    updateToolGeomCalc(field, val) {
      if (!Number.isNaN(val)) uiState.toolGeomCalc[field] = val;
      render();
    },
    openCalcSubTab(tab) {
      uiState.calcSubTab = tab;
      navigate('calculators');
    },
    openThreadsHub() {
      uiState.machSubTab = 'threads';
      navigate('machining');
    },
    selectIsoSlot(idx) { uiState.isoActiveSlot = idx; render(); },
    setIsoSlotChar(idx, ch) { uiState.isoCodeSelected[idx] = ch; render(); },
    loadIsoPreset(arr) { uiState.isoCodeSelected = [...arr]; render(); },
    setThreadFilter(val) {
      uiState.threadFilter = val;
      render();
      const inp = document.getElementById('threadSearchInput') || document.querySelector('#appContent input[type="search"]');
      if (inp) { inp.focus(); inp.setSelectionRange(val.length, val.length); }
    },
    setThreadFamFilter(fam) {
      uiState.threadFamFilter = fam;
      render();
    },
    setPitchTableDial(mode) {
      uiState.pitchTableDialMode = mode;
      render();
    },
    loadThreadToPassCalc(threadId, scrollToTopOfCalc) {
      const thDb = window.CNCData.threads;
      if (!thDb) return;
      const found = thDb.list.find((x) => x.id === threadId);
      if (!found) return;
      const pc = uiState.passCalc;
      pc.selectedThreadId = found.id;
      pc.label = `${found.size} (P=${found.pitch} mm)`;
      pc.d = found.d;
      pc.pitch = found.pitch;
      pc.angle = found.angle;
      pc.boreD1 = found.D1;
      pc.customH3 = pc.mode === 'ext' ? found.h3 : found.H1;
      pc.passes = thDb.recommendPassCount(pc.customH3, pc.matFactor, found.angle <= 33);
      pc.springPasses = found.pitch >= 1.5 ? 2 : 1;
      render();
      if (scrollToTopOfCalc) {
        setTimeout(() => {
          document.getElementById('threadPassCalcCard')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 40);
        toast(`Wczytano rozpiskę przejazdów dla gwintu ${found.size}!`);
      }
    },
    updatePassCalcField(field, val) {
      const thDb = window.CNCData.threads;
      const pc = uiState.passCalc;
      pc[field] = val;
      if (field === 'd' || field === 'pitch' || field === 'angle') {
        pc.label = `Własny Ø${pc.d}×${pc.pitch} (${pc.angle}°)`;
        pc.customH3 = 0; // wylicz automatycznie z kąta i skoku
        pc.boreD1 = pc.angle <= 33 ? pc.d - pc.pitch : pc.d - 1.0825 * pc.pitch;
      }
      if (thDb && (field === 'pitch' || field === 'angle' || field === 'matFactor' || field === 'mode')) {
        const found = thDb.list.find((x) => x.id === pc.selectedThreadId);
        if (found && pc.d === found.d && pc.pitch === found.pitch) {
          pc.customH3 = pc.mode === 'ext' ? found.h3 : found.H1;
        }
        const estH = pc.customH3 || (pc.pitch * 0.6134);
        pc.passes = thDb.recommendPassCount(estH, pc.matFactor, pc.angle <= 33);
      }
      render();
    },
    copyThreadPassGcode() {
      const txt = document.getElementById('threadPassGcodePre')?.textContent || '';
      if (navigator.clipboard && txt) {
        navigator.clipboard.writeText(txt);
        toast('Skopiowano ręczny program przejazdów gwintowania!');
      }
    },
    sendThreadPassToSim() {
      const thDb = window.CNCData.threads;
      if (!thDb) return;
      const pc = uiState.passCalc;
      const passRes = thDb.calculateThreadPasses({ ...pc, mode: 'ext' });
      const len = Math.max(25, Math.abs(pc.zEnd) + 12);
      pendingSimulatorPayload = {
        code: passRes.gcodeSinumerik,
        mode: 'lathe',
        blank: { diameter: pc.d, length: len, zFront: 0 }
      };
      navigate('simulator');
    },

    // Kalkulatory podzakładka (do zapamiętywania stanu po F5)
    getCalcSubTab() { return uiState.calcSubTab || 'mill'; },
    setCalcSubTabSilent(tab) { uiState.calcSubTab = tab; persistNavState(false); },

    // Szkolenia, Quiz i Własna Wiki
    setTrainTab(t) { uiState.trainSubTab = t; render(); },
    openNewWikiModal() { openWikiModal(null); },
    openEditWikiModal(id) { openWikiModal(id); },
    saveWikiModal(existingId) {
      const title = document.getElementById('mwTitle')?.value.trim();
      const content = document.getElementById('mwContent')?.value.trim();
      if (!title || !content) {
        toast('Podaj tytuł oraz treść wpisu Wiki!');
        return;
      }
      const entry = {
        id: existingId || ('cw-' + Date.now()),
        category: document.getElementById('mwCat')?.value.trim() || 'Własne notatki',
        tags: (document.getElementById('mwTags')?.value || '').split(',').map((x) => x.trim()).filter(Boolean),
        title,
        summary: document.getElementById('mwSummary')?.value.trim() || '',
        content,
        codeExample: document.getElementById('mwCode')?.value.trim() || '',
        updatedAt: new Date().toISOString()
      };
      window.CNCState.update((s) => {
        const idx = s.customWiki.findIndex((x) => x.id === entry.id);
        if (idx >= 0) s.customWiki[idx] = entry;
        else s.customWiki.unshift(entry);
      });
      this.closeModal();
      toast('Zapisano wpis w Twojej bazie Wiki!');
      render();
    },
    deleteWikiEntry(id) {
      if (!confirm('Usunąć ten wpis z własnej Wiki?')) return;
      window.CNCState.update((s) => {
        s.customWiki = s.customWiki.filter((x) => x.id !== id);
      });
      render();
    },
    toggleLabStep(key, checked) {
      window.CNCState.update((s) => {
        if (checked) s.trainingProgress.completedSteps[key] = true;
        else delete s.trainingProgress.completedSteps[key];
      });
      render();
    },
    answerQuiz(qId, optIdx) {
      uiState.quizAnswers[qId] = optIdx;
      render();
    },
    submitQuiz() {
      uiState.quizSubmitted = true;
      const quiz = window.CNCData.training.quiz;
      let score = 0;
      quiz.forEach((q) => { if (uiState.quizAnswers[q.id] === q.correct) score++; });
      window.CNCState.update((s) => {
        const prev = s.trainingProgress.quizBestScores.main?.score || 0;
        if (score >= prev) {
          s.trainingProgress.quizBestScores.main = { score, total: quiz.length, date: new Date().toISOString() };
        }
      });
      render();
    },
    resetQuiz() {
      uiState.quizAnswers = {};
      uiState.quizSubmitted = false;
      render();
    },

    // Motyw i Synchronizacja
    updateThemeField(field, val) {
      // Bez ponownego renderowania widoku - inaczej zamykałby się próbnik koloru podczas przeciągania
      window.CNCState.update((s) => {
        s.theme[field] = val;
      });
      window.CNCTheme.apply(window.CNCState.get().theme);
      if (field === 'accentPrimary') {
        const p = document.getElementById('clrPriPicker'); if (p && p.value !== val && /^#[0-9a-fA-F]{6}$/.test(val)) p.value = val;
        const tx = document.getElementById('clrPriText'); if (tx && tx.value !== val) tx.value = val;
      } else if (field === 'accentSecondary') {
        const p = document.getElementById('clrSecPicker'); if (p && p.value !== val && /^#[0-9a-fA-F]{6}$/.test(val)) p.value = val;
        const tx = document.getElementById('clrSecText'); if (tx && tx.value !== val) tx.value = val;
      } else if (field === 'fontScale') {
        const lbl = document.getElementById('lblFontScale');
        if (lbl) lbl.textContent = `Skala czcionki (${Math.round(Number(val) * 100)}%)`;
      }
    },
    setAccentPair(pri, sec) {
      window.CNCState.update((s) => {
        s.theme.accentPrimary = pri;
        s.theme.accentSecondary = sec;
      });
      window.CNCTheme.apply(window.CNCState.get().theme);
      render();
    },
    async connectGistSync() {
      const token = document.getElementById('syncTokenInput')?.value.trim() || '';
      const gistId = document.getElementById('syncGistIdInput')?.value.trim() || '';
      window.CNCSync.setConfig({ token, gistId });
      try {
        if (gistId) {
          await window.CNCSync.pullFromCloud(true);
          toast('Połączono z podanym Gistem i pobrano stan!');
        } else {
          const res = await window.CNCSync.findOrCreateGist();
          toast(res.action === 'created' ? 'Utworzono nowy prywatny Gist na Twoim GitHubie!' : 'Znaleziono istniejący Gist i zsynchronizowano stan!');
        }
        render();
      } catch (err) {
        toast(err.message || 'Błąd połączenia z GitHub Gist.');
      }
    },
    async manualPushSync() {
      const ok = await window.CNCSync.pushToCloud();
      toast(ok ? 'Wysłano aktualny stan do GitHub Gist!' : 'Skonfiguruj najpierw token GitHub w Ustawieniach.');
    },
    async manualPullSync() {
      const ok = await window.CNCSync.pullFromCloud(true);
      toast(ok ? 'Pobrano najnowszy stan z chmury GitHub Gist!' : 'Skonfiguruj najpierw token GitHub w Ustawieniach.');
      if (ok) render();
    },
    async quickSyncNow() {
      const cfg = window.CNCSync.getConfig();
      if (!cfg.token || !cfg.gistId) {
        navigate('settings');
        toast('Wklej token GitHub, aby włączyć synchronizację między urządzeniami.');
        return;
      }
      await this.manualPullSync();
    },
    handleJsonImport(inputEl) {
      const file = inputEl.files && inputEl.files[0];
      if (!file) return;
      window.CNCSync.importJsonFile(file, (err) => {
        if (err) toast('Błędny format pliku JSON.');
        else {
          toast('Zaimportowano pełny stan aplikacji!');
          render();
        }
      });
    }
  };

  // Gdy z chmury (Gist) przyjdzie nowszy stan - odśwież widok (poza symulatorem, żeby nie przerywać symulacji)
  window.addEventListener('cnc-state-replaced', () => {
    window.CNCTheme.apply(window.CNCState.get().theme);
    if (currentRoute !== 'simulator') render();
    else updateSidebarBadges();
  });

  // Obsługa przycisków Wstecz / Dalej w przeglądarce
  window.addEventListener('popstate', () => {
    if (applyHashToState(window.location.hash)) {
      render();
    }
  });

  // Start aplikacji po załadowaniu DOM (przywraca ostatnio otwartą zakładkę po F5 / Ctrl+F5!)
  window.addEventListener('DOMContentLoaded', () => {
    window.CNCTheme.apply(window.CNCState.get().theme);
    window.CNCSync.onStatusChange(updateSyncIndicator);
    updateSyncIndicator(window.CNCSync.getConfig());
    restoreInitialNavState();
    initGlobalSearch();
    render();
  });
})();
