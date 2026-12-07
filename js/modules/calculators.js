/* ==========================================================================
   KALKULATORY INŻYNIERSKIE OBRÓBKI SKRAWANIEM + WŁASNY MAGAZYN NARZĘDZI
   - Kalkulator Frezowania (Vc, n, Vf, fz, korekcja Chip Thinning hex, Q, Pc, Mc)
   - Kalkulator Toczenia (Vc, n, Vf, chropowatość teoretyczna Ra/Rz wg r_e, Q, Pc)
   - Kalkulator Wiercenia i Gwintowania (stożek wiertła, otwór pod gwint, CYCLE84)
   - Kalkulator Tolerancji ISO (np. Ø25 H7 -> wymiar na środek tolerancji pod CAM!)
     oraz Stożków i Szyku Otworów na Okręgu
   ========================================================================== */
(function () {
  function mountCalculatorsUI(container) {
    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">🧮 Kalkulatory Skrawania & Magazyn Narzędzi</h1>
          <p class="page-desc">Obliczenia technologiczne wg wzorów Sandvik Coromant i Politechniki Poznańskiej (moc skrawania Pc, moment Mc, rozrzedzenie wióra HSM, chropowatość teoretyczna Ra/Rz, tolerancje ISO do CAM) oraz Twój zsynchronizowany magazyn narzędzi.</p>
        </div>
      </div>

      <div class="tabs-bar" id="calcTabsBar">
        <button class="tab-btn active" data-ctab="mill">🌀 Frezowanie & HSM</button>
        <button class="tab-btn" data-ctab="turn">🔄 Toczenie & Chropowatość Ra</button>
        <button class="tab-btn" data-ctab="drill">🔩 Wiercenie & Gwintowanie</button>
        <button class="tab-btn" data-ctab="stability">🛡️ Stabilność (zc) & Ugięcie (L/D)</button>
        <button class="tab-btn" data-ctab="hsm_balance">⚖️ Wyważenie HSM (G2.5)</button>
        <button class="tab-btn" data-ctab="taylor_econ">💰 Trwałość Taylora & ROI Oprawki</button>
        <button class="tab-btn" data-ctab="cycle_time">⏱️ Dobieg (ld) & Czas Cyklu</button>
        <button class="tab-btn" data-ctab="fits">📏 Pasowania ISO, Stożki & Okrąg otworów</button>
        <button class="tab-btn" data-ctab="tools">🧰 Własny Magazyn Narzędzi</button>
        <button class="tab-btn" data-ctab="presets">⭐ Zapisane Obliczenia</button>
      </div>

      <div id="calcTabBody"></div>
    `;

    let activeSubTab = (window.CNCApp && window.CNCApp.getCalcSubTab && window.CNCApp.getCalcSubTab()) || 'mill';
    const bodyEl = container.querySelector('#calcTabBody');

    container.querySelectorAll('#calcTabsBar .tab-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-ctab') === activeSubTab);
      btn.addEventListener('click', () => {
        container.querySelectorAll('#calcTabsBar .tab-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        activeSubTab = btn.getAttribute('data-ctab');
        if (window.CNCApp && window.CNCApp.setCalcSubTabSilent) {
          window.CNCApp.setCalcSubTabSilent(activeSubTab);
        }
        renderSubTab();
      });
    });

    function savePreset(title, details) {
      window.CNCState.update((s) => {
        s.calcPresets.unshift({
          id: 'cp-' + Date.now(),
          title,
          details,
          createdAt: new Date().toISOString()
        });
      });
      if (window.CNCApp && window.CNCApp.toast) window.CNCApp.toast('Zapisano obliczenie w zakładce „Zapisane Obliczenia”!');
    }

    function renderSubTab() {
      const mats = window.CNCData.machining.isoMaterials;
      const tools = window.CNCState.get().toolLibrary || [];

      // ==================== 1. KALKULATOR FREZOWANIA ====================
      if (activeSubTab === 'mill') {
        const millTools = tools.filter((t) => !t.type.startsWith('turn'));
        bodyEl.innerHTML = `
          <div class="grid-2">
            <div class="card">
              <div class="card-title">
                <span>Parametry wejściowe frezowania</span>
                <select id="mcLoadTool" class="form-select" style="max-width:220px; font-size:0.78rem; padding:0.28rem 0.5rem;">
                  <option value="">📥 Wczytaj z mojego magazynu...</option>
                  ${millTools.map((t) => `<option value="${t.id}">T${t.pocket}: ${t.name}</option>`).join('')}
                </select>
              </div>

              <div class="grid-2" style="gap:0.75rem;">
                <div class="form-group">
                  <label class="form-label">Materiał ISO (opór kc1)</label>
                  <select id="mcIso" class="form-select">
                    ${mats.map((m) => `<option value="${m.code}" data-kc="${m.kc1}" data-mc="${m.mc}">ISO ${m.code} — ${m.name.split('(')[0]} (${m.kc1} N/mm²)</option>`).join('')}
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Średnica frezu Dc [mm]</label>
                  <input type="number" id="mcD" class="form-input form-mono" value="12" step="0.5" min="0.5" />
                </div>
                <div class="form-group">
                  <label class="form-label">Liczba ostrzy z</label>
                  <input type="number" id="mcZ" class="form-input form-mono" value="4" step="1" min="1" />
                </div>
                <div class="form-group">
                  <label class="form-label">Prędkość skrawania Vc [m/min]</label>
                  <input type="number" id="mcVc" class="form-input form-mono" value="180" step="5" />
                </div>
                <div class="form-group">
                  <label class="form-label">Docelowa grubość wióra / fz [mm]</label>
                  <input type="number" id="mcFz" class="form-input form-mono" value="0.06" step="0.005" />
                </div>
                <div class="form-group">
                  <label class="form-label">Głębokość osiowa ap [mm]</label>
                  <input type="number" id="mcAp" class="form-input form-mono" value="12" step="0.5" />
                </div>
                <div class="form-group">
                  <label class="form-label">Szerokość promieniowa ae [mm]</label>
                  <input type="number" id="mcAe" class="form-input form-mono" value="1.5" step="0.2" />
                </div>
                <div class="form-group">
                  <label class="form-label">Kąt przystawienia κr [°]</label>
                  <select id="mcKapr" class="form-select">
                    <option value="90" selected>90° (Frez walcowo-czołowy)</option>
                    <option value="45">45° (Głowica do planowania)</option>
                    <option value="15">15° (Frez High-Feed wysoki posuw)</option>
                  </select>
                </div>
              </div>
              <div style="margin-top:0.9rem; display:flex; gap:0.5rem;">
                <button class="btn btn-secondary btn-sm" id="btnSaveMillCalc">⭐ Zapisz jako preset</button>
              </div>
            </div>

            <div class="card">
              <div class="card-title">Wyniki technologiczne (do wpisania w NX CAM / Sinumerik)</div>
              <div id="mcResultsBox"></div>
            </div>
          </div>
        `;

        const calcMill = () => {
          const opt = bodyEl.querySelector('#mcIso').selectedOptions[0];
          const kc1 = Number(opt.getAttribute('data-kc')) || 1800;
          const mc = Number(opt.getAttribute('data-mc')) || 0.25;
          const D = Math.max(0.2, Number(bodyEl.querySelector('#mcD').value) || 12);
          const z = Math.max(1, Number(bodyEl.querySelector('#mcZ').value) || 4);
          const Vc = Math.max(1, Number(bodyEl.querySelector('#mcVc').value) || 180);
          const fzBase = Math.max(0.002, Number(bodyEl.querySelector('#mcFz').value) || 0.06);
          const ap = Math.max(0.1, Number(bodyEl.querySelector('#mcAp').value) || 4);
          const ae = Math.min(D, Math.max(0.05, Number(bodyEl.querySelector('#mcAe').value) || 6));
          const kapr = (Number(bodyEl.querySelector('#mcKapr').value) || 90) * (Math.PI / 180);

          const rpm = (1000 * Vc) / (Math.PI * D);
          const vfBase = rpm * z * fzBase;
          const vfPlunge = vfBase * 0.25;

          // Korekcja rozrzedzenia wióra (Radial + Axial Chip Thinning Sandvik)
          const ratio = ae / D;
          let rctFactor = 1.0;
          if (ratio < 0.5) {
            rctFactor = 1 / Math.max(0.25, 2 * Math.sqrt(ratio * (1 - ratio)));
          }
          const kaprFactor = 1 / Math.max(0.25, Math.sin(kapr));
          const fzHsm = fzBase * rctFactor * kaprFactor;
          const vfHsm = rpm * z * fzHsm;

          // Wydajność Q [cm3/min], Moc netto Pc [kW] i Moment Mc [Nm]
          const hm = Math.max(0.01, fzBase * Math.sqrt(ratio) * Math.sin(kapr));
          const kc = kc1 * Math.pow(hm, -mc);
          const Q = (ap * ae * vfBase) / 1000;
          const Pc = (ae * ap * vfBase * kc) / 60e6;
          const Mc = (Pc * 30000) / (Math.PI * rpm);

          bodyEl.querySelector('#mcResultsBox').innerHTML = `
            <div class="grid-2" style="gap:0.75rem; margin-bottom:0.85rem;">
              <div style="background:var(--bg-input); padding:0.75rem; border-radius:var(--radius-sm); border:1px solid var(--border-strong);">
                <div style="font-size:0.75rem; color:var(--text-muted);">Obroty wrzeciona S (n)</div>
                <div style="font-size:1.45rem; font-weight:800; font-family:var(--font-mono); color:var(--accent-primary);">${Math.round(rpm)} <small style="font-size:0.8rem;">obr/min</small></div>
              </div>
              <div style="background:var(--bg-input); padding:0.75rem; border-radius:var(--radius-sm); border:1px solid var(--border-strong);">
                <div style="font-size:0.75rem; color:var(--text-muted);">Posuw roboczy F (Vf bazowy)</div>
                <div style="font-size:1.45rem; font-weight:800; font-family:var(--font-mono); color:var(--accent-secondary);">${Math.round(vfBase)} <small style="font-size:0.8rem;">mm/min</small></div>
              </div>
            </div>

            ${ratio < 0.45 || kaprFactor > 1.05 ? `
              <div class="callout callout-warn" style="margin-top:0;">
                <strong>⚡ Korekcja Rozrzedzenia Wióra (Adaptive / HSM, ae = ${((ae / D) * 100).toFixed(0)}% D):</strong><br/>
                Aby utrzymać rzeczywistą grubość wióra <code>h_ex = ${fzBase.toFixed(3)} mm</code>, zwiększ posuw do:<br/>
                👉 <strong>fz_skoryg = ${fzHsm.toFixed(3)} mm/ostrze</strong> &nbsp;|&nbsp; <strong>Vf_HSM = ${Math.round(vfHsm)} mm/min</strong> (mnożnik ${(rctFactor * kaprFactor).toFixed(2)}×)
              </div>
            ` : ''}

            <table class="data-table">
              <tbody>
                <tr><td>Posuw zagłębiania osiowego (0.25·Vf wg Przewodnika NF)</td><td class="form-mono"><strong>${Math.round(vfPlunge)} mm/min</strong></td></tr>
                <tr><td>Posuw wejścia po helisie / rampie (~55% Vf)</td><td class="form-mono"><strong>${Math.round(vfBase * 0.55)} mm/min</strong></td></tr>
                <tr><td>Wydajność objętościowa skrawania Q</td><td class="form-mono"><strong>${Q.toFixed(1)} cm³/min</strong></td></tr>
                <tr><td>Zapotrzebowanie mocy skrawania netto Pc</td><td class="form-mono"><strong>${Pc.toFixed(2)} kW</strong> (kc ≈ ${Math.round(kc)} N/mm²)</td></tr>
                <tr><td>Moment obrotowy na wrzecionie Mc</td><td class="form-mono"><strong>${Mc.toFixed(1)} Nm</strong></td></tr>
              </tbody>
            </table>
          `;

          bodyEl.querySelector('#btnSaveMillCalc').onclick = () => {
            savePreset(
              `Frez D${D} z=${z} (ISO ${opt.value})`,
              `Vc=${Vc} m/min, fz=${fzBase} mm (HSM: ${fzHsm.toFixed(3)}), S=${Math.round(rpm)} obr/min, F=${Math.round(vfBase)} mm/min (HSM: ${Math.round(vfHsm)}), ap=${ap}, ae=${ae}, Pc=${Pc.toFixed(2)} kW`
            );
          };
        };

        bodyEl.querySelector('#mcLoadTool').addEventListener('change', (e) => {
          const t = tools.find((x) => x.id === e.target.value);
          if (!t) return;
          if (t.diameter) bodyEl.querySelector('#mcD').value = t.diameter;
          if (t.flutes) bodyEl.querySelector('#mcZ').value = t.flutes;
          if (t.vc) bodyEl.querySelector('#mcVc').value = t.vc;
          if (t.fz) bodyEl.querySelector('#mcFz').value = t.fz;
          if (t.iso) bodyEl.querySelector('#mcIso').value = t.iso;
          calcMill();
        });

        bodyEl.querySelectorAll('input, select').forEach((el) => el.addEventListener('input', calcMill));
        calcMill();
        return;
      }

      // ==================== 2. KALKULATOR TOCZENIA & Ra ====================
      if (activeSubTab === 'turn') {
        bodyEl.innerHTML = `
          <div class="grid-2">
            <div class="card">
              <div class="card-title">Parametry toczenia i geometria płytki</div>
              <div class="grid-2" style="gap:0.75rem;">
                <div class="form-group">
                  <label class="form-label">Materiał ISO</label>
                  <select id="tcIso" class="form-select">
                    ${mats.map((m) => `<option value="${m.code}" data-kc="${m.kc1}" data-mc="${m.mc}">ISO ${m.code} — ${m.name.split('(')[0]}</option>`).join('')}
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Średnica toczenia Dm [mm]</label>
                  <input type="number" id="tcD" class="form-input form-mono" value="40" step="1" min="1" />
                </div>
                <div class="form-group">
                  <label class="form-label">Prędkość skrawania Vc [m/min] (G96)</label>
                  <input type="number" id="tcVc" class="form-input form-mono" value="220" step="10" />
                </div>
                <div class="form-group">
                  <label class="form-label">Posuw na obrót fn [mm/obr] (G95)</label>
                  <input type="number" id="tcFn" class="form-input form-mono" value="0.18" step="0.02" />
                </div>
                <div class="form-group">
                  <label class="form-label">Głębokość skrawania na stronę ap [mm]</label>
                  <input type="number" id="tcAp" class="form-input form-mono" value="2.0" step="0.2" />
                </div>
                <div class="form-group">
                  <label class="form-label">Promień naroża płytki r_ε [mm]</label>
                  <select id="tcRe" class="form-select">
                    <option value="0.2">0.2 mm (kod 02)</option>
                    <option value="0.4">0.4 mm (kod 04 — wykańczanie)</option>
                    <option value="0.8" selected>0.8 mm (kod 08 — uniwersalny)</option>
                    <option value="1.2">1.2 mm (kod 12 — zgrubny)</option>
                    <option value="1.6">1.6 mm (kod 16)</option>
                  </select>
                </div>
                <div class="form-group" style="grid-column:span 2;">
                  <label class="form-label">Odwrotny dobór fn pod wymaganą wysokość chropowatości h (Rz) [µm] — Wzór z Przewodnika NT!</label>
                  <input type="number" id="tcTargetRz" class="form-input form-mono" value="6.3" step="0.5" />
                </div>
              </div>
              <button class="btn btn-secondary btn-sm" id="btnSaveTurnCalc" style="margin-top:0.85rem;">⭐ Zapisz obliczenie tokarskie</button>
            </div>

            <div class="card">
              <div class="card-title">Wyniki toczenia i jakość powierzchni</div>
              <div id="tcResultsBox"></div>
            </div>
          </div>
        `;

        const calcTurn = () => {
          const opt = bodyEl.querySelector('#tcIso').selectedOptions[0];
          const kc1 = Number(opt.getAttribute('data-kc')) || 1800;
          const mc = Number(opt.getAttribute('data-mc')) || 0.25;
          const D = Math.max(1, Number(bodyEl.querySelector('#tcD').value) || 40);
          const Vc = Math.max(5, Number(bodyEl.querySelector('#tcVc').value) || 220);
          const fn = Math.max(0.01, Number(bodyEl.querySelector('#tcFn').value) || 0.18);
          const ap = Math.max(0.05, Number(bodyEl.querySelector('#tcAp').value) || 2.0);
          const re = Math.max(0.1, Number(bodyEl.querySelector('#tcRe').value) || 0.8);
          const targetH_mm = Math.max(0.0005, (Number(bodyEl.querySelector('#tcTargetRz').value) || 6.3) / 1000);

          const rpm = (1000 * Vc) / (Math.PI * D);
          const vf = rpm * fn;
          const rzTeor = ((fn * fn) / (8 * re)) * 1000; // [um]
          const raTeor = ((fn * fn) / (32 * re)) * 1000; // [um]

          // Wzór dokładny z Przewodnika NT str. 4: f = sqrt(4 * (re^2 - (re - h)^2))
          const fnMaxForRz = targetH_mm < re ? Math.sqrt(4 * (re * re - Math.pow(re - targetH_mm, 2))) : re * 0.5;

          const kc = kc1 * Math.pow(fn, -mc);
          const Q = Vc * ap * fn;
          const Pc = (Vc * ap * fn * kc) / 60000;

          const warnFn = fn > re * 0.65;

          bodyEl.querySelector('#tcResultsBox').innerHTML = `
            <div class="grid-2" style="gap:0.75rem; margin-bottom:0.85rem;">
              <div style="background:var(--bg-input); padding:0.75rem; border-radius:var(--radius-sm); border:1px solid var(--border-strong);">
                <div style="font-size:0.75rem; color:var(--text-muted);">Obroty wrzeciona na Ø${D} mm</div>
                <div style="font-size:1.4rem; font-weight:800; font-family:var(--font-mono); color:var(--accent-primary);">${Math.round(rpm)} <small style="font-size:0.8rem;">obr/min</small></div>
              </div>
              <div style="background:var(--bg-input); padding:0.75rem; border-radius:var(--radius-sm); border:1px solid var(--border-strong);">
                <div style="font-size:0.75rem; color:var(--text-muted);">Teoretyczne Ra / Rz</div>
                <div style="font-size:1.25rem; font-weight:800; font-family:var(--font-mono); color:var(--accent-secondary);">Ra ${raTeor.toFixed(2)} µm <small style="font-size:0.76rem;">(Rz ${rzTeor.toFixed(1)})</small></div>
              </div>
            </div>

            ${warnFn ? `<div class="callout callout-danger">⚠️ Uwaga: Posuw <code>fn = ${fn} mm/obr</code> przekracza 65% promienia naroża płytki <code>r_ε = ${re} mm</code>! Grozi to wyłamaniem płytki lub efektem „gwintu” na wałku!</div>` : ''}

            <div class="callout callout-success">
              📐 <strong>Wzór z Przewodnika NT (dobór posuwu pod Rz ≤ ${(targetH_mm * 1000).toFixed(1)} µm przy r_ε = ${re} mm):</strong><br/>
              Maksymalny dopuszczalny posuw wykańczający: <strong>f_max = ${fnMaxForRz.toFixed(3)} mm/obr</strong> (dla Ra ≈ ${(targetH_mm * 250).toFixed(2)} µm)
            </div>

            <table class="data-table">
              <tbody>
                <tr><td>Gotowy blok Sinumerik CSS + Limit</td><td class="form-mono"><code>G96 S${Vc} LIMS=3000 G95 F${fn} M4</code></td></tr>
                <tr><td>Posuw minutowy Vf przy Ø${D} mm</td><td class="form-mono"><strong>${Math.round(vf)} mm/min</strong></td></tr>
                <tr><td>Wydajność objętościowa Q</td><td class="form-mono"><strong>${Q.toFixed(1)} cm³/min</strong></td></tr>
                <tr><td>Moc skrawania netto Pc</td><td class="form-mono"><strong>${Pc.toFixed(2)} kW</strong></td></tr>
              </tbody>
            </table>
          `;

          bodyEl.querySelector('#btnSaveTurnCalc').onclick = () => {
            savePreset(`Toczenie Ø${D} r_ε=${re}`, `Vc=${Vc} m/min, fn=${fn} mm/obr, n=${Math.round(rpm)} rpm, Ra≈${raTeor.toFixed(2)} µm, Pc=${Pc.toFixed(2)} kW`);
          };
        };

        bodyEl.querySelectorAll('input, select').forEach((el) => el.addEventListener('input', calcTurn));
        calcTurn();
        return;
      }

      // ==================== 3. WIERCENIE I GWINTOWANIE ====================
      if (activeSubTab === 'drill') {
        bodyEl.innerHTML = `
          <div class="callout" style="margin-top:0; margin-bottom:1rem; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.75rem;">
            <div>
              🔪 <strong>Potrzebujesz rozpiski przejazdów ręcznego nacinania gwintu nożem na tokarce (konwencjonalnej lub CNC G33/G32) albo wymiarów gwintów calowych/rurowych/trapezowych?</strong><br/>
              Otwórz pełną bazę 240+ gwintów oraz tabelę i kalkulator głębokości każdego przejazdu (promień / średnica / sanki skośne 29°)!
            </div>
            <button class="btn btn-sm btn-primary" onclick="CNCApp.openThreadsHub()">🔩 Otwórz Tabelę Przejazdów & Wszystkie Gwinty →</button>
          </div>
          <div class="grid-2">
            <div class="card">
              <div class="card-title">Wiercenie (kompensacja stożka) i Gwintowanie (CYCLE84)</div>
              <div class="grid-2" style="gap:0.75rem;">
                <div class="form-group">
                  <label class="form-label">Średnica wiertła / gwintu D [mm]</label>
                  <input type="number" id="dcD" class="form-input form-mono" value="10" step="0.5" />
                </div>
                <div class="form-group">
                  <label class="form-label">Kąt wierzchołkowy wiertła σ [°]</label>
                  <select id="dcAngle" class="form-select">
                    <option value="118">118° (Klasyczne HSS)</option>
                    <option value="130">130° (HSS-Co8 TiAlN — Przewodnik NF)</option>
                    <option value="135">135° (HSS-E NC)</option>
                    <option value="140" selected>140° (Monolityczne VHM)</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Prędkość wiercenia Vc [m/min]</label>
                  <input type="number" id="dcVc" class="form-input form-mono" value="90" step="5" />
                </div>
                <div class="form-group">
                  <label class="form-label">Posuw na obrót fn [mm/obr]</label>
                  <input type="number" id="dcFn" class="form-input form-mono" value="0.18" step="0.02" />
                </div>
                <div class="form-group">
                  <label class="form-label">Wymagana głęb. walcowa otworu L [mm]</label>
                  <input type="number" id="dcDepth" class="form-input form-mono" value="25" step="1" />
                </div>
                <div class="form-group">
                  <label class="form-label">Skok gwintu P [mm] (opcjonalnie pod M)</label>
                  <input type="number" id="dcPitch" class="form-input form-mono" value="1.5" step="0.25" />
                </div>
              </div>
            </div>
            <div class="card">
              <div class="card-title">Wyniki wiercenia i gwintowania</div>
              <div id="dcResultsBox"></div>
            </div>
          </div>
        `;

        const calcDrill = () => {
          const D = Math.max(0.5, Number(bodyEl.querySelector('#dcD').value) || 10);
          const ang = Number(bodyEl.querySelector('#dcAngle').value) || 140;
          const Vc = Math.max(2, Number(bodyEl.querySelector('#dcVc').value) || 90);
          const fn = Math.max(0.01, Number(bodyEl.querySelector('#dcFn').value) || 0.18);
          const L = Math.max(1, Number(bodyEl.querySelector('#dcDepth').value) || 25);
          const P = Math.max(0.2, Number(bodyEl.querySelector('#dcPitch').value) || 1.5);

          const rpm = (1000 * Vc) / (Math.PI * D);
          const vf = rpm * fn;
          const tipLen = D / (2 * Math.tan(((ang / 2) * Math.PI) / 180));
          const totalZ = L + tipLen;

          const drillForCutTap = D - P;
          const drillForFormTap = D - 0.45 * P;
          const tapRpm = Math.round((1000 * 15) / (Math.PI * D));
          const tapVf = tapRpm * P;

          bodyEl.querySelector('#dcResultsBox').innerHTML = `
            <table class="data-table">
              <tbody>
                <tr><td>Obroty wiertła S i Posuw Vf</td><td class="form-mono"><strong>S = ${Math.round(rpm)} obr/min | F = ${Math.round(vf)} mm/min</strong></td></tr>
                <tr><td>Wysokość stożka wiertła Δl (${ang}°)</td><td class="form-mono"><strong>+${tipLen.toFixed(2)} mm</strong></td></tr>
                <tr><td>Głębokość Z do wierzchołka (dla pełnego walca ${L} mm)</td><td class="form-mono"><strong style="color:var(--accent-primary);">Z = -${totalZ.toFixed(2)} mm</strong> (przelotowo dodaj jeszcze 1 mm!)</td></tr>
                <tr><td>Średnica wiertła pod gwint <strong>nacinany</strong> M${D}×${P}</td><td class="form-mono"><strong>Ø ${drillForCutTap.toFixed(2)} mm</strong> (D - P)</td></tr>
                <tr><td>Średnica wiertła pod gwint <strong>wygniatany</strong> M${D}×${P}</td><td class="form-mono"><strong>Ø ${drillForFormTap.toFixed(2)} mm</strong> (D - 0.45·P)</td></tr>
                <tr><td>Gwintowanie synchroniczne (przy Vc=15 m/min)</td><td class="form-mono"><strong>S = ${tapRpm} obr/min | Vf = ${tapVf.toFixed(0)} mm/min</strong></td></tr>
              </tbody>
            </table>
          `;
        };
        bodyEl.querySelectorAll('input, select').forEach((el) => el.addEventListener('input', calcDrill));
        calcDrill();
        return;
      }

      // ==================== 4. TOLERANCJE ISO (ŚRODEK POLA DO CAM!), STOŻKI I OKRĄG OTWORÓW ====================
      if (activeSubTab === 'fits') {
        const bands = window.CNCData.machining.toleranceBands;
        bodyEl.innerHTML = `
          <div class="grid-2">
            <div class="card">
              <div class="card-title">📏 Kalkulator wymiaru na środek tolerancji ISO (pod NX CAM / G-code)</div>
              <p style="font-size:0.82rem; color:var(--text-muted); margin-top:0;">W rysunku CAD wymiary są nominalne (np. Ø20.000), a na rysunku wykonawczym widnieje Ø20H7 (+0.021 / 0)! Wpisz wymiar i klasę, aby wyliczyć <strong>wymiar środkowy</strong> oraz wymagane przesunięcie korektora zużycia ΔR w Sinumeriku.</p>
              <div class="grid-2" style="gap:0.75rem;">
                <div class="form-group">
                  <label class="form-label">Wymiar nominalny [mm] (3..180)</label>
                  <input type="number" id="fitNom" class="form-input form-mono" value="20" min="3.1" max="180" step="1" />
                </div>
                <div class="form-group">
                  <label class="form-label">Pole tolerancji ISO</label>
                  <select id="fitCode" class="form-select">
                    <option value="H7">H7 (otwór podstawowy dokładny)</option>
                    <option value="H8">H8 (otwór średniodokładny)</option>
                    <option value="g6">g6 (wałek suwliwy / obrotowy)</option>
                    <option value="h6">h6 (wałek podstawowy / chwyt frezu)</option>
                    <option value="js6">js6 (wałek symetryczny ±)</option>
                    <option value="k6">k6 (wałek lekko wciskany pod łożysko)</option>
                    <option value="m6">m6 (wałek mieszany)</option>
                    <option value="p6">p6 (wałek wciskany ciasny)</option>
                    <option value="f7">f7 (wałek ruchomy luźny)</option>
                  </select>
                </div>
              </div>
              <div id="fitResult" style="margin-top:0.85rem;"></div>
            </div>

            <div class="card">
              <div class="card-title">📐 Kalkulator stożka tokarskiego (zbieżność C <-> kąt α/2 / ANG=)</div>
              <div class="grid-3" style="gap:0.65rem;">
                <div class="form-group"><label class="form-label">Średnica duża D [mm]</label><input type="number" id="tapD" class="form-input form-mono" value="40" /></div>
                <div class="form-group"><label class="form-label">Średnica mała d [mm]</label><input type="number" id="tapd" class="form-input form-mono" value="28" /></div>
                <div class="form-group"><label class="form-label">Długość stożka L [mm]</label><input type="number" id="tapL" class="form-input form-mono" value="30" /></div>
              </div>
              <div id="taperResult" style="margin-top:0.85rem;"></div>
            </div>
          </div>

          <div class="card" style="margin-top:1rem;">
            <div class="card-title"><span>⭕ Szyk otworów na okręgu podziałowym (Współrzędne X/Y + Sinumerik <code>HOLES2</code>)</span></div>
            <div class="grid-4" style="gap:0.7rem;">
              <div class="form-group"><label class="form-label">Środek okręgu X0 / Y0 [mm]</label><div class="grid-2" style="gap:0.4rem;"><input type="number" id="bcX0" class="form-input form-mono" value="0" /><input type="number" id="bcY0" class="form-input form-mono" value="0" /></div></div>
              <div class="form-group"><label class="form-label">Średnica podziałowa ØD [mm]</label><input type="number" id="bcDia" class="form-input form-mono" value="80" min="1" /></div>
              <div class="form-group"><label class="form-label">Liczba otworów N</label><input type="number" id="bcN" class="form-input form-mono" value="6" min="2" max="36" step="1" /></div>
              <div class="form-group"><label class="form-label">Kąt pierwszego otworu α0 [°]</label><input type="number" id="bcAng0" class="form-input form-mono" value="30" step="5" /></div>
            </div>
            <div id="boltCircleResult" style="margin-top:0.85rem;"></div>
          </div>
        `;

        const calcFitAndTaper = () => {
          const nom = Number(bodyEl.querySelector('#fitNom').value) || 20;
          const code = bodyEl.querySelector('#fitCode').value;
          const row = bands.find((b) => nom > b.min && nom <= b.max) || bands[3];
          const [devA, devB] = row[code];
          const upperUm = Math.max(devA, devB);
          const lowerUm = Math.min(devA, devB);
          const midUm = (upperUm + lowerUm) / 2;
          const midDim = nom + midUm / 1000;
          const isHole = code === code.toUpperCase();
          // Dla otworu większy wymiar = mniejszy promień w korektorze frezu (-midUm/2)!
          const wearDeltaR = isHole ? -(midUm / 2000) : +(midUm / 2000);

          bodyEl.querySelector('#fitResult').innerHTML = `
            <div style="background:var(--bg-input); padding:0.8rem; border-radius:var(--radius-sm); border:1px solid var(--border-strong);">
              <div style="font-family:var(--font-mono); font-size:1.15rem; font-weight:700; color:var(--accent-primary);">
                Ø${nom} ${code} &nbsp;=&nbsp; [${lowerUm >= 0 ? '+' : ''}${(lowerUm / 1000).toFixed(3)} / ${upperUm >= 0 ? '+' : ''}${(upperUm / 1000).toFixed(3)} mm]
              </div>
              <div style="margin-top:0.45rem; font-size:0.85rem;">
                • Min: <code>${(nom + lowerUm / 1000).toFixed(3)} mm</code> &nbsp;|&nbsp; Max: <code>${(nom + upperUm / 1000).toFixed(3)} mm</code><br/>
                • <strong>Wymiar na środek tolerancji: <code style="color:var(--accent-secondary); font-size:0.98rem;">${midDim.toFixed(4)} mm</code></strong><br/>
                • Korekcja promienia w tabeli zużycia Sinumerik (gdy program z modelu nominalnego): <code>ΔR = ${wearDeltaR >= 0 ? '+' : ''}${wearDeltaR.toFixed(4)} mm</code>
              </div>
            </div>
          `;

          const D = Number(bodyEl.querySelector('#tapD').value) || 40;
          const d = Number(bodyEl.querySelector('#tapd').value) || 28;
          const L = Math.max(0.1, Number(bodyEl.querySelector('#tapL').value) || 30);
          const tanHalf = (D - d) / (2 * L);
          const halfDeg = (Math.atan(tanHalf) * 180) / Math.PI;
          const sinuAng = 180 - halfDeg; // dla toczenia od prawej do lewej (-Z, +X)
          bodyEl.querySelector('#taperResult').innerHTML = `
            <table class="data-table">
              <tbody>
                <tr><td>Zbieżność stożka C = (D - d) / L</td><td class="form-mono"><strong>1 : ${(1 / Math.max(1e-5, (D - d) / L)).toFixed(2)}</strong> (${((D - d) / L).toFixed(4)})</td></tr>
                <tr><td>Kąt pochylenia tworzącej α/2 (na stronę)</td><td class="form-mono"><strong>${halfDeg.toFixed(3)}°</strong></td></tr>
                <tr><td>Pełny kąt stożka α</td><td class="form-mono"><strong>${(halfDeg * 2).toFixed(3)}°</strong></td></tr>
                <tr><td>Kąt Sinumerik <code>ANG=</code> (toczenie w kierunku -Z)</td><td class="form-mono"><code>G1 X${D} ANG=${sinuAng.toFixed(3)}</code></td></tr>
              </tbody>
            </table>
          `;

          const x0 = Number(bodyEl.querySelector('#bcX0').value) || 0;
          const y0 = Number(bodyEl.querySelector('#bcY0').value) || 0;
          const bcD = Math.max(1, Number(bodyEl.querySelector('#bcDia').value) || 80);
          const bcR = bcD / 2;
          const bcN = Math.min(36, Math.max(2, Math.round(Number(bodyEl.querySelector('#bcN').value) || 6)));
          const ang0 = Number(bodyEl.querySelector('#bcAng0').value) || 0;
          const stepAng = 360 / bcN;
          const pts = [];
          for (let k = 0; k < bcN; k++) {
            const aDeg = ang0 + k * stepAng;
            const aRad = (aDeg * Math.PI) / 180;
            pts.push({ idx: k + 1, deg: aDeg, x: x0 + bcR * Math.cos(aRad), y: y0 + bcR * Math.sin(aRad) });
          }
          bodyEl.querySelector('#boltCircleResult').innerHTML = `
            <div style="margin-bottom:0.55rem; font-size:0.83rem;">
              <strong>Gotowe wywołanie Sinumerik:</strong> <code class="form-mono" style="color:var(--accent-primary);">HOLES2(${x0}, ${y0}, ${bcR.toFixed(3)}, ${ang0}, ${stepAng.toFixed(3)}, ${bcN})</code>
              &nbsp;|&nbsp; Podziałka kątowa: <strong>${stepAng.toFixed(2)}°</strong> &nbsp;|&nbsp; Cięciwa między sąsiednimi otworami: <strong>${(bcD * Math.sin(Math.PI / bcN)).toFixed(3)} mm</strong>
            </div>
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>Nr otworu</th><th>Kąt α [°]</th><th>Współrzędna X [mm]</th><th>Współrzędna Y [mm]</th><th>Blok ISO G00</th></tr></thead>
                <tbody>
                  ${pts.map((p) => `<tr><td class="form-mono">#${p.idx}</td><td class="form-mono">${p.deg.toFixed(2)}°</td><td class="form-mono"><strong>${p.x.toFixed(3)}</strong></td><td class="form-mono"><strong>${p.y.toFixed(3)}</strong></td><td class="form-mono"><code>G00 X${p.x.toFixed(3)} Y${p.y.toFixed(3)}</code></td></tr>`).join('')}
                </tbody>
              </table>
            </div>
          `;
        };
        bodyEl.querySelectorAll('input, select').forEach((el) => el.addEventListener('input', calcFitAndTaper));
        calcFitAndTaper();
        return;
      }

      // ==================== 4A. STABILNOŚĆ FREZOWANIA (zc) & UGIĘCIE NARZĘDZIA (L/D) ====================
      if (activeSubTab === 'stability') {
        bodyEl.innerHTML = `
          <div class="grid-2">
            <div class="card">
              <div class="card-title">🛡️ Liczba czynnych ostrzy zc i harmoniczny dobór ap (redukcja drgań — PP / Nowakowski)</div>
              <p style="font-size:0.82rem; color:var(--text-muted); margin-top:0;">Gdy osiowa głębokość skrawania <code>ap</code> jest całkowitą wielokrotnością podziałki poosiowej linii śrubowej <code>po</code>, sumaryczna długość ostrzy w materiale jest <strong>stała w czasie obrotu</strong>, co drastycznie tłumi drgania o częstotliwości ostrzowej <code>fz</code>!</p>
              <div class="grid-2" style="gap:0.7rem;">
                <div class="form-group"><label class="form-label">Średnica frezu D [mm]</label><input type="number" id="stD" class="form-input form-mono" value="10" step="0.5" min="1" /></div>
                <div class="form-group"><label class="form-label">Liczba ostrzy z</label><input type="number" id="stZ" class="form-input form-mono" value="4" step="1" min="1" /></div>
                <div class="form-group">
                  <label class="form-label">Kąt linii śrubowej λs [°]</label>
                  <select id="stHelix" class="form-select">
                    <option value="30">30° (uniwersalny do stali)</option>
                    <option value="35">35° (frezowanie zgrubne / nierdzewka)</option>
                    <option value="38">38° (frezowanie ze zmienną podziałką)</option>
                    <option value="45" selected>45° (wykańczanie HSM, aluminium, stal 50 HRC)</option>
                    <option value="50">50° (wysokie wykańczanie ścianek bocznych)</option>
                  </select>
                </div>
                <div class="form-group"><label class="form-label">Obroty wrzeciona n [obr/min]</label><input type="number" id="stRpm" class="form-input form-mono" value="6500" step="250" /></div>
                <div class="form-group"><label class="form-label">Szerokość promieniowa ae [mm]</label><input type="number" id="stAe" class="form-input form-mono" value="2.0" step="0.2" /></div>
                <div class="form-group"><label class="form-label">Planowana głębokość osiowa ap [mm]</label><input type="number" id="stAp" class="form-input form-mono" value="8.0" step="0.5" /></div>
              </div>
              <div id="stZcResult" style="margin-top:0.85rem;"></div>
            </div>

            <div class="card">
              <div class="card-title">📏 Ugięcie promieniowe frezu / wytaczaka na wysięgu (δ ~ L³ / d⁴)</div>
              <p style="font-size:0.82rem; color:var(--text-muted); margin-top:0;">Ugięcie rośnie w <strong>trzeciej potędze wysięgu L</strong> i maleje w <strong>czwartej potędze średnicy d</strong>. Sprawdź rzeczywisty błąd wymiaru i dobór trzonka (Stal vs VHM vs Silent Tools).</p>
              <div class="grid-2" style="gap:0.7rem;">
                <div class="form-group">
                  <label class="form-label">Typ narzędzia / materiał trzonka</label>
                  <select id="dfType" class="form-select">
                    <option value="vhm_mill" data-e="580" data-core="0.78">Frez monolityczny VHM (E≈580 GPa, rdzeń ~0.78·D)</option>
                    <option value="hss_mill" data-e="215" data-core="0.78">Frez HSS-Co (E≈215 GPa, rdzeń ~0.78·D)</option>
                    <option value="steel_bar" data-e="210" data-core="0.96">Wytaczak stalowy S / A (E=210 GPa, do 4×D)</option>
                    <option value="vhm_bar" data-e="600" data-core="0.96">Wytaczak węglikowy E / C (E=600 GPa, do 6×D)</option>
                    <option value="damped_bar" data-e="320" data-core="0.94">Wytaczak antywibracyjny F / Silent Tools (7–14×D)</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Sztywność oprawki mocującej (wg badań PP)</label>
                  <select id="dfHolder" class="form-select">
                    <option value="1.0" selected>Hydrauliczna / Termoskurczowa / BMT (1.0×)</option>
                    <option value="1.15">Tulejka precyzyjna 8° / Multi Lock (1.15×)</option>
                    <option value="1.38">Klasyczna tulejka ER 16° (1.38×)</option>
                    <option value="1.60">Weldon ze śrubą boczną / luźne VDI (1.60×)</option>
                  </select>
                </div>
                <div class="form-group"><label class="form-label">Średnica chwytu / frezu d [mm]</label><input type="number" id="dfD" class="form-input form-mono" value="12" step="1" min="1" /></div>
                <div class="form-group"><label class="form-label">Wysięg narzędzia poza oprawkę L [mm]</label><input type="number" id="dfL" class="form-input form-mono" value="48" step="2" min="5" /></div>
                <div class="form-group" style="grid-column:span 2;"><label class="form-label">Siła promieniowa odpychająca Fr [N] (wykańczanie ~60–150 N, półzgrubna ~200–450 N, zgrubna ~600–1200 N)</label><input type="number" id="dfForce" class="form-input form-mono" value="220" step="20" min="5" /></div>
              </div>
              <div id="dfResult" style="margin-top:0.85rem;"></div>
            </div>
          </div>
        `;

        const calcStabAndDefl = () => {
          const D = Math.max(0.5, Number(bodyEl.querySelector('#stD').value) || 10);
          const z = Math.max(1, Math.round(Number(bodyEl.querySelector('#stZ').value) || 4));
          const lamDeg = Number(bodyEl.querySelector('#stHelix').value) || 45;
          const lamRad = (lamDeg * Math.PI) / 180;
          const rpm = Math.max(50, Number(bodyEl.querySelector('#stRpm').value) || 6500);
          const ae = Math.min(D, Math.max(0.05, Number(bodyEl.querySelector('#stAe').value) || 2));
          const ap = Math.max(0.2, Number(bodyEl.querySelector('#stAp').value) || 8);

          const phiRad = Math.acos(Math.max(-1, Math.min(1, 1 - (2 * ae) / D)));
          const phiDeg = (phiRad * 180) / Math.PI;
          const axialPitchPo = (Math.PI * D) / (z * Math.tan(lamRad));
          const zPhi = (z * phiRad) / (2 * Math.PI);
          const zLam = ap / axialPitchPo;
          const zcTotal = zPhi + zLam;
          const toothFreqHz = (rpm * z) / 60;

          const sweet1 = axialPitchPo;
          const sweet2 = axialPitchPo * 2;
          const sweet3 = axialPitchPo * 3;

          bodyEl.querySelector('#stZcResult').innerHTML = `
            <div class="grid-2" style="gap:0.65rem; margin-bottom:0.75rem;">
              <div style="background:var(--bg-input); padding:0.7rem; border-radius:var(--radius-sm); border:1px solid var(--border-strong);">
                <div style="font-size:0.74rem; color:var(--text-muted);">Średnia liczba czynnych ostrzy zc</div>
                <div class="form-mono" style="font-size:1.35rem; font-weight:800; color:var(--accent-primary);">${zcTotal.toFixed(2)} <small style="font-size:0.78rem;">(${Math.floor(zcTotal)}–${Math.ceil(zcTotal)} w mat.)</small></div>
              </div>
              <div style="background:var(--bg-input); padding:0.7rem; border-radius:var(--radius-sm); border:1px solid var(--border-strong);">
                <div style="font-size:0.74rem; color:var(--text-muted);">Częstotliwość ostrzowa fz</div>
                <div class="form-mono" style="font-size:1.35rem; font-weight:800; color:var(--accent-secondary);">${toothFreqHz.toFixed(0)} Hz</div>
              </div>
            </div>
            <div class="callout ${zcTotal >= 1.95 ? 'callout-success' : 'callout-warn'}" style="margin-top:0;">
              🎯 <strong>Optymalne „ciche” głębokości osiowe ap (wielokrotności podziałki poosiowej po = ${axialPitchPo.toFixed(2)} mm):</strong><br/>
              • 1×po = <strong>${sweet1.toFixed(2)} mm</strong> &nbsp;|&nbsp; 2×po = <strong>${sweet2.toFixed(2)} mm</strong> &nbsp;|&nbsp; 3×po = <strong>${sweet3.toFixed(2)} mm</strong><br/>
              <small>${zcTotal < 1.0 ? '⚠️ Uwaga: zc < 1.0 — frez pracuje z przerwami styku (uderzeniowe wejście każdego ostrza)! Zwiększ ap lub wybierz frez o większej liczbie ostrzy z / kącie λs=45°.' : '✅ Ciągły styk ostrzy z materiałem (brak uderzeniowego gubienia kontaktu).'}</small>
            </div>
            <table class="data-table">
              <tbody>
                <tr><td>Kąt opasania promieniowego φs (dla ae = ${((ae / D) * 100).toFixed(0)}% D)</td><td class="form-mono"><strong>${phiDeg.toFixed(1)}°</strong></td></tr>
                <tr><td>Podziałka poosiowa linii śrubowej ostrza po</td><td class="form-mono"><strong>${axialPitchPo.toFixed(2)} mm</strong></td></tr>
              </tbody>
            </table>
          `;

          // Ugięcie
          const tOpt = bodyEl.querySelector('#dfType').selectedOptions[0];
          const tKey = tOpt.value;
          const E_MPa = (Number(tOpt.getAttribute('data-e')) || 580) * 1000;
          const coreRatio = Number(tOpt.getAttribute('data-core')) || 0.78;
          const holderMult = Number(bodyEl.querySelector('#dfHolder').value) || 1.0;
          const d = Math.max(1, Number(bodyEl.querySelector('#dfD').value) || 12);
          const L = Math.max(2, Number(bodyEl.querySelector('#dfL').value) || 48);
          const Fr = Math.max(1, Number(bodyEl.querySelector('#dfForce').value) || 220);

          const dEff = d * coreRatio;
          const I = (Math.PI * Math.pow(dEff, 4)) / 64;
          const deflMm = holderMult * ((Fr * Math.pow(L, 3)) / (3 * E_MPa * I));
          const deflUm = deflMm * 1000;
          const ldRatio = L / d;

          const shortL = Math.max(5, L * 0.8);
          const shortUm = deflUm * Math.pow(shortL / L, 3);

          let recMsg = '✅ Bezpieczny sztywny wysięg (L/d ≤ 4) — wystarczy standardowy trzonek stalowy lub monolit VHM.';
          let recClass = 'callout-success';
          if (ldRatio > 4 && ldRatio <= 6.2) {
            recMsg = tKey === 'steel_bar'
              ? '⚠️ Wysięg 4–6×d przekracza granicę stabilności trzonka STALOWEGO! Zmień wytaczak na pełnowęglikowy (kod E / C) — ugięcie spadnie prawie 3-krotnie!'
              : '⚡ Strefa 4–6×d: właściwy zakres dla trzonka pełnowęglikowego VHM i oprawki hydraulicznej.';
            recClass = tKey === 'steel_bar' ? 'callout-danger' : 'callout-warn';
          } else if (ldRatio > 6.2) {
            recMsg = tKey === 'damped_bar'
              ? '🛡️ Strefa głębokiego wysięgu (>6×d): wybrano wytaczak z tłumikiem drgań (Silent Tools) — zastosuj płytkę dodatnią (κr=95°, r_ε ≤ 0.4 mm).'
              : '🚨 KRYTYCZNY WYSIĘG L/d > 6! Zwykły trzonek wpadnie w silne drgania samowzbudne (chatter) — zastosuj wytaczak/oprawkę z tłumikiem drgań (kod F / Silent Tools, do 10–14×d)!';
            recClass = tKey === 'damped_bar' ? 'callout-warn' : 'callout-danger';
          }

          bodyEl.querySelector('#dfResult').innerHTML = `
            <div class="grid-2" style="gap:0.65rem; margin-bottom:0.75rem;">
              <div style="background:var(--bg-input); padding:0.7rem; border-radius:var(--radius-sm); border:1px solid var(--border-strong);">
                <div style="font-size:0.74rem; color:var(--text-muted);">Ugięcie ostrza δ (na promień)</div>
                <div class="form-mono" style="font-size:1.35rem; font-weight:800; color:${deflUm > 35 ? 'var(--color-danger)' : 'var(--accent-primary)'};">${deflUm.toFixed(1)} µm <small style="font-size:0.76rem;">(${deflMm.toFixed(3)} mm)</small></div>
              </div>
              <div style="background:var(--bg-input); padding:0.7rem; border-radius:var(--radius-sm); border:1px solid var(--border-strong);">
                <div style="font-size:0.74rem; color:var(--text-muted);">Smukłość wysięgu L / d</div>
                <div class="form-mono" style="font-size:1.35rem; font-weight:800; color:var(--accent-secondary);">${ldRatio.toFixed(1)} × d</div>
              </div>
            </div>
            <div class="callout ${recClass}" style="margin-top:0;">${recMsg}</div>
            <table class="data-table">
              <tbody>
                <tr><td>Błąd średnicy otworu przy wytaczaniu (2·δ)</td><td class="form-mono"><strong>-${(deflMm * 2).toFixed(3)} mm (${(deflUm * 2).toFixed(1)} µm)</strong></td></tr>
                <tr><td>Sztywność statyczna układu na wierzchołku j = Fr / δ</td><td class="form-mono"><strong>${(Fr / Math.max(0.1, deflUm)).toFixed(2)} N/µm</strong></td></tr>
                <tr><td>Efekt skrócenia wysięgu o 20% (do L = ${shortL.toFixed(0)} mm)</td><td class="form-mono"><strong style="color:var(--color-success);">δ spada do ${shortUm.toFixed(1)} µm (-49%!)</strong></td></tr>
              </tbody>
            </table>
          `;
        };

        bodyEl.querySelectorAll('input, select').forEach((el) => el.addEventListener('input', calcStabAndDefl));
        calcStabAndDefl();
        return;
      }

      // ==================== 4B. WYWAŻENIE OPRAWEK HSM WG ISO 1940-1 (G2.5 / G6.3) ====================
      if (activeSubTab === 'hsm_balance') {
        bodyEl.innerHTML = `
          <div class="grid-2">
            <div class="card">
              <div class="card-title">⚖️ Kalkulator Wyważenia Zespołu Narzędziowego HSM (ISO 1940-1 / Agapiou Ch. 5)</div>
              <p style="font-size:0.83rem; color:var(--text-muted); margin-top:0;">Siła odśrodkowa od niewyważenia oprawki rośnie z <strong>kwadratem obrotów wrzeciona (n²)</strong>! Oblicz dopuszczalne niewyważenie resztkowe <code>U_per [g·mm]</code> dla wybranej klasy <code>G</code>.</p>
              <div class="grid-2" style="gap:0.75rem;">
                <div class="form-group">
                  <label class="form-label">Klasa jakości wyważenia G [mm/s]</label>
                  <select id="hbGrade" class="form-select">
                    <option value="1.0">G 1.0 — Ultra-HSM >25 000 obr/min & szlifierki precyzyjne</option>
                    <option value="2.5" selected>G 2.5 — Standard HSM centrów 3X/5X (≥ 15 000 obr/min)</option>
                    <option value="6.3">G 6.3 — Obróbka standardowa CNC (8 000 – 15 000 obr/min)</option>
                    <option value="16">G 16 — Obróbka zgrubna niskie obroty (&lt; 8 000 obr/min)</option>
                  </select>
                </div>
                <div class="form-group"><label class="form-label">Maks. obroty robocze n [obr/min]</label><input type="number" id="hbRpm" class="form-input form-mono" value="18000" step="1000" min="500" /></div>
                <div class="form-group"><label class="form-label">Całkowita masa zespołu m [kg] (oprawka+grzybek+frez)</label><input type="number" id="hbMass" class="form-input form-mono" value="1.20" step="0.1" min="0.05" /></div>
                <div class="form-group"><label class="form-label">Promień pierścienia/otworu korekcyjnego r [mm]</label><input type="number" id="hbRad" class="form-input form-mono" value="25" step="1" min="5" /></div>
                <div class="form-group" style="grid-column:span 2;"><label class="form-label">Porównawcze niewyważenie niewyważonej oprawki (np. Weldon ze śrubą boczną ≈ 50–90 g·mm)</label><input type="number" id="hbUnbal" class="form-input form-mono" value="70" step="5" min="1" /></div>
              </div>
              <button class="btn btn-secondary btn-sm" id="btnSaveBalanceCalc" style="margin-top:0.85rem;">⭐ Zapisz obliczenie wyważenia</button>
            </div>

            <div class="card">
              <div class="card-title">Dopuszczalne niewyważenie U_per i obciążenie łożysk wrzeciona</div>
              <div id="hbResult"></div>
            </div>
          </div>
        `;

        const calcBalance = () => {
          const G = Number(bodyEl.querySelector('#hbGrade').value) || 2.5;
          const n = Math.max(100, Number(bodyEl.querySelector('#hbRpm').value) || 18000);
          const m = Math.max(0.02, Number(bodyEl.querySelector('#hbMass').value) || 1.2);
          const r = Math.max(2, Number(bodyEl.querySelector('#hbRad').value) || 25);
          const uBad = Math.max(0.5, Number(bodyEl.querySelector('#hbUnbal').value) || 70);

          const omega = (2 * Math.PI * n) / 60; // [rad/s]
          const ePerUm = (1000 * G) / omega; // [um]
          const uPerGmm = m * ePerUm; // [g*mm]
          const eqMassGrams = uPerGmm / r; // [g] na promieniu r
          const fCentrifugalAllowed = uPerGmm * 1e-6 * omega * omega; // [N]
          const fCentrifugalBad = uBad * 1e-6 * omega * omega; // [N]
          const freqHz = n / 60;

          bodyEl.querySelector('#hbResult').innerHTML = `
            <div class="grid-2" style="gap:0.75rem; margin-bottom:0.85rem;">
              <div style="background:var(--bg-input); padding:0.75rem; border-radius:var(--radius-sm); border:1px solid var(--border-strong);">
                <div style="font-size:0.75rem; color:var(--text-muted);">Dopuszczalne niewyważenie U_per (G${G})</div>
                <div class="form-mono" style="font-size:1.42rem; font-weight:800; color:var(--accent-primary);">${uPerGmm.toFixed(2)} <small style="font-size:0.8rem;">g·mm</small></div>
              </div>
              <div style="background:var(--bg-input); padding:0.75rem; border-radius:var(--radius-sm); border:1px solid var(--border-strong);">
                <div style="font-size:0.75rem; color:var(--text-muted);">Dopuszczalny mimośród środka masy e_per</div>
                <div class="form-mono" style="font-size:1.42rem; font-weight:800; color:var(--accent-secondary);">${ePerUm.toFixed(2)} <small style="font-size:0.8rem;">µm</small></div>
              </div>
            </div>

            <div class="callout callout-danger" style="margin-top:0;">
              💥 <strong>Porównanie z niewyważoną oprawką (${uBad} g·mm przy ${n} obr/min):</strong><br/>
              Niewyważona oprawka (np. Weldon lub zwykła nakrętka ER z rowkiem) uderza w ceramiczne łożyska wrzeciona siłą odśrodkową <strong>${fCentrifugalBad.toFixed(1)} N (${(fCentrifugalBad / 9.81).toFixed(1)} kg!)</strong> aż <strong>${freqHz.toFixed(0)} razy na sekundę</strong> — wobec zaledwie <strong>${fCentrifugalAllowed.toFixed(2)} N</strong> przy wyważeniu do G${G}!
            </div>

            <table class="data-table">
              <tbody>
                <tr><td>Prędkość kątowa wrzeciona ω</td><td class="form-mono"><strong>${omega.toFixed(1)} rad/s</strong> (${freqHz.toFixed(1)} obr/s)</td></tr>
                <tr><td>Równoważna masa na promieniu r = ${r} mm</td><td class="form-mono"><strong>${(eqMassGrams * 1000).toFixed(1)} mg</strong> (${eqMassGrams.toFixed(3)} g)</td></tr>
                <tr><td>Siła odśrodkowa w klasie G${G}</td><td class="form-mono"><strong style="color:var(--color-success);">${fCentrifugalAllowed.toFixed(2)} N</strong></td></tr>
                <tr><td>Zalecenie wg ISO 16084 / HSK</td><td style="font-size:0.81rem; color:var(--text-muted);">Wyważaj zawsze <strong>kompletny zmontowany zespół</strong> (oprawka + grzybek/tulejka + frez), a powyżej 20 000 obr/min stosuj symetryczne oprawki <code>HSK-E</code> termiczne/poligonalne/hydrauliczne.</td></tr>
              </tbody>
            </table>
          `;

          bodyEl.querySelector('#btnSaveBalanceCalc').onclick = () => {
            savePreset(`Wyważenie HSM G${G} (${n} rpm, ${m} kg)`, `U_per = ${uPerGmm.toFixed(2)} g·mm, e_per = ${ePerUm.toFixed(2)} µm, F_dop = ${fCentrifugalAllowed.toFixed(2)} N`);
          };
        };

        bodyEl.querySelectorAll('input, select').forEach((el) => el.addEventListener('input', calcBalance));
        calcBalance();
        return;
      }

      // ==================== 4C. TRWAŁOŚĆ OSTRZA (TAYLOR) & EKONOMIKA / ROI OPRAWKI ====================
      if (activeSubTab === 'taylor_econ') {
        bodyEl.innerHTML = `
          <div class="grid-2">
            <div class="card">
              <div class="card-title">⏳ Wzór Taylora, Ekonomiczna Prędkość Vc_EK vs Maks. Wydajność Vc_w (Storch & Meldner)</div>
              <div class="grid-2" style="gap:0.7rem;">
                <div class="form-group">
                  <label class="form-label">Materiał ostrza (wykładnik Taylora s = 1/m)</label>
                  <select id="tyMat" class="form-select">
                    <option value="4.5" selected>Węglik PVD / Frez VHM (s = 4.5, m = 0.22)</option>
                    <option value="4.0">Płytka tokarska węglik CVD (s = 4.0, m = 0.25)</option>
                    <option value="8.0">Stal szybkotnąca HSS-Co (s = 8.0, m = 0.125)</option>
                    <option value="3.0">Ceramika skrawająca / CBN (s = 3.0, m = 0.33)</option>
                  </select>
                </div>
                <div class="form-group"><label class="form-label">Trwałość katalogowa T0 [min]</label><input type="number" id="tyT0" class="form-input form-mono" value="15" step="5" min="1" /></div>
                <div class="form-group"><label class="form-label">Bazowa prędkość katalogowa Vc0 [m/min]</label><input type="number" id="tyVc0" class="form-input form-mono" value="200" step="10" min="5" /></div>
                <div class="form-group"><label class="form-label">Nowa testowana prędkość Vc [m/min]</label><input type="number" id="tyVcNew" class="form-input form-mono" value="230" step="10" min="5" /></div>
                <div class="form-group"><label class="form-label">Zmiana posuwu f względem bazy [%]</label><input type="number" id="tyFeedPct" class="form-input form-mono" value="100" step="10" min="30" max="250" /></div>
                <div class="form-group"><label class="form-label">Czas zmiany / obrócenia ostrza tz [min]</label><input type="number" id="tyTz" class="form-input form-mono" value="1.5" step="0.5" min="0.2" /></div>
                <div class="form-group"><label class="form-label">Koszt 1 krawędzi skrawającej Kn [PLN]</label><input type="number" id="tyKn" class="form-input form-mono" value="18" step="2" min="1" /></div>
                <div class="form-group"><label class="form-label">Koszt godziny obrabiarki z narzutem [PLN/h]</label><input type="number" id="tyMachHour" class="form-input form-mono" value="240" step="20" min="30" /></div>
              </div>
              <div id="tyResult" style="margin-top:0.85rem;"></div>
            </div>

            <div class="card">
              <div class="card-title">💰 Kalkulator Zwrotu Zakupu Droższej Oprawki (ROI — metodyka Schunk / PP)</div>
              <p style="font-size:0.82rem; color:var(--text-muted); margin-top:0;">W badaniach Politechniki Poznańskiej przejście z tulejki ER (<code>T = 133 min</code>) lub Weldona (<code>80 min</code>) na oprawkę hydrauliczną (<code>T = 314 min</code>) wydłużyło życie frezu VHM ponad 2–3×. Oblicz, po ilu godzinach pracy zwróci się zakup oprawki!</p>
              <div class="grid-2" style="gap:0.7rem;">
                <div class="form-group"><label class="form-label">Cena 1 frezu VHM [PLN]</label><input type="number" id="roiToolCost" class="form-input form-mono" value="165" step="10" min="10" /></div>
                <div class="form-group"><label class="form-label">Cena / dopłata do oprawki precyzyjnej [PLN]</label><input type="number" id="roiHolderCost" class="form-input form-mono" value="890" step="50" min="50" /></div>
                <div class="form-group"><label class="form-label">Trwałość w obecnej oprawce (ER/Weldon) [min]</label><input type="number" id="roiLifeA" class="form-input form-mono" value="133" step="10" min="10" /></div>
                <div class="form-group"><label class="form-label">Trwałość w nowej oprawce (np. Hydrauliczna) [min]</label><input type="number" id="roiLifeB" class="form-input form-mono" value="240" step="10" min="15" /></div>
                <div class="form-group"><label class="form-label">Czas wymiany i pomiaru frezu [min]</label><input type="number" id="roiChangeMin" class="form-input form-mono" value="3.0" step="0.5" min="0.5" /></div>
                <div class="form-group"><label class="form-label">Stawka godzinowa maszyny CNC [PLN/h]</label><input type="number" id="roiRateH" class="form-input form-mono" value="240" step="20" min="30" /></div>
              </div>
              <div id="roiResult" style="margin-top:0.85rem;"></div>
            </div>
          </div>
        `;

        const calcTaylorAndRoi = () => {
          const s = Number(bodyEl.querySelector('#tyMat').value) || 4.5;
          const T0 = Math.max(1, Number(bodyEl.querySelector('#tyT0').value) || 15);
          const Vc0 = Math.max(5, Number(bodyEl.querySelector('#tyVc0').value) || 200);
          const VcNew = Math.max(5, Number(bodyEl.querySelector('#tyVcNew').value) || 230);
          const fPct = Math.max(20, Number(bodyEl.querySelector('#tyFeedPct').value) || 100);
          const tz = Math.max(0.1, Number(bodyEl.querySelector('#tyTz').value) || 1.5);
          const Kn = Math.max(0.5, Number(bodyEl.querySelector('#tyKn').value) || 18);
          const Km = Math.max(0.5, (Number(bodyEl.querySelector('#tyMachHour').value) || 240) / 60);

          // Reguła wykładników Storch/Olszak: s(Vc) : 0.5s(f)
          const tNew = T0 * Math.pow(Vc0 / VcNew, s) * Math.pow(100 / fPct, 0.5 * s);
          const Cv = Vc0 * Math.pow(T0, 1 / s) * Math.pow(100 / fPct, 0.5);

          const tEk = (s - 1) * (tz + Kn / Km);
          const vcEk = Cv / Math.pow(tEk, 1 / s);
          const tMaxProd = Math.max(0.5, (s - 1) * tz);
          const vcMaxProd = Cv / Math.pow(tMaxProd, 1 / s);

          bodyEl.querySelector('#tyResult').innerHTML = `
            <div class="grid-2" style="gap:0.65rem; margin-bottom:0.75rem;">
              <div style="background:var(--bg-input); padding:0.7rem; border-radius:var(--radius-sm); border:1px solid var(--border-strong);">
                <div style="font-size:0.73rem; color:var(--text-muted);">Prognozowana trwałość przy Vc=${VcNew}</div>
                <div class="form-mono" style="font-size:1.32rem; font-weight:800; color:var(--accent-primary);">${tNew.toFixed(1)} min</div>
              </div>
              <div style="background:var(--bg-input); padding:0.7rem; border-radius:var(--radius-sm); border:1px solid var(--border-strong);">
                <div style="font-size:0.73rem; color:var(--text-muted);">Przedział Hi-E [Vc_EK .. Vc_max]</div>
                <div class="form-mono" style="font-size:1.18rem; font-weight:800; color:var(--accent-secondary);">${Math.round(vcEk)} – ${Math.round(vcMaxProd)} <small style="font-size:0.75rem;">m/min</small></div>
              </div>
            </div>
            <table class="data-table">
              <tbody>
                <tr><td><strong>Minimum kosztu sztuki (T_EK | Vc_EK)</strong></td><td class="form-mono"><strong>T_EK = ${tEk.toFixed(1)} min &nbsp;|&nbsp; Vc_EK = ${Math.round(vcEk)} m/min</strong></td></tr>
                <tr><td><strong>Maksimum wydajności (T_w | Vc_w)</strong></td><td class="form-mono"><strong>T_w = ${tMaxProd.toFixed(1)} min &nbsp;|&nbsp; Vc_w = ${Math.round(vcMaxProd)} m/min</strong></td></tr>
                <tr><td>Reguła wrażliwości Taylora (4 : 2 : 1)</td><td style="font-size:0.79rem; color:var(--text-muted);">Aby zwiększyć wydajność Q bez palenia ostrza, <strong>najpierw zwiększaj ap, potem posuw f, a na samym końcu Vc!</strong></td></tr>
              </tbody>
            </table>
          `;

          // ROI oprawki
          const toolCost = Math.max(5, Number(bodyEl.querySelector('#roiToolCost').value) || 165);
          const holderCost = Math.max(10, Number(bodyEl.querySelector('#roiHolderCost').value) || 890);
          const lifeA = Math.max(5, Number(bodyEl.querySelector('#roiLifeA').value) || 133);
          const lifeB = Math.max(lifeA + 1, Number(bodyEl.querySelector('#roiLifeB').value) || 240);
          const chgMin = Math.max(0.2, Number(bodyEl.querySelector('#roiChangeMin').value) || 3);
          const rateMin = Math.max(0.5, (Number(bodyEl.querySelector('#roiRateH').value) || 240) / 60);

          // Koszt na 1 minutę skrawania = koszt maszyny + (koszt frezu + koszt przestoju wymiany) / trwałość
          const costPerMinA = rateMin + (toolCost + chgMin * rateMin) / lifeA;
          const costPerMinB = rateMin + (toolCost + chgMin * rateMin) / lifeB;
          const savingPerMin = Math.max(0.01, costPerMinA - costPerMinB);
          const savingPerHour = savingPerMin * 60;
          const paybackHours = holderCost / savingPerHour;
          const toolsSavedPer100h = (6000 / lifeA) - (6000 / lifeB);

          bodyEl.querySelector('#roiResult').innerHTML = `
            <div class="callout callout-success" style="margin-top:0;">
              🏆 <strong>Czas pełnego zwrotu zakupu oprawki: już po <code>${paybackHours.toFixed(1)} godzinach</code> efektywnego skrawania!</strong><br/>
              Oszczędność wynosi <strong>${savingPerHour.toFixed(2)} PLN na każdej godzinie skrawania</strong> (w ciągu 100 h pracy zużyjesz o <strong>${toolsSavedPer100h.toFixed(1)} szt. mniej frezów VHM</strong>!).
            </div>
            <table class="data-table">
              <tbody>
                <tr><td>Całkowity koszt minuty obróbki (Stara oprawka, T=${lifeA} min)</td><td class="form-mono"><strong>${costPerMinA.toFixed(2)} PLN/min</strong></td></tr>
                <tr><td>Całkowity koszt minuty obróbki (Nowa oprawka, T=${lifeB} min)</td><td class="form-mono"><strong style="color:var(--color-success);">${costPerMinB.toFixed(2)} PLN/min</strong></td></tr>
                <tr><td>Wzrost trwałości narzędzia</td><td class="form-mono"><strong>+${(((lifeB - lifeA) / lifeA) * 100).toFixed(0)}%</strong></td></tr>
              </tbody>
            </table>
          `;
        };

        bodyEl.querySelectorAll('input, select').forEach((el) => el.addEventListener('input', calcTaylorAndRoi));
        calcTaylorAndRoi();
        return;
      }

      // ==================== 4D. DOBIEG NARZĘDZIA (ld) I CZAS MASZYNOWY OPERACJI (tm) ====================
      if (activeSubTab === 'cycle_time') {
        bodyEl.innerHTML = `
          <div class="grid-2">
            <div class="card">
              <div class="card-title">⏱️ Kalkulator Dobiegu Narzędzia (ld) i Czasu Maszynowego (tm — Storch & Zaleski)</div>
              <div class="grid-2" style="gap:0.75rem;">
                <div class="form-group" style="grid-column:span 2;">
                  <label class="form-label">Kinematyka zabiegu (wybiera wzór geometryczny dobiegu ld)</label>
                  <select id="ctMode" class="form-select">
                    <option value="face_sym">1. Planowanie czołowe symetryczne głowicą (ld = (D - √(D² - B²))/2 + 2 mm)</option>
                    <option value="mill_periph">2. Frezowanie obwodowe / walcowe boczne (ld = √(ae·(D - ae)) + 2 mm)</option>
                    <option value="turning">3. Toczenie wzdłużne wałka (ld = ap / tan(κr) + 2 mm)</option>
                    <option value="drilling">4. Wiercenie otworu wiertłem ze stożkiem 140° (ld = D / (2·tan 70°) + 1.5 mm)</option>
                  </select>
                </div>
                <div class="form-group"><label class="form-label">Długość obrabianej pow. / otworu l [mm]</label><input type="number" id="ctLen" class="form-input form-mono" value="160" step="5" min="1" /></div>
                <div class="form-group"><label class="form-label">Średnica narzędzia D [mm] (w toczeniu nieistotna)</label><input type="number" id="ctD" class="form-input form-mono" value="63" step="1" min="1" /></div>
                <div class="form-group"><label class="form-label">Szerokość B / ae / Głębokość ap [mm]</label><input type="number" id="ctWidth" class="form-input form-mono" value="45" step="1" min="0.2" /></div>
                <div class="form-group"><label class="form-label">Wybieg narzędzia po wyjściu lw [mm]</label><input type="number" id="ctOver" class="form-input form-mono" value="3" step="1" min="0" /></div>
                <div class="form-group"><label class="form-label">Posuw minutowy Vf [mm/min]</label><input type="number" id="ctVf" class="form-input form-mono" value="850" step="50" min="5" /></div>
                <div class="form-group"><label class="form-label">Liczba przejść roboczych i</label><input type="number" id="ctPasses" class="form-input form-mono" value="2" step="1" min="1" /></div>
                <div class="form-group"><label class="form-label">Czas pomocniczy + wymiana na szt. tp [sek]</label><input type="number" id="ctAuxSec" class="form-input form-mono" value="25" step="5" min="0" /></div>
                <div class="form-group"><label class="form-label">Wielkość serii produkcyjnej N [szt.]</label><input type="number" id="ctBatch" class="form-input form-mono" value="50" step="10" min="1" /></div>
              </div>
            </div>

            <div class="card">
              <div class="card-title">Wyniki normowania czasu operacji CNC</div>
              <div id="ctResult"></div>
            </div>
          </div>
        `;

        const calcCycleTime = () => {
          const mode = bodyEl.querySelector('#ctMode').value;
          const l = Math.max(1, Number(bodyEl.querySelector('#ctLen').value) || 160);
          const D = Math.max(1, Number(bodyEl.querySelector('#ctD').value) || 63);
          const B = Math.max(0.1, Number(bodyEl.querySelector('#ctWidth').value) || 45);
          const lw = Math.max(0, Number(bodyEl.querySelector('#ctOver').value) || 3);
          const vf = Math.max(1, Number(bodyEl.querySelector('#ctVf').value) || 850);
          const passes = Math.max(1, Math.round(Number(bodyEl.querySelector('#ctPasses').value) || 1));
          const auxSec = Math.max(0, Number(bodyEl.querySelector('#ctAuxSec').value) || 25);
          const batch = Math.max(1, Math.round(Number(bodyEl.querySelector('#ctBatch').value) || 50));

          let ld = 2.0;
          let formulaNote = '';
          if (mode === 'face_sym') {
            const bClamped = Math.min(D, B);
            ld = (D - Math.sqrt(Math.max(0, D * D - bClamped * bClamped))) / 2 + 2.0;
            formulaNote = `Planowanie czołowe głowicą Ø${D} na szerokości B=${bClamped} mm (+2 mm bezpiecznego najazdu)`;
          } else if (mode === 'mill_periph') {
            const aeClamped = Math.min(D, B);
            ld = Math.sqrt(Math.max(0, aeClamped * (D - aeClamped))) + 2.0;
            formulaNote = `Frezowanie obwodowe frezem Ø${D} przy ae=${aeClamped} mm (+2 mm najazdu)`;
          } else if (mode === 'turning') {
            // Dla kąta przystawienia 45..95° - przyjmijmy 75° (zapas bezpieczeństwa) lub ~2.5 mm
            ld = B / Math.tan((75 * Math.PI) / 180) + 2.0;
            formulaNote = `Toczenie z ap=${B} mm (+2 mm bezpiecznego dojazdu G00 w osi Z)`;
          } else {
            ld = D / (2 * Math.tan((70 * Math.PI) / 180)) + 1.5;
            formulaNote = `Stożek wiertła 140° dla Ø${D} mm (+1.5 mm naddatku przed materiałem)`;
          }

          const Lc = l + ld + lw;
          const tmMin = (Lc * passes) / vf;
          const tmSec = tmMin * 60;
          const tjSec = tmSec + auxSec;
          const partsPerHour = 3600 / Math.max(1, tjSec);
          const batchTotalMin = (tjSec * batch) / 60;
          const batchH = Math.floor(batchTotalMin / 60);
          const batchM = Math.round(batchTotalMin % 60);

          bodyEl.querySelector('#ctResult').innerHTML = `
            <div class="grid-2" style="gap:0.75rem; margin-bottom:0.85rem;">
              <div style="background:var(--bg-input); padding:0.75rem; border-radius:var(--radius-sm); border:1px solid var(--border-strong);">
                <div style="font-size:0.74rem; color:var(--text-muted);">Geometryczny dobieg narzędzia ld</div>
                <div class="form-mono" style="font-size:1.38rem; font-weight:800; color:var(--accent-primary);">${ld.toFixed(2)} mm</div>
              </div>
              <div style="background:var(--bg-input); padding:0.75rem; border-radius:var(--radius-sm); border:1px solid var(--border-strong);">
                <div style="font-size:0.74rem; color:var(--text-muted);">Czas jednostkowy 1 sztuki tj</div>
                <div class="form-mono" style="font-size:1.38rem; font-weight:800; color:var(--accent-secondary);">${(tjSec / 60).toFixed(2)} min <small style="font-size:0.76rem;">(${Math.round(tjSec)} s)</small></div>
              </div>
            </div>
            <div class="callout" style="margin-top:0; font-size:0.82rem;">📐 ${formulaNote}</div>
            <table class="data-table">
              <tbody>
                <tr><td>Całkowita droga 1 przejścia Lc = l + ld + lw</td><td class="form-mono"><strong>${Lc.toFixed(1)} mm</strong> (${passes} przej. = ${(Lc * passes).toFixed(1)} mm)</td></tr>
                <tr><td>Czysty czas maszynowy skrawania tm</td><td class="form-mono"><strong>${tmMin.toFixed(2)} min (${tmSec.toFixed(1)} s)</strong></td></tr>
                <tr><td>Wydajność gniazda produkcyjnego</td><td class="form-mono"><strong style="color:var(--color-success);">${partsPerHour.toFixed(1)} szt. / godz.</strong></td></tr>
                <tr><td>Całkowity czas wykonania serii (${batch} szt.)</td><td class="form-mono"><strong>${batchH} godz. ${batchM} min</strong> (${batchTotalMin.toFixed(1)} min)</td></tr>
              </tbody>
            </table>
          `;
        };

        bodyEl.querySelectorAll('input, select').forEach((el) => el.addEventListener('input', calcCycleTime));
        calcCycleTime();
        return;
      }

      // ==================== 5. WŁASNY MAGAZYN NARZĘDZI ====================
      if (activeSubTab === 'tools') {
        bodyEl.innerHTML = `
          <div class="card" style="margin-bottom:1rem;">
            <div class="card-title">
              <span>🧰 Twój Magazyn Narzędzi (Zsynchronizowany między urządzeniami i Symulatorem 3D!)</span>
              <button class="btn btn-primary btn-sm" id="btnAddNewUserTool">＋ Dodaj nowe narzędzie</button>
            </div>
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Kieszeń</th>
                    <th>Nazwa (T="...")</th>
                    <th>Wymiary (D / R / L)</th>
                    <th>Ostrza z</th>
                    <th>Grupa ISO</th>
                    <th>Vc / fz</th>
                    <th>Notatka</th>
                    <th>Akcje</th>
                  </tr>
                </thead>
                <tbody>
                  ${tools.map((t) => `
                    <tr>
                      <td class="form-mono">POCKET_0${t.pocket}</td>
                      <td><strong class="form-mono">${t.name}</strong></td>
                      <td class="form-mono">Ø${t.diameter} / R${t.cornerRadius} / L=${t.length || 60}</td>
                      <td class="form-mono">${t.flutes}</td>
                      <td><span class="badge">${t.iso}</span></td>
                      <td class="form-mono">${t.vc} m/min | ${t.fz} mm</td>
                      <td style="color:var(--text-muted); font-size:0.8rem;">${t.notes || ''}</td>
                      <td><button class="btn btn-sm btn-danger" data-del-tool="${t.id}">Usuń</button></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        `;

        bodyEl.querySelector('#btnAddNewUserTool').addEventListener('click', () => {
          const name = prompt('Nazwa narzędzia (np. FREZ_VHM_D16_R1):', 'FREZ_VHM_D16');
          if (!name) return;
          const dia = Number(prompt('Średnica D [mm] (dla noża tokarskiego wpisz 0):', '16')) || 0;
          const r = Number(prompt('Promień naroża R [mm]:', '0.5')) || 0;
          const z = Number(prompt('Liczba ostrzy z:', '4')) || 1;
          const vc = Number(prompt('Zalecane Vc [m/min]:', '180')) || 150;
          const fz = Number(prompt('Zalecany posuw fz / fn [mm]:', '0.06')) || 0.05;
          window.CNCState.update((s) => {
            s.toolLibrary.push({
              id: 'ut-' + Date.now(),
              pocket: s.toolLibrary.length + 1,
              type: dia === 0 ? 'turn_rough' : 'endmill',
              name: name.trim(),
              diameter: dia,
              cornerRadius: r,
              length: 75,
              flutes: z,
              iso: 'P',
              vc,
              fz,
              notes: 'Dodane przez użytkownika'
            });
          });
          renderSubTab();
        });

        bodyEl.querySelectorAll('[data-del-tool]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const id = btn.getAttribute('data-del-tool');
            window.CNCState.update((s) => {
              s.toolLibrary = s.toolLibrary.filter((x) => x.id !== id);
            });
            renderSubTab();
          });
        });
        return;
      }

      // ==================== 6. ZAPISANE PRESETY OBLICZEŃ ====================
      if (activeSubTab === 'presets') {
        const presets = window.CNCState.get().calcPresets || [];
        bodyEl.innerHTML = `
          <div class="card">
            <div class="card-title">⭐ Zapisane obliczenia i presety parametrów</div>
            ${presets.length === 0
              ? `<p style="color:var(--text-muted);">Brak zapisanych obliczeń. Kliknij „Zapisz jako preset” w kalkulatorze Frezowania lub Toczenia.</p>`
              : presets.map((p) => `
                  <div style="padding:0.75rem; border:1px solid var(--border-color); border-radius:var(--radius-sm); margin-bottom:0.55rem; display:flex; justify-content:space-between; align-items:center; gap:1rem;">
                    <div>
                      <div style="font-weight:700;">${p.title}</div>
                      <div class="form-mono" style="font-size:0.8rem; color:var(--text-muted);">${p.details}</div>
                    </div>
                    <button class="btn btn-sm btn-danger" data-del-preset="${p.id}">Usuń</button>
                  </div>
                `).join('')}
          </div>
        `;
        bodyEl.querySelectorAll('[data-del-preset]').forEach((b) => {
          b.addEventListener('click', () => {
            const id = b.getAttribute('data-del-preset');
            window.CNCState.update((s) => { s.calcPresets = s.calcPresets.filter((x) => x.id !== id); });
            renderSubTab();
          });
        });
      }
    }

    renderSubTab();
  }

  window.CNCCalculators = {
    mount: mountCalculatorsUI
  };
})();
