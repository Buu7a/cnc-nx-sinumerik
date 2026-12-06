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
        };
        bodyEl.querySelectorAll('input, select').forEach((el) => el.addEventListener('input', calcFitAndTaper));
        calcFitAndTaper();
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
