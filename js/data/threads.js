/* ==========================================================================
   KOMPLETNA ENCYKLOPEDIA GWINTÓW (250+ ROZMIARÓW WSZYSTKICH NORM)
   ORAZ TABELE I KALKULATOR PRZEJAZDÓW DO RĘCZNEGO GWINTOWANIA
   (TOKARKA KONWENCJONALNA + RĘCZNE PROGRAMOWANIE CNC G33 / G32)
   Źródła: ISO 261, DIN 13, ISO 2982 (KM), ISO 228 (G), ISO 7 (R), ASME B1.20.1 (NPT),
   ASME B1.1 (UNC/UNF), BS 84 (BSW/BSF), ISO 2901 / DIN 103 (Tr), DIN 513 (S),
   DIN 405 (Rd), DIN 40430 (PG), Katalogi Sandvik Coromant — Toczenie gwintów.
   ========================================================================== */
window.CNCData = window.CNCData || {};

(function () {
  function r2(v) { return Math.round(v * 100) / 100; }
  function r3(v) { return Math.round(v * 1000) / 1000; }

  // Pomocniczy generator wiersza metrycznego 60° (M oraz MF)
  function mkMetric(size, fam, d, P, customCutDrill, note) {
    const d2 = r3(d - 0.649519 * P);
    const d3 = r3(d - 1.226869 * P);
    const D1 = r3(d - 1.082532 * P);
    const h3 = r3(0.613435 * P);
    const H1 = r3(0.541266 * P);
    const drillCut = customCutDrill != null ? customCutDrill : r2(d - P);
    const drillForm = r2(d - 0.45 * P);
    return {
      id: 'th-' + size.replace(/[^a-zA-Z0-9.]/g, '_').toLowerCase(),
      size,
      family: fam,
      typeLabel: fam === 'M' ? 'Metryczny zwykły (ISO 261)' : 'Metryczny drobnozwojny (DIN 13)',
      angle: 60,
      angleStr: '60°',
      d: r3(d),
      pitch: r3(P),
      tpi: null,
      d2,
      d3,
      D1,
      h3,
      H1,
      drillCut,
      drillForm,
      taper: null,
      note: note || ''
    };
  }

  // Generator zunifikowanych calowych 60° (UNC / UNF / UNEF)
  function mkUnified(label, fam, dInch, tpi, customCutDrill, note) {
    const d = dInch * 25.4;
    const P = 25.4 / tpi;
    const d2 = r3(d - 0.649519 * P);
    const d3 = r3(d - 1.226869 * P);
    const D1 = r3(d - 1.082532 * P);
    const h3 = r3(0.613435 * P);
    const H1 = r3(0.541266 * P);
    const drillCut = customCutDrill != null ? customCutDrill : r2(d - P);
    const drillForm = r2(d - 0.45 * P);
    return {
      id: 'th-' + label.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase(),
      size: label,
      family: fam,
      typeLabel: fam === 'UNC' ? 'Calowy zunifikowany UNC (ASME B1.1)' : 'Calowy drobnozwojny UNF/UNEF',
      angle: 60,
      angleStr: '60°',
      d: r3(d),
      pitch: r3(P),
      tpi,
      d2,
      d3,
      D1,
      h3,
      H1,
      drillCut,
      drillForm,
      taper: null,
      note: note || ''
    };
  }

  // Generator Whitwortha 55° (G rurowy walcowy oraz BSW / BSF)
  function mkWhitworth(label, fam, typeLabel, dMm, tpi, customCutDrill, taper, note) {
    const P = 25.4 / tpi;
    const h3 = r3(0.640327 * P);
    const d2 = r3(dMm - 0.640327 * P);
    const d3 = r3(dMm - 1.280655 * P);
    const D1 = d3;
    const drillCut = customCutDrill != null ? customCutDrill : r2(dMm - 1.15 * P);
    return {
      id: 'th-' + label.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase(),
      size: label,
      family: fam,
      typeLabel,
      angle: 55,
      angleStr: '55°',
      d: r3(dMm),
      pitch: r3(P),
      tpi,
      d2,
      d3,
      D1,
      h3,
      H1: h3,
      drillCut,
      drillForm: null,
      taper: taper || null,
      note: note || ''
    };
  }

  // Generator NPT 60° stożkowy 1:16
  function mkNpt(label, dMm, tpi, drillCut, note) {
    const P = 25.4 / tpi;
    const h3 = r3(0.8 * P);
    const d2 = r3(dMm - 0.8 * P);
    const d3 = r3(dMm - 1.6 * P);
    return {
      id: 'th-' + label.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase(),
      size: label,
      family: 'R_NPT',
      typeLabel: 'Stożkowy amerykański NPT (1:16)',
      angle: 60,
      angleStr: '60° (1:16)',
      d: r3(dMm),
      pitch: r3(P),
      tpi,
      d2,
      d3,
      D1: d3,
      h3,
      H1: h3,
      drillCut,
      drillForm: null,
      taper: '1:16 (1°47\'24")',
      note: note || 'Stożek 1:16 na średnicy (kąt 1.79° na stronę)'
    };
  }

  // Generator Trapezowy symetryczny Tr (ISO 2901 / DIN 103, 30°)
  function mkTr(d, P, note) {
    const ac = P <= 1.5 ? 0.15 : (P <= 5 ? 0.25 : 0.5);
    const h3 = r3(0.5 * P + ac);
    const d2 = r3(d - 0.5 * P);
    const d3 = r3(d - 2 * h3);
    const D1 = r3(d - P);
    return {
      id: `th-tr_${d}x${P}`,
      size: `Tr ${d}×${P}`,
      family: 'TR',
      typeLabel: 'Trapezowy symetryczny (ISO 2901)',
      angle: 30,
      angleStr: '30°',
      d,
      pitch: P,
      tpi: null,
      d2,
      d3,
      D1,
      h3,
      H1: h3,
      drillCut: r2(d - P + 0.1),
      drillForm: null,
      taper: null,
      note: note || `Luz wierzch. ac=${ac} mm, otwór nakrętki D1=${D1} mm`
    };
  }

  // Generator ACME 29° (calowy trapezowy śrub pociągowych)
  function mkAcme(sizeInStr, dInch, tpi) {
    const d = dInch * 25.4;
    const P = 25.4 / tpi;
    const ac = tpi <= 10 ? 0.254 : 0.127;
    const h3 = r3(0.5 * P + ac);
    const d2 = r3(d - 0.5 * P);
    const d3 = r3(d - 2 * h3);
    const D1 = r3(d - P);
    return {
      id: 'th-acme_' + sizeInStr.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase(),
      size: `ACME ${sizeInStr}-${tpi}`,
      family: 'TR',
      typeLabel: 'Trapezowy calowy ACME (ASME B1.5)',
      angle: 29,
      angleStr: '29°',
      d: r3(d),
      pitch: r3(P),
      tpi,
      d2,
      d3,
      D1,
      h3,
      H1: h3,
      drillCut: r2(D1),
      drillForm: null,
      taper: null,
      note: 'Śruby pociągowe calowe (kąt zarysu 29°)'
    };
  }

  // Generator Oporowy S (DIN 513, niesymetryczny 30° + 3°)
  function mkButtressS(d, P) {
    const h3 = r3(0.86777 * P);
    const d2 = r3(d - 0.75 * P);
    const d3 = r3(d - 1.7355 * P);
    const D1 = r3(d - 1.5 * P);
    return {
      id: `th-s_${d}x${P}`,
      size: `S ${d}×${P}`,
      family: 'SPEC',
      typeLabel: 'Trapezowy oporowy (DIN 513)',
      angle: 33,
      angleStr: '30° / 3°',
      d,
      pitch: P,
      tpi: null,
      d2,
      d3,
      D1,
      h3,
      H1: r3(0.75 * P),
      drillCut: r2(D1),
      drillForm: null,
      taper: null,
      note: 'Duże siły osiowe jednokierunkowe (prasy, podnośniki)'
    };
  }

  // Generator Okrągły Rd (DIN 405, 30°, zarys promieniowy)
  function mkKnuckleRd(d, tpiStr, tpi, note) {
    const P = 25.4 / tpi;
    const h3 = r3(0.5 * P);
    const d2 = r3(d - 0.5 * P);
    const d3 = r3(d - P);
    const D1 = r3(d - 0.9 * P);
    return {
      id: `th-rd_${d}_${tpi}`,
      size: `Rd ${d}×${tpiStr}"`,
      family: 'SPEC',
      typeLabel: 'Okrągły (DIN 405)',
      angle: 30,
      angleStr: '30° (R)',
      d,
      pitch: r3(P),
      tpi,
      d2,
      d3,
      D1,
      h3,
      H1: h3,
      drillCut: r2(D1),
      drillForm: null,
      taper: null,
      note: note || `Promień zaokrąglenia grzbietu/dna R≈${r2(0.2385 * P)} mm`
    };
  }

  // Generator Pancerzowy PG (DIN 40430, 80°)
  function mkPg(numStr, d, tpi, drillCut) {
    const P = 25.4 / tpi;
    const h3 = r3(0.483 * P);
    const d2 = r3(d - 0.483 * P);
    const d3 = r3(d - 0.966 * P);
    return {
      id: 'th-pg_' + numStr.replace('.', '_'),
      size: `PG ${numStr}`,
      family: 'SPEC',
      typeLabel: 'Instalacyjny pancerzowy PG (DIN 40430)',
      angle: 80,
      angleStr: '80°',
      d,
      pitch: r3(P),
      tpi,
      d2,
      d3,
      D1: d3,
      h3,
      H1: h3,
      drillCut,
      drillForm: null,
      taper: null,
      note: `Dławnice kablowe elektryczne (otwór przelotowy pod dławik: Ø${r2(d + 0.4)} mm)`
    };
  }

  // ========================================================================
  // 1. PEŁNA LISTA WSZYSTKICH GWINTÓW (250+ POZYCJI)
  // ========================================================================
  const THREAD_LIST = [
    // --- A. METRYCZNY ZWYKŁY (M1 - M68) ---
    mkMetric('M1', 'M', 1.0, 0.25, 0.75),
    mkMetric('M1.2', 'M', 1.2, 0.25, 0.95),
    mkMetric('M1.4', 'M', 1.4, 0.30, 1.10),
    mkMetric('M1.6', 'M', 1.6, 0.35, 1.25),
    mkMetric('M1.8', 'M', 1.8, 0.35, 1.45),
    mkMetric('M2', 'M', 2.0, 0.40, 1.60),
    mkMetric('M2.2', 'M', 2.2, 0.45, 1.75),
    mkMetric('M2.5', 'M', 2.5, 0.45, 2.05),
    mkMetric('M3', 'M', 3.0, 0.50, 2.50, 'Najpopularniejszy mały gwint M3'),
    mkMetric('M3.5', 'M', 3.5, 0.60, 2.90),
    mkMetric('M4', 'M', 4.0, 0.70, 3.30),
    mkMetric('M4.5', 'M', 4.5, 0.75, 3.70),
    mkMetric('M5', 'M', 5.0, 0.80, 4.20),
    mkMetric('M6', 'M', 6.0, 1.00, 5.00),
    mkMetric('M7', 'M', 7.0, 1.00, 6.00),
    mkMetric('M8', 'M', 8.0, 1.25, 6.80),
    mkMetric('M9', 'M', 9.0, 1.25, 7.80),
    mkMetric('M10', 'M', 10.0, 1.50, 8.50),
    mkMetric('M11', 'M', 11.0, 1.50, 9.50),
    mkMetric('M12', 'M', 12.0, 1.75, 10.20),
    mkMetric('M14', 'M', 14.0, 2.00, 12.00),
    mkMetric('M16', 'M', 16.0, 2.00, 14.00),
    mkMetric('M18', 'M', 18.0, 2.50, 15.50),
    mkMetric('M20', 'M', 20.0, 2.50, 17.50),
    mkMetric('M22', 'M', 22.0, 2.50, 19.50),
    mkMetric('M24', 'M', 24.0, 3.00, 21.00),
    mkMetric('M27', 'M', 27.0, 3.00, 24.00),
    mkMetric('M30', 'M', 30.0, 3.50, 26.50),
    mkMetric('M33', 'M', 33.0, 3.50, 29.50),
    mkMetric('M36', 'M', 36.0, 4.00, 32.00),
    mkMetric('M39', 'M', 39.0, 4.00, 35.00),
    mkMetric('M42', 'M', 42.0, 4.50, 37.50),
    mkMetric('M45', 'M', 45.0, 4.50, 40.50),
    mkMetric('M48', 'M', 48.0, 5.00, 43.00),
    mkMetric('M52', 'M', 52.0, 5.00, 47.00),
    mkMetric('M56', 'M', 56.0, 5.50, 50.50),
    mkMetric('M60', 'M', 60.0, 5.50, 54.50),
    mkMetric('M64', 'M', 64.0, 6.00, 58.00),
    mkMetric('M68', 'M', 68.0, 6.00, 62.00),

    // --- B. METRYCZNY DROBNOZWOJNY (MF + ŁOŻYSKOWE KM + DŁAWNICOWE EN 60423) ---
    mkMetric('M3×0.35', 'MF', 3.0, 0.35, 2.65),
    mkMetric('M4×0.5', 'MF', 4.0, 0.50, 3.50),
    mkMetric('M5×0.5', 'MF', 5.0, 0.50, 4.50),
    mkMetric('M6×0.5', 'MF', 6.0, 0.50, 5.50),
    mkMetric('M6×0.75', 'MF', 6.0, 0.75, 5.20),
    mkMetric('M7×0.75', 'MF', 7.0, 0.75, 6.20),
    mkMetric('M8×0.5', 'MF', 8.0, 0.50, 7.50),
    mkMetric('M8×0.75', 'MF', 8.0, 0.75, 7.20),
    mkMetric('M8×1', 'MF', 8.0, 1.00, 7.00),
    mkMetric('M9×1', 'MF', 9.0, 1.00, 8.00),
    mkMetric('M10×0.75', 'MF', 10.0, 0.75, 9.20),
    mkMetric('M10×1', 'MF', 10.0, 1.00, 9.00, 'Czujniki indukcyjne, pneumatyka, nakrętka KM0'),
    mkMetric('M10×1.25', 'MF', 10.0, 1.25, 8.80, 'Motoryzacja (śruby japońskie/włoskie), świece M10'),
    mkMetric('M12×1', 'MF', 12.0, 1.00, 11.00, 'Nakrętka łożyskowa KM1, czujniki M12'),
    mkMetric('M12×1.25', 'MF', 12.0, 1.25, 10.80, 'Śruby kół i świece zapłonowe M12'),
    mkMetric('M12×1.5', 'MF', 12.0, 1.50, 10.50, 'Śruby kół samochodowych, dławnica kablowa M12'),
    mkMetric('M14×1', 'MF', 14.0, 1.00, 13.00),
    mkMetric('M14×1.25', 'MF', 14.0, 1.25, 12.80, 'Klasyczny gwint świec zapłonowych!'),
    mkMetric('M14×1.5', 'MF', 14.0, 1.50, 12.50, 'Śruby kół VAG, korki spustowe oleju, hydraulika'),
    mkMetric('M15×1', 'MF', 15.0, 1.00, 14.00, 'Nakrętka łożyskowa KM2'),
    mkMetric('M16×1', 'MF', 16.0, 1.00, 15.00),
    mkMetric('M16×1.5', 'MF', 16.0, 1.50, 14.50, 'Dławnice elektryczne M16, hydraulika siłowa'),
    mkMetric('M17×1', 'MF', 17.0, 1.00, 16.00, 'Nakrętka łożyskowa KM3'),
    mkMetric('M18×1', 'MF', 18.0, 1.00, 17.00),
    mkMetric('M18×1.5', 'MF', 18.0, 1.50, 16.50, 'Sondy lambda wydechu, czujniki, hydraulika'),
    mkMetric('M18×2', 'MF', 18.0, 2.00, 16.00),
    mkMetric('M20×1', 'MF', 20.0, 1.00, 19.00, 'Nakrętka łożyskowa KM4'),
    mkMetric('M20×1.5', 'MF', 20.0, 1.50, 18.50, 'Dławnice elektryczne M20, hydraulika'),
    mkMetric('M20×2', 'MF', 20.0, 2.00, 18.00),
    mkMetric('M22×1', 'MF', 22.0, 1.00, 21.00),
    mkMetric('M22×1.5', 'MF', 22.0, 1.50, 20.50, 'Hydraulika siłowa, myjki ciśnieniowe'),
    mkMetric('M22×2', 'MF', 22.0, 2.00, 20.00),
    mkMetric('M24×1.5', 'MF', 24.0, 1.50, 22.50),
    mkMetric('M24×2', 'MF', 24.0, 2.00, 22.00),
    mkMetric('M25×1.5', 'MF', 25.0, 1.50, 23.50, 'Nakrętka łożyskowa KM5, dławnice kablowe M25'),
    mkMetric('M26×1.5', 'MF', 26.0, 1.50, 24.50, 'Złączki hydrauliczne 18L'),
    mkMetric('M27×1.5', 'MF', 27.0, 1.50, 25.50),
    mkMetric('M27×2', 'MF', 27.0, 2.00, 25.00),
    mkMetric('M28×1.5', 'MF', 28.0, 1.50, 26.50),
    mkMetric('M30×1.5', 'MF', 30.0, 1.50, 28.50, 'Nakrętka łożyskowa KM6, czujniki M30'),
    mkMetric('M30×2', 'MF', 30.0, 2.00, 28.00, 'Złączki hydrauliczne ciężkie'),
    mkMetric('M32×1.5', 'MF', 32.0, 1.50, 30.50, 'Dławnice elektryczne M32'),
    mkMetric('M33×1.5', 'MF', 33.0, 1.50, 31.50),
    mkMetric('M33×2', 'MF', 33.0, 2.00, 31.00),
    mkMetric('M35×1.5', 'MF', 35.0, 1.50, 33.50, 'Nakrętka łożyskowa KM7'),
    mkMetric('M36×1.5', 'MF', 36.0, 1.50, 34.50),
    mkMetric('M36×2', 'MF', 36.0, 2.00, 34.00),
    mkMetric('M36×3', 'MF', 36.0, 3.00, 33.00),
    mkMetric('M39×2', 'MF', 39.0, 2.00, 37.00),
    mkMetric('M40×1.5', 'MF', 40.0, 1.50, 38.50, 'Nakrętka łożyskowa KM8, dławnice M40'),
    mkMetric('M40×2', 'MF', 40.0, 2.00, 38.00),
    mkMetric('M42×1.5', 'MF', 42.0, 1.50, 40.50),
    mkMetric('M42×2', 'MF', 42.0, 2.00, 40.00),
    mkMetric('M42×3', 'MF', 42.0, 3.00, 39.00),
    mkMetric('M45×1.5', 'MF', 45.0, 1.50, 43.50, 'Nakrętka łożyskowa KM9'),
    mkMetric('M45×2', 'MF', 45.0, 2.00, 43.00),
    mkMetric('M48×1.5', 'MF', 48.0, 1.50, 46.50),
    mkMetric('M48×2', 'MF', 48.0, 2.00, 46.00),
    mkMetric('M48×3', 'MF', 48.0, 3.00, 45.00),
    mkMetric('M50×1.5', 'MF', 50.0, 1.50, 48.50, 'Nakrętka łożyskowa KM10, dławnice M50'),
    mkMetric('M52×2', 'MF', 52.0, 2.00, 50.00),
    mkMetric('M55×2', 'MF', 55.0, 2.00, 53.00, 'Nakrętka łożyskowa KM11'),
    mkMetric('M56×2', 'MF', 56.0, 2.00, 54.00),
    mkMetric('M60×1.5', 'MF', 60.0, 1.50, 58.50),
    mkMetric('M60×2', 'MF', 60.0, 2.00, 58.00, 'Nakrętka łożyskowa KM12'),
    mkMetric('M63×1.5', 'MF', 63.0, 1.50, 61.50, 'Dławnice kablowe przemysłowe M63'),
    mkMetric('M64×2', 'MF', 64.0, 2.00, 62.00),
    mkMetric('M65×2', 'MF', 65.0, 2.00, 63.00, 'Nakrętka łożyskowa KM13'),
    mkMetric('M70×2', 'MF', 70.0, 2.00, 68.00, 'Nakrętka łożyskowa KM14'),
    mkMetric('M75×2', 'MF', 75.0, 2.00, 73.00, 'Nakrętka łożyskowa KM15'),
    mkMetric('M80×2', 'MF', 80.0, 2.00, 78.00, 'Nakrętka łożyskowa KM16'),
    mkMetric('M85×2', 'MF', 85.0, 2.00, 83.00, 'Nakrętka łożyskowa KM17'),
    mkMetric('M90×2', 'MF', 90.0, 2.00, 88.00, 'Nakrętka łożyskowa KM18'),
    mkMetric('M100×2', 'MF', 100.0, 2.00, 98.00, 'Nakrętka łożyskowa KM20'),

    // --- C. RUROWY WALCOWY WHITWORTHA G / BSPP (ISO 228-1, 55°) ---
    mkWhitworth('G 1/16"', 'G', 'Rurowy walcowy BSPP (ISO 228)', 7.723, 28, 6.80, null, 'Smarowniczki, miniaturowa pneumatyka'),
    mkWhitworth('G 1/8"', 'G', 'Rurowy walcowy BSPP (ISO 228)', 9.728, 28, 8.80, null, 'Złączki pneumatyczne, manometry'),
    mkWhitworth('G 1/4"', 'G', 'Rurowy walcowy BSPP (ISO 228)', 13.157, 19, 11.80, null, 'Najpopularniejszy gwint pneumatyki i hydrauliki!'),
    mkWhitworth('G 3/8"', 'G', 'Rurowy walcowy BSPP (ISO 228)', 16.662, 19, 15.25, null, 'Zawory rozdzielające, armatura wodna'),
    mkWhitworth('G 1/2"', 'G', 'Rurowy walcowy BSPP (ISO 228)', 20.955, 14, 19.00, null, 'Hydraulika, instalacje wodne i grzewcze'),
    mkWhitworth('G 5/8"', 'G', 'Rurowy walcowy BSPP (ISO 228)', 22.911, 14, 21.00),
    mkWhitworth('G 3/4"', 'G', 'Rurowy walcowy BSPP (ISO 228)', 26.441, 14, 24.50, null, 'Pompy, filtry, przyłącza wodne'),
    mkWhitworth('G 7/8"', 'G', 'Rurowy walcowy BSPP (ISO 228)', 30.201, 14, 28.25),
    mkWhitworth('G 1"', 'G', 'Rurowy walcowy BSPP (ISO 228)', 33.249, 11, 30.75, null, 'Główne kolektory zasilające 1 cal'),
    mkWhitworth('G 1 1/8"', 'G', 'Rurowy walcowy BSPP (ISO 228)', 37.897, 11, 35.50),
    mkWhitworth('G 1 1/4"', 'G', 'Rurowy walcowy BSPP (ISO 228)', 41.910, 11, 39.50, null, 'Rurociągi DN32 (5/4 cala)'),
    mkWhitworth('G 1 3/8"', 'G', 'Rurowy walcowy BSPP (ISO 228)', 44.323, 11, 42.00),
    mkWhitworth('G 1 1/2"', 'G', 'Rurowy walcowy BSPP (ISO 228)', 47.803, 11, 45.25, null, 'Rurociągi DN40 (6/4 cala)'),
    mkWhitworth('G 1 3/4"', 'G', 'Rurowy walcowy BSPP (ISO 228)', 53.746, 11, 51.25),
    mkWhitworth('G 2"', 'G', 'Rurowy walcowy BSPP (ISO 228)', 59.614, 11, 57.00, null, 'Rurociągi DN50, korki beczek stalowych'),
    mkWhitworth('G 2 1/4"', 'G', 'Rurowy walcowy BSPP (ISO 228)', 65.710, 11, 63.25),
    mkWhitworth('G 2 1/2"', 'G', 'Rurowy walcowy BSPP (ISO 228)', 75.184, 11, 72.75),
    mkWhitworth('G 3"', 'G', 'Rurowy walcowy BSPP (ISO 228)', 87.884, 11, 85.50),
    mkWhitworth('G 4"', 'G', 'Rurowy walcowy BSPP (ISO 228)', 113.030, 11, 110.50),

    // --- D. RUROWE STOŻKOWE: R / BSPT (55°, 1:16) ORAZ NPT (60°, 1:16) ---
    mkWhitworth('R 1/16" (BSPT)', 'R_NPT', 'Rurowy stożkowy Whitwortha R/Rc (ISO 7)', 7.723, 28, 6.55, '1:16 (1°47\'24")', 'Uszczelnienie na gwincie (stożek 1:16)'),
    mkWhitworth('R 1/8" (BSPT)', 'R_NPT', 'Rurowy stożkowy Whitwortha R/Rc (ISO 7)', 9.728, 28, 8.55, '1:16 (1°47\'24")', 'Korki stożkowe ciśnieniowe, smarowniczki'),
    mkWhitworth('R 1/4" (BSPT)', 'R_NPT', 'Rurowy stożkowy Whitwortha R/Rc (ISO 7)', 13.157, 19, 11.45, '1:16 (1°47\'24")', 'Złączki stożkowe wkręcane w gwint Rp lub Rc'),
    mkWhitworth('R 3/8" (BSPT)', 'R_NPT', 'Rurowy stożkowy Whitwortha R/Rc (ISO 7)', 16.662, 19, 14.95, '1:16 (1°47\'24")'),
    mkWhitworth('R 1/2" (BSPT)', 'R_NPT', 'Rurowy stożkowy Whitwortha R/Rc (ISO 7)', 20.955, 14, 18.60, '1:16 (1°47\'24")'),
    mkWhitworth('R 3/4" (BSPT)', 'R_NPT', 'Rurowy stożkowy Whitwortha R/Rc (ISO 7)', 26.441, 14, 24.10, '1:16 (1°47\'24")'),
    mkWhitworth('R 1" (BSPT)', 'R_NPT', 'Rurowy stożkowy Whitwortha R/Rc (ISO 7)', 33.249, 11, 30.25, '1:16 (1°47\'24")'),
    mkWhitworth('R 1 1/4" (BSPT)', 'R_NPT', 'Rurowy stożkowy Whitwortha R/Rc (ISO 7)', 41.910, 11, 38.90, '1:16 (1°47\'24")'),
    mkWhitworth('R 1 1/2" (BSPT)', 'R_NPT', 'Rurowy stożkowy Whitwortha R/Rc (ISO 7)', 47.803, 11, 44.80, '1:16 (1°47\'24")'),
    mkWhitworth('R 2" (BSPT)', 'R_NPT', 'Rurowy stożkowy Whitwortha R/Rc (ISO 7)', 59.614, 11, 56.60, '1:16 (1°47\'24")'),

    mkNpt('1/16"-27 NPT', 7.938, 27, 6.25, 'Amerykański stożkowy 60° (uwaga: 27 zwojów/cal, NIE 28 jak G!)'),
    mkNpt('1/8"-27 NPT', 10.287, 27, 8.50, 'UWAGA: 27 TPI (P=0.941 mm) i 60° — nie mylić z R 1/8" (28 TPI, 55°)!'),
    mkNpt('1/4"-18 NPT', 13.716, 18, 11.10, 'UWAGA: 18 TPI (P=1.411 mm) — nie mylić z G 1/4" (19 TPI)!'),
    mkNpt('3/8"-18 NPT', 17.145, 18, 14.50),
    mkNpt('1/2"-14 NPT', 21.336, 14, 17.80, 'Armatura USA, ropa/gaz, wysokie ciśnienia'),
    mkNpt('3/4"-14 NPT', 26.670, 14, 23.00),
    mkNpt('1"-11.5 NPT', 33.401, 11.5, 29.00, '11.5 zwoja na cal (P=2.209 mm)!'),
    mkNpt('1 1/4"-11.5 NPT', 42.164, 11.5, 37.70),
    mkNpt('1 1/2"-11.5 NPT', 48.260, 11.5, 43.70),
    mkNpt('2"-11.5 NPT', 60.325, 11.5, 55.80),
    mkNpt('2 1/2"-8 NPT', 73.025, 8, 66.50),
    mkNpt('3"-8 NPT', 88.900, 8, 82.50),

    // --- E. CALOWY ZUNIFIKOWANY ZWYKŁY UNC (ASME B1.1, 60°) ---
    mkUnified('#1-64 UNC', 'UNC', 0.073, 64, 1.50),
    mkUnified('#2-56 UNC', 'UNC', 0.086, 56, 1.80),
    mkUnified('#3-48 UNC', 'UNC', 0.099, 48, 2.05),
    mkUnified('#4-40 UNC', 'UNC', 0.112, 40, 2.25, 'Obudowy elektroniki, złącza D-Sub (#4-40)'),
    mkUnified('#5-40 UNC', 'UNC', 0.125, 40, 2.60),
    mkUnified('#6-32 UNC', 'UNC', 0.138, 32, 2.75, 'Dyski HDD, obudowy komputerowe PC!'),
    mkUnified('#8-32 UNC', 'UNC', 0.164, 32, 3.45),
    mkUnified('#10-24 UNC', 'UNC', 0.190, 24, 3.80),
    mkUnified('#12-24 UNC', 'UNC', 0.216, 24, 4.50),
    mkUnified('1/4"-20 UNC', 'UNC', 0.250, 20, 5.10, 'Najpopularniejszy calowy gwint śrubowy i aparatów fotograficznych!'),
    mkUnified('5/16"-18 UNC', 'UNC', 0.3125, 18, 6.60),
    mkUnified('3/8"-16 UNC', 'UNC', 0.375, 16, 8.00, 'Głowice statywów foto/wideo, maszyny USA'),
    mkUnified('7/16"-14 UNC', 'UNC', 0.4375, 14, 9.40),
    mkUnified('1/2"-13 UNC', 'UNC', 0.500, 13, 10.80, 'UWAGA: 13 TPI (Whitworth 1/2" ma 12 TPI!)'),
    mkUnified('9/16"-12 UNC', 'UNC', 0.5625, 12, 12.20),
    mkUnified('5/8"-11 UNC', 'UNC', 0.625, 11, 13.50),
    mkUnified('3/4"-10 UNC', 'UNC', 0.750, 10, 16.50),
    mkUnified('7/8"-9 UNC', 'UNC', 0.875, 9, 19.50),
    mkUnified('1"-8 UNC', 'UNC', 1.000, 8, 22.25),
    mkUnified('1 1/8"-7 UNC', 'UNC', 1.125, 7, 25.00),
    mkUnified('1 1/4"-7 UNC', 'UNC', 1.250, 7, 28.20),
    mkUnified('1 3/8"-6 UNC', 'UNC', 1.375, 6, 30.75),
    mkUnified('1 1/2"-6 UNC', 'UNC', 1.500, 6, 34.00),
    mkUnified('1 3/4"-5 UNC', 'UNC', 1.750, 5, 39.50),
    mkUnified('2"-4.5 UNC', 'UNC', 2.000, 4.5, 45.20),

    // --- F. CALOWY ZUNIFIKOWANY DROBNOZWOJNY UNF / UNEF (60°) ---
    mkUnified('#0-80 UNF', 'UNF', 0.060, 80, 1.20),
    mkUnified('#2-64 UNF', 'UNF', 0.086, 64, 1.85),
    mkUnified('#4-48 UNF', 'UNF', 0.112, 48, 2.35),
    mkUnified('#6-40 UNF', 'UNF', 0.138, 40, 2.90),
    mkUnified('#8-36 UNF', 'UNF', 0.164, 36, 3.50),
    mkUnified('#10-32 UNF', 'UNF', 0.190, 32, 4.05, 'Szafy serwerowe Rack 19" (#10-32)'),
    mkUnified('1/4"-28 UNF', 'UNF', 0.250, 28, 5.50, 'Smarowniczki calowe, lotnictwo'),
    mkUnified('1/4"-32 UNEF', 'UNF', 0.250, 32, 5.60, 'Ekstra drobnozwojny (elektronika, potencjometry)'),
    mkUnified('5/16"-24 UNF', 'UNF', 0.3125, 24, 6.90),
    mkUnified('3/8"-24 UNF', 'UNF', 0.375, 24, 8.50, 'Uchwyty wiertarskie (3/8"-24 UNF), przewody hamulcowe'),
    mkUnified('7/16"-20 UNF', 'UNF', 0.4375, 20, 9.90, 'Hydraulika JIC 37° (#4), pasy bezpieczeństwa!'),
    mkUnified('1/2"-20 UNF', 'UNF', 0.500, 20, 11.50, 'Uchwyty wiertarskie (1/2"-20 UNF), złączki JIC (#5)'),
    mkUnified('1/2"-28 UNEF', 'UNF', 0.500, 28, 11.80, 'Akcesoria optyczne i rusznikarskie'),
    mkUnified('9/16"-18 UNF', 'UNF', 0.5625, 18, 12.90, 'Hydraulika JIC (#6) / ORFS'),
    mkUnified('5/8"-18 UNF', 'UNF', 0.625, 18, 14.50),
    mkUnified('5/8"-24 UNEF', 'UNF', 0.625, 24, 14.80),
    mkUnified('3/4"-16 UNF', 'UNF', 0.750, 16, 17.50, 'Filtry oleju, złączki hydrauliczne JIC (#8)'),
    mkUnified('7/8"-14 UNF', 'UNF', 0.875, 14, 20.40, 'Hydraulika JIC (#10)'),
    mkUnified('1"-12 UNF', 'UNF', 1.000, 12, 23.25),
    mkUnified('1"-14 UNS', 'UNF', 1.000, 14, 23.60),
    mkUnified('1 1/16"-12 UN', 'UNF', 1.0625, 12, 24.90, 'Hydraulika JIC (#12)'),
    mkUnified('1 1/8"-12 UNF', 'UNF', 1.125, 12, 26.50),
    mkUnified('1 1/4"-12 UNF', 'UNF', 1.250, 12, 29.50),
    mkUnified('1 5/16"-12 UN', 'UNF', 1.3125, 12, 31.20, 'Hydraulika JIC (#16)'),
    mkUnified('1 1/2"-12 UNF', 'UNF', 1.500, 12, 36.00),

    // --- G. CALOWY BRYTYJSKI WHITWORTHA BSW & BSF (BS 84, 55°) ---
    mkWhitworth('1/8"-40 BSW', 'BSW', 'Calowy Whitwortha BSW (BS 84)', 3.175, 40, 2.55),
    mkWhitworth('3/16"-24 BSW', 'BSW', 'Calowy Whitwortha BSW (BS 84)', 4.763, 24, 3.70),
    mkWhitworth('1/4"-20 BSW', 'BSW', 'Calowy Whitwortha BSW (BS 84)', 6.350, 20, 5.10, null, 'Kąt 55° (historyczny odpowiednik 1/4"-20 UNC)'),
    mkWhitworth('5/16"-18 BSW', 'BSW', 'Calowy Whitwortha BSW (BS 84)', 7.938, 18, 6.50),
    mkWhitworth('3/8"-16 BSW', 'BSW', 'Calowy Whitwortha BSW (BS 84)', 9.525, 16, 7.90),
    mkWhitworth('7/16"-14 BSW', 'BSW', 'Calowy Whitwortha BSW (BS 84)', 11.113, 14, 9.25),
    mkWhitworth('1/2"-12 BSW', 'BSW', 'Calowy Whitwortha BSW (BS 84)', 12.700, 12, 10.50, null, 'UWAGA: 12 zwojów/cal i 55°! (UNC 1/2" ma 13 zwojów i 60°!)'),
    mkWhitworth('5/8"-11 BSW', 'BSW', 'Calowy Whitwortha BSW (BS 84)', 15.875, 11, 13.50),
    mkWhitworth('3/4"-10 BSW', 'BSW', 'Calowy Whitwortha BSW (BS 84)', 19.050, 10, 16.50),
    mkWhitworth('7/8"-9 BSW', 'BSW', 'Calowy Whitwortha BSW (BS 84)', 22.225, 9, 19.25),
    mkWhitworth('1"-8 BSW', 'BSW', 'Calowy Whitwortha BSW (BS 84)', 25.400, 8, 22.00),
    mkWhitworth('1 1/4"-7 BSW', 'BSW', 'Calowy Whitwortha BSW (BS 84)', 31.750, 7, 27.80),
    mkWhitworth('1 1/2"-6 BSW', 'BSW', 'Calowy Whitwortha BSW (BS 84)', 38.100, 6, 33.50),
    mkWhitworth('1/4"-26 BSF', 'BSW', 'Calowy drobnozwojny Whitwortha BSF', 6.350, 26, 5.35, null, 'Brytyjska motoryzacja klasyczna'),
    mkWhitworth('5/16"-22 BSF', 'BSW', 'Calowy drobnozwojny Whitwortha BSF', 7.938, 22, 6.75),
    mkWhitworth('3/8"-20 BSF', 'BSW', 'Calowy drobnozwojny Whitwortha BSF', 9.525, 20, 8.20),
    mkWhitworth('1/2"-16 BSF', 'BSW', 'Calowy drobnozwojny Whitwortha BSF', 12.700, 16, 11.00),
    mkWhitworth('5/8"-14 BSF', 'BSW', 'Calowy drobnozwojny Whitwortha BSF', 15.875, 14, 14.00),
    mkWhitworth('3/4"-12 BSF', 'BSW', 'Calowy drobnozwojny Whitwortha BSF', 19.050, 12, 16.80),

    // --- H. TRAPEZOWY SYMETRYCZNY Tr (ISO 2901, 30°) ORAZ CALOWY ACME (29°) ---
    mkTr(8, 1.5, 'Śruby pociągowe drukarek 3D i małych osi Z'),
    mkTr(10, 2),
    mkTr(12, 2),
    mkTr(12, 3),
    mkTr(14, 3),
    mkTr(16, 2),
    mkTr(16, 4, 'Standardowe śruby napędowe imadeł i suportów'),
    mkTr(18, 4),
    mkTr(20, 4, 'Bardzo popularna śruba pociągowa tokarek i podnośników'),
    mkTr(22, 5),
    mkTr(24, 5),
    mkTr(26, 5),
    mkTr(28, 5),
    mkTr(30, 6),
    mkTr(32, 6),
    mkTr(36, 6),
    mkTr(40, 7),
    mkTr(44, 7),
    mkTr(48, 8),
    mkTr(50, 8),
    mkTr(55, 9),
    mkTr(60, 9),
    mkTr(70, 10),
    mkTr(80, 10),

    mkAcme('1/2"', 0.500, 10),
    mkAcme('5/8"', 0.625, 8),
    mkAcme('3/4"', 0.750, 6),
    mkAcme('1"', 1.000, 5),
    mkAcme('1 1/4"', 1.250, 5),
    mkAcme('1 1/2"', 1.500, 4),

    // --- I. SPECJALNE: OPOROWY S (DIN 513), OKRĄGŁY Rd (DIN 405), PANCERZOWY PG (DIN 40430), WENTYLOWE VG ---
    mkButtressS(12, 3),
    mkButtressS(16, 4),
    mkButtressS(20, 4),
    mkButtressS(24, 5),
    mkButtressS(30, 6),
    mkButtressS(36, 6),
    mkButtressS(40, 7),
    mkButtressS(48, 8),
    mkButtressS(60, 9),

    mkKnuckleRd(8, '1/10', 10),
    mkKnuckleRd(10, '1/10', 10),
    mkKnuckleRd(12, '1/10', 10),
    mkKnuckleRd(14, '1/8', 8),
    mkKnuckleRd(16, '1/8', 8),
    mkKnuckleRd(18, '1/8', 8),
    mkKnuckleRd(20, '1/8', 8),
    mkKnuckleRd(24, '1/8', 8),
    mkKnuckleRd(28, '1/8', 8, 'Złącza przemysłowe spożywcze / mleczarskie (DIN 11851)'),
    mkKnuckleRd(32, '1/8', 8),
    mkKnuckleRd(36, '1/8', 8),
    mkKnuckleRd(40, '1/6', 6, 'Pochłaniacze masek przeciwgazowych NATO STANAG 4155 (Rd 40×1/7" ma P=3.629 mm)!'),
    mkKnuckleRd(44, '1/6', 6),
    mkKnuckleRd(50, '1/6', 6),

    mkPg('7', 12.5, 20, 11.40),
    mkPg('9', 15.2, 18, 14.00),
    mkPg('11', 18.6, 18, 17.30),
    mkPg('13.5', 20.4, 18, 19.10),
    mkPg('16', 22.5, 18, 21.20),
    mkPg('21', 28.3, 16, 26.80),
    mkPg('29', 37.0, 16, 35.50),
    mkPg('36', 47.0, 16, 45.50),
    mkPg('42', 54.0, 16, 52.50),
    mkPg('48', 59.3, 16, 57.80),

    // Wentylowy i Rowerowy
    mkMetric('VG 5 (5.2×0.705)', 'SPEC', 5.2, 0.705, 4.50, 'Wentyl rowerowy Presta / Sclaverand (36 TPI)'),
    mkMetric('VG 8 (7.7×0.794)', 'SPEC', 7.747, 0.794, 6.90, 'Zewnętrzny gwint wentyla samochodowego Schrader (0.305"-32 TPI)!'),
    mkMetric('VG 5.2 (Wkładka Schrader)', 'SPEC', 5.258, 0.705, 4.55, 'Wewnętrzny gwint maszynki wentyla samochodowego (0.207"-36 TPI)'),
    mkMetric('BSA 1.37"×24 TPI', 'SPEC', 34.80, 1.058, 33.70, 'Mufa suportu rowerowego (lewa miska prawy gwint, prawa miska LEWY gwint!)')
  ];

  // Popraw opis typu dla tych kilku specjalnych na dole
  THREAD_LIST.slice(-4).forEach((t) => {
    t.typeLabel = 'Specjalny wentylowy / rowerowy (DIN 7756 / ISO)';
  });

  // ========================================================================
  // 2. GOTOWA TABELA PRZEJAZDÓW WG SKOKU P (0.5 - 6.0 mm) POD RĘCZNE NACINANIE
  //    (Zarówno Tokarka Konwencjonalna jak i Ręczne Programowanie CNC G33/G32)
  //    Wg zaleceń Sandvik Coromant — Stały przekrój wióra (malejące ap,
  //    ostatni przejazd roboczy >= 0.05 mm + 1..2 przejazdy zerowe "na czysto")
  // ========================================================================
  const PITCH_PASS_TABLE = [
    {
      pitch: 0.50, tpiApprox: '48–50', h3Rad: 0.31, h3Dia: 0.62, passesCount: 4, springPasses: 1,
      radialSteps: [0.12, 0.09, 0.06, 0.04],
      note: 'Drobny zarys (M3, MF×0.5) — pilnuj ostrego naroża płytki r≤0.05 mm'
    },
    {
      pitch: 0.70, tpiApprox: '36', h3Rad: 0.43, h3Dia: 0.86, passesCount: 5, springPasses: 1,
      radialSteps: [0.15, 0.10, 0.08, 0.06, 0.04],
      note: 'Typowy M4×0.7'
    },
    {
      pitch: 0.75, tpiApprox: '32', h3Rad: 0.46, h3Dia: 0.92, passesCount: 5, springPasses: 1,
      radialSteps: [0.16, 0.11, 0.08, 0.06, 0.05],
      note: 'Drobnozwojny MF×0.75 oraz #6-32 / #8-32 / VG8'
    },
    {
      pitch: 0.80, tpiApprox: '32', h3Rad: 0.49, h3Dia: 0.98, passesCount: 5, springPasses: 1,
      radialSteps: [0.17, 0.12, 0.09, 0.06, 0.05],
      note: 'Standardowy M5×0.8'
    },
    {
      pitch: 0.907, tpiApprox: '28 TPI (G 1/8")', h3Rad: 0.58, h3Dia: 1.16, passesCount: 5, springPasses: 1,
      radialSteps: [0.20, 0.14, 0.11, 0.08, 0.05],
      note: 'Rurowy G 1/8" (55°, h3=0.64·P) oraz 1/4"-28 UNF'
    },
    {
      pitch: 1.00, tpiApprox: '24–26', h3Rad: 0.61, h3Dia: 1.22, passesCount: 6, springPasses: 1,
      radialSteps: [0.19, 0.14, 0.10, 0.08, 0.06, 0.04],
      note: 'M6×1.0 oraz bardzo częste nakrętki łożyskowe i czujnikowe MF×1'
    },
    {
      pitch: 1.25, tpiApprox: '20 TPI (1/4" UNC)', h3Rad: 0.77, h3Dia: 1.54, passesCount: 6, springPasses: 1,
      radialSteps: [0.23, 0.17, 0.14, 0.10, 0.08, 0.05],
      note: 'M8×1.25, świece M14×1.25 oraz zbliżony 1/4"-20 UNC (P=1.27 mm)'
    },
    {
      pitch: 1.337, tpiApprox: '19 TPI (G 1/4", G 3/8")', h3Rad: 0.86, h3Dia: 1.72, passesCount: 7, springPasses: 1,
      radialSteps: [0.24, 0.18, 0.14, 0.11, 0.08, 0.06, 0.05],
      note: 'Gwinty rurowe G 1/4" i G 3/8" (55°)'
    },
    {
      pitch: 1.50, tpiApprox: '16–18 TPI', h3Rad: 0.92, h3Dia: 1.84, passesCount: 7, springPasses: 2,
      radialSteps: [0.25, 0.19, 0.15, 0.12, 0.09, 0.07, 0.05],
      note: 'Najczęstszy na tokarce! M10×1.5 oraz cały szereg hydrauliki/dławnic MF×1.5'
    },
    {
      pitch: 1.75, tpiApprox: '14 TPI', h3Rad: 1.07, h3Dia: 2.14, passesCount: 8, springPasses: 2,
      radialSteps: [0.27, 0.21, 0.16, 0.13, 0.11, 0.08, 0.06, 0.05],
      note: 'M12×1.75'
    },
    {
      pitch: 1.814, tpiApprox: '14 TPI (G 1/2", G 3/4")', h3Rad: 1.16, h3Dia: 2.32, passesCount: 8, springPasses: 2,
      radialSteps: [0.29, 0.22, 0.18, 0.15, 0.12, 0.09, 0.06, 0.05],
      note: 'Gwinty rurowe G 1/2" i G 3/4" (55°) oraz 1/2"-14 NPT'
    },
    {
      pitch: 2.00, tpiApprox: '12–13 TPI', h3Rad: 1.23, h3Dia: 2.46, passesCount: 9, springPasses: 2,
      radialSteps: [0.29, 0.22, 0.18, 0.15, 0.12, 0.10, 0.07, 0.05, 0.05],
      note: 'M14×2, M16×2 oraz duże nakrętki łożyskowe MF×2.0'
    },
    {
      pitch: 2.309, tpiApprox: '11 TPI (G 1" – G 4")', h3Rad: 1.48, h3Dia: 2.96, passesCount: 10, springPasses: 2,
      radialSteps: [0.32, 0.25, 0.20, 0.17, 0.14, 0.12, 0.10, 0.08, 0.05, 0.05],
      note: 'Wszystkie duże gwinty rurowe G 1" aż do G 4" (11 zwojów/cal, 55°)'
    },
    {
      pitch: 2.50, tpiApprox: '10 TPI (3/4" UNC)', h3Rad: 1.53, h3Dia: 3.06, passesCount: 10, springPasses: 2,
      radialSteps: [0.33, 0.26, 0.21, 0.18, 0.15, 0.12, 0.10, 0.08, 0.05, 0.05],
      note: 'M18×2.5, M20×2.5, M22×2.5'
    },
    {
      pitch: 3.00, tpiApprox: '8 TPI (1" UNC)', h3Rad: 1.84, h3Dia: 3.68, passesCount: 12, springPasses: 2,
      radialSteps: [0.35, 0.28, 0.23, 0.20, 0.17, 0.15, 0.12, 0.10, 0.08, 0.06, 0.05, 0.05],
      note: 'M24×3.0, M27×3.0 — na tokarce konwencjonalnej używaj sanek pod kątem 29°!'
    },
    {
      pitch: 3.50, tpiApprox: '7 TPI', h3Rad: 2.15, h3Dia: 4.30, passesCount: 14, springPasses: 2,
      radialSteps: [0.37, 0.30, 0.25, 0.22, 0.19, 0.16, 0.14, 0.12, 0.10, 0.09, 0.07, 0.05, 0.05, 0.04],
      note: 'M30×3.5, M33×3.5 — zalecane wcinanie zmodyfikowane boczne 29°'
    },
    {
      pitch: 4.00, tpiApprox: '6 TPI', h3Rad: 2.45, h3Dia: 4.90, passesCount: 15, springPasses: 2,
      radialSteps: [0.39, 0.32, 0.27, 0.23, 0.20, 0.18, 0.16, 0.14, 0.12, 0.11, 0.09, 0.08, 0.06, 0.05, 0.05],
      note: 'M36×4, M39×4 (dla Tr 16×4 / Tr 20×4 głębokość h3=2.25 mm — użyj kalkulatora poniżej!)'
    },
    {
      pitch: 4.50, tpiApprox: '5.5 TPI', h3Rad: 2.76, h3Dia: 5.52, passesCount: 17, springPasses: 2,
      radialSteps: [0.40, 0.33, 0.28, 0.25, 0.22, 0.19, 0.17, 0.15, 0.14, 0.12, 0.11, 0.09, 0.08, 0.07, 0.06, 0.05, 0.05],
      note: 'M42×4.5, M45×4.5'
    },
    {
      pitch: 5.00, tpiApprox: '5 TPI', h3Rad: 3.07, h3Dia: 6.14, passesCount: 19, springPasses: 2,
      radialSteps: [0.42, 0.34, 0.30, 0.26, 0.23, 0.21, 0.19, 0.17, 0.15, 0.14, 0.12, 0.11, 0.10, 0.08, 0.07, 0.06, 0.05, 0.04, 0.03],
      note: 'M48×5, M52×5 — wyłącznie wcinanie boczne naprzemienne lub sanki skośne!'
    },
    {
      pitch: 6.00, tpiApprox: '4 TPI', h3Rad: 3.68, h3Dia: 7.36, passesCount: 22, springPasses: 3,
      radialSteps: [0.45, 0.37, 0.32, 0.28, 0.25, 0.23, 0.21, 0.19, 0.18, 0.16, 0.15, 0.14, 0.12, 0.11, 0.10, 0.09, 0.08, 0.07, 0.06, 0.05, 0.04, 0.03],
      note: 'M64×6, M68×6 — głębokie gwinty siłowe (w CNC stosuj wcinanie naprzemienne MID/VARI)'
    }
  ];

  // ========================================================================
  // 3. ALGORYTM OBLICZANIA DOKŁADNEJ ROZPISKI PRZEJAZDÓW (1..N)
  //    Pod:
  //    - Tokarkę konwencjonalną (Noniusz na promień, Noniusz na średnicę, Sanki skośne 29°/27°/14.5°)
  //    - Ręczne programowanie CNC (współrzędna X każdego przejazdu + gotowy kod G33 Sinumerik / G32 ISO)
  // ========================================================================
  function recommendPassCount(h3Rad, matFactor, isTrapezoid) {
    // Bazowa liczba przejazdów wg Sandvik Coromant dla stali P
    let base = Math.round(2.5 + h3Rad * 5.0);
    if (isTrapezoid) base = Math.round(base * 1.35); // Trapez ma szersze dno -> większy opór!
    base = Math.round(base * (matFactor || 1.0));
    return Math.max(3, Math.min(40, base));
  }

  function calculateThreadPasses(opts) {
    const mode = opts.mode || 'ext'; // 'ext' (wałek) | 'int' (otwór)
    const dNom = Math.max(1, Number(opts.d) || 20);
    const P = Math.max(0.2, Number(opts.pitch) || 2.5);
    const angle = Number(opts.angle) || 60;
    const method = opts.method || 'const_area'; // 'const_area' | 'compound' | 'const_depth'
    const springPasses = Math.max(0, Math.min(5, Number(opts.springPasses ?? 2)));
    const zStart = Number(opts.zStart ?? 3);
    const zEnd = Number(opts.zEnd ?? -30);

    // Kąt ustawienia sanek narzędziowych na tokarce konwencjonalnej (o 0.5° - 1° mniej niż połowa kąta zarysu!)
    let compoundAngle = 29.0;
    if (angle === 55) compoundAngle = 27.0;
    else if (angle === 30) compoundAngle = 14.5;
    else if (angle === 29) compoundAngle = 14.0;
    else if (angle === 80) compoundAngle = 39.0;
    else if (angle === 33) compoundAngle = 3.0; // S oporowy

    // Wysokość robocza wcięcia na promień
    let totalRadDepth = Number(opts.customH3);
    if (!totalRadDepth || totalRadDepth <= 0) {
      if (angle === 60) totalRadDepth = mode === 'ext' ? 0.6134 * P : 0.5413 * P;
      else if (angle === 55) totalRadDepth = 0.6403 * P;
      else if (angle === 30) {
        const ac = P <= 1.5 ? 0.15 : (P <= 5 ? 0.25 : 0.5);
        totalRadDepth = 0.5 * P + ac;
      } else if (angle === 29) {
        totalRadDepth = 0.5 * P + 0.254;
      } else if (angle === 80) {
        totalRadDepth = 0.483 * P;
      } else {
        totalRadDepth = 0.6134 * P;
      }
    }
    totalRadDepth = r3(totalRadDepth);

    // Średnica przygotowawcza pod toczenie przed nacinaniem gwintu!
    // Wałek zewnętrzny toczymy o ~0.08*P..0.1*P mniejszy niż d nominalne (spęczanie wierzchołków),
    // natomiast współrzędne X dna zarysu liczymy od pełnej średnicy nominalnej dNom!
    const turnBlankAllowance = mode === 'ext' ? Math.min(0.30, Math.max(0.04, r2(0.08 * P))) : 0;
    const recTurnDia = mode === 'ext'
      ? r2(dNom - turnBlankAllowance)
      : r2(opts.boreD1 || (angle === 30 || angle === 29 ? dNom - P : dNom - 1.0825 * P));

    const startRefDia = mode === 'ext' ? dNom : recTurnDia;
    const finalXDia = mode === 'ext'
      ? r3(dNom - 2 * totalRadDepth)
      : r3(dNom); // Dla otworu wewnętrznego wierzchołek bruzdy dochodzi do średnicy nominalnej D (lub D+2*ac dla Tr)

    const actualRadialTravel = mode === 'ext'
      ? totalRadDepth
      : r3(Math.max(totalRadDepth, (dNom - recTurnDia) / 2));

    const N = Math.max(2, Math.min(45, Number(opts.passes) || recommendPassCount(actualRadialTravel, 1.0, angle <= 33)));

    // Wyznaczanie kumulatywnej głębokości na każdym z N przejazdów roboczych
    const cumRad = [];
    if (method === 'const_depth' || N <= 2) {
      for (let k = 1; k <= N; k++) {
        cumRad.push((actualRadialTravel * k) / N);
      }
    } else {
      // Stały przekrój wióra (Sandvik Coromant / CYCLE97): ostatni przejazd wykańczający ok. 0.05 mm (lub 0.04 dla P<0.7)
      const finStep = Math.min(0.06, Math.max(0.035, actualRadialTravel * 0.08));
      const roughTotal = Math.max(0.05, actualRadialTravel - finStep);
      const nRough = N - 1;
      for (let k = 1; k <= nRough; k++) {
        // Wykładnik 0.56 daje praktyczny warsztatowy rozkład (niezbyt agresywny 1. przejazd i min. >=0.05 pod koniec)
        const c = roughTotal * Math.pow(k / nRough, 0.56);
        cumRad.push(c);
      }
      cumRad.push(actualRadialTravel);
    }

    // Zaokrąglij do 0.01 mm i pilnuj monotoniczności
    const cosComp = Math.cos((compoundAngle * Math.PI) / 180);
    const rows = [];
    let prevCum = 0;

    for (let i = 0; i < cumRad.length; i++) {
      let c = i === cumRad.length - 1 ? actualRadialTravel : Math.round(cumRad[i] * 100) / 100;
      if (i < cumRad.length - 1 && c <= prevCum + 0.02) {
        c = Math.min(actualRadialTravel - 0.03, r2(prevCum + 0.03));
      }
      const deltaRad = r3(c - prevCum);
      const deltaDia = r3(deltaRad * 2);
      const deltaCompound = r3(deltaRad / cosComp);
      const cumCompound = r3(c / cosComp);
      const xCoord = mode === 'ext'
        ? r3(startRefDia - 2 * c)
        : r3(recTurnDia + 2 * c);

      rows.push({
        passNo: i + 1,
        isSpring: false,
        deltaRad,
        deltaDia,
        deltaCompound,
        cumRad: r3(c),
        cumDia: r3(2 * c),
        cumCompound,
        xCoord
      });
      prevCum = c;
    }

    // Dodaj przejazdy wyiskrzające ("na zero" / sprężynujące)
    const lastX = rows[rows.length - 1].xCoord;
    for (let s = 1; s <= springPasses; s++) {
      rows.push({
        passNo: N + s,
        isSpring: true,
        deltaRad: 0,
        deltaDia: 0,
        deltaCompound: 0,
        cumRad: r3(actualRadialTravel),
        cumDia: r3(2 * actualRadialTravel),
        cumCompound: r3(actualRadialTravel / cosComp),
        xCoord: lastX
      });
    }

    // Bezpieczna średnica odjazdu po każdym przejeździe (G0 X...)
    const retractX = mode === 'ext'
      ? r2(dNom + Math.max(2.0, P * 1.2))
      : r2(Math.max(2.0, recTurnDia - Math.max(1.6, P * 1.0)));

    // Dobór zalecanych obrotów stałych G97 (bez G96! W gwintowaniu ZAWSZE stałe obroty G97!)
    const vcRec = angle <= 33 ? 75 : 110;
    const rpmRec = Math.min(1800, Math.max(120, Math.round((1000 * vcRec) / (Math.PI * dNom) / 10) * 10));

    // Generowanie ręcznego kodu G33 (Sinumerik) oraz G32 (Fanuc / Haas ISO)
    const sinuLines = [
      `; === RECZNE GWINTOWANIE PRZEJAZD PO PRZEJEZDZIE (SINUMERIK G33) ===`,
      `; Gwint: ${opts.label || ('d=' + dNom + ' P=' + P)} (${mode === 'ext' ? 'ZEWNETRZNY' : 'WEWNETRZNY'})`,
      `; UWAGA: Zawsze G97 (stale obroty wrzeciona) i nie zmieniaj potencjometru S!`,
      `G18 G90 G95 DIAMON`,
      `T="THREAD_TOOL" D1 ; Noz tokarski do gwintow (${angle} st.)`,
      `G97 S${rpmRec} M3`,
      `G0 X${retractX} Z${zStart} M8`
    ];
    rows.forEach((r) => {
      const tag = r.isSpring ? `Przejazd zerowy (wyiskrzajacy)` : `Przejazd #${r.passNo} (ap=${r.deltaRad.toFixed(2)} mm na strone)`;
      sinuLines.push(`G0 X${r.xCoord.toFixed(3)} ; ${tag}`);
      sinuLines.push(`G33 Z${zEnd} K${P}`);
      sinuLines.push(`G0 X${retractX}`);
      sinuLines.push(`G0 Z${zStart}`);
    });
    sinuLines.push(`M9`, `M30`);

    const fanucLines = [
      `( === RECZNE GWINTOWANIE PRZEJAZD PO PRZEJEZDZIE - FANUC / HAAS G32 === )`,
      `G18 G90 G99`,
      `T0303`,
      `G97 S${rpmRec} M03`,
      `G00 X${retractX.toFixed(3)} Z${zStart.toFixed(3)} M08`
    ];
    rows.forEach((r) => {
      fanucLines.push(`G00 X${r.xCoord.toFixed(3)} ( ${r.isSpring ? 'WYISKRZANIE 0.00' : 'PRZEJAZD #' + r.passNo + ' AP=' + r.deltaRad.toFixed(2)} )`);
      fanucLines.push(`G32 Z${zEnd.toFixed(3)} F${P}`);
      fanucLines.push(`G00 X${retractX.toFixed(3)}`);
      fanucLines.push(`G00 Z${zStart.toFixed(3)}`);
    });
    fanucLines.push(`M09`, `M30`);

    return {
      mode,
      dNom,
      pitch: P,
      angle,
      compoundAngle,
      actualRadialTravel,
      recTurnDia,
      finalXDia: lastX,
      retractX,
      rpmRec,
      workingPasses: N,
      springPasses,
      rows,
      gcodeSinumerik: sinuLines.join('\n'),
      gcodeFanuc: fanucLines.join('\n')
    };
  }

  // Metody wcinania noża przy gwintowaniu ręcznym i CNC (edukacyjna ściąga warsztatowa)
  const INFEED_METHODS = [
    {
      title: '1. Dosuw promieniowy prosty (tylko sankami poprzecznymi X)',
      badge: 'Skoki P ≤ 1.5 mm / Mosiądz / Żeliwo',
      desc: 'Nóż wchodzi prostopadle do osi detalu (0°). Obie krawędzie płytki skrawają jednocześnie, dając wiór w kształcie litery V. Najprostsza metoda na tokarce konwencjonalnej przy małych skokach (do P=1.5 mm), ale przy dużych skokach w stali powoduje drgania (karbowanie boków gwintu) i przegrzanie wierzchołka płytki.'
    },
    {
      title: '2. Wcinanie boczne zmodyfikowane (Sanki narzędziowe skręcone o 29° / 27° / 14.5°!)',
      badge: 'ZŁOTY STANDARD — Tokarka Konwencjonalna & CYCLE97',
      desc: 'Na tokarce konwencjonalnej skręć górne sanki narzędziowe o **29°** (dla gwintu 60° M/UNC), **27°** (dla gwintu 55° G/BSW) lub **14.5°** (dla trapezowego Tr 30°). Sanki poprzeczne X zerujesz na styku i po wycofaniu wracasz nimi zawsze na `0`, a **kolejne głębokości zadajesz wyłącznie pokrętłem skręconych sanek górnych** (pamiętając o współczynniku $\\Delta s = \\Delta a_p / \\cos 29^\\circ \\approx 1.145 \\cdot \\Delta a_p$)! Skrawa głównie lewa krawędź noża, wiór zwija się swobodnie jak przy zwykłym toczeniu, brak drgań! Ostatnie 1–2 przejazdy wykańczające zadaj prosto z sanek poprzecznych (0.04 mm), aby wygładzić prawy bok zarysu.'
    },
    {
      title: '3. Wcinanie naprzemienne lewo-prawo (Alternating Flank Infeed)',
      badge: 'Duże skoki P ≥ 3.0 mm, Gwinty Trapezowe Tr i Oporowe S',
      desc: 'W przejazdach nieparzystych nóż przesuwa się w Z w lewo (skrawa lewy bok zarysu), a w parzystych w prawo (skrawa prawy bok zarysu). Równomiernie zużywa obie krawędzie płytki przy głębokich gwintach `Tr`, `ACME` oraz `M36–M68`. W Sinumeriku Operate wybierasz to jednym przełącznikiem `Alternating` w `CYCLE97` / ShopTurn; na tokarce konwencjonalnej przy śrubach `Tr` uzyskuje się to delikatnym „rozbijaniem” boku saniami wzdłużnymi o ±0.05–0.10 mm przed dnem.'
    }
  ];

  const countFam = (code) => THREAD_LIST.filter((t) => t.family === code).length;

  const FAMILY_FILTERS = [
    ['M', `🔩 M — Metryczne zwykłe, skok normatywny (${countFam('M')})`],
    ['MF', `⚙️ MF / KM — Metryczne drobnozwojne (${countFam('MF')})`],
    ['G', `🚰 G — Rurowe walcowe BSPP (${countFam('G')})`],
    ['R_NPT', `📐 R / NPT — Rurowe stożkowe (${countFam('R_NPT')})`],
    ['UNC', `🇺🇸 UNC — Calowe zwykłe (${countFam('UNC')})`],
    ['UNF', `🔩 UNF / UNEF — Calowe drobnozwojne (${countFam('UNF')})`],
    ['BSW', `🇬🇧 BSW / BSF — Calowe Whitwortha 55° (${countFam('BSW')})`],
    ['TR', `🏗️ Tr / ACME — Trapezowe napędowe (${countFam('TR')})`],
    ['SPEC', `⚡ PG / Rd / S / VG — Specjalne (${countFam('SPEC')})`],
    ['ALL', `🔎 Wszystkie połączone (${THREAD_LIST.length})`]
  ];

  // ========================================================================
  // 4. RYSUNEK TECHNICZNY SVG: OBJAŚNIENIE WYMIARÓW ROZPISKI PRZEJAZDÓW
  //    (Adaptuje się na żywo do: Wałek zewnętrzny vs Otwór wewnętrzny oraz
  //     wszystkich motywów ciemnych i jasnego!)
  // ========================================================================
  function renderPassDiagramHtml(passRes, pc) {
    const isExt = passRes.mode === 'ext';
    const r1 = passRes.rows[0] || { deltaRad: 0.25, deltaDia: 0.5, deltaCompound: 0.29 };
    const chamfer = (passRes.pitch * 1.1).toFixed(1);

    return `
      <div style="margin-bottom:0.95rem; background:var(--bg-surface-2); border:1px solid var(--border-strong); border-radius:var(--radius-sm); padding:0.8rem 0.9rem;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.6rem;">
          <strong style="font-size:0.88rem;">📐 Legenda graficzna: Co oznacza każdy parametr i kolumna w rozpisce przejazdów? (${isExt ? 'Wałek zewnętrzny' : 'Otwór wewnętrzny — nakrętka'})</strong>
          <span style="font-size:0.75rem; color:var(--text-muted);">Wartości na rysunku aktualizują się na żywo dla wybranego gwintu</span>
        </div>

        <div class="grid-2" style="gap:0.85rem;">
          <!-- RYSUNEK 1: PRZEKRÓJ ZARYSU BRUZDY, PŁYTKI I WEKTORÓW DOSUWU -->
          <div style="background:var(--bg-input); border:1px solid var(--border-color); border-radius:var(--radius-sm); padding:0.55rem;">
            <div style="font-size:0.76rem; font-weight:700; color:var(--accent-primary); margin-bottom:0.3rem;">
              1. Powiększenie bruzdy gwintu — różnica między Δap (promień), ΔØ (średnica) i Δs (sanki skośne ${passRes.compoundAngle}°)
            </div>
            <svg viewBox="0 0 470 235" style="width:100%; height:auto; display:block; font-family:var(--font-mono), monospace;">
              <defs>
                <marker id="arrPri" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 9 5 L 0 9 z" fill="var(--accent-primary)" />
                </marker>
                <marker id="arrSec" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 9 5 L 0 9 z" fill="var(--accent-secondary)" />
                </marker>
                <marker id="arrOk" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 9 5 L 0 9 z" fill="var(--color-success)" />
                </marker>
              </defs>

              <!-- Korpus materiału z wyciętą bruzdą V i sąsiednim zwojem -->
              <path d="M 35 72 L 95 72 L 150 172 L 166 172 L 221 72 L 265 72 L 320 172 L 336 172 L 385 72 L 415 72 L 415 208 L 35 208 Z"
                    fill="rgba(var(--accent-primary-rgb), 0.11)" stroke="var(--text-muted)" stroke-width="1.8" />

              <!-- Teoretyczny wierzchołek d nominalne (przerywany powyżej zatoczonego czopa) -->
              <line x1="35" y1="60" x2="415" y2="60" stroke="var(--text-dim)" stroke-width="1.1" stroke-dasharray="5,4" />
              <text x="40" y="54" fill="var(--text-dim)" font-size="9.5">Teoret. Ø nominalne d = ${passRes.dNom} mm</text>
              <text x="275" y="69" fill="var(--accent-primary)" font-size="9.5" font-weight="700">${isExt ? 'Zatoczony wałek: Ø' + passRes.recTurnDia.toFixed(2) : 'Wytoczony otwór D1: Ø' + passRes.recTurnDia.toFixed(2)}</text>

              <!-- Warstwy kolejnych przejazdów (#1, #2, #3 ... #N) wewnątrz bruzdy -->
              <line x1="112" y1="102" x2="204" y2="102" stroke="var(--accent-primary)" stroke-width="1.2" stroke-dasharray="3,3" />
              <line x1="126" y1="128" x2="190" y2="128" stroke="var(--accent-primary)" stroke-width="1.2" stroke-dasharray="3,3" />
              <line x1="138" y1="150" x2="178" y2="150" stroke="var(--accent-primary)" stroke-width="1.2" stroke-dasharray="3,3" />
              <text x="145" y="98" fill="var(--text-muted)" font-size="8.8">Przejazd #1</text>
              <text x="145" y="124" fill="var(--text-muted)" font-size="8.8">Przejazd #2</text>
              <text x="145" y="146" fill="var(--text-muted)" font-size="8.8">Przejazd #3...</text>

              <!-- Płytka noża do gwintów wchodząca w zarys -->
              <polygon points="158,171 124,22 192,22" fill="rgba(var(--accent-secondary-rgb), 0.24)" stroke="var(--accent-secondary)" stroke-width="2" />
              <text x="134" y="38" fill="var(--accent-secondary)" font-size="9.5" font-weight="700">Nóż ${passRes.angle}°</text>

              <!-- Wektor skośnego dosuwu sanek górnych Δs wzdłuż lewego boku zarysu! -->
              <line x1="95" y1="62" x2="132" y2="129" stroke="var(--accent-secondary)" stroke-width="2.4" marker-end="url(#arrSec)" />
              <text x="38" y="114" fill="var(--accent-secondary)" font-size="9.5" font-weight="700">Sanki ∠${passRes.compoundAngle}°</text>
              <text x="38" y="126" fill="var(--accent-secondary)" font-size="9.2">Δs (#1=${r1.deltaCompound.toFixed(2)})</text>

              <!-- Wymiar pojedynczego przejazdu Δap (na promień) vs ΔØ = 2·Δap -->
              <line x1="228" y1="72" x2="228" y2="102" stroke="var(--accent-primary)" stroke-width="2" marker-start="url(#arrPri)" marker-end="url(#arrPri)" />
              <text x="235" y="90" fill="var(--accent-primary)" font-size="9.5" font-weight="700">Δap (#1=${r1.deltaRad.toFixed(2)})</text>
              <text x="235" y="101" fill="var(--text-muted)" font-size="8.6">ΔØ = 2·Δap (${r1.deltaDia.toFixed(2)})</text>

              <!-- Pełna wysokość zarysu h3 (na stronę) oraz końcowe X dna -->
              <line x1="428" y1="60" x2="428" y2="172" stroke="var(--color-success)" stroke-width="2" marker-start="url(#arrOk)" marker-end="url(#arrOk)" />
              <line x1="166" y1="172" x2="434" y2="172" stroke="var(--color-success)" stroke-width="1" stroke-dasharray="4,3" />
              <text x="342" y="166" fill="var(--color-success)" font-size="9.5" font-weight="700">h3 = ${passRes.actualRadialTravel.toFixed(3)} mm</text>
              <text x="142" y="191" fill="var(--color-success)" font-size="10" font-weight="700">Dno gwintu CNC: X = ${passRes.finalXDia.toFixed(3)} mm</text>

              <!-- Skok P między sąsiednimi bruzdami -->
              <line x1="158" y1="222" x2="328" y2="222" stroke="var(--text-main)" stroke-width="1.6" marker-start="url(#arrPri)" marker-end="url(#arrPri)" />
              <line x1="158" y1="172" x2="158" y2="227" stroke="var(--text-dim)" stroke-width="1" stroke-dasharray="2,2" />
              <line x1="328" y1="172" x2="328" y2="227" stroke="var(--text-dim)" stroke-width="1" stroke-dasharray="2,2" />
              <text x="200" y="218" fill="var(--text-main)" font-size="9.8" font-weight="700">Skok P = ${passRes.pitch} mm</text>
            </svg>
          </div>

          <!-- RYSUNEK 2: UKŁAD OSI X / Z NA TOKARCE I CYKL PRZEJAZDU NOŻA -->
          <div style="background:var(--bg-input); border:1px solid var(--border-color); border-radius:var(--radius-sm); padding:0.55rem;">
            <div style="font-size:0.76rem; font-weight:700; color:var(--accent-secondary); margin-bottom:0.3rem;">
              2. Cykl przejazdu w osiach X / Z na tokarce (Z_start, Z_koniec, fazka i odjazd X)
            </div>
            <svg viewBox="0 0 470 235" style="width:100%; height:auto; display:block; font-family:var(--font-mono), monospace;">
              <!-- Szczęki uchwytu tokarskiego po lewej -->
              <rect x="18" y="42" width="28" height="154" rx="3" fill="var(--bg-surface-3)" stroke="var(--text-dim)" stroke-width="1.6" />
              <rect x="46" y="54" width="16" height="28" fill="var(--text-dim)" />
              <rect x="46" y="156" width="16" height="28" fill="var(--text-dim)" />

              <!-- Oś obrotu wrzeciona (Z) -->
              <line x1="12" y1="119" x2="455" y2="119" stroke="var(--text-dim)" stroke-width="1.1" stroke-dasharray="9,4,2,4" />
              <text x="424" y="114" fill="var(--text-dim)" font-size="9.5">Oś Z</text>

              ${isExt ? `
                <!-- Wałek zewnętrzny z fazką wejściową i podcięciem wyjściowym -->
                <polygon points="62,82 325,82 337,94 337,144 325,156 62,156"
                         fill="rgba(var(--accent-primary-rgb), 0.13)" stroke="var(--text-main)" stroke-width="1.8" />
                <!-- Ząbki nacinanego gwintu na górze wałka -->
                <polyline points="135,82 143,90 151,82 159,90 167,82 175,90 183,82 191,90 199,82 207,90 215,82 223,90 231,82 239,90 247,82 255,90 263,82 271,90 279,82 287,90 295,82 303,90 311,82 319,90 325,82"
                          fill="none" stroke="var(--color-success)" stroke-width="1.6" />

                <!-- Prostokąt ścieżki cyklu przejazdu G33/G32 nad wałkiem -->
                <!-- 1. Cięcie w lewo G33 -->
                <line x1="388" y1="87" x2="135" y2="87" stroke="var(--accent-primary)" stroke-width="2.2" marker-end="url(#arrPri)" />
                <!-- 2. Wycofanie w górę G0 X_odjazd -->
                <line x1="135" y1="87" x2="135" y2="46" stroke="var(--accent-secondary)" stroke-width="1.8" stroke-dasharray="4,3" marker-end="url(#arrSec)" />
                <!-- 3. Powrót w prawo G0 Z_start -->
                <line x1="135" y1="46" x2="388" y2="46" stroke="var(--accent-secondary)" stroke-width="1.8" stroke-dasharray="4,3" marker-end="url(#arrSec)" />
                <!-- 4. Dosuw na kolejny przejazd X_k -->
                <line x1="388" y1="46" x2="388" y2="87" stroke="var(--color-success)" stroke-width="1.8" stroke-dasharray="3,3" marker-end="url(#arrOk)" />

                <circle cx="388" cy="46" r="4" fill="var(--accent-secondary)" />
                <text x="180" y="39" fill="var(--accent-secondary)" font-size="9.2" font-weight="700">3. Szybki powrót G0 X${passRes.retractX} → Z${pc.zStart}</text>
                <text x="175" y="76" fill="var(--accent-primary)" font-size="9.5" font-weight="700">1. Nacinanie G33/G32 (F/K = ${passRes.pitch})</text>
                <text x="72" y="66" fill="var(--accent-secondary)" font-size="8.8">2. Wycofaj X!</text>
                <text x="394" y="69" fill="var(--color-success)" font-size="8.8">4. Dosuw X_k</text>
                <text x="342" y="103" fill="var(--text-muted)" font-size="8.8">Fazka ${chamfer}×45°</text>
              ` : `
                <!-- Tuleja z otworem wewnętrznym pod nakrętkę -->
                <rect x="62" y="48" width="275" height="34" fill="rgba(var(--accent-primary-rgb), 0.14)" stroke="var(--text-main)" stroke-width="1.7" />
                <rect x="62" y="156" width="275" height="34" fill="rgba(var(--accent-primary-rgb), 0.14)" stroke="var(--text-main)" stroke-width="1.7" />
                <!-- Ząbki gwintu wewnętrznego na górnej ściance otworu -->
                <polyline points="135,82 143,74 151,82 159,74 167,82 175,74 183,82 191,74 199,82 207,74 215,82 223,74 231,82 239,74 247,82 255,74 263,82 271,74 279,82 287,74 295,82 303,74 311,82 319,74 325,82"
                          fill="none" stroke="var(--color-success)" stroke-width="1.6" />

                <!-- Ścieżka wytaczaka wewnątrz otworu (wchodzi głębiej na większe X, wycofuje w dół do osi na mniejsze X!) -->
                <line x1="388" y1="77" x2="135" y2="77" stroke="var(--accent-primary)" stroke-width="2.2" marker-end="url(#arrPri)" />
                <line x1="135" y1="77" x2="135" y2="106" stroke="var(--accent-secondary)" stroke-width="1.8" stroke-dasharray="4,3" marker-end="url(#arrSec)" />
                <line x1="135" y1="106" x2="388" y2="106" stroke="var(--accent-secondary)" stroke-width="1.8" stroke-dasharray="4,3" marker-end="url(#arrSec)" />
                <line x1="388" y1="106" x2="388" y2="77" stroke="var(--color-success)" stroke-width="1.8" stroke-dasharray="3,3" marker-end="url(#arrOk)" />

                <text x="155" y="68" fill="var(--accent-primary)" font-size="9.2" font-weight="700">1. Wytaczak nacina w głąb ścianki (X rośnie do Ø${passRes.finalXDia.toFixed(2)})</text>
                <text x="155" y="101" fill="var(--accent-secondary)" font-size="8.9" font-weight="700">2–3. Wycofanie DO OSI na X${passRes.retractX} i wyjazd na Z${pc.zStart}</text>
              `}

              <!-- Oznaczenia współrzędnych Z=0 (czoło), Z_start i Z_koniec -->
              <line x1="337" y1="156" x2="337" y2="215" stroke="var(--text-main)" stroke-width="1.2" stroke-dasharray="3,2" />
              <text x="319" y="226" fill="var(--text-main)" font-size="9.4" font-weight="700">Czoło Z=0</text>

              <line x1="388" y1="87" x2="388" y2="202" stroke="var(--accent-secondary)" stroke-width="1.2" stroke-dasharray="3,2" />
              <text x="358" y="212" fill="var(--accent-secondary)" font-size="9.3" font-weight="700">Z_start = +${pc.zStart}</text>

              <line x1="135" y1="87" x2="135" y2="215" stroke="var(--accent-primary)" stroke-width="1.2" stroke-dasharray="3,2" />
              <text x="95" y="226" fill="var(--accent-primary)" font-size="9.4" font-weight="700">Z_koniec = ${pc.zEnd} mm</text>
            </svg>
          </div>
        </div>
      </div>
    `;
  }

  window.CNCData.threads = {
    list: THREAD_LIST,
    families: FAMILY_FILTERS,
    pitchPassTable: PITCH_PASS_TABLE,
    infeedMethods: INFEED_METHODS,
    calculateThreadPasses,
    recommendPassCount,
    renderPassDiagramHtml
  };
})();
