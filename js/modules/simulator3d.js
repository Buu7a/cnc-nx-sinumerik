/* ==========================================================================
   BRYŁOWY SYMULATOR 3D G-CODE SINUMERIK (FREZOWANIE 3D + TOCZENIE 3D)
   - WebGL (Three.js) usuwanie materiału w czasie rzeczywistym (Dexel Block + Revolved Shaft)
   - Parser rozszerzeń Sinumerik: CR=, ANG=, RND=, CHR=, CHF=, G111/AP=/RP=, AC()/IC(),
     R-parametry, pętle REPEAT/GOTOB, LIMS=/G26, DIAMON, MCALL + cykle:
     CYCLE81, CYCLE82, CYCLE83, CYCLE84, HOLES1, HOLES2, CYCLE71, POCKET3, POCKET4,
     SLOT1, CYCLE951, CYCLE95, CYCLE93, CYCLE97!
   - Detekcja błędów składni Sinumerik (Alarmy 12080, 10860, 14040, 10750) i kolizji G0!
   ========================================================================== */
(function () {
  // GOTOWE PROGRAMY DEMONSTRACYJNE (Z INSTRUKCJI UCZELNIANYCH I PRAKTYKI)
  const DEMO_PROGRAMS = [
    {
      id: 'demo-mill-pocket-holes',
      name: '1. [Frezarka] Płyta z kieszenią POCKET3, czopem kołowym i szykiem HOLES2',
      machineType: 'mill',
      blank: { lx: 120, ly: 90, lz: 25, ox: -60, oy: -45, oz: -25 },
      code: `; Kompleksowy program frezarski Sinumerik 840D / Operate
; Polfabrykat: 120 x 90 x 25 mm (G54 na srodku gornej scianki X0 Y0 Z0)
G17 G90 G54 G71 G94

; 1. Kieszen prostokatna 76x50 R10 gleb. -8 mm (wejscie helikalne _VARI=21)
T="FREZ_12" D1
M6
S3200 M3 M8
G0 X0 Y0 Z15
POCKET3(10, 0, 2, -8, 76, 50, 10, 0, 0, 0, 4, 0, 0, 700, 280, 0, 21, 7.5, 0, 0, 0, 4, 2)

; 2. Glebsze gniazdo okragle pod lozysko fi 32 (PRAD=16) w srodku do Z=-16
POCKET4(10, -8, 2, -16, 16, 0, 0, 4, 0, 0, 600, 240, 0, 21, 7, 0, 0, 4, 2)

; 3. Zewnetrzny kontur schodka z automatycznymi promieniami RND=12 i fazami CHR=8
G0 X-68 Y-35 Z10
G1 Z-5 F300
G1 X-52 Y-38 F650
G1 X52 Y-38 RND=10
G1 X52 Y38 CHR=8
G1 X-52 Y38 RND=10
G1 X-52 Y-42
G0 Z15

; 4. Wiercenie glebokie CYCLE83 w 4 naroznikach + 6 otworow na okregu HOLES2
T="WIERTLO_6" D1
M6
S1800 F220 M3 M8
MCALL CYCLE83(10, 0, 2, -20, , , 8, 2, 0, 0, 0.8, 1, 3, 4, 1, 0, 1)
G0 X-48 Y-30
X48 Y-30
X48 Y30
X-48 Y30
MCALL

; 6 otworow na dnie kieszeni (okrag R=23 wokol X0 Y0)
MCALL CYCLE81(10, -8, 2, -22, )
HOLES2(0, 0, 23, 0, 60, 6)
MCALL

G0 Z50 M5 M9
M30`
    },
    {
      id: 'demo-instrukcja3-zadanie3',
      name: '2. [Frezarka — Instrukcja 3] ZADANIE 3: Wiercenie CYCLE83 + HOLES2 + Gwint M10',
      machineType: 'mill',
      blank: { lx: 150, ly: 100, lz: 30, ox: 0, oy: 0, oz: -30 },
      code: `; Program ZADANIE3 z Instrukcji nr 3 (Politechnika Poznanska)
; Plyta 150 x 100 x 30 mm (G54 w lewym dolnym narozniku X0 Y0 Z0)
G17 G90 G54 G71 G94

; Operacja 1: Wiercenie pod gwint M10 (wiertlo fi 8.5)
T="WIERTLO_8_5" D1
M6
S1200 F160 M3 M8
MCALL CYCLE83(10, 0, 2, -25, , , 10, 2, 0, 0, 0.9, 1, 3, 4, 1, 0, 1)
G0 X10 Y10
X140
Y90
X10
X25 Y50
X125
HOLES2(75, 50, 20, 0, 60, 6)
MCALL

; Operacja 2: Fazowanie otworow nawiertakiem/fazownikiem 90 st. (CYCLE82 z postojem)
G0 Z30
T="FAZOWNIK_20" D1
M6
S1500 F180 M3
MCALL CYCLE82(10, 0, 2, -5.2, , 0.3)
G0 X10 Y10
X140
Y90
X10
HOLES2(75, 50, 20, 0, 60, 6)
MCALL

; Operacja 3: Gwintowanie sztywne M10x1.5 w 4 naroznikach (CYCLE84)
G0 Z30
T="TAP_M10" D1
M6
MCALL CYCLE84(10, 0, 3, -20, , 0.2, 3, , 1.5, 0, 400, 600, 3)
G0 X10 Y10
X140
Y90
X10
MCALL

G0 Z50 M5 M9
M30`
    },
    {
      id: 'demo-mill-polar-slots',
      name: '3. [Frezarka — Instrukcja 1 & 2] Planowanie CYCLE71 + Fasolki SLOT1 + Biegunowe G111',
      machineType: 'mill',
      blank: { lx: 110, ly: 110, lz: 22, ox: -55, oy: -55, oz: -20 },
      code: `; Polfabrykat 110x110 mm z gornym naddatkiem Z=+2 mm do splanowania!
G17 G90 G54 G71 G94

; 1. Splanowanie naddatku Z+2 -> Z0 glowica fi 40 (CYCLE71 Zygzak)
T="FREZ_PLAN_D40" D1
M6
S1900 M3 M8
CYCLE71(15, 2, 2, 0, -55, -55, 110, 110, 0, 2, 28, 6, 0, 760, 31, 2)

; 2. 4 fasolki obwodowe SLOT1 na okregu R=34
T="FREZ_8" D1
M6
S3600 M3 M8
SLOT1(10, 0, 2, -6, , 4, 22, 11, 0, 0, 34, 45, 90, 220, 520, 3, 3, 0, 0, 6, 420, 3800)

; 3. Szesciokat foremny we wspolrzednych biegunowych Sinumerika (G111 + AP= + RP=)
G111 X0 Y0
G0 AP=0 RP=20 Z10
G1 Z-5 F250
G1 AP=60 RP=20 F500
AP=120
AP=180
AP=240
AP=300
AP=0
G0 Z40 M5 M9
M30`
    },
    {
      id: 'demo-lathe-stepped-shaft',
      name: '4. [Tokarka 3D — Instrukcja 5 & 6] Wałek wielostopniowy CYCLE95 + Rowek + Gwint + Otwór',
      machineType: 'lathe',
      blank: { diameter: 56, length: 85, zFront: 1 },
      code: `; Kompleksowa obrobka walka wielostopniowego na tokarce Sinumerik (G18, X = srednica!)
; Surowka: Walek fi 56 x 85 mm (naddatek czolowy Z=+1 mm)
G18 G90 G95 G54 DIAMON

; 1. Planowanie czola z przejsciem za os (X=-1.6) + Zgrubne i wykanczajace CYCLE95
T="ROUGHING_T80" D1
G96 S220 LIMS=3000 M4 M8
G0 X58 Z0
G1 X-1.6 F0.18 ; planowanie czola na czysto bez dzyndzla!
G0 Z2
G0 X58

; Wybieranie calego konturu walka (CYCLE95 VARI=9: zgrubnie + wykanczajaco)
CYCLE95("ZARYS_WALKA:KONIEC_ZARYSU", 2.5, 0.15, 0.3, 0, 0.28, 0.18, 0.12, 9, 0, 0, 1)

; 2. Wciecie rowka szerokosci 4 mm za gwintem (Z=-22 do Ø13)
G0 X80 Z40
T="GROOVE_3" D1
G96 S140 LIMS=2500 M4
G0 X20 Z-21
G1 X13 F0.08
G4 F0.3
G0 X20
G0 Z-22
G1 X13 F0.08
G0 X24 ; najpierw bezpieczny wyjazd promieniowy z rowka przed ruchem w Z!
G0 X65 Z30

; 3. Toczenie gwintu M16x2.0 (OBOWIAZKOWO STALE OBROTY G97!)
T="THREAD_TOOL" D1
G97 S600 M4 M8
G0 X20 Z4
CYCLE97(2.0, , 0, -20, 16, 16, 3, 1, 1.23, 0.03, 29, 0, 6, 1, 3, 1)

; 4. Wiercenie otworu osiowego fi 8 w X=0 na glebokosc Z=-24
G0 X80 Z40
T="WIERTLO_8" D1
G97 S1400 M3 M8
G0 X0 Z5
CYCLE83(5, 0, 2, -24, , , 8, 2, 0, 0, 0.9, 1, 3, 4, 1, 0, 1)

G0 X90 Z50 M5 M9
M30

; --- Podprogram konturu walka ---
ZARYS_WALKA:
G1 X12 Z0
G1 X16 Z-2       ; faza wejsciowa pod gwint M16
G1 Z-22          ; czop pod gwint Ø16
G1 X26 CHR=1.5   ; stopien Ø26 z faza
G1 Z-42 RND=4    ; zaokraglenie przejscia R4
G1 X40           ; stopien pod lozysko Ø40
G1 X46 Z-54      ; stozek do Ø46
G1 Z-70
G1 X56
KONIEC_ZARYSU:`
    },
    {
      id: 'demo-syntax-alarm-test',
      name: '5. [Test Diagnostyki] Przykładowy program z błędami składni i kolizją G0 (do nauki debugowania)',
      machineType: 'mill',
      blank: { lx: 100, ly: 80, lz: 20, ox: -50, oy: -40, oz: -20 },
      code: `; Ten program celowo zawiera typowe bledy studenckie wykrywane przez analizator Sinumerik!
G17 G90 G54 G71
T="FREZ_10" D1
M6
S2500 M3

; BLAD 1: Ruch G1 bez podanego posuwu F (Alarm 10860)
G0 X-30 Y-20 Z5
G1 Z-4

; BLAD 2: Wlaczenie G41 w ruchu kolowym G2 (Alarm 10750!)
G2 G41 X20 Y20 CR=5 F500

; BLAD 3: Kolizja szybkiego przejazdu G0 z pelnym materialem!
G40
G0 X0 Y0 Z-12
G0 Z30 M30`
    }
  ];

  // KATALOG DOMYŚLNYCH GEOMETRII NARZĘDZI SYMULATORA
  function resolveToolSpec(toolToken) {
    const raw = String(toolToken || '').replace(/["']/g, '').toUpperCase();
    // Sprawdź najpierw w zsynchronizowanym magazynie użytkownika!
    if (window.CNCState) {
      const userTools = window.CNCState.get().toolLibrary || [];
      const found = userTools.find((t) => t.name.toUpperCase().includes(raw) || `T${t.pocket}` === raw);
      if (found && found.diameter > 0) {
        return {
          name: found.name,
          diameter: Number(found.diameter) || 10,
          cornerRadius: Number(found.cornerRadius) || 0,
          kind: found.type.includes('drill') ? 'drill' : found.type.includes('chamfer') ? 'chamfer' : 'endmill',
          tipAngle: found.type.includes('chamfer') ? 90 : found.type.includes('drill') ? 118 : 180
        };
      }
    }

    if (raw.includes('BORE') || raw.includes('BORING') || raw.includes('WYTACZ')) {
      const m = raw.match(/(\d+(\.\d+)?)/);
      return { name: raw, diameter: m ? Number(m[1]) : 12, cornerRadius: 0.4, kind: 'lathe_bore', tipAngle: 55 };
    }
    if (raw.includes('GROOVE') || raw.includes('PLUNGE') || raw.includes('PRZECIN')) {
      const m = raw.match(/(\d+(\.\d+)?)/);
      return { name: raw, diameter: 3, width: m ? Number(m[1]) : 3, cornerRadius: 0.2, kind: 'lathe_groove', tipAngle: 180 };
    }
    if (raw.includes('THREAD')) {
      return { name: raw, diameter: 2, cornerRadius: 0.15, kind: 'lathe_thread', tipAngle: 60 };
    }
    if (raw.includes('ROUGH') || raw.includes('FINISH') || raw.includes('TURN')) {
      return { name: raw, diameter: 4, cornerRadius: raw.includes('FINISH') ? 0.4 : 0.8, kind: 'lathe_insert', tipAngle: 80 };
    }
    if (raw.includes('FAZ') || raw.includes('NAWIERT') || raw.includes('SPOT') || raw.includes('CHAMFER')) {
      const m = raw.match(/(\d+(\.\d+)?)/);
      const d = m ? Math.min(30, Math.max(6, Number(m[1]))) : 16;
      return { name: raw, diameter: d, cornerRadius: 0, kind: 'chamfer', tipAngle: 90 };
    }
    if (raw.includes('WIERT') || raw.includes('DRILL')) {
      const m = raw.replace(/_/g, '.').match(/(\d+(\.\d+)?)/);
      const d = m ? Number(m[1]) : 8;
      return { name: raw, diameter: d, cornerRadius: 0, kind: 'drill', tipAngle: 118 };
    }
    if (raw.includes('TAP') || raw.includes('GWINT')) {
      const m = raw.match(/(\d+(\.\d+)?)/);
      const d = m ? Number(m[1]) : 10;
      return { name: raw, diameter: d, cornerRadius: 0, kind: 'tap', tipAngle: 140 };
    }
    if (raw.includes('KUL') || raw.includes('BALL')) {
      const m = raw.match(/(\d+(\.\d+)?)/);
      const d = m ? Number(m[1]) : 10;
      return { name: raw, diameter: d, cornerRadius: d / 2, kind: 'ballmill', tipAngle: 180 };
    }
    const m = raw.match(/(\d+(\.\d+)?)/);
    const dia = m && Number(m[1]) >= 1 && Number(m[1]) <= 80 ? Number(m[1]) : 12;
    return { name: raw || 'FREZ_12', diameter: dia, cornerRadius: 0, kind: 'endmill', tipAngle: 180 };
  }

  // BEZPIECZNY EWALUATOR WYRAŻEŃ MATEMATYCZNYCH I ZMIENNYCH R SINUMERIKA
  function evalSinuExpr(exprStr, rVars) {
    if (exprStr === undefined || exprStr === null) return NaN;
    const trimmed = String(exprStr).trim();
    if (!trimmed) return NaN;
    const direct = Number(trimmed);
    if (!Number.isNaN(direct)) return direct;

    let js = trimmed.toUpperCase()
      .replace(/R(\d+)/g, (_, idx) => String(rVars[Number(idx)] || 0))
      .replace(/\bSIN\s*\(/g, '(Math.sin(Math.PI/180*')
      .replace(/\bCOS\s*\(/g, '(Math.cos(Math.PI/180*')
      .replace(/\bTAN\s*\(/g, '(Math.tan(Math.PI/180*')
      .replace(/\bSQRT\s*\(/g, 'Math.sqrt(')
      .replace(/\bABS\s*\(/g, 'Math.abs(');

    // Count parentheses balance for trig replacements
    const openC = (js.match(/\(/g) || []).length;
    const closeC = (js.match(/\)/g) || []).length;
    if (openC > closeC) js += ')'.repeat(openC - closeC);

    if (!/^[0-9+\-*/().,\sMathsincoqrtabPI]+$/.test(js)) return NaN;
    try {
      // eslint-disable-next-line no-new-func
      const val = Function(`"use strict"; return (${js});`)();
      return typeof val === 'number' && Number.isFinite(val) ? val : NaN;
    } catch (_) {
      return NaN;
    }
  }

  // PARSER PROGRAMU SINUMERIK -> SEGMENTY 3D + DIAGNOSTYKA ALARMÓW
  function parseSinumerikProgram(code, machineType, blank) {
    const rawLines = String(code || '').split(/\r?\n/);
    const alarms = [];
    const segments = []; // { rapid, x1,y1,z1, x2,y2,z2, feed, rpm, tool, lineNo, rawText }

    // Zbieranie etykiet do podprogramów konturów (np. CYCLE95) i skoków GOTOB/GOTOF/REPEAT
    const cleanLines = rawLines.map((raw, idx) => {
      const semi = raw.indexOf(';');
      const noComment = (semi >= 0 ? raw.slice(0, semi) : raw).trim();
      return { lineNo: idx + 1, raw, clean: noComment };
    });

    const labels = {};
    cleanLines.forEach((ln, i) => {
      const m = ln.clean.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*:/);
      if (m) labels[m[1].toUpperCase()] = i;
    });

    // Rozpoznaj gdzie leży M30 / M2 (aby nie wykonywać podprogramów konturu za M30 jako zwykłego ruchu)
    const rVars = {};
    const state = {
      motion: 'G0',
      plane: machineType === 'lathe' ? 'G18' : 'G17',
      abs: true,
      feedMode: machineType === 'lathe' ? 'G95' : 'G94',
      spindleMode: 'G97',
      hasLims: false,
      lims: 3500,
      spindleOn: false,
      rpm: 0,
      vc: 0,
      feed: 0,
      comp: 'G40',
      diamMode: 'DIAM90', // 'DIAMON' | 'DIAMOF' | 'DIAM90'
      x: machineType === 'lathe' ? (blank.diameter / 2 + 15) : 0, // wewnętrznie X zawsze promieniowo na tokarce!
      y: 0,
      z: machineType === 'lathe' ? 35 : 35,
      polarX: 0,
      polarY: 0,
      polarAP: 0,
      polarRP: 0,
      transX: 0,
      transY: 0,
      transZ: 0,
      rotDeg: 0,
      rndModal: 0,
      mcall: null, // { name, argsStr, lineNo }
      tool: resolveToolSpec(machineType === 'lathe' ? 'ROUGHING_T80' : 'FREZ_12')
    };

    function addAlarm(type, codeNum, lineNo, msg) {
      if (alarms.length < 40) {
        alarms.push({ type, codeNum, lineNo, msg });
      }
    }

    function toWorldXY(lx, ly) {
      const rad = (state.rotDeg * Math.PI) / 180;
      const rx = lx * Math.cos(rad) - ly * Math.sin(rad) + state.transX;
      const ry = lx * Math.sin(rad) + ly * Math.cos(rad) + state.transY;
      return { x: rx, y: ry };
    }

    function pushLinear(nx, ny, nz, rapid, lineNo, rawText) {
      if (!rapid && state.feed <= 0) {
        addAlarm('error', '10860', lineNo, `Alarm 10860: Brak zaprogramowanego posuwu F dla ruchu roboczego!`);
      }
      if (!rapid && !state.spindleOn) {
        addAlarm('warn', 'TECH', lineNo, `Ostrzeżenie: Ruch skrawający przy wyłączonym wrzecionie (brak M3/M4)!`);
      }
      if (!rapid && machineType === 'lathe' && state.spindleMode === 'G96' && !state.hasLims) {
        addAlarm('warn', 'SAFE', lineNo, `Ostrzeżenie bezpieczeństwa: Aktywne G96 bez ograniczenia obrotów LIMS= lub G26 S...!`);
        state.hasLims = true; // zgłoś raz
      }
      const dist = Math.hypot(nx - state.x, ny - state.y, nz - state.z);
      if (dist > 1e-5) {
        segments.push({
          rapid: Boolean(rapid),
          x1: state.x, y1: state.y, z1: state.z,
          x2: nx, y2: ny, z2: nz,
          feed: rapid ? 8000 : (state.feed || 200),
          rpm: state.rpm || 1500,
          comp: state.comp,
          tool: { ...state.tool },
          lineNo,
          rawText
        });
      }
      state.x = nx;
      state.y = ny;
      state.z = nz;
    }

    function pushArc2D(ex, ey, ez, cw, iOff, jOff, crVal, lineNo, rawText) {
      // Dla G17: oś1=X, oś2=Y, ośHelisy=Z; dla G18 (tokarka): oś1=Z, oś2=X
      const isLathePlane = state.plane === 'G18' || machineType === 'lathe';
      const sx = isLathePlane ? state.z : state.x;
      const sy = isLathePlane ? state.x : state.y;
      const tx = isLathePlane ? ez : ex;
      const ty = isLathePlane ? ex : ey;

      let cx = 0;
      let cy = 0;
      let radius = 0;

      if (!Number.isNaN(crVal) && crVal !== 0) {
        const dx = tx - sx;
        const dy = ty - sy;
        const chord = Math.hypot(dx, dy);
        const rAbs = Math.abs(crVal);
        if (chord < 1e-5) {
          addAlarm('error', '14040', lineNo, `Alarm 14040: Pełny okrąg 360° nie może być zapisany przez CR= (użyj I, J)!`);
          return;
        }
        if (chord > 2 * rAbs + 0.02) {
          addAlarm('error', '14040', lineNo, `Alarm 14040: Odległość punktu końcowego (${chord.toFixed(2)} mm) przekracza średnicę 2*CR (${(2 * rAbs).toFixed(2)} mm)!`);
          pushLinear(ex, ey, ez, false, lineNo, rawText);
          return;
        }
        const h = Math.sqrt(Math.max(0, rAbs * rAbs - (chord * chord) / 4));
        const mx = (sx + tx) / 2;
        const my = (sy + ty) / 2;
        const nx = -dy / chord;
        const ny = dx / chord;
        // Wybór strony środka dla CW/CCW oraz znaku CR (+ <=180, - >180)
        const sign = (cw ? -1 : 1) * (crVal > 0 ? 1 : -1);
        cx = mx + sign * h * nx;
        cy = my + sign * h * ny;
        radius = rAbs;
      } else {
        cx = sx + (isLathePlane ? jOff : iOff);
        cy = sy + (isLathePlane ? iOff : jOff);
        const r1 = Math.hypot(sx - cx, sy - cy);
        const r2 = Math.hypot(tx - cx, ty - cy);
        if (Math.abs(r1 - r2) > 0.08) {
          addAlarm('error', '14040', lineNo, `Alarm 14040: Niezgodność promienia początku (${r1.toFixed(2)} mm) i końca łuku (${r2.toFixed(2)} mm)!`);
        }
        radius = (r1 + r2) / 2;
      }

      if (radius < 1e-4) {
        pushLinear(ex, ey, ez, false, lineNo, rawText);
        return;
      }

      let a1 = Math.atan2(sy - cy, sx - cx);
      let a2 = Math.atan2(ty - cy, tx - cx);
      let sweep = a2 - a1;
      if (cw) {
        if (sweep >= -1e-6) sweep -= 2 * Math.PI;
      } else {
        if (sweep <= 1e-6) sweep += 2 * Math.PI;
      }

      const steps = Math.max(10, Math.min(96, Math.ceil((Math.abs(sweep) * radius) / 0.8)));
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const ang = a1 + sweep * t;
        const px = cx + radius * Math.cos(ang);
        const py = cy + radius * Math.sin(ang);
        if (isLathePlane) {
          pushLinear(py, ey, px, false, lineNo, rawText);
        } else {
          const pz = state.z + ((ez - state.z) / (steps - s + 1));
          pushLinear(px, py, pz, false, lineNo, rawText);
        }
      }
    }

    // ROZWIJANIE CYKLI SINUMERIKA DO RZECZYWISTYCH ŚCIEŻEK 3D!
    function executeCycle(cycleName, argsStr, lineNo, rawText) {
      const args = argsStr.split(',').map((a) => {
        const t = a.trim();
        if (t.startsWith('"') || t.startsWith("'")) return t.replace(/["']/g, '');
        const v = evalSinuExpr(t, rVars);
        return Number.isNaN(v) ? 0 : v;
      });

      const name = cycleName.toUpperCase();

      // 1. CYKLE WIERTARSKIE: CYCLE81, CYCLE82, CYCLE83, CYCLE84, CYCLE85
      if (['CYCLE81', 'CYCLE82', 'CYCLE83', 'CYCLE84', 'CYCLE840', 'CYCLE85', 'CYCLE86'].includes(name)) {
        const rtp = args[0] !== undefined ? Number(args[0]) : 10;
        const rfp = args[1] !== undefined ? Number(args[1]) : 0;
        const sdis = Math.abs(Number(args[2]) || 2);
        const dpRaw = args[3];
        const dpr = Math.abs(Number(args[4]) || 0);
        const finalZ = (dpRaw !== 0 || dpr === 0) ? Number(dpRaw) : (rfp - dpr);

        if (machineType === 'lathe' && state.spindleMode === 'G96' && Math.abs(state.x) < 0.1) {
          addAlarm('warn', 'SAFE', lineNo, `Ostrzeżenie: Wiercenie w osi X=0 przy aktywnym G96 (przełącz na G97)!`);
        }

        if (name === 'CYCLE84' || name === 'CYCLE840') {
          state.spindleOn = true;
          state.rpm = Number(args[10]) || 400;
          const pitch = Math.abs(Number(args[8]) || Number(args[7]) * 0.15 || 1.5);
          state.feed = state.rpm * pitch;
        }

        const drillX = machineType === 'lathe' ? 0 : state.x;
        const drillY = machineType === 'lathe' ? 0 : state.y;

        pushLinear(drillX, drillY, Math.max(state.z, rtp), true, lineNo, rawText);
        pushLinear(drillX, drillY, rfp + sdis, true, lineNo, rawText);

        if (name === 'CYCLE83') {
          const fdpr = Math.abs(Number(args[6]) || 8);
          const dam = Math.abs(Number(args[7]) || 0);
          const vari = Number(args[11]) || 0;
          const mdep = Math.max(1.5, Math.abs(Number(args[13]) || 3));
          let curZ = rfp;
          let step = Math.max(2, fdpr);
          let guard = 0;
          while (curZ > finalZ + 1e-4 && guard++ < 40) {
            const nextZ = Math.max(finalZ, curZ - step);
            pushLinear(drillX, drillY, nextZ, false, lineNo, rawText);
            if (nextZ > finalZ + 1e-4) {
              if (vari === 1) {
                pushLinear(drillX, drillY, rtp, true, lineNo, rawText);
                pushLinear(drillX, drillY, nextZ + 1, true, lineNo, rawText);
              } else {
                pushLinear(drillX, drillY, nextZ + 1, true, lineNo, rawText);
              }
            }
            curZ = nextZ;
            if (dam > 0) step = Math.max(mdep, step - dam);
          }
        } else {
          pushLinear(drillX, drillY, finalZ, false, lineNo, rawText);
        }
        pushLinear(drillX, drillY, rtp, name === 'CYCLE85' || name === 'CYCLE84' ? false : true, lineNo, rawText);
        return;
      }

      // 2. SZYKI POZYCJI OTWORÓW: HOLES2 i HOLES1
      if (name === 'HOLES2') {
        const [cpa = 0, cpo = 0, rad = 20, sta1 = 0, indaRaw = 60, num = 6] = args.map(Number);
        const count = Math.max(1, Math.min(72, Math.round(num)));
        const inda = indaRaw === 0 ? 360 / count : indaRaw;
        for (let k = 0; k < count; k++) {
          const ang = ((sta1 + k * inda) * Math.PI) / 180;
          const hx = cpa + rad * Math.cos(ang);
          const hy = cpo + rad * Math.sin(ang);
          pushLinear(hx, hy, state.z, true, lineNo, rawText);
          if (state.mcall) {
            executeCycle(state.mcall.name, state.mcall.argsStr, lineNo, rawText);
          }
        }
        return;
      }

      if (name === 'HOLES1') {
        const [spca = 0, spco = 0, sta1 = 0, fdis = 0, dbh = 15, num = 4] = args.map(Number);
        const count = Math.max(1, Math.min(50, Math.round(num)));
        const rad = (sta1 * Math.PI) / 180;
        for (let k = 0; k < count; k++) {
          const d = fdis + k * dbh;
          pushLinear(spca + d * Math.cos(rad), spco + d * Math.sin(rad), state.z, true, lineNo, rawText);
          if (state.mcall) executeCycle(state.mcall.name, state.mcall.argsStr, lineNo, rawText);
        }
        return;
      }

      // 3. CYCLE71 — PLANOWANIE PŁASZCZYZNY
      if (name === 'CYCLE71') {
        const rtp = Number(args[0]) || 15;
        const rfp = Number(args[1]) || 2;
        const dp = Number(args[3]) || 0;
        const pa = Number(args[4]) || 0;
        const po = Number(args[5]) || 0;
        const leng = Number(args[6]) || 100;
        const wid = Number(args[7]) || 80;
        const mid = Math.max(0.5, Math.abs(Number(args[9]) || 2));
        const mida = Math.max(2, Math.abs(Number(args[10]) || state.tool.diameter * 0.65));
        const fdp = Math.abs(Number(args[11]) || 5);
        const ffp1 = Number(args[13]) || 600;
        state.feed = ffp1;

        const xMin = Math.min(pa, pa + leng) - state.tool.diameter * 0.55 - fdp;
        const xMax = Math.max(pa, pa + leng) + state.tool.diameter * 0.55 + fdp;
        const yMin = Math.min(po, po + wid) + state.tool.diameter * 0.35;
        const yMax = Math.max(po, po + wid) - state.tool.diameter * 0.35;

        let zCur = rfp;
        while (zCur > dp + 1e-4) {
          zCur = Math.max(dp, zCur - mid);
          let yCur = yMin;
          let dir = 1;
          pushLinear(xMin, yCur, rtp, true, lineNo, rawText);
          pushLinear(xMin, yCur, zCur, false, lineNo, rawText);
          while (yCur <= yMax + 0.1) {
            pushLinear(dir > 0 ? xMax : xMin, yCur, zCur, false, lineNo, rawText);
            if (yCur + mida <= yMax + 0.1) {
              yCur += mida;
              pushLinear(dir > 0 ? xMax : xMin, yCur, zCur, false, lineNo, rawText);
              dir *= -1;
            } else if (yCur < yMax - 0.1) {
              yCur = yMax;
              pushLinear(dir > 0 ? xMax : xMin, yCur, zCur, false, lineNo, rawText);
              dir *= -1;
              pushLinear(dir > 0 ? xMax : xMin, yCur, zCur, false, lineNo, rawText);
              break;
            } else {
              break;
            }
          }
          pushLinear(state.x, state.y, rtp, true, lineNo, rawText);
        }
        return;
      }

      // 4. POCKET3 / POCKET1 — KIESZEŃ PROSTOKĄTNA
      if (name === 'POCKET3' || name === 'POCKET1') {
        const rtp = Number(args[0]) || 10;
        const rfp = Number(args[1]) || 0;
        const dp = Number(args[3]) || -10;
        const leng = Math.abs(Number(args[4]) || 60);
        const wid = Math.abs(Number(args[5]) || 40);
        const crad = Math.max(state.tool.diameter / 2, Math.abs(Number(args[6]) || 6));
        const pa = Number(args[7]) || 0;
        const po = Number(args[8]) || 0;
        const sta = (Number(args[9]) || 0) * (Math.PI / 180);
        const mid = Math.max(1, Math.abs(Number(args[10]) || 4));
        const fal = Math.abs(Number(args[11]) || 0);
        const fald = Math.abs(Number(args[12]) || 0);
        const ffp1 = Number(args[13]) || 600;
        const ffd = Number(args[14]) || 250;
        const vari = Number(args[16]) || 21;
        const mida = Math.max(1.5, Math.abs(Number(args[17]) || state.tool.diameter * 0.55));
        const isFinish = (vari % 10) === 2;

        const targetZ = isFinish ? dp : dp + fald;
        const effL = leng - 2 * (state.tool.diameter / 2 + (isFinish ? 0 : fal));
        const effW = wid - 2 * (state.tool.diameter / 2 + (isFinish ? 0 : fal));
        if (effL <= 0 || effW <= 0) {
          addAlarm('error', 'POCKET', lineNo, `Błąd POCKET3: Średnica frezu (${state.tool.diameter} mm) jest zbyt duża dla kieszeni ${leng}x${wid} mm!`);
          return;
        }

        const rotPt = (lx, ly) => ({
          x: pa + lx * Math.cos(sta) - ly * Math.sin(sta),
          y: po + lx * Math.sin(sta) + ly * Math.cos(sta)
        });

        pushLinear(pa, po, rtp, true, lineNo, rawText);
        let zCur = rfp;
        while (zCur > targetZ + 1e-4) {
          const zNext = Math.max(targetZ, zCur - mid);
          // Wejście helikalne w środku
          state.feed = ffd;
          const hRad = Math.min(effL * 0.35, effW * 0.35, state.tool.diameter * 0.35);
          pushLinear(pa + hRad, po, zCur + 1, true, lineNo, rawText);
          const hSteps = 20;
          for (let h = 1; h <= hSteps; h++) {
            const a = (h / hSteps) * Math.PI * 2;
            const hz = zCur + ((zNext - zCur) * h) / hSteps;
            pushLinear(pa + hRad * Math.cos(a), po + hRad * Math.sin(a), hz, false, lineNo, rawText);
          }

          // Rozchodzące się pętle prostokątne z zaokrąglonymi narożami
          state.feed = ffp1;
          const maxOffset = Math.max(effL / 2, effW / 2);
          const rings = isFinish ? [1] : [];
          if (!isFinish) {
            const nRings = Math.max(1, Math.ceil(maxOffset / mida));
            for (let r = 1; r <= nRings; r++) rings.push(r / nRings);
          }
          rings.forEach((frac) => {
            const hx = (effL / 2) * frac;
            const hy = (effW / 2) * frac;
            const rc = Math.min(hx * 0.9, hy * 0.9, Math.max(0.5, (crad - state.tool.diameter / 2) * frac));
            const corners = [
              { cx: hx - rc, cy: -hy + rc, a0: -Math.PI / 2, a1: 0 },
              { cx: hx - rc, cy: hy - rc, a0: 0, a1: Math.PI / 2 },
              { cx: -hx + rc, cy: hy - rc, a0: Math.PI / 2, a1: Math.PI },
              { cx: -hx + rc, cy: -hy + rc, a0: Math.PI, a1: (3 * Math.PI) / 2 }
            ];
            const loopPts = [];
            corners.forEach((c) => {
              for (let k = 0; k <= 5; k++) {
                const a = c.a0 + ((c.a1 - c.a0) * k) / 5;
                loopPts.push(rotPt(c.cx + rc * Math.cos(a), c.cy + rc * Math.sin(a)));
              }
            });
            loopPts.push(loopPts[0]);
            loopPts.forEach((pt) => pushLinear(pt.x, pt.y, zNext, false, lineNo, rawText));
          });
          zCur = zNext;
        }
        pushLinear(pa, po, rtp, true, lineNo, rawText);
        return;
      }

      // 5. POCKET4 / POCKET2 — KIESZEŃ OKRĄGŁA
      if (name === 'POCKET4' || name === 'POCKET2') {
        const rtp = Number(args[0]) || 10;
        const rfp = Number(args[1]) || 0;
        const dp = Number(args[3]) || -10;
        const prad = Math.abs(Number(args[4]) || 20);
        const pa = Number(args[5]) || 0;
        const po = Number(args[6]) || 0;
        const mid = Math.max(1, Math.abs(Number(args[7]) || 4));
        const fal = Math.abs(Number(args[8]) || 0);
        const fald = Math.abs(Number(args[9]) || 0);
        const ffp1 = Number(args[10]) || 600;
        const ffd = Number(args[11]) || 240;
        const vari = Number(args[13]) || 21;
        const mida = Math.max(1.5, Math.abs(Number(args[14]) || state.tool.diameter * 0.55));
        const isFinish = (vari % 10) === 2;

        const maxR = prad - state.tool.diameter / 2 - (isFinish ? 0 : fal);
        if (maxR <= 0) {
          addAlarm('error', 'POCKET4', lineNo, `Błąd POCKET4: Promień kieszeni (${prad} mm) jest mniejszy niż promień frezu!`);
          return;
        }
        const targetZ = isFinish ? dp : dp + fald;
        pushLinear(pa, po, rtp, true, lineNo, rawText);
        let zCur = rfp;
        while (zCur > targetZ + 1e-4) {
          const zNext = Math.max(targetZ, zCur - mid);
          state.feed = ffd;
          const hRad = Math.min(maxR, state.tool.diameter * 0.35);
          pushLinear(pa + hRad, po, zCur + 1, true, lineNo, rawText);
          for (let h = 1; h <= 20; h++) {
            const a = (h / 20) * Math.PI * 2;
            pushLinear(pa + hRad * Math.cos(a), po + hRad * Math.sin(a), zCur + ((zNext - zCur) * h) / 20, false, lineNo, rawText);
          }
          state.feed = ffp1;
          // Spirala Archimedesa do pełnego promienia maxR
          const turns = Math.max(1, Math.ceil((maxR - hRad) / mida));
          const totalSteps = turns * 32;
          for (let s = 1; s <= totalSteps; s++) {
            const frac = s / totalSteps;
            const rCur = isFinish ? maxR : hRad + (maxR - hRad) * frac;
            const ang = frac * turns * Math.PI * 2;
            pushLinear(pa + rCur * Math.cos(ang), po + rCur * Math.sin(ang), zNext, false, lineNo, rawText);
          }
          // Pełny okrąg wyrównujący ściankę
          for (let s = 1; s <= 36; s++) {
            const ang = (s / 36) * Math.PI * 2;
            pushLinear(pa + maxR * Math.cos(ang), po + maxR * Math.sin(ang), zNext, false, lineNo, rawText);
          }
          zCur = zNext;
        }
        pushLinear(pa, po, rtp, true, lineNo, rawText);
        return;
      }

      // 6. SLOT1 — ROWKI PODŁUŻNE NA OKRĘGU
      if (name === 'SLOT1') {
        const rtp = Number(args[0]) || 10;
        const rfp = Number(args[1]) || 0;
        const dp = Number(args[3]) || -5;
        const num = Math.max(1, Math.min(24, Math.round(Number(args[5]) || 4)));
        const leng = Math.abs(Number(args[6]) || 20);
        const wid = Math.abs(Number(args[7]) || 10);
        const cpa = Number(args[8]) || 0;
        const cpo = Number(args[9]) || 0;
        const rad = Math.abs(Number(args[10]) || 35);
        const sta1 = Number(args[11]) || 0;
        const inda = Number(args[12]) || (360 / num);
        const ffp1 = Number(args[14]) || 500;
        const mid = Math.max(1, Math.abs(Number(args[15]) || 3));
        state.feed = ffp1;

        const halfStraight = Math.max(0.5, (leng - wid) / 2);
        const offR = Math.max(0, (wid - state.tool.diameter) / 2);

        for (let k = 0; k < num; k++) {
          const ang = ((sta1 + k * inda) * Math.PI) / 180;
          const rotS = (lx, ly) => ({
            x: cpa + (rad + lx) * Math.cos(ang) - ly * Math.sin(ang),
            y: cpo + (rad + lx) * Math.sin(ang) + ly * Math.cos(ang)
          });
          const pStart = rotS(-halfStraight, 0);
          pushLinear(pStart.x, pStart.y, rtp, true, lineNo, rawText);
          pushLinear(pStart.x, pStart.y, rfp + 1, true, lineNo, rawText);

          let zCur = rfp;
          while (zCur > dp + 1e-4) {
            zCur = Math.max(dp, zCur - mid);
            const pA = rotS(-halfStraight, 0);
            const pB = rotS(halfStraight, 0);
            pushLinear(pB.x, pB.y, zCur, false, lineNo, rawText);
            if (offR > 0.05) {
              for (let s = 0; s <= 8; s++) {
                const a = -Math.PI / 2 + (Math.PI * s) / 8;
                const pt = rotS(halfStraight + offR * Math.cos(a), offR * Math.sin(a));
                pushLinear(pt.x, pt.y, zCur, false, lineNo, rawText);
              }
              for (let s = 0; s <= 8; s++) {
                const a = Math.PI / 2 + (Math.PI * s) / 8;
                const pt = rotS(-halfStraight + offR * Math.cos(a), offR * Math.sin(a));
                pushLinear(pt.x, pt.y, zCur, false, lineNo, rawText);
              }
              const pClose = rotS(halfStraight, -offR);
              pushLinear(pClose.x, pClose.y, zCur, false, lineNo, rawText);
            } else {
              pushLinear(pA.x, pA.y, zCur, false, lineNo, rawText);
            }
          }
          pushLinear(state.x, state.y, rtp, true, lineNo, rawText);
        }
        return;
      }

      // 7. CYKLE TOKARSKIE: CYCLE951, CYCLE95, CYCLE97
      if (name === 'CYCLE951' && machineType === 'lathe') {
        const rStart = Math.abs(Number(args[0]) || blank.diameter) / 2;
        const zStart = Number(args[1]) || 0;
        const rEnd = Math.abs(Number(args[2]) || 24) / 2;
        const zEnd = Number(args[3]) || -30;
        const mid = Math.max(0.5, Math.abs(Number(args[7]) || 2));
        const falx = Math.abs(Number(args[8]) || 0);
        const falz = Math.abs(Number(args[9]) || 0);
        state.feed = Number(args[15]) || state.feed || 0.25;

        let rCur = rStart;
        const rTarget = rEnd + falx;
        while (rCur > rTarget + 1e-4) {
          rCur = Math.max(rTarget, rCur - mid);
          pushLinear(rCur, 0, zStart + 1.5, true, lineNo, rawText);
          pushLinear(rCur, 0, zEnd + falz, false, lineNo, rawText);
          pushLinear(rCur + 1.2, 0, zEnd + falz + 1.2, false, lineNo, rawText);
          pushLinear(rCur + 1.2, 0, zStart + 1.5, true, lineNo, rawText);
        }
        return;
      }

      if ((name === 'CYCLE95' || name === 'CYCLE952') && machineType === 'lathe') {
        const npp = String(args[0] || '').toUpperCase();
        const [startLbl, endLbl] = npp.split(':');
        const iStart = labels[startLbl];
        const iEnd = endLbl ? labels[endLbl] : undefined;
        if (iStart === undefined) {
          addAlarm('error', '14011', lineNo, `Alarm 14011: Nie znaleziono etykiety konturu "${startLbl}" dla CYCLE95!`);
          return;
        }
        // Zbierz punkty konturu podprogramu (R, Z)
        const savedX = state.x;
        const savedZ = state.z;
        const contourPts = [];
        const stopIdx = iEnd !== undefined ? iEnd : cleanLines.length - 1;
        let cx = state.x;
        let cz = 0;
        for (let idx = iStart + 1; idx <= stopIdx; idx++) {
          const cl = cleanLines[idx].clean;
          if (!cl || /^[A-Za-z_][A-Za-z0-9_]*\s*:/.test(cl)) continue;
          const mx = cl.match(/X\s*=\s*([^\s]+)|X([+-]?\d*\.?\d+)/i);
          const mz = cl.match(/Z\s*=\s*([^\s]+)|Z([+-]?\d*\.?\d+)/i);
          if (mx) cx = Math.abs(evalSinuExpr(mx[1] || mx[2], rVars)) / 2;
          if (mz) cz = evalSinuExpr(mz[1] || mz[2], rVars);
          if (mx || mz) contourPts.push({ r: cx, z: cz });
        }
        state.x = savedX;
        state.z = savedZ;
        if (contourPts.length < 2) return;

        const mid = Math.max(0.5, Math.abs(Number(args[1]) || 2.5));
        const falz = Math.abs(Number(args[2]) || 0.15);
        const falx = Math.abs(Number(args[3]) || 0.3);
        const ff1 = Number(args[5]) || 0.25;
        const ff3 = Number(args[7]) || 0.12;
        const vari = Number(args[8]) || 9;

        const stockR = blank.diameter / 2;
        const minR = Math.min(...contourPts.map((p) => p.r)) + falx;
        const zRight = contourPts[0].z;

        // Funkcja pomocnicza: dla danego promienia rPass znajdź pierwsze przecięcie z konturem w osi Z
        const findLimitZ = (rPass) => {
          for (let j = 0; j < contourPts.length - 1; j++) {
            const p1 = contourPts[j];
            const p2 = contourPts[j + 1];
            const r1 = p1.r + falx;
            const r2 = p2.r + falx;
            if ((r1 <= rPass && r2 >= rPass) || (r2 <= rPass && r1 >= rPass)) {
              if (Math.abs(r2 - r1) < 1e-5) return p1.z + falz;
              const t = (rPass - r1) / (r2 - r1);
              return p1.z + t * (p2.z - p1.z) + falz;
            }
          }
          return contourPts[contourPts.length - 1].z + falz;
        };

        if (vari <= 4 || vari >= 9) {
          state.feed = ff1;
          let rPass = stockR;
          while (rPass > minR + 1e-4) {
            rPass = Math.max(minR, rPass - mid);
            const zLim = findLimitZ(rPass);
            if (zLim < zRight - 0.1) {
              pushLinear(rPass, 0, zRight + 1.5, true, lineNo, rawText);
              pushLinear(rPass, 0, zLim, false, lineNo, rawText);
              pushLinear(rPass + 1.0, 0, zLim + 1.0, false, lineNo, rawText);
              pushLinear(rPass + 1.0, 0, zRight + 1.5, true, lineNo, rawText);
            }
          }
        }
        // Przejście wykańczające po konturze (dla VARI=5..12)
        if (vari >= 5) {
          state.feed = ff3;
          pushLinear(contourPts[0].r, 0, contourPts[0].z + 1.5, true, lineNo, rawText);
          contourPts.forEach((pt) => {
            pushLinear(pt.r, 0, pt.z, false, lineNo, rawText);
          });
          pushLinear(state.x + 2, 0, state.z, true, lineNo, rawText);
        }
        return;
      }

      if ((name === 'CYCLE97' || name === 'CYCLE99') && machineType === 'lathe') {
        if (state.spindleMode === 'G96') {
          addAlarm('error', 'THREAD', lineNo, `Błąd technologiczny: Gwintowanie CYCLE97 przy aktywnym G96! Użyj stałych obrotów G97!`);
        }
        const pit = Math.abs(Number(args[0]) || 2.0);
        const spl = Number(args[2]) || 0;
        const fpl = Number(args[3]) || -20;
        const dm1 = Math.abs(Number(args[4]) || 16) / 2;
        const dm2 = Math.abs(Number(args[5]) || args[4] || 16) / 2;
        const app = Math.abs(Number(args[6]) || 3);
        const rop = Math.abs(Number(args[7]) || 1);
        const tdep = Math.abs(Number(args[8]) || 0.613 * pit);
        const nrc = Math.max(2, Math.min(16, Math.round(Number(args[12]) || 6)));
        state.feed = pit;

        for (let p = 1; p <= nrc; p++) {
          const depth = tdep * Math.sqrt(p / nrc);
          pushLinear(dm1 + 2, 0, spl + app, true, lineNo, rawText);
          pushLinear(dm1 - depth, 0, spl + app, true, lineNo, rawText);
          pushLinear(dm2 - depth, 0, fpl - rop, false, lineNo, rawText);
          pushLinear(dm2 + 2, 0, fpl - rop, true, lineNo, rawText);
        }
        return;
      }
    }

    // GŁÓWNA PĘTLA WYKONAWCZA BLOKÓW G-CODE
    let pc = 0;
    let loopGuard = 0;
    let pendingCorner = null; // obsługa RND= / CHR= / CHF= między sąsiednimi G1

    while (pc < cleanLines.length && loopGuard++ < 4000) {
      const { lineNo, raw, clean } = cleanLines[pc];
      pc++;
      if (!clean) continue;

      // Omiń czyste etykiety
      let line = clean.replace(/^[/:]?\s*N\d+\s*/i, '').trim();
      const lblMatch = line.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*:\s*(.*)$/);
      if (lblMatch) {
        line = lblMatch[2].trim();
        if (!line) continue;
      }

      const upper = line.toUpperCase();

      // Koniec programu głównego M30 / M2 (zatrzymuje wykonywanie, by nie wejść w podprogramy za M30)
      if (/\bM0*(2|30)\b/.test(upper)) {
        state.spindleOn = false;
        break;
      }

      // Przypisanie zmiennych R (np. R1 = R2 + 10)
      const rAssign = upper.match(/^R(\d+)\s*=\s*(.+)$/);
      if (rAssign) {
        const val = evalSinuExpr(rAssign[2], rVars);
        if (Number.isNaN(val)) {
          addAlarm('error', '12080', lineNo, `Alarm 12080: Błędne wyrażenie przypisania zmiennej R${rAssign[1]}!`);
        } else {
          rVars[Number(rAssign[1])] = val;
        }
        continue;
      }

      // Skoki warunkowe IF ... GOTOB / GOTOF
      const ifGoto = upper.match(/^IF\s+(.+?)\s+(GOTOB|GOTOF)\s+([A-Z_][A-Z0-9_]*)$/);
      if (ifGoto) {
        const condMatch = ifGoto[1].match(/^(.+?)(<=|>=|<>|==|<|>)(.+)$/);
        if (condMatch) {
          const lv = evalSinuExpr(condMatch[1], rVars);
          const rv = evalSinuExpr(condMatch[3], rVars);
          const op = condMatch[2];
          let ok = false;
          if (op === '<') ok = lv < rv;
          else if (op === '>') ok = lv > rv;
          else if (op === '<=') ok = lv <= rv;
          else if (op === '>=') ok = lv >= rv;
          else if (op === '==') ok = Math.abs(lv - rv) < 1e-6;
          else if (op === '<>') ok = Math.abs(lv - rv) >= 1e-6;
          if (ok && labels[ifGoto[3]] !== undefined) {
            pc = labels[ifGoto[3]];
          }
        }
        continue;
      }

      // Odwołanie lub modalne wywołanie cyklu MCALL
      if (/^MCALL\s*$/.test(upper)) {
        state.mcall = null;
        continue;
      }
      const mcallMatch = upper.match(/^MCALL\s+([A-Z0-9_]+)\s*\((.*)\)\s*$/);
      if (mcallMatch) {
        state.mcall = { name: mcallMatch[1], argsStr: mcallMatch[2], lineNo };
        continue;
      }

      // Instrukcja definicji półfabrykatu Sinumerik Operate WORKPIECE(...) — odczytywana automatycznie przed kompilacją
      if (/^WORKPIECE\s*\(/i.test(line)) {
        continue;
      }

      // Bezpośrednie wywołanie cyklu np. POCKET3(...), HOLES2(...), CYCLE95(...)
      const cycMatch = line.match(/^([A-Za-z0-9_]+)\s*\((.*)\)\s*$/);
      if (cycMatch) {
        executeCycle(cycMatch[1], cycMatch[2], lineNo, raw);
        continue;
      }

      // Transformacje TRANS / ATRANS / ROT / AROT
      if (/^TRANS\s*$/.test(upper)) {
        state.transX = 0; state.transY = 0; state.transZ = 0; state.rotDeg = 0;
        continue;
      }
      if (/^(TRANS|ATRANS)\b/.test(upper)) {
        const isAdd = upper.startsWith('ATRANS');
        const txm = upper.match(/X([+-]?\d*\.?\d+)/);
        const tym = upper.match(/Y([+-]?\d*\.?\d+)/);
        const tzm = upper.match(/Z([+-]?\d*\.?\d+)/);
        state.transX = (isAdd ? state.transX : 0) + (txm ? Number(txm[1]) : 0);
        state.transY = (isAdd ? state.transY : 0) + (tym ? Number(tym[1]) : 0);
        state.transZ = (isAdd ? state.transZ : 0) + (tzm ? Number(tzm[1]) : 0);
        continue;
      }
      if (/^(ROT|AROT)\b/.test(upper)) {
        const isAdd = upper.startsWith('AROT');
        const rpl = upper.match(/RPL\s*=\s*([+-]?\d*\.?\d+)/);
        if (rpl) state.rotDeg = (isAdd ? state.rotDeg : 0) + Number(rpl[1]);
        continue;
      }

      // Wybór narzędzia T="NAZWA" lub T01
      const tNamed = line.match(/T\s*=\s*"([^"]+)"/i);
      const tNum = !tNamed ? upper.match(/\bT(\d+)\b/) : null;
      if (tNamed || tNum) {
        const token = tNamed ? tNamed[1] : `T${tNum[1]}`;
        state.tool = resolveToolSpec(token);
      }

      // DIAMON / DIAMOF / DIAM90
      if (/\bDIAMON\b/.test(upper)) state.diamMode = 'DIAMON';
      if (/\bDIAMOF\b/.test(upper)) state.diamMode = 'DIAMOF';
      if (/\bDIAM90\b/.test(upper)) state.diamMode = 'DIAM90';

      // Limit obrotów LIMS=... lub G26 S...
      const limsM = upper.match(/LIMS\s*=\s*(\d+(\.\d+)?)/);
      if (limsM) {
        state.hasLims = true;
        state.lims = Number(limsM[1]);
      }
      if (/\bG26\b/.test(upper)) {
        const sm = upper.match(/S(\d+(\.\d+)?)/);
        state.hasLims = true;
        if (sm) state.lims = Number(sm[1]);
        continue;
      }

      // Postój czasowy G4 / G04 (nie przesuwa osi!)
      if (/\bG0?4\b/.test(upper)) continue;

      // Parsowanie G-kodów w linii
      const gMatches = upper.match(/\bG(\d+)\b/g) || [];
      let isPolarOrigin = false;
      gMatches.forEach((gm) => {
        const gNum = Number(gm.slice(1));
        if (gNum === 0) state.motion = 'G0';
        else if (gNum === 1) state.motion = 'G1';
        else if (gNum === 32 || gNum === 33) state.motion = 'G33';
        else if (gNum === 2) state.motion = 'G2';
        else if (gNum === 3) state.motion = 'G3';
        else if (gNum === 17 || gNum === 18 || gNum === 19) state.plane = `G${gNum}`;
        else if (gNum === 40 || gNum === 41 || gNum === 42) state.comp = `G${gNum}`;
        else if (gNum === 90) state.abs = true;
        else if (gNum === 91) state.abs = false;
        else if (gNum === 94 || gNum === 95) state.feedMode = `G${gNum}`;
        else if (gNum === 96 || gNum === 97) state.spindleMode = `G${gNum}`;
        else if (gNum === 111) isPolarOrigin = true;
      });
      if (/\bCIP\b/.test(upper)) state.motion = 'CIP';

      // Sprawdź błąd G41/G42 w bloku G2/G3!
      if ((/\bG41\b/.test(upper) || /\bG42\b/.test(upper)) && (state.motion === 'G2' || state.motion === 'G3')) {
        addAlarm('error', '10750', lineNo, `Alarm 10750: Niedozwolona aktywacja kompensacji ${state.comp} w bloku kołowym ${state.motion}! Użyj G0 lub G1.`);
      }

      // Wrzeciono S i M3/M4/M5
      const sMatch = upper.match(/\bS\s*=?\s*(\d+(\.\d+)?)/);
      if (sMatch) {
        const sv = Number(sMatch[1]);
        if (state.spindleMode === 'G96') {
          state.vc = sv;
          const rMm = Math.max(2, Math.abs(state.x));
          state.rpm = Math.min(state.lims, Math.round((1000 * sv) / (2 * Math.PI * rMm)));
        } else {
          state.rpm = sv;
        }
      }
      if (/\bM0?[34]\b/.test(upper)) state.spindleOn = true;
      if (/\bM0?5\b/.test(upper)) state.spindleOn = false;

      // Posuw F
      const fMatch = upper.match(/\bF\s*=?\s*(\d+(\.\d+)?)/);
      if (fMatch) state.feed = Number(fMatch[1]);

      // RNDM=
      const rndmMatch = upper.match(/RNDM\s*=\s*(\d+(\.\d+)?)/);
      if (rndmMatch) state.rndModal = Number(rndmMatch[1]);

      // Odczyt współrzędnych osi (z obsługą AC(...) / IC(...) / =R1)
      function readCoord(axisLetter, curVal, isLatheDiamAxis) {
        const reEq = new RegExp(`\\b${axisLetter}\\s*=\\s*(AC|IC)\\s*\\(([^)]+)\\)`, 'i');
        const mAcIc = line.match(reEq);
        if (mAcIc) {
          const mode = mAcIc[1].toUpperCase();
          const v = evalSinuExpr(mAcIc[2], rVars);
          if (Number.isNaN(v)) return null;
          if (mode === 'AC') return isLatheDiamAxis && state.diamMode !== 'DIAMOF' ? v / 2 : v;
          return curVal + (isLatheDiamAxis && state.diamMode === 'DIAMON' ? v / 2 : v);
        }
        const reVar = new RegExp(`\\b${axisLetter}\\s*=\\s*([^\\s]+)`, 'i');
        const mVar = line.match(reVar);
        if (mVar) {
          const v = evalSinuExpr(mVar[1], rVars);
          if (Number.isNaN(v)) return null;
          if (state.abs) return isLatheDiamAxis && state.diamMode !== 'DIAMOF' ? v / 2 : v;
          return curVal + (isLatheDiamAxis && state.diamMode === 'DIAMON' ? v / 2 : v);
        }
        const reStd = new RegExp(`\\b${axisLetter}([+-]?\\d*\\.?\\d+)`, 'i');
        const mStd = line.match(reStd);
        if (mStd && mStd[1] !== '' && mStd[1] !== '+' && mStd[1] !== '-') {
          const v = Number(mStd[1]);
          if (state.abs) return isLatheDiamAxis && state.diamMode !== 'DIAMOF' ? v / 2 : v;
          return curVal + (isLatheDiamAxis && state.diamMode === 'DIAMON' ? v / 2 : v);
        }
        return null;
      }

      const xRead = readCoord('X', state.x - state.transX, machineType === 'lathe');
      const yRead = readCoord('Y', state.y - state.transY, false);
      const zRead = readCoord('Z', state.z - state.transZ, false);

      // Biegun G111 X... Y...
      if (isPolarOrigin) {
        if (xRead !== null) state.polarX = xRead;
        if (yRead !== null) state.polarY = yRead;
        continue;
      }

      // Współrzędne biegunowe AP= i RP=
      const apMatch = upper.match(/\bAP\s*=\s*([+-]?\d*\.?\d+)/);
      const rpMatch = upper.match(/\bRP\s*=\s*([+-]?\d*\.?\d+)/);
      let targetX = state.x;
      let targetY = state.y;
      let targetZ = zRead !== null ? zRead + state.transZ : state.z;
      let hasMove = xRead !== null || yRead !== null || zRead !== null || Boolean(apMatch || rpMatch);

      if (apMatch || rpMatch) {
        if (apMatch) state.polarAP = Number(apMatch[1]);
        if (rpMatch) state.polarRP = Number(rpMatch[1]);
        const rad = (state.polarAP * Math.PI) / 180;
        const w = toWorldXY(state.polarX + state.polarRP * Math.cos(rad), state.polarY + state.polarRP * Math.sin(rad));
        targetX = w.x;
        targetY = w.y;
      } else if (xRead !== null || yRead !== null) {
        if (machineType === 'lathe') {
          targetX = xRead !== null ? xRead : state.x;
          targetY = 0;
        } else {
          const lx = xRead !== null ? xRead : (state.x - state.transX);
          const ly = yRead !== null ? yRead : (state.y - state.transY);
          const w = toWorldXY(lx, ly);
          targetX = w.x;
          targetY = w.y;
        }
      }

      // Obsługa ANG= dla linii pod kątem, gdy podano tylko jedną oś
      const angMatch = upper.match(/\bANG\s*=\s*([+-]?\d*\.?\d+)/);
      if (angMatch && state.motion === 'G1') {
        const angRad = (Number(angMatch[1]) * Math.PI) / 180;
        if (machineType === 'lathe') {
          if (xRead !== null && zRead === null && Math.abs(Math.sin(angRad)) > 1e-4) {
            targetZ = state.z + ((targetX - state.x) / Math.tan(angRad));
          } else if (zRead !== null && xRead === null) {
            targetX = state.x + (targetZ - state.z) * Math.tan(angRad);
          }
        } else {
          if (xRead !== null && yRead === null) {
            targetY = state.y + (targetX - state.x) * Math.tan(angRad);
          } else if (yRead !== null && xRead === null && Math.abs(Math.tan(angRad)) > 1e-4) {
            targetX = state.x + (targetY - state.y) / Math.tan(angRad);
          }
        }
        hasMove = true;
      }

      // Weryfikacja nieznanej składni jeśli linia nie zawiera żadnego rozpoznanego słowa NC
      if (!hasMove && gMatches.length === 0 && !tNamed && !tNum && !sMatch && !fMatch && !/\bM\d+\b/.test(upper) && !rndmMatch) {
        addAlarm('error', '12080', lineNo, `Alarm 12080: Nierozpoznana instrukcja lub błąd składni w bloku: "${clean}"`);
        continue;
      }

      if (!hasMove) continue;

      // Jeśli poprzedni odcinek G1 miał RND= lub CHR=/CHF=, wstaw wyokrąglenie/fazkę na narożu!
      const rndMatch = upper.match(/\bRND\s*=\s*(\d+(\.\d+)?)/);
      const chrMatch = upper.match(/\bCHR\s*=\s*(\d+(\.\d+)?)/);
      const chfMatch = upper.match(/\bCHF\s*=\s*(\d+(\.\d+)?)/);

      if (pendingCorner && state.motion === 'G1' && segments.length > 0) {
        const prevSeg = segments[segments.length - 1];
        const v1x = prevSeg.x2 - prevSeg.x1;
        const v1y = machineType === 'lathe' ? (prevSeg.z2 - prevSeg.z1) : (prevSeg.y2 - prevSeg.y1);
        const v2x = targetX - prevSeg.x2;
        const v2y = machineType === 'lathe' ? (targetZ - prevSeg.z2) : (targetY - prevSeg.y2);
        const len1 = Math.hypot(v1x, v1y);
        const len2 = Math.hypot(v2x, v2y);
        const trimDist = Math.min(pendingCorner.val, len1 * 0.45, len2 * 0.45);
        if (trimDist > 0.05 && len1 > 0.1 && len2 > 0.1) {
          // Cofnij koniec poprzedniego odcinka o trimDist
          const ux1 = v1x / len1, uy1 = v1y / len1;
          const ux2 = v2x / len2, uy2 = v2y / len2;
          const pTrim1X = prevSeg.x2 - ux1 * trimDist;
          const pTrim1Y = (machineType === 'lathe' ? prevSeg.z2 : prevSeg.y2) - uy1 * trimDist;
          const pTrim2X = prevSeg.x2 + ux2 * trimDist;
          const pTrim2Y = (machineType === 'lathe' ? prevSeg.z2 : prevSeg.y2) + uy2 * trimDist;

          const cornerOrigX = prevSeg.x2;
          const cornerOrigY = machineType === 'lathe' ? prevSeg.z2 : prevSeg.y2;

          prevSeg.x2 = pTrim1X;
          if (machineType === 'lathe') prevSeg.z2 = pTrim1Y; else prevSeg.y2 = pTrim1Y;
          state.x = prevSeg.x2; state.y = prevSeg.y2; state.z = prevSeg.z2;

          if (pendingCorner.type === 'CHR') {
            if (machineType === 'lathe') pushLinear(pTrim2X, 0, pTrim2Y, false, lineNo, raw);
            else pushLinear(pTrim2X, pTrim2Y, targetZ, false, lineNo, raw);
          } else {
            // Krzywa Beziera 2. stopnia (dokładna aproksymacja łuku stycznego naroża)
            for (let b = 1; b <= 8; b++) {
              const t = b / 8;
              const bx = (1 - t) * (1 - t) * pTrim1X + 2 * (1 - t) * t * cornerOrigX + t * t * pTrim2X;
              const by = (1 - t) * (1 - t) * pTrim1Y + 2 * (1 - t) * t * cornerOrigY + t * t * pTrim2Y;
              if (machineType === 'lathe') pushLinear(bx, 0, by, false, lineNo, raw);
              else pushLinear(bx, by, targetZ, false, lineNo, raw);
            }
          }
        }
        pendingCorner = null;
      } else {
        pendingCorner = null;
      }

      if (state.motion === 'G0') {
        pushLinear(targetX, targetY, targetZ, true, lineNo, raw);
        if (state.mcall) {
          executeCycle(state.mcall.name, state.mcall.argsStr, lineNo, raw);
        }
      } else if (state.motion === 'G1') {
        pushLinear(targetX, targetY, targetZ, false, lineNo, raw);
        if (rndMatch) pendingCorner = { type: 'RND', val: Number(rndMatch[1]) };
        else if (chrMatch) pendingCorner = { type: 'CHR', val: Number(chrMatch[1]) };
        else if (chfMatch) pendingCorner = { type: 'CHR', val: Number(chfMatch[1]) * 0.707 };
        else if (state.rndModal > 0) pendingCorner = { type: 'RND', val: state.rndModal };
      } else if (state.motion === 'G33') {
        if (state.spindleMode === 'G96') {
          addAlarm('error', 'THREAD', lineNo, `Błąd technologiczny: Gwintowanie G33/G32 przy aktywnym G96! Użyj stałych obrotów G97!`);
        }
        const pitchM = upper.match(/\b[KIF]\s*=?\s*(\d+(\.\d+)?)/);
        if (pitchM) state.feed = Number(pitchM[1]);
        pushLinear(targetX, targetY, targetZ, false, lineNo, raw);
      } else if (state.motion === 'G2' || state.motion === 'G3') {
        const im = upper.match(/\bI([+-]?\d*\.?\d+)/);
        const jm = upper.match(/\bJ([+-]?\d*\.?\d+)/);
        const km = upper.match(/\bK([+-]?\d*\.?\d+)/);
        const crm = upper.match(/\bCR\s*=\s*([+-]?\d*\.?\d+)/);
        const iVal = im ? Number(im[1]) : 0;
        const jVal = machineType === 'lathe' ? (km ? Number(km[1]) : 0) : (jm ? Number(jm[1]) : 0);
        const crVal = crm ? Number(crm[1]) : NaN;
        pushArc2D(targetX, targetY, targetZ, state.motion === 'G2', iVal, jVal, crVal, lineNo, raw);
      } else if (state.motion === 'CIP') {
        pushLinear(targetX, targetY, targetZ, false, lineNo, raw);
      }
    }

    return { segments, alarms };
  }

  // Odczyt komendy WORKPIECE(...) bezpośrednio z nagłówka programu Sinumerik Operate / SinuTrain!
  function parseWorkpieceFromCode(code) {
    const m = String(code || '').match(/^\s*WORKPIECE\s*\(([^)]*)\)/im);
    if (!m) return null;
    const rawArgs = m[1].split(',').map((s) => s.trim().replace(/^["']|["']$/g, ''));
    const shapeRaw = (rawArgs[3] || '').toUpperCase();
    const za = Number(rawArgs[5]);
    const zi = Number(rawArgs[6]);
    const zb = Number(rawArgs[7]);
    const p8 = Number(rawArgs[8]);
    const p9 = Number(rawArgs[9]);
    const p10 = Number(rawArgs[10]);
    const p11 = Number(rawArgs[11]);

    const zTop = Number.isFinite(za) ? za : 0;
    const zBot = Number.isFinite(zi) ? (zi < zTop ? zi : zTop - Math.abs(zi || 25)) : zTop - 25;
    const heightOrLen = Math.max(4, Math.abs(zTop - zBot));

    if (shapeRaw === 'BOX') {
      const x0 = Number.isFinite(p8) ? p8 : -50;
      const y0 = Number.isFinite(p9) ? p9 : -40;
      const x1 = Number.isFinite(p10) ? p10 : 50;
      const y1 = Number.isFinite(p11) ? p11 : 40;
      return {
        targetMode: 'mill',
        millBlank: {
          shape: 'box',
          ox: Math.min(x0, x1),
          oy: Math.min(y0, y1),
          lx: Math.max(10, Math.abs(x1 - x0)),
          ly: Math.max(10, Math.abs(y1 - y0)),
          lz: heightOrLen,
          oz: Math.min(zTop, zBot)
        }
      };
    }
    if (shapeRaw === 'RECTANGLE') {
      const w = Math.max(10, Math.abs(p8 || 100));
      const l = Math.max(10, Math.abs(p9 || 80));
      return {
        targetMode: 'mill',
        millBlank: {
          shape: 'box',
          ox: -w / 2,
          oy: -l / 2,
          lx: w,
          ly: l,
          lz: heightOrLen,
          oz: Math.min(zTop, zBot)
        }
      };
    }
    if (shapeRaw === 'PIPE') {
      const xa = Math.max(10, Math.abs(p8 || 60));
      const xi = Math.max(0, Math.min(xa - 2, Math.abs(p9 || 24)));
      return {
        targetMode: 'lathe',
        latheBlank: {
          shape: 'pipe',
          diameter: xa,
          innerDiameter: xi,
          length: Math.max(15, heightOrLen),
          zFront: zTop,
          zClamp: Number.isFinite(zb) ? zb : (zTop - heightOrLen + 16)
        }
      };
    }
    if (shapeRaw === 'CYLINDER') {
      const modeCode = Number(rawArgs[4]) || 0;
      const d = Math.max(10, Math.abs(p8 || 60));
      // W Sinumeriku modeCode=64/112 lub G17 w kodzie oznacza krążek na frezarce, 192 lub G18 oznacza wałek tokarski
      const hasG18 = /\bG18\b|\bDIAMON\b|\bCYCLE9[457]\b|\bG33\b/i.test(code);
      if (modeCode === 192 || (modeCode !== 64 && hasG18)) {
        return {
          targetMode: 'lathe',
          latheBlank: {
            shape: 'cylinder',
            diameter: d,
            innerDiameter: 0,
            length: Math.max(15, heightOrLen),
            zFront: zTop,
            zClamp: Number.isFinite(zb) ? zb : (zTop - heightOrLen + 16)
          }
        };
      }
      return {
        targetMode: 'mill',
        millBlank: {
          shape: 'cylinder',
          diameter: d,
          ox: -d / 2,
          oy: -d / 2,
          lx: d,
          ly: d,
          lz: heightOrLen,
          oz: Math.min(zTop, zBot)
        }
      };
    }
    return null;
  }

  // ==========================================================================
  // SILNIK SCENY WEBGL 3D (THREE.JS) Z USUWANIA MATERIAŁU NA ŻYWO
  // ==========================================================================
  let simInstance = null;

  function mountSimulatorUI(container, initialPayload) {
    if (simInstance && simInstance.destroy) {
      simInstance.destroy();
      simInstance = null;
    }

    const init = initialPayload && initialPayload.code ? initialPayload : null;
    const activeDemo = init
      ? { code: init.code, machineType: init.mode || 'mill', blank: init.blank || null }
      : DEMO_PROGRAMS[0];

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">🧊 Bryłowy Symulator 3D G-Code (Sinumerik)</h1>
          <p class="page-desc">Symulacja usuwania materiału 3D w czasie rzeczywistym dla frezarek i tokarek CNC ze sprawdzaniem składni Sinumerika, cyklami (CYCLE81–97, POCKET3/4, SLOT1, HOLES2) oraz detekcją kolizji szybkiego ruchu G0.</p>
        </div>
        <div style="display:flex; gap:0.45rem; flex-wrap:wrap; align-items:center;">
          <div class="seg-group" id="simModeSeg">
            <button class="seg-btn active" data-mode="mill">🟦 Frezarka 3-Osiowa (Bryła)</button>
            <button class="seg-btn" data-mode="lathe">🔄 Tokarka CNC (Wałek / Rura 3D)</button>
          </div>
          <button class="btn btn-sm btn-primary" id="btnOpenBlankGen" title="Generator bryły półfabrykatu WORKPIECE jak w Sinumerik Operate">📦 Półfabrykat (WORKPIECE)</button>
          <button class="btn btn-sm btn-secondary" id="btnOpenToolPicker" title="Wybierz i wstaw narzędzie z magazynu lub listy SinuTrain">🔧 Narzędzie (T=...)</button>
        </div>
      </div>

      <!-- Pasek wyboru, dodawania, nadpisywania i usuwania własnych programów + półfabrykat -->
      <div class="card" style="margin-bottom:1rem; padding:0.8rem 1rem;">
        <div style="display:flex; flex-wrap:wrap; gap:0.55rem; align-items:end; margin-bottom:0.65rem; padding-bottom:0.65rem; border-bottom:1px solid var(--border-color);">
          <div class="form-group" style="flex:1; min-width:250px;">
            <label class="form-label">📂 Biblioteka programów (Szkoleniowe + Twoje zapisane programy)</label>
            <select class="form-select" id="simPresetSelect"></select>
          </div>
          <button class="btn btn-sm" id="btnNewSimProg" title="Wyczyść edytor i utwórz nowy szablon programu NC">＋ Nowy pusty</button>
          <button class="btn btn-sm btn-secondary" id="btnSaveSimProg" title="Zapisz bieżący kod pod nową nazwą w Twojej bibliotece">💾 Zapisz jako nowy</button>
          <button class="btn btn-sm btn-primary" id="btnOverwriteSimProg" style="display:none;" title="Zapisz zmiany w aktualnie wybranym Twoim programie">💾 Nadpisz</button>
          <button class="btn btn-sm btn-danger" id="btnDeleteSimProg" style="display:none;" title="Usuń wybrany własny program z listy">🗑️ Usuń program</button>
        </div>

        <div style="display:flex; flex-wrap:wrap; gap:0.65rem; align-items:end;">
          <div id="simBlankInputs" style="display:flex; gap:0.5rem; flex-wrap:wrap; align-items:end; flex:1;"></div>
          <button class="btn btn-primary" id="btnCompileRun">▶ Przelicz & Symuluj</button>
          <button class="btn" id="btnInstantEnd" title="Natychmiast pokaż gotowy detal po całej obróbce">⏭ Gotowy detal (100%)</button>
          <button class="btn" id="btnResetStock" title="Przywróć nienaruszony półfabrykat">↺ Reset bryły</button>
        </div>
      </div>

      <div class="sim-layout">
        <!-- LEWA KOLUMNA: EDYTOR KODU + DIAGNOSTYKA ALARMÓW -->
        <div style="display:flex; flex-direction:column; gap:0.85rem;">
          <div class="gcode-editor-wrap">
            <div style="background:var(--bg-surface-2); padding:0.5rem 0.85rem; display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid var(--border-color); font-size:0.8rem;">
              <span style="font-weight:700;">📝 Edytor kodu Sinumerik (.MPF)</span>
              <span id="simActiveLineBadge" class="badge badge-mono">Linia: —</span>
            </div>
            <textarea id="simCodeInput" class="gcode-textarea" spellcheck="false">${activeDemo.code}</textarea>
            <div style="background:var(--bg-surface); padding:0.45rem 0.8rem; border-top:1px solid var(--border-color); font-size:0.76rem; color:var(--text-muted); display:flex; justify-content:space-between; flex-wrap:wrap; gap:0.4rem;">
              <span id="simCurrentBlockText" class="form-mono">Gotowy do symulacji</span>
              <span id="simStatsText">Segmenty: 0</span>
            </div>
          </div>

          <!-- Panel sterowania odtwarzaniem (jak na pulpicie MCP!) -->
          <div class="card" style="padding:0.8rem;">
            <div style="display:flex; flex-wrap:wrap; gap:0.45rem; align-items:center; margin-bottom:0.65rem;">
              <button class="btn btn-primary btn-sm" id="btnSimPlayPause">⏸ Pauza / Start</button>
              <button class="btn btn-sm" id="btnSimStep">🔂 Krok (Single Block)</button>
              <div style="margin-left:auto; display:flex; align-items:center; gap:0.4rem; font-size:0.78rem;">
                <span>Prędkość:</span>
                <select id="simSpeedSelect" class="form-select" style="padding:0.25rem 0.5rem; font-size:0.78rem;">
                  <option value="0.3">0.3× (Dokładnie)</option>
                  <option value="1" selected>1× (Normalnie)</option>
                  <option value="3">3× (Szybko)</option>
                  <option value="8">8× (Turbo)</option>
                  <option value="25">25× (Błyskawicznie)</option>
                </select>
              </div>
            </div>
            <input type="range" id="simProgressRange" min="0" max="1000" value="0" style="width:100%; accent-color:var(--accent-primary);" />
            <div style="display:flex; gap:0.9rem; flex-wrap:wrap; margin-top:0.5rem; font-size:0.78rem; color:var(--text-muted);">
              <label style="display:flex; align-items:center; gap:0.3rem; cursor:pointer;"><input type="checkbox" id="chkShowPath" checked /> Ścieżka narzędzia (G0/G1)</label>
              <label style="display:flex; align-items:center; gap:0.3rem; cursor:pointer;"><input type="checkbox" id="chkShowTool" checked /> Narzędzie 3D</label>
              <label style="display:flex; align-items:center; gap:0.3rem; cursor:pointer;" id="lblLatheCutaway" hidden><input type="checkbox" id="chkLatheCutaway" checked /> Przekrój 270° (podgląd wiercenia wewn.)</label>
            </div>
          </div>

          <!-- Lista Alarmów i Diagnostyki Sinumerik -->
          <div class="card" style="padding:0.85rem;">
            <div class="card-title" style="margin-bottom:0.35rem; font-size:0.92rem;">
              <span>🚨 Diagnostyka Składni & Kolizji Sinumerik</span>
              <span id="simAlarmCount" class="badge">0 alarmów</span>
            </div>
            <div id="simAlarmContainer" class="sim-alarm-list"></div>
          </div>
        </div>

        <!-- PRAWA KOLUMNA: OKNO WEBGL 3D + DRO -->
        <div class="sim-viewport-card">
          <div class="sim-canvas-container" id="simCanvasHost">
            <div class="sim-hud-dro">
              <div style="font-size:0.68rem; color:#94a3b8; margin-bottom:0.25rem; display:flex; justify-content:space-between;">
                <span>SINUMERIK WCS (G54)</span>
                <span id="droMotionTag" style="color:#38bdf8; font-weight:700;">G0</span>
              </div>
              <div class="dro-axis dro-x"><span id="droLabelX">X:</span> <span id="droValX">0.000 mm</span></div>
              <div class="dro-axis dro-y" id="droRowY"><span>Y:</span> <span id="droValY">0.000 mm</span></div>
              <div class="dro-axis dro-z"><span>Z:</span> <span id="droValZ">35.000 mm</span></div>
              <div style="border-top:1px solid rgba(148,163,184,0.25); margin-top:0.35rem; padding-top:0.3rem; font-size:0.72rem; color:#cbd5e1;">
                <div>T: <strong id="droValTool" style="color:#ffffff;">FREZ_12</strong></div>
                <div>F: <span id="droValF">0</span> | S: <span id="droValS">0</span> rpm</div>
              </div>
            </div>

            <div class="sim-hud-views">
              <button class="btn btn-sm" data-cam="iso">ISO 3D</button>
              <button class="btn btn-sm" data-cam="top">GÓRA (XY)</button>
              <button class="btn btn-sm" data-cam="front">PRZÓD (XZ)</button>
              <button class="btn btn-sm" data-cam="side">BOK (YZ)</button>
            </div>
          </div>
          <div style="padding:0.55rem 0.9rem; background:var(--bg-surface); border-top:1px solid var(--border-color); font-size:0.76rem; color:var(--text-muted); display:flex; justify-content:space-between; flex-wrap:wrap; gap:0.5rem;">
            <span>🖱️ Lewy przycisk: Obrót 3D | Prawy przycisk (lub Shift+Lewy): Przesuwanie | Rolka: Zoom</span>
            <span>🟠 Przerywana = Ruch szybki G0 | 🔵 Ciągła = Ruch skrawający G1/G2/G3</span>
          </div>
        </div>
      </div>
    `;

    // Konfiguracja stanu symulatora
    let machineMode = activeDemo.machineType || 'mill';
    let millBlank = machineMode === 'mill' && activeDemo.blank ? { shape: 'box', ...activeDemo.blank } : { shape: 'box', ...DEMO_PROGRAMS[0].blank };
    let latheBlank = machineMode === 'lathe' && activeDemo.blank ? { shape: 'cylinder', innerDiameter: 0, ...activeDemo.blank } : { shape: 'cylinder', diameter: 56, innerDiameter: 0, length: 85, zFront: 1 };
    container.querySelectorAll('#simModeSeg .seg-btn').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-mode') === machineMode);
    });

    const presetSel = container.querySelector('#simPresetSelect');
    const codeInput = container.querySelector('#simCodeInput');
    const blankInputsHost = container.querySelector('#simBlankInputs');
    const alarmContainer = container.querySelector('#simAlarmContainer');
    const alarmCountBadge = container.querySelector('#simAlarmCount');
    const canvasHost = container.querySelector('#simCanvasHost');
    const progressRange = container.querySelector('#simProgressRange');

    function populatePresets() {
      const userSaved = (window.CNCState.get().savedPrograms || []);
      let html = init ? `<option value="__init" selected>— Przykład przekazany z encyklopedii cykli —</option>` : '';
      html += `<optgroup label="Gotowe programy szkoleniowe i demonstracyjne">`;
      DEMO_PROGRAMS.forEach((d) => {
        html += `<option value="${d.id}">${d.name}</option>`;
      });
      html += `</optgroup>`;
      if (userSaved.length > 0) {
        html += `<optgroup label="Twoje zapisane programy (Zsynchronizowane)">`;
        userSaved.forEach((u) => {
          html += `<option value="user:${u.id}">⭐ [${u.machineType === 'lathe' ? 'Tokarka' : 'Frezarka'}] ${u.name}</option>`;
        });
        html += `</optgroup>`;
      }
      presetSel.innerHTML = html;
      updateUserProgramActionButtons();
    }

    function updateUserProgramActionButtons() {
      const isUserProg = String(presetSel.value || '').startsWith('user:');
      const btnOw = container.querySelector('#btnOverwriteSimProg');
      const btnDel = container.querySelector('#btnDeleteSimProg');
      if (btnOw) btnOw.style.display = isUserProg ? 'inline-flex' : 'none';
      if (btnDel) btnDel.style.display = isUserProg ? 'inline-flex' : 'none';
    }

    function renderBlankControls() {
      const lblCutaway = container.querySelector('#lblLatheCutaway');
      const droRowY = container.querySelector('#droRowY');
      const droLabelX = container.querySelector('#droLabelX');

      if (machineMode === 'mill') {
        lblCutaway.hidden = true;
        droRowY.style.display = 'flex';
        droLabelX.textContent = 'X:';
        const isCyl = millBlank.shape === 'cylinder';
        blankInputsHost.innerHTML = `
          <div class="form-group">
            <label class="form-label">Kształt</label>
            <select id="inMillShape" class="form-select" style="padding:0.38rem 0.5rem; font-size:0.8rem;">
              <option value="box" ${!isCyl ? 'selected' : ''}>Kostka (BOX)</option>
              <option value="cylinder" ${isCyl ? 'selected' : ''}>Walec (CYLINDER)</option>
            </select>
          </div>
          ${isCyl ? `
            <div class="form-group"><label class="form-label">Średnica ØXA</label><input type="number" id="inMillDia" class="form-input form-mono" style="width:86px; padding:0.38rem;" value="${millBlank.lx}" /></div>
          ` : `
            <div class="form-group"><label class="form-label">Dł. X</label><input type="number" id="inBx" class="form-input form-mono" style="width:68px; padding:0.38rem;" value="${millBlank.lx}" /></div>
            <div class="form-group"><label class="form-label">Szer. Y</label><input type="number" id="inBy" class="form-input form-mono" style="width:68px; padding:0.38rem;" value="${millBlank.ly}" /></div>
            <div class="form-group"><label class="form-label">Pocz. X0</label><input type="number" id="inOx" class="form-input form-mono" style="width:68px; padding:0.38rem;" value="${millBlank.ox}" /></div>
            <div class="form-group"><label class="form-label">Pocz. Y0</label><input type="number" id="inOy" class="form-input form-mono" style="width:68px; padding:0.38rem;" value="${millBlank.oy}" /></div>
          `}
          <div class="form-group"><label class="form-label">Wys. H</label><input type="number" id="inBz" class="form-input form-mono" style="width:66px; padding:0.38rem;" value="${millBlank.lz}" /></div>
          <div class="form-group"><label class="form-label">Góra ZA</label><input type="number" id="inZtop" class="form-input form-mono" style="width:66px; padding:0.38rem;" value="${millBlank.oz + millBlank.lz}" /></div>
        `;
        const shSel = blankInputsHost.querySelector('#inMillShape');
        if (shSel) {
          shSel.addEventListener('change', () => {
            millBlank.shape = shSel.value;
            if (millBlank.shape === 'cylinder') {
              const d = Math.max(20, millBlank.lx || 100);
              millBlank.lx = d; millBlank.ly = d; millBlank.ox = -d / 2; millBlank.oy = -d / 2;
            }
            renderBlankControls();
            compileAndStart(false);
          });
        }
      } else {
        lblCutaway.hidden = false;
        droRowY.style.display = 'none';
        droLabelX.textContent = 'ØX:';
        blankInputsHost.innerHTML = `
          <div class="form-group"><label class="form-label">Średnica ØXA</label><input type="number" id="inLd" class="form-input form-mono" style="width:84px; padding:0.38rem;" value="${latheBlank.diameter}" /></div>
          <div class="form-group"><label class="form-label">Otwór rury ØXI</label><input type="number" id="inLdi" class="form-input form-mono" style="width:84px; padding:0.38rem;" value="${latheBlank.innerDiameter || 0}" title="0 = pełny wałek, >0 = rura / tuleja z otworem wewnętrznym" /></div>
          <div class="form-group"><label class="form-label">Długość L</label><input type="number" id="inLl" class="form-input form-mono" style="width:80px; padding:0.38rem;" value="${latheBlank.length}" /></div>
          <div class="form-group"><label class="form-label">Czoło ZA</label><input type="number" id="inLz" class="form-input form-mono" style="width:74px; padding:0.38rem;" value="${latheBlank.zFront}" /></div>
        `;
      }
    }

    function readBlankFromInputs() {
      if (machineMode === 'mill') {
        const shape = container.querySelector('#inMillShape')?.value || millBlank.shape || 'box';
        const lz = Math.max(4, Number(container.querySelector('#inBz')?.value) || 25);
        const zTop = Number(container.querySelector('#inZtop')?.value) || 0;
        if (shape === 'cylinder') {
          const d = Math.max(12, Number(container.querySelector('#inMillDia')?.value) || millBlank.lx || 100);
          millBlank = { shape: 'cylinder', diameter: d, lx: d, ly: d, lz, ox: -d / 2, oy: -d / 2, oz: zTop - lz };
        } else {
          const lx = Math.max(10, Number(container.querySelector('#inBx')?.value) || 120);
          const ly = Math.max(10, Number(container.querySelector('#inBy')?.value) || 90);
          const ox = Number(container.querySelector('#inOx')?.value) || 0;
          const oy = Number(container.querySelector('#inOy')?.value) || 0;
          millBlank = { shape: 'box', lx, ly, lz, ox, oy, oz: zTop - lz };
        }
      } else {
        const diameter = Math.max(8, Number(container.querySelector('#inLd')?.value) || 56);
        const rawInner = Math.max(0, Number(container.querySelector('#inLdi')?.value) || 0);
        const innerDiameter = Math.min(diameter - 2, rawInner);
        const length = Math.max(15, Number(container.querySelector('#inLl')?.value) || 85);
        const zFront = Number(container.querySelector('#inLz')?.value) || 0;
        latheBlank = {
          shape: innerDiameter > 0 ? 'pipe' : 'cylinder',
          diameter,
          innerDiameter,
          length,
          zFront,
          zClamp: latheBlank.zClamp
        };
      }
    }

    populatePresets();
    renderBlankControls();

    // ==========================================================================
    // THREE.JS WEBGL INITIALIZATION (Z FALLBACKIEM GDYBY CDN SIĘ ŁADOWAŁ)
    // ==========================================================================
    if (typeof window.THREE === 'undefined') {
      canvasHost.innerHTML += `<div style="padding:2rem; color:#fca5a5;">Biblioteka WebGL Three.js jeszcze się ładuje lub brak połączenia z CDN — odśwież widok za chwilę.</div>`;
      return;
    }

    const THREE = window.THREE;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, canvasHost.clientWidth / canvasHost.clientHeight, 0.5, 3000);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(canvasHost.clientWidth, canvasHost.clientHeight);
    canvasHost.insertBefore(renderer.domElement, canvasHost.firstChild);

    // Oświetlenie studyjno-warsztatowe CAD
    const ambLight = new THREE.AmbientLight(0xffffff, 0.56);
    scene.add(ambLight);
    const dirLight1 = new THREE.DirectionalLight(0xffffff, 0.85);
    dirLight1.position.set(140, -160, 220);
    scene.add(dirLight1);
    const dirLight2 = new THREE.DirectionalLight(0x7dd3fc, 0.38);
    dirLight2.position.set(-150, 140, 90);
    scene.add(dirLight2);

    // Układ osi Z-up dla intuicyjnej zgodności z CNC (X w prawo, Y w głąb, Z w górę!)
    camera.up.set(0, 0, 1);

    const gridHelper = new THREE.GridHelper(260, 26, 0x334155, 0x1e293b);
    gridHelper.rotation.x = Math.PI / 2;
    gridHelper.position.z = -25;
    scene.add(gridHelper);

    const axesHelper = new THREE.AxesHelper(35);
    scene.add(axesHelper);

    // Kontroler kamery Orbit + Pan + Zoom
    const camCtrl = {
      theta: -Math.PI * 0.32,
      phi: Math.PI * 0.31,
      radius: 220,
      target: new THREE.Vector3(0, 0, -5),
      dragging: false,
      panMode: false,
      lastX: 0,
      lastY: 0,
      updateCamera() {
        const sinP = Math.sin(this.phi);
        camera.position.set(
          this.target.x + this.radius * sinP * Math.cos(this.theta),
          this.target.y + this.radius * sinP * Math.sin(this.theta),
          this.target.z + this.radius * Math.cos(this.phi)
        );
        camera.lookAt(this.target);
      }
    };
    camCtrl.updateCamera();

    const domEl = renderer.domElement;
    domEl.addEventListener('contextmenu', (e) => e.preventDefault());
    domEl.addEventListener('pointerdown', (e) => {
      camCtrl.dragging = true;
      camCtrl.panMode = e.button === 2 || e.shiftKey;
      camCtrl.lastX = e.clientX;
      camCtrl.lastY = e.clientY;
      domEl.setPointerCapture(e.pointerId);
    });
    domEl.addEventListener('pointermove', (e) => {
      if (!camCtrl.dragging) return;
      const dx = e.clientX - camCtrl.lastX;
      const dy = e.clientY - camCtrl.lastY;
      camCtrl.lastX = e.clientX;
      camCtrl.lastY = e.clientY;
      if (camCtrl.panMode) {
        const panScale = camCtrl.radius * 0.0014;
        const right = new THREE.Vector3().subVectors(camera.position, camCtrl.target).cross(camera.up).normalize();
        const upVec = new THREE.Vector3(0, 0, 1);
        camCtrl.target.addScaledVector(right, dx * panScale);
        camCtrl.target.addScaledVector(upVec, dy * panScale);
      } else {
        camCtrl.theta -= dx * 0.0075;
        camCtrl.phi = Math.max(0.06, Math.min(Math.PI - 0.08, camCtrl.phi - dy * 0.0075));
      }
      camCtrl.updateCamera();
    });
    domEl.addEventListener('pointerup', () => { camCtrl.dragging = false; });
    domEl.addEventListener('wheel', (e) => {
      e.preventDefault();
      camCtrl.radius = Math.max(35, Math.min(900, camCtrl.radius * (e.deltaY > 0 ? 1.1 : 0.9)));
      camCtrl.updateCamera();
    }, { passive: false });

    container.querySelectorAll('[data-cam]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-cam');
        if (mode === 'iso') { camCtrl.theta = -Math.PI * 0.32; camCtrl.phi = Math.PI * 0.31; }
        else if (mode === 'top') { camCtrl.theta = -Math.PI / 2; camCtrl.phi = 0.02; }
        else if (mode === 'front') { camCtrl.theta = -Math.PI / 2; camCtrl.phi = Math.PI / 2; }
        else if (mode === 'side') { camCtrl.theta = 0; camCtrl.phi = Math.PI / 2; }
        camCtrl.updateCamera();
      });
    });

    // ==========================================================================
    // REPREZENTACJA BRYŁY PÓŁFABRYKATU (MILL DEXEL SOLID + LATHE REVOLVED SOLID)
    // ==========================================================================
    let stockGroup = new THREE.Group();
    scene.add(stockGroup);

    let pathGroup = new THREE.Group();
    scene.add(pathGroup);

    let toolMeshGroup = new THREE.Group();
    scene.add(toolMeshGroup);

    // Dane siatki wysokości frezarskiej (Dexel 136x136 — obsługuje zarówno Kostkę BOX jak i Walec CYLINDER!)
    const NX = 136;
    const NY = 136;
    let millHeights = null;
    let millVertX = null;
    let millVertY = null;
    let millCutMask = null;
    let millTopGeom = null;
    let millSkirtGeom = null;
    let stockDirty = false;

    // Dane profilu tokarskiego (260 warstw Z wzdłuż osi wałka / rury)
    const NZ_LATHE = 260;
    let latheOuterR = null;
    let latheInnerR = null;
    let latheCutMask = null;
    let latheInnerCutMask = null;
    let latheStockMesh = null;

    function buildMillStock() {
      while (stockGroup.children.length) stockGroup.remove(stockGroup.children[0]);
      const { lx, ly, lz, ox, oy, oz, shape } = millBlank;
      const isCyl = shape === 'cylinder';
      const cx = ox + lx / 2;
      const cy = oy + ly / 2;
      const radCyl = lx / 2;
      const zTop = oz + lz;
      const zBot = oz;

      gridHelper.position.set(cx, cy, zBot - 0.2);
      camCtrl.target.set(cx, cy, zBot + lz * 0.4);
      camCtrl.radius = Math.max(lx, ly) * 1.95;
      camCtrl.updateCamera();

      const vCount = (NX + 1) * (NY + 1);
      millHeights = new Float32Array(vCount);
      millVertX = new Float32Array(vCount);
      millVertY = new Float32Array(vCount);
      millCutMask = new Uint8Array(vCount);
      millHeights.fill(zTop);

      // Siatka górnej powierzchni (dla walca używamy odwzorowania dysku zachowującego idealny okrąg na obwodzie!)
      millTopGeom = new THREE.BufferGeometry();
      const positions = new Float32Array(vCount * 3);
      const colors = new Float32Array(vCount * 3);
      const indices = [];

      for (let iy = 0; iy <= NY; iy++) {
        const v = (iy / NY) * 2 - 1;
        for (let ix = 0; ix <= NX; ix++) {
          const u = (ix / NX) * 2 - 1;
          const idx = iy * (NX + 1) + ix;
          let vx, vy;
          if (isCyl) {
            vx = cx + radCyl * u * Math.sqrt(Math.max(0, 1 - (v * v) / 2));
            vy = cy + radCyl * v * Math.sqrt(Math.max(0, 1 - (u * u) / 2));
          } else {
            vx = ox + (ix / NX) * lx;
            vy = oy + (iy / NY) * ly;
          }
          millVertX[idx] = vx;
          millVertY[idx] = vy;
          positions[idx * 3] = vx;
          positions[idx * 3 + 1] = vy;
          positions[idx * 3 + 2] = zTop;
          colors[idx * 3] = 0.27;
          colors[idx * 3 + 1] = 0.34;
          colors[idx * 3 + 2] = 0.44;
        }
      }
      for (let iy = 0; iy < NY; iy++) {
        for (let ix = 0; ix < NX; ix++) {
          const a = iy * (NX + 1) + ix;
          const b = a + 1;
          const c = a + (NX + 1);
          const d = c + 1;
          indices.push(a, b, d, a, d, c);
        }
      }
      millTopGeom.setIndex(indices);
      millTopGeom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      millTopGeom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      millTopGeom.computeVertexNormals();

      const topMat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        metalness: 0.48,
        roughness: 0.38,
        side: THREE.DoubleSide
      });
      stockGroup.add(new THREE.Mesh(millTopGeom, topMat));

      // Ścianki boczne zamykające bryłę od krawędzi siatki do zBot
      const perimCount = 2 * NX + 2 * NY;
      const skirtPos = new Float32Array(perimCount * 6 * 3);
      millSkirtGeom = new THREE.BufferGeometry();
      millSkirtGeom.setAttribute('position', new THREE.BufferAttribute(skirtPos, 3));
      const sideMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.45, roughness: 0.5, side: THREE.DoubleSide });
      stockGroup.add(new THREE.Mesh(millSkirtGeom, sideMat));

      // Dolna podstawa bryły (koło dla walca, prostokąt dla kostki)
      const botGeom = isCyl ? new THREE.CircleGeometry(radCyl, 64) : new THREE.PlaneGeometry(lx, ly);
      const botMesh = new THREE.Mesh(botGeom, sideMat);
      botMesh.position.set(cx, cy, zBot);
      stockGroup.add(botMesh);

      updateMillSkirt();
    }

    function updateMillSkirt() {
      if (!millSkirtGeom || !millHeights || !millVertX) return;
      const { oz } = millBlank;
      const pos = millSkirtGeom.attributes.position.array;
      let ptr = 0;
      const addEdge = (i1, i2) => {
        const x1 = millVertX[i1], y1 = millVertY[i1], z1 = millHeights[i1];
        const x2 = millVertX[i2], y2 = millVertY[i2], z2 = millHeights[i2];
        pos[ptr++] = x1; pos[ptr++] = y1; pos[ptr++] = oz;
        pos[ptr++] = x2; pos[ptr++] = y2; pos[ptr++] = oz;
        pos[ptr++] = x2; pos[ptr++] = y2; pos[ptr++] = z2;
        pos[ptr++] = x1; pos[ptr++] = y1; pos[ptr++] = oz;
        pos[ptr++] = x2; pos[ptr++] = y2; pos[ptr++] = z2;
        pos[ptr++] = x1; pos[ptr++] = y1; pos[ptr++] = z1;
      };
      for (let ix = 0; ix < NX; ix++) addEdge(ix, ix + 1);
      for (let iy = 0; iy < NY; iy++) addEdge(iy * (NX + 1) + NX, (iy + 1) * (NX + 1) + NX);
      for (let ix = NX; ix > 0; ix--) addEdge(NY * (NX + 1) + ix, NY * (NX + 1) + ix - 1);
      for (let iy = NY; iy > 0; iy--) addEdge(iy * (NX + 1), (iy - 1) * (NX + 1));
      millSkirtGeom.attributes.position.needsUpdate = true;
      millSkirtGeom.computeVertexNormals();
    }

    function flushMillGeometry() {
      if (!millTopGeom || !stockDirty) return;
      const pos = millTopGeom.attributes.position.array;
      const col = millTopGeom.attributes.color.array;
      const { oz, lz } = millBlank;
      for (let i = 0; i < millHeights.length; i++) {
        const h = millHeights[i];
        pos[i * 3 + 2] = h;
        if (millCutMask[i]) {
          const depthRatio = Math.max(0, Math.min(1, (oz + lz - h) / Math.max(1, lz)));
          col[i * 3] = 0.56 - depthRatio * 0.22;
          col[i * 3 + 1] = 0.78 - depthRatio * 0.16;
          col[i * 3 + 2] = 0.92 - depthRatio * 0.1;
        }
      }
      millTopGeom.attributes.position.needsUpdate = true;
      millTopGeom.attributes.color.needsUpdate = true;
      millTopGeom.computeVertexNormals();
      updateMillSkirt();
      stockDirty = false;
    }

    // Budowa LITEJ bryły wałka / rury tokarskiej 3D z pełnym zamknięciem ścianek przekroju 270°,
    // ostrymi krawędziami czoła/stopni oraz odsunięciem tarczy uchwytu (brak Z-fightingu!)
    function buildLatheStock() {
      while (stockGroup.children.length) stockGroup.remove(stockGroup.children[0]);
      const r0 = latheBlank.diameter / 2;
      const rIn0 = Math.max(0, Math.min(r0 - 1, (latheBlank.innerDiameter || 0) / 2));
      const zMin = latheBlank.zFront - latheBlank.length;
      latheOuterR = new Float32Array(NZ_LATHE + 1);
      latheInnerR = new Float32Array(NZ_LATHE + 1);
      latheCutMask = new Uint8Array(NZ_LATHE + 1);
      latheInnerCutMask = new Uint8Array(NZ_LATHE + 1);
      latheOuterR.fill(r0);
      latheInnerR.fill(rIn0);

      // Uchwyt tokarski 3-szczękowy odsunięty o 0.5 mm w lewo od tylnej ścianki wałka (eliminuje promieniste paski Z-fighting!)
      const chuckMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.35 });
      const bodyCyl = new THREE.CylinderGeometry(r0 * 1.45, r0 * 1.45, 22, 36);
      bodyCyl.rotateZ(Math.PI / 2);
      const bodyMesh = new THREE.Mesh(bodyCyl, chuckMat);
      bodyMesh.position.set(zMin - 11.5, 0, 0);
      stockGroup.add(bodyMesh);

      const clampLen = Number.isFinite(latheBlank.zClamp)
        ? Math.max(8, Math.min(latheBlank.length * 0.45, latheBlank.zClamp - zMin))
        : 16;
      const jawMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.3 });
      for (let j = 0; j < 3; j++) {
        const ang = (j * 2 * Math.PI) / 3;
        const jaw = new THREE.Mesh(new THREE.BoxGeometry(clampLen, Math.max(6, r0 * 0.28), r0 * 0.52), jawMat);
        jaw.position.set(zMin + clampLen / 2 - 0.5, Math.sin(ang) * (r0 + r0 * 0.24), Math.cos(ang) * (r0 + r0 * 0.24));
        jaw.rotation.x = -ang;
        stockGroup.add(jaw);
      }

      gridHelper.position.set(zMin + latheBlank.length / 2, 0, -r0 * 1.6);
      camCtrl.target.set(zMin + latheBlank.length * 0.55, 0, 0);
      camCtrl.theta = -Math.PI * 0.38;
      camCtrl.phi = Math.PI * 0.35;
      camCtrl.radius = Math.max(latheBlank.length, latheBlank.diameter) * 1.85;
      camCtrl.updateCamera();

      latheStockMesh = new THREE.Mesh(
        new THREE.BufferGeometry(),
        new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.48, roughness: 0.34, side: THREE.FrontSide })
      );
      stockGroup.add(latheStockMesh);
      stockDirty = true;
      flushLatheGeometry();
    }

    function flushLatheGeometry() {
      if (!latheStockMesh || !stockDirty) return;
      const cutaway = Boolean(container.querySelector('#chkLatheCutaway')?.checked);
      const maxPhi = cutaway ? Math.PI * 1.5 : Math.PI * 2;
      const segPhi = cutaway ? 42 : 56;

      const zMin = latheBlank.zFront - latheBlank.length;
      const zLen = latheBlank.length;

      const sinT = new Float32Array(segPhi + 1);
      const cosT = new Float32Array(segPhi + 1);
      for (let s = 0; s <= segPhi; s++) {
        const a = (s / segPhi) * maxPhi;
        sinT[s] = Math.sin(a);
        cosT[s] = Math.cos(a);
      }

      // Wstępne wyliczenie rozmiaru buforów dla szybkiej budowy siatki z ostrymi normalnymi (brak zaokrąglania krawędzi 90°!)
      const posArr = [];
      const normArr = [];
      const colArr = [];

      function pushTri(ax, ay, az, bx, by, bz, cx, cy, cz, nx, ny, nz, cr, cg, cb) {
        posArr.push(ax, ay, az, bx, by, bz, cx, cy, cz);
        normArr.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
        colArr.push(cr, cg, cb, cr, cg, cb, cr, cg, cb);
      }

      function pushQuadFlat(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, nx, ny, nz, cr, cg, cb) {
        pushTri(ax, ay, az, bx, by, bz, cx, cy, cz, nx, ny, nz, cr, cg, cb);
        pushTri(ax, ay, az, cx, cy, cz, dx, dy, dz, nx, ny, nz, cr, cg, cb);
      }

      const dzSlice = zLen / NZ_LATHE;

      // 1. Pobocznica zewnętrzna oraz pobocznica otworu wewnętrznego (z dokładną normalną stożka/walca na każdym plastrze!)
      for (let i = 0; i < NZ_LATHE; i++) {
        const z0 = zMin + i * dzSlice;
        const z1 = z0 + dzSlice;
        const ro0 = latheOuterR[i];
        const ro1 = latheOuterR[i + 1];
        const ri0 = Math.min(ro0, latheInnerR[i]);
        const ri1 = Math.min(ro1, latheInnerR[i + 1]);

        if (ro0 <= ri0 + 0.01 && ro1 <= ri1 + 0.01) continue;

        // Kolor zewnętrzny (surowa stal vs skrawany jasny metal)
        const isCutOut = latheCutMask[i] || latheCutMask[i + 1];
        const ocr = isCutOut ? 0.56 : 0.30;
        const ocg = isCutOut ? 0.80 : 0.37;
        const ocb = isCutOut ? 0.94 : 0.47;

        const dro = ro1 - ro0;
        const slopeLenO = Math.hypot(dzSlice, dro) || 1;
        const nxOut = -dro / slopeLenO;
        const nrOut = dzSlice / slopeLenO;

        for (let s = 0; s < segPhi; s++) {
          const s0 = sinT[s], c0 = cosT[s];
          const s1 = sinT[s + 1], c1 = cosT[s + 1];
          const sm = (s0 + s1) * 0.5, cm = (c0 + c1) * 0.5;
          pushQuadFlat(
            z0, ro0 * s0, ro0 * c0,
            z1, ro1 * s0, ro1 * c0,
            z1, ro1 * s1, ro1 * c1,
            z0, ro0 * s1, ro0 * c1,
            nxOut, nrOut * sm, nrOut * cm,
            ocr, ocg, ocb
          );
        }

        // Pobocznica otworu wewnętrznego (jeśli wywiercono lub półfabrykat to rura PIPE)
        if (ri0 > 0.02 || ri1 > 0.02) {
          const isCutIn = latheInnerCutMask[i] || latheInnerCutMask[i + 1];
          const icr = isCutIn ? 0.48 : 0.25;
          const icg = isCutIn ? 0.72 : 0.32;
          const icb = isCutIn ? 0.88 : 0.42;

          const dri = ri1 - ri0;
          const slopeLenI = Math.hypot(dzSlice, dri) || 1;
          const nxIn = dri / slopeLenI;
          const nrIn = -dzSlice / slopeLenI;

          for (let s = 0; s < segPhi; s++) {
            const s0 = sinT[s], c0 = cosT[s];
            const s1 = sinT[s + 1], c1 = cosT[s + 1];
            const sm = (s0 + s1) * 0.5, cm = (c0 + c1) * 0.5;
            pushQuadFlat(
              z0, ri0 * s0, ri0 * c0,
              z0, ri0 * s1, ri0 * c1,
              z1, ri1 * s1, ri1 * c1,
              z1, ri1 * s0, ri1 * c0,
              nxIn, -nrIn * (-sm), -nrIn * (-cm),
              icr, icg, icb
            );
          }
        }
      }

      // Popraw wektor normalny wewnętrznej ścianki otworu (skierowany do osi 0,0)
      // (powyżej -nrIn*(-sm) == nrIn*sm, a nrIn < 0 -> skierowany dokładnie do środka osi!)

      // 2. Płaskie czoło prawe (przy z = zFront, ostra normalna +X = [1, 0, 0])
      // Szukamy ostatniego plastra od prawej, w którym pozostał materiał (gdy splanowano czoło do X=0, czoło cofa się do z=0!)
      let idxFront = NZ_LATHE;
      while (idxFront > 0 && latheOuterR[idxFront] <= latheInnerR[idxFront] + 0.02) {
        idxFront--;
      }
      if (idxFront > 0) {
        const zF = zMin + idxFront * dzSlice;
        const roF = latheOuterR[idxFront];
        const riF = Math.min(roF, latheInnerR[idxFront]);
        if (roF > riF + 0.01) {
          const faced = idxFront < NZ_LATHE || latheCutMask[idxFront];
          const fcr = faced ? 0.54 : 0.30;
          const fcg = faced ? 0.78 : 0.37;
          const fcb = faced ? 0.92 : 0.47;
          for (let s = 0; s < segPhi; s++) {
            const s0 = sinT[s], c0 = cosT[s];
            const s1 = sinT[s + 1], c1 = cosT[s + 1];
            pushQuadFlat(
              zF, riF * s0, riF * c0,
              zF, riF * s1, riF * c1,
              zF, roF * s1, roF * c1,
              zF, roF * s0, roF * c0,
              1, 0, 0,
              fcr, fcg, fcb
            );
          }
        }
      }

      // 3. Płaska ścianka tylna (przy z = zMin, ostra normalna -X = [-1, 0, 0])
      const roB = latheOuterR[0];
      const riB = Math.min(roB, latheInnerR[0]);
      if (roB > riB + 0.01) {
        for (let s = 0; s < segPhi; s++) {
          const s0 = sinT[s], c0 = cosT[s];
          const s1 = sinT[s + 1], c1 = cosT[s + 1];
          pushQuadFlat(
            zMin, riB * s0, riB * c0,
            zMin, roB * s0, roB * c0,
            zMin, roB * s1, roB * c1,
            zMin, riB * s1, riB * c1,
            -1, 0, 0,
            0.26, 0.33, 0.42
          );
        }
      }

      // 4. DWIE LITE PŁASZCZYZNY PRZEKROJU WZDŁUŻNEGO (gdy włączony Przekrój 270°!)
      // Domykają bryłę w pełny metalowy przekrój z subtelnym kreskowaniem technicznym CAD!
      if (cutaway) {
        const sEnd = sinT[segPhi];
        const cEnd = cosT[segPhi];
        // Normalna ścianki ang=0 to (0, -1, 0); normalna ścianki ang=maxPhi to (0, cos(maxPhi), -sin(maxPhi))
        const n2y = cEnd;
        const n2z = -sEnd;

        for (let i = 0; i < idxFront; i++) {
          const z0 = zMin + i * dzSlice;
          const z1 = z0 + dzSlice;
          const ro0 = latheOuterR[i];
          const ro1 = latheOuterR[i + 1];
          const ri0 = Math.min(ro0, latheInnerR[i]);
          const ri1 = Math.min(ro1, latheInnerR[i + 1]);
          if (ro0 <= ri0 + 0.01 && ro1 <= ri1 + 0.01) continue;

          // Subtelny prążek przekrojowy co 3 plastry (jak kreskowanie przekroju w NX CAM / SinuTrain!)
          const stripe = (Math.floor(i / 3) % 2 === 0) ? 0.0 : 0.045;
          const scr = 0.38 + stripe;
          const scg = 0.52 + stripe;
          const scb = 0.66 + stripe;

          // Ścianka przekroju A (ang = 0 -> y = 0, z = r, normalna [0, -1, 0])
          pushQuadFlat(
            z0, 0, ri0,
            z1, 0, ri1,
            z1, 0, ro1,
            z0, 0, ro0,
            0, -1, 0,
            scr, scg, scb
          );

          // Ścianka przekroju B (ang = maxPhi -> y = r*sEnd, z = r*cEnd, normalna [0, cEnd, -sEnd])
          pushQuadFlat(
            z0, ri0 * sEnd, ri0 * cEnd,
            z0, ro0 * sEnd, ro0 * cEnd,
            z1, ro1 * sEnd, ro1 * cEnd,
            z1, ri1 * sEnd, ri1 * cEnd,
            0, n2y, n2z,
            scr * 0.92, scg * 0.92, scb * 0.92
          );
        }
      }

      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(normArr, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(colArr, 3));
      latheStockMesh.geometry.dispose();
      latheStockMesh.geometry = g;
      stockDirty = false;
    }

    // Wizualizacja narzędzia 3D
    let currentToolKey = '';
    function updateToolMesh(tool, x, y, z) {
      const showTool = container.querySelector('#chkShowTool')?.checked !== false;
      toolMeshGroup.visible = showTool;
      if (!showTool) return;

      const key = `${machineMode}:${tool.kind}:${tool.diameter}`;
      if (key !== currentToolKey) {
        currentToolKey = key;
        while (toolMeshGroup.children.length) toolMeshGroup.remove(toolMeshGroup.children[0]);

        if (machineMode === 'mill') {
          const r = Math.max(1, tool.diameter / 2);
          const fluteMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.65, roughness: 0.25 });
          const holderMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 });

          if (tool.kind === 'chamfer' || tool.kind === 'drill') {
            const tipH = tool.kind === 'chamfer' ? r : r * 0.6;
            const cone = new THREE.Mesh(new THREE.ConeGeometry(r, tipH, 24), fluteMat);
            cone.rotation.x = -Math.PI / 2;
            cone.position.z = tipH / 2;
            toolMeshGroup.add(cone);
            const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 24, 24), fluteMat);
            body.rotation.x = Math.PI / 2;
            body.position.z = tipH + 12;
            toolMeshGroup.add(body);
          } else {
            const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 26, 24), fluteMat);
            body.rotation.x = Math.PI / 2;
            body.position.z = 13;
            toolMeshGroup.add(body);
          }
          const holder = new THREE.Mesh(new THREE.CylinderGeometry(Math.max(r * 1.4, 9), Math.max(r * 1.1, 7), 22, 24), holderMat);
          holder.rotation.x = Math.PI / 2;
          holder.position.z = 37;
          toolMeshGroup.add(holder);
        } else {
          // Nóż tokarski lub wiertło osiowe na tokarce
          const insertMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.5, roughness: 0.25 });
          const shankMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.7, roughness: 0.35 });
          if (tool.kind === 'drill') {
            const r = Math.max(1.5, tool.diameter / 2);
            const drillCyl = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 38, 20), insertMat);
            drillCyl.rotateZ(Math.PI / 2);
            drillCyl.position.set(19, 0, 0);
            toolMeshGroup.add(drillCyl);
          } else {
            const tip = new THREE.Mesh(new THREE.BoxGeometry(5, 3, 5), insertMat);
            tip.position.set(2.5, 0, 2.5);
            toolMeshGroup.add(tip);
            const shank = new THREE.Mesh(new THREE.BoxGeometry(8, 8, 28), shankMat);
            shank.position.set(5, 0, 17);
            toolMeshGroup.add(shank);
          }
        }
      }

      if (machineMode === 'mill') {
        toolMeshGroup.position.set(x, y, z);
      } else {
        toolMeshGroup.position.set(z, 0, x);
      }
    }

    // ==========================================================================
    // FIZYCZNE SKRAWANIE BRYŁY W PUNKCIE (X, Y, Z) + DETEKCJA KOLIZJI G0!
    // ==========================================================================
    let collisionReportedLines = new Set();

    function applyToolAtPoint(x, y, z, tool, isRapid, lineNo) {
      if (machineMode === 'mill') {
        const { lx, ly, ox, oy, oz, shape } = millBlank;
        const r = Math.max(0.8, tool.diameter / 2);
        let ixMin, ixMax, iyMin, iyMax;
        if (shape === 'cylinder') {
          const cx = ox + lx / 2, cy = oy + ly / 2, R = Math.max(1, lx / 2);
          const dx0 = (x - r) - cx, dx1 = (x + r) - cx;
          const dy0 = (y - r) - cy, dy1 = (y + r) - cy;
          const u0 = dx0 < 0 ? (dx0 * 1.43) / R : dx0 / R;
          const u1 = dx1 > 0 ? (dx1 * 1.43) / R : dx1 / R;
          const v0 = dy0 < 0 ? (dy0 * 1.43) / R : dy0 / R;
          const v1 = dy1 > 0 ? (dy1 * 1.43) / R : dy1 / R;
          ixMin = Math.max(0, Math.floor(((u0 + 1) * 0.5) * NX) - 1);
          ixMax = Math.min(NX, Math.ceil(((u1 + 1) * 0.5) * NX) + 1);
          iyMin = Math.max(0, Math.floor(((v0 + 1) * 0.5) * NY) - 1);
          iyMax = Math.min(NY, Math.ceil(((v1 + 1) * 0.5) * NY) + 1);
        } else {
          ixMin = Math.max(0, Math.floor(((x - r - ox) / lx) * NX));
          ixMax = Math.min(NX, Math.ceil(((x + r - ox) / lx) * NX));
          iyMin = Math.max(0, Math.floor(((y - r - oy) / ly) * NY));
          iyMax = Math.min(NY, Math.ceil(((y + r - oy) / ly) * NY));
        }

        for (let iy = iyMin; iy <= iyMax; iy++) {
          for (let ix = ixMin; ix <= ixMax; ix++) {
            const idx = iy * (NX + 1) + ix;
            const gx = millVertX[idx];
            const gy = millVertY[idx];
            const dist = Math.hypot(gx - x, gy - y);
            if (dist <= r) {
              // Profil wierzchołka narzędzia (płaski, kulisty, torusowy lub stożkowy fazownika/wiertła!)
              let cutZ = z;
              if (tool.kind === 'chamfer') {
                cutZ = z + dist; // 45° na stronę (90°)
              } else if (tool.kind === 'drill') {
                cutZ = z + dist * 0.6; // ~118°
              } else if (tool.kind === 'ballmill') {
                cutZ = z + r - Math.sqrt(Math.max(0, r * r - dist * dist));
              } else if (tool.cornerRadius > 0 && dist > r - tool.cornerRadius) {
                const rc = tool.cornerRadius;
                const dEdge = dist - (r - rc);
                cutZ = z + rc - Math.sqrt(Math.max(0, rc * rc - dEdge * dEdge));
              }

              const idx = iy * (NX + 1) + ix;
              if (cutZ < millHeights[idx] - 0.02) {
                if (isRapid && millHeights[idx] - cutZ > 0.35 && !collisionReportedLines.has(lineNo)) {
                  collisionReportedLines.add(lineNo);
                  appendLiveCollisionAlarm(lineNo, `KOLIZJA SZYBKIEGO PRZEJAZDU G0 z materiałem na głębokości Z=${z.toFixed(2)} mm!`);
                }
                millHeights[idx] = Math.max(oz, cutZ);
                millCutMask[idx] = 1;
                stockDirty = true;
              }
            }
          }
        }
      } else {
        // TOCZENIE 3D: Sinu_X (promień x) oraz Sinu_Z (z)
        const zMin = latheBlank.zFront - latheBlank.length;
        const zLen = latheBlank.length;
        // Strefa zajmowana przez ostrze w osi Z: przecinak = od naroża (-Z) na szerokość płytki,
        // nóż zwykły / gwintowy = wierzchołek + korpus płytki po stronie +Z (nie wycina materiału za wierzchołkiem!)
        const zLo = tool.kind === 'lathe_groove' ? z : z - 0.15;
        const zHi = tool.kind === 'lathe_groove' ? z + (tool.width || 3) : z + 1.0;
        const izMin = Math.max(0, Math.floor(((zLo - zMin) / zLen) * NZ_LATHE));
        const izMax = Math.min(NZ_LATHE, Math.ceil(((zHi - zMin) / zLen) * NZ_LATHE));

        if (tool.kind === 'drill') {
          const drillR = Math.max(1, tool.diameter / 2);
          const izTip = Math.max(0, Math.floor(((z - zMin) / zLen) * NZ_LATHE));
            for (let iz = izTip; iz <= NZ_LATHE; iz++) {
            const gz = zMin + (iz / NZ_LATHE) * zLen;
            if (gz >= z && gz <= latheBlank.zFront + 1) {
              const coneR = Math.min(drillR, (gz - z) * 1.65);
              if (coneR > latheInnerR[iz]) {
                latheInnerR[iz] = Math.min(latheOuterR[iz] - 0.1, coneR);
                latheInnerCutMask[iz] = 1;
                stockDirty = true;
              }
            }
          }
        } else if (tool.kind === 'lathe_bore') {
          // Wytaczanie wewnętrzne w otworze / rurze (powiększa promień wewnętrzny latheInnerR!)
          const rBore = Math.max(0, x);
          for (let iz = izMin; iz <= izMax; iz++) {
            const gzCell = zMin + (iz / NZ_LATHE) * zLen;
            if (gzCell < zLo - 1e-6 || gzCell > zHi + 1e-6) continue;
            if (rBore > latheInnerR[iz] + 0.02) {
              if (isRapid && rBore - latheInnerR[iz] > 0.45 && !collisionReportedLines.has(lineNo)) {
                collisionReportedLines.add(lineNo);
                appendLiveCollisionAlarm(lineNo, `KOLIZJA G0 wytaczaka w otworze na średnicy Ø${(rBore * 2).toFixed(1)} mm!`);
              }
              latheInnerR[iz] = Math.min(latheOuterR[iz], rBore);
              latheInnerCutMask[iz] = 1;
              stockDirty = true;
            }
          }
        } else {
          const rCut = Math.max(0, x);
          for (let iz = izMin; iz <= izMax; iz++) {
            const gzCell = zMin + (iz / NZ_LATHE) * zLen;
            if (gzCell < zLo - 1e-6 || gzCell > zHi + 1e-6) continue;
            if (rCut < latheOuterR[iz] - 0.02) {
              if (isRapid && latheOuterR[iz] - rCut > 0.45 && !collisionReportedLines.has(lineNo)) {
                collisionReportedLines.add(lineNo);
                appendLiveCollisionAlarm(lineNo, `KOLIZJA G0 na tokarce: uderzenie noża w wałek na średnicy Ø${(rCut * 2).toFixed(1)} mm!`);
              }
              latheOuterR[iz] = rCut;
              latheCutMask[iz] = 1;
              stockDirty = true;
            }
          }
        }
      }
    }

    // Rysowanie linii ścieżek narzędzia 3D (G0 pomarańczowe, G1 błękitno-zielone)
    function rebuildToolpathLines(segments) {
      while (pathGroup.children.length) pathGroup.remove(pathGroup.children[0]);
      const g0Pts = [];
      const g1Pts = [];
      segments.forEach((s) => {
        const mapPt = (px, py, pz) => (machineMode === 'mill' ? new THREE.Vector3(px, py, pz + 0.12) : new THREE.Vector3(pz, 0, px));
        if (s.rapid) {
          g0Pts.push(mapPt(s.x1, s.y1, s.z1), mapPt(s.x2, s.y2, s.z2));
        } else {
          g1Pts.push(mapPt(s.x1, s.y1, s.z1), mapPt(s.x2, s.y2, s.z2));
        }
      });
      if (g0Pts.length) {
        const geom0 = new THREE.BufferGeometry().setFromPoints(g0Pts);
        const line0 = new THREE.LineSegments(geom0, new THREE.LineDashedMaterial({ color: 0xf59e0b, dashSize: 3, gapSize: 2, transparent: true, opacity: 0.72 }));
        line0.computeLineDistances();
        pathGroup.add(line0);
      }
      if (g1Pts.length) {
        const geom1 = new THREE.BufferGeometry().setFromPoints(g1Pts);
        const line1 = new THREE.LineSegments(geom1, new THREE.LineBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.9 }));
        pathGroup.add(line1);
      }
      pathGroup.visible = container.querySelector('#chkShowPath')?.checked !== false;
    }

    // ==========================================================================
    // ODTWARZACZ SYMULACJI W CZASIE RZECZYWISTYM I TRYB SINGLE BLOCK
    // ==========================================================================
    let parsedSegments = [];
    let currentAlarms = [];
    let subSteps = []; // spłaszczone mikro-kroki do płynnej animacji i suwaka
    let stepCursor = 0;
    let isPlaying = false;
    let stopAtLineChange = false;
    let rafId = null;

    function renderAlarms() {
      if (currentAlarms.length === 0) {
        alarmCountBadge.textContent = '✓ Brak błędów';
        alarmCountBadge.className = 'badge badge-primary';
        alarmContainer.innerHTML = `<div style="font-size:0.8rem; color:var(--color-success); padding:0.35rem 0;">✓ Składnia Sinumerik poprawna — nie wykryto alarmów ani kolizji G0.</div>`;
      } else {
        alarmCountBadge.textContent = `${currentAlarms.length} powiad.`;
        alarmCountBadge.className = 'badge badge-secondary';
        alarmContainer.innerHTML = currentAlarms.map((a) => `
          <div class="sim-alarm-item ${a.type === 'error' ? 'sim-alarm-err' : 'sim-alarm-warn'}">
            <strong>[Linia ${a.lineNo}]</strong>
            <span>${a.msg}</span>
          </div>
        `).join('');
      }
    }

    function appendLiveCollisionAlarm(lineNo, msg) {
      currentAlarms.unshift({ type: 'error', codeNum: 'COLLISION', lineNo, msg });
      renderAlarms();
    }

    function buildSubSteps(segments) {
      const list = [];
      const stepRes = machineMode === 'mill' ? 0.9 : 0.7;
      segments.forEach((seg) => {
        const len = Math.hypot(seg.x2 - seg.x1, seg.y2 - seg.y1, seg.z2 - seg.z1);
        const n = Math.max(1, Math.ceil(len / stepRes));
        for (let i = 1; i <= n; i++) {
          const t = i / n;
          list.push({
            x: seg.x1 + (seg.x2 - seg.x1) * t,
            y: seg.y1 + (seg.y2 - seg.y1) * t,
            z: seg.z1 + (seg.z2 - seg.z1) * t,
            rapid: seg.rapid,
            tool: seg.tool,
            feed: seg.feed,
            rpm: seg.rpm,
            lineNo: seg.lineNo,
            rawText: seg.rawText
          });
        }
      });
      return list;
    }

    function updateHUD(stepObj) {
      if (!stepObj) return;
      container.querySelector('#droMotionTag').textContent = stepObj.rapid ? 'G0 RAPID' : 'G1/G2/G3 CUT';
      container.querySelector('#droValX').textContent = `${(machineMode === 'lathe' ? stepObj.x * 2 : stepObj.x).toFixed(3)} mm`;
      container.querySelector('#droValY').textContent = `${stepObj.y.toFixed(3)} mm`;
      container.querySelector('#droValZ').textContent = `${stepObj.z.toFixed(3)} mm`;
      container.querySelector('#droValTool').textContent = stepObj.tool.name;
      container.querySelector('#droValF').textContent = String(Math.round(stepObj.feed * 100) / 100);
      container.querySelector('#droValS').textContent = String(Math.round(stepObj.rpm));
      container.querySelector('#simActiveLineBadge').textContent = `Linia: ${stepObj.lineNo}`;
      container.querySelector('#simCurrentBlockText').textContent = stepObj.rawText.trim();
      updateToolMesh(stepObj.tool, stepObj.x, stepObj.y, stepObj.z);
    }

    function resetStockOnly() {
      collisionReportedLines.clear();
      if (machineMode === 'mill') buildMillStock();
      else buildLatheStock();
      stepCursor = 0;
      progressRange.value = 0;
      if (subSteps.length > 0) updateHUD(subSteps[0]);
    }

    function compileAndStart(instantFinish = false) {
      readBlankFromInputs();
      // Jeśli program G-code posiada dyrektywę Sinumerika WORKPIECE(...), zsynchronizuj półfabrykat 3D!
      const wpSpec = parseWorkpieceFromCode(codeInput.value);
      if (wpSpec) {
        if (wpSpec.targetMode && wpSpec.targetMode !== machineMode) {
          machineMode = wpSpec.targetMode;
          container.querySelectorAll('#simModeSeg .seg-btn').forEach((b) => {
            b.classList.toggle('active', b.getAttribute('data-mode') === machineMode);
          });
        }
        if (wpSpec.millBlank) millBlank = { ...wpSpec.millBlank };
        if (wpSpec.latheBlank) latheBlank = { ...wpSpec.latheBlank };
        renderBlankControls();
      }
      collisionReportedLines.clear();
      if (machineMode === 'mill') buildMillStock();
      else buildLatheStock();

      const blankRef = machineMode === 'mill' ? millBlank : latheBlank;
      const res = parseSinumerikProgram(codeInput.value, machineMode, blankRef);
      parsedSegments = res.segments;
      currentAlarms = res.alarms;
      renderAlarms();
      rebuildToolpathLines(parsedSegments);

      subSteps = buildSubSteps(parsedSegments);
      container.querySelector('#simStatsText').textContent = `Segmenty: ${parsedSegments.length} | Kroki 3D: ${subSteps.length}`;
      stepCursor = 0;

      if (instantFinish && subSteps.length > 0) {
        isPlaying = false;
        while (stepCursor < subSteps.length) {
          const stp = subSteps[stepCursor++];
          applyToolAtPoint(stp.x, stp.y, stp.z, stp.tool, stp.rapid, stp.lineNo);
        }
        if (machineMode === 'mill') flushMillGeometry(); else flushLatheGeometry();
        updateHUD(subSteps[subSteps.length - 1]);
        progressRange.value = 1000;
      } else {
        stopAtLineChange = false;
        isPlaying = subSteps.length > 0;
      }
    }

    // Pętla animacji WebGL 60 FPS
    function animate() {
      rafId = requestAnimationFrame(animate);
      if (isPlaying && subSteps.length > 0 && stepCursor < subSteps.length) {
        const speedMul = Number(container.querySelector('#simSpeedSelect')?.value) || 1;
        const batch = Math.max(1, Math.round(4 * speedMul));
        const startLine = subSteps[stepCursor].lineNo;

        for (let b = 0; b < batch && stepCursor < subSteps.length; b++) {
          const stp = subSteps[stepCursor];
          if (stopAtLineChange && stp.lineNo !== startLine && b > 0) {
            isPlaying = false;
            stopAtLineChange = false;
            break;
          }
          applyToolAtPoint(stp.x, stp.y, stp.z, stp.tool, stp.rapid, stp.lineNo);
          stepCursor++;
          if (stopAtLineChange && stepCursor < subSteps.length && subSteps[stepCursor].lineNo !== startLine) {
            isPlaying = false;
            stopAtLineChange = false;
            break;
          }
        }

        if (machineMode === 'mill') flushMillGeometry();
        else flushLatheGeometry();

        const curObj = subSteps[Math.min(stepCursor, subSteps.length - 1)];
        updateHUD(curObj);
        progressRange.value = Math.round((stepCursor / subSteps.length) * 1000);
        if (stepCursor >= subSteps.length) isPlaying = false;
      }
      renderer.render(scene, camera);
    }

    // Obsługa zdarzeń przycisków UI
    container.querySelectorAll('#simModeSeg .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        container.querySelectorAll('#simModeSeg .seg-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        machineMode = btn.getAttribute('data-mode');
        renderBlankControls();
        compileAndStart(false);
      });
    });

    presetSel.addEventListener('change', () => {
      const val = presetSel.value;
      let chosen = null;
      if (val.startsWith('user:')) {
        const uid = val.slice(5);
        chosen = (window.CNCState.get().savedPrograms || []).find((p) => p.id === uid);
      } else {
        chosen = DEMO_PROGRAMS.find((d) => d.id === val);
      }
      if (!chosen) return;
      updateUserProgramActionButtons();
      machineMode = chosen.machineType || 'mill';
      container.querySelectorAll('#simModeSeg .seg-btn').forEach((b) => {
        b.classList.toggle('active', b.getAttribute('data-mode') === machineMode);
      });
      if (machineMode === 'mill' && chosen.blank) millBlank = { ...chosen.blank };
      if (machineMode === 'lathe' && chosen.blank) latheBlank = { ...chosen.blank };
      codeInput.value = chosen.code;
      renderBlankControls();
      compileAndStart(false);
    });

    container.querySelector('#btnCompileRun').addEventListener('click', () => compileAndStart(false));
    container.querySelector('#btnInstantEnd').addEventListener('click', () => compileAndStart(true));
    container.querySelector('#btnResetStock').addEventListener('click', () => { isPlaying = false; resetStockOnly(); });

    container.querySelector('#btnSimPlayPause').addEventListener('click', () => {
      if (stepCursor >= subSteps.length) {
        compileAndStart(false);
      } else {
        stopAtLineChange = false;
        isPlaying = !isPlaying;
      }
    });

    container.querySelector('#btnSimStep').addEventListener('click', () => {
      if (subSteps.length === 0 || stepCursor >= subSteps.length) {
        compileAndStart(false);
      }
      stopAtLineChange = true;
      isPlaying = true;
    });

    progressRange.addEventListener('input', () => {
      if (!subSteps.length) return;
      isPlaying = false;
      const targetIdx = Math.floor((Number(progressRange.value) / 1000) * subSteps.length);
      if (targetIdx < stepCursor) {
        resetStockOnly();
      }
      while (stepCursor < targetIdx) {
        const stp = subSteps[stepCursor++];
        applyToolAtPoint(stp.x, stp.y, stp.z, stp.tool, stp.rapid, stp.lineNo);
      }
      if (machineMode === 'mill') flushMillGeometry(); else flushLatheGeometry();
      updateHUD(subSteps[Math.min(stepCursor, subSteps.length - 1)]);
    });

    container.querySelector('#chkShowPath').addEventListener('change', (e) => {
      pathGroup.visible = e.target.checked;
    });
    container.querySelector('#chkLatheCutaway').addEventListener('change', () => {
      stockDirty = true;
      flushLatheGeometry();
    });

    // 1. Tworzenie nowego pustego programu z nagłówkiem WORKPIECE
    container.querySelector('#btnNewSimProg').addEventListener('click', () => {
      readBlankFromInputs();
      if (machineMode === 'mill') {
        const zTop = millBlank.oz + millBlank.lz;
        const wpLine = millBlank.shape === 'cylinder'
          ? `WORKPIECE(,,,"CYLINDER",64,${zTop},${millBlank.oz},-80,${millBlank.lx})`
          : `WORKPIECE(,,,"BOX",112,${zTop},${millBlank.oz},-80,${millBlank.ox},${millBlank.oy},${millBlank.ox + millBlank.lx},${millBlank.oy + millBlank.ly})`;
        codeInput.value = [
          `; Nowy program frezarski Sinumerik`,
          wpLine,
          `G17 G90 G54 G71`,
          `T="FREZ_12" D1`,
          `M6`,
          `S3200 M3 M8`,
          `G0 X0 Y0 Z15`,
          `; --- Wpisz sciezke ponizej ---`,
          `G1 Z-3 F250`,
          `G1 X30 F600`,
          `G0 Z25 M5 M9`,
          `M30`
        ].join('\n');
      } else {
        const zMin = latheBlank.zFront - latheBlank.length;
        const zClamp = zMin + 16;
        const wpLine = (latheBlank.innerDiameter || 0) > 0
          ? `WORKPIECE(,,,"PIPE",320,${latheBlank.zFront},${zMin},${zClamp},${latheBlank.diameter},${latheBlank.innerDiameter})`
          : `WORKPIECE(,,,"CYLINDER",192,${latheBlank.zFront},${zMin},${zClamp},${latheBlank.diameter})`;
        codeInput.value = [
          `; Nowy program tokarski Sinumerik`,
          wpLine,
          `G18 G90 G95 G54 DIAMON`,
          `T="ROUGHING_T80" D1`,
          `G96 S200 LIMS=2800 M4 M8`,
          `G0 X${latheBlank.diameter + 4} Z2`,
          `G1 Z0 F0.18`,
          `G1 X-1.6 ; planowanie czola`,
          `G0 Z3`,
          `G0 X${latheBlank.diameter + 20} Z30 M5 M9`,
          `M30`
        ].join('\n');
      }
      presetSel.value = '';
      updateUserProgramActionButtons();
      compileAndStart(false);
      if (window.CNCApp?.toast) window.CNCApp.toast('Utworzono nowy szablon programu z instrukcją WORKPIECE!');
    });

    // 2. Zapisywanie nowego własnego programu do biblioteki
    container.querySelector('#btnSaveSimProg').addEventListener('click', () => {
      const name = prompt('Podaj nazwę programu G-code do zapisania w Twojej bibliotece:', `Mój program ${machineMode === 'lathe' ? 'tokarski' : 'frezarski'}`);
      if (!name || !name.trim()) return;
      readBlankFromInputs();
      const newProg = {
        id: 'sp-' + Date.now(),
        name: name.trim(),
        machineType: machineMode,
        blank: machineMode === 'mill' ? { ...millBlank } : { ...latheBlank },
        code: codeInput.value,
        updatedAt: new Date().toISOString()
      };
      window.CNCState.update((s) => {
        s.savedPrograms.unshift(newProg);
      });
      populatePresets();
      presetSel.value = `user:${newProg.id}`;
      updateUserProgramActionButtons();
      if (window.CNCApp?.toast) window.CNCApp.toast('Dodano program do Twojej biblioteki!');
    });

    // 3. Nadpisywanie wybranego własnego programu
    container.querySelector('#btnOverwriteSimProg').addEventListener('click', () => {
      const val = String(presetSel.value || '');
      if (!val.startsWith('user:')) return;
      const uid = val.slice(5);
      readBlankFromInputs();
      window.CNCState.update((s) => {
        const idx = (s.savedPrograms || []).findIndex((p) => p.id === uid);
        if (idx >= 0) {
          s.savedPrograms[idx] = {
            ...s.savedPrograms[idx],
            machineType: machineMode,
            blank: machineMode === 'mill' ? { ...millBlank } : { ...latheBlank },
            code: codeInput.value,
            updatedAt: new Date().toISOString()
          };
        }
      });
      if (window.CNCApp?.toast) window.CNCApp.toast('Zaktualizowano (nadpisano) zapisany program!');
    });

    // 4. Usuwanie wybranego własnego programu z biblioteki
    container.querySelector('#btnDeleteSimProg').addEventListener('click', () => {
      const val = String(presetSel.value || '');
      if (!val.startsWith('user:')) return;
      const uid = val.slice(5);
      const existing = (window.CNCState.get().savedPrograms || []).find((p) => p.id === uid);
      if (!confirm(`Usunąć zapisany program „${existing?.name || uid}” z Twojej biblioteki?`)) return;
      window.CNCState.update((s) => {
        s.savedPrograms = (s.savedPrograms || []).filter((p) => p.id !== uid);
      });
      populatePresets();
      presetSel.value = DEMO_PROGRAMS[0].id;
      presetSel.dispatchEvent(new Event('change'));
      if (window.CNCApp?.toast) window.CNCApp.toast('Usunięto program z biblioteki.');
    });

    // 5. OKIENKO GENERATORA PÓŁFABRYKATU SINUMERIK OPERATE: BLANK / WORKPIECE(...)
    container.querySelector('#btnOpenBlankGen').addEventListener('click', () => {
      readBlankFromInputs();
      const modal = document.getElementById('appModal');
      const box = document.getElementById('appModalContent');
      if (!modal || !box) return;

      let wpType = machineMode === 'mill'
        ? (millBlank.shape === 'cylinder' ? 'MILL_CYL' : (Math.abs(millBlank.ox + millBlank.lx / 2) < 0.01 && Math.abs(millBlank.oy + millBlank.ly / 2) < 0.01 ? 'MILL_RECT' : 'MILL_BOX'))
        : ((latheBlank.innerDiameter || 0) > 0 ? 'LATHE_PIPE' : 'LATHE_CYL');

      function renderWpModal() {
        const zTopM = millBlank.oz + millBlank.lz;
        const zBotM = millBlank.oz;
        const zMinL = latheBlank.zFront - latheBlank.length;
        const zClampL = Number.isFinite(latheBlank.zClamp) ? latheBlank.zClamp : (zMinL + 16);

        box.innerHTML = `
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.75rem;">
            <h2 style="margin:0; font-size:1.18rem;">📦 Generator Półfabrykatu Sinumerik (Blank / WORKPIECE)</h2>
            <button class="btn btn-sm" onclick="CNCApp.closeModal()">✕</button>
          </div>
          <p style="font-size:0.83rem; color:var(--text-muted); margin-top:0;">
            Tak jak w oknie <strong>Various → Blank (Półfabrykat)</strong> w SinuTrain / Sinumerik Operate: wybierz kształt surowca, podaj wymiary od punktu zerowego <code>G54</code> i wstaw gotową instrukcję <code>WORKPIECE(...)</code> na początek programu.
          </p>

          <div class="form-group" style="margin-bottom:0.85rem;">
            <label class="form-label">Typ bryły półfabrykatu (Data for blank)</label>
            <select id="wpShapeSelect" class="form-select">
              <optgroup label="🟦 Frezarka (G17)">
                <option value="MILL_BOX" ${wpType === 'MILL_BOX' ? 'selected' : ''}>Prostopadłościan z narożnika — Block (X0, Y0 → X1, Y1)</option>
                <option value="MILL_RECT" ${wpType === 'MILL_RECT' ? 'selected' : ''}>Prostopadłościan wycentrowany na X0=0, Y0=0 — Block centered (W × L)</option>
                <option value="MILL_CYL" ${wpType === 'MILL_CYL' ? 'selected' : ''}>Walec / Krążek na stole frezarki — Cylinder (ØXA)</option>
              </optgroup>
              <optgroup label="🔄 Tokarka CNC (G18)">
                <option value="LATHE_CYL" ${wpType === 'LATHE_CYL' ? 'selected' : ''}>Wałek pełny w uchwycie 3-szczękowym — Cylinder (ØXA)</option>
                <option value="LATHE_PIPE" ${wpType === 'LATHE_PIPE' ? 'selected' : ''}>Rura / Tuleja drążona z otworem — Pipe (ØXA / otwór ØXI)</option>
              </optgroup>
            </select>
          </div>

          <div id="wpFieldsHost" class="grid-3" style="gap:0.7rem; margin-bottom:0.9rem;">
            ${wpType === 'MILL_BOX' ? `
              <div class="form-group"><label class="form-label">X0 (lewy narożnik)</label><input type="number" id="wpX0" class="form-input form-mono" value="${millBlank.ox}" /></div>
              <div class="form-group"><label class="form-label">Y0 (przedni narożnik)</label><input type="number" id="wpY0" class="form-input form-mono" value="${millBlank.oy}" /></div>
              <div class="form-group"><label class="form-label">ZA (górna płaszcz. Z)</label><input type="number" id="wpZA" class="form-input form-mono" value="${zTopM}" /></div>
              <div class="form-group"><label class="form-label">X1 (prawy narożnik)</label><input type="number" id="wpX1" class="form-input form-mono" value="${millBlank.ox + millBlank.lx}" /></div>
              <div class="form-group"><label class="form-label">Y1 (tylny narożnik)</label><input type="number" id="wpY1" class="form-input form-mono" value="${millBlank.oy + millBlank.ly}" /></div>
              <div class="form-group"><label class="form-label">ZI (dolna płaszcz. Z)</label><input type="number" id="wpZI" class="form-input form-mono" value="${zBotM}" /></div>
            ` : wpType === 'MILL_RECT' ? `
              <div class="form-group"><label class="form-label">Szerokość W (oś X) [mm]</label><input type="number" id="wpW" class="form-input form-mono" value="${millBlank.lx}" /></div>
              <div class="form-group"><label class="form-label">Długość L (oś Y) [mm]</label><input type="number" id="wpL" class="form-input form-mono" value="${millBlank.ly}" /></div>
              <div class="form-group"><label class="form-label">ZA (góra Z) [mm]</label><input type="number" id="wpZA" class="form-input form-mono" value="${zTopM}" /></div>
              <div class="form-group"><label class="form-label">ZI (spód kostki Z) [mm]</label><input type="number" id="wpZI" class="form-input form-mono" value="${zBotM}" /></div>
            ` : wpType === 'MILL_CYL' ? `
              <div class="form-group"><label class="form-label">Średnica krążka ØXA [mm]</label><input type="number" id="wpXA" class="form-input form-mono" value="${millBlank.lx}" /></div>
              <div class="form-group"><label class="form-label">ZA (góra Z) [mm]</label><input type="number" id="wpZA" class="form-input form-mono" value="${zTopM}" /></div>
              <div class="form-group"><label class="form-label">ZI (spód Z) [mm]</label><input type="number" id="wpZI" class="form-input form-mono" value="${zBotM}" /></div>
            ` : wpType === 'LATHE_CYL' ? `
              <div class="form-group"><label class="form-label">Średnica wałka ØXA [mm]</label><input type="number" id="wpXA" class="form-input form-mono" value="${latheBlank.diameter}" /></div>
              <div class="form-group"><label class="form-label">ZA (naddatek czoła Z+)</label><input type="number" id="wpZA" class="form-input form-mono" value="${latheBlank.zFront}" /></div>
              <div class="form-group"><label class="form-label">ZI (koniec wałka Z-)</label><input type="number" id="wpZI" class="form-input form-mono" value="${zMinL}" /></div>
              <div class="form-group"><label class="form-label">ZB (krawędź szczęk Z-)</label><input type="number" id="wpZB" class="form-input form-mono" value="${zClampL}" /></div>
            ` : `
              <div class="form-group"><label class="form-label">Średn. zewn. rury ØXA [mm]</label><input type="number" id="wpXA" class="form-input form-mono" value="${latheBlank.diameter}" /></div>
              <div class="form-group"><label class="form-label">Średn. otworu ØXI [mm]</label><input type="number" id="wpXI" class="form-input form-mono" value="${latheBlank.innerDiameter || Math.round(latheBlank.diameter * 0.45)}" /></div>
              <div class="form-group"><label class="form-label">ZA (czoło Z+)</label><input type="number" id="wpZA" class="form-input form-mono" value="${latheBlank.zFront}" /></div>
              <div class="form-group"><label class="form-label">ZI (koniec rury Z-)</label><input type="number" id="wpZI" class="form-input form-mono" value="${zMinL}" /></div>
              <div class="form-group"><label class="form-label">ZB (krawędź szczęk Z-)</label><input type="number" id="wpZB" class="form-input form-mono" value="${zClampL}" /></div>
            `}
          </div>

          <div style="background:var(--bg-code); color:var(--text-code); border:1px solid var(--border-code); padding:0.65rem 0.85rem; border-radius:var(--radius-sm); font-family:var(--font-mono); font-size:0.82rem; margin-bottom:0.95rem;">
            Podgląd bloku NC: <strong id="wpPreviewCode" style="color:var(--accent-primary);"></strong>
          </div>

          <div style="display:flex; justify-content:flex-end; gap:0.5rem;">
            <button class="btn" onclick="CNCApp.closeModal()">Anuluj</button>
            <button class="btn btn-primary" id="btnApplyWorkpiece">✓ Zastosuj bryłę i wstaw WORKPIECE do kodu</button>
          </div>
        `;

        const computeWpCmd = () => {
          const za = Number(box.querySelector('#wpZA')?.value) || 0;
          const zi = Number(box.querySelector('#wpZI')?.value) || -30;
          if (wpType === 'MILL_BOX') {
            const x0 = Number(box.querySelector('#wpX0')?.value) || 0;
            const y0 = Number(box.querySelector('#wpY0')?.value) || 0;
            const x1 = Number(box.querySelector('#wpX1')?.value) || 100;
            const y1 = Number(box.querySelector('#wpY1')?.value) || 80;
            return `WORKPIECE(,,,"BOX",112,${za},${zi},-80,${x0},${y0},${x1},${y1})`;
          }
          if (wpType === 'MILL_RECT') {
            const w = Math.max(10, Number(box.querySelector('#wpW')?.value) || 100);
            const l = Math.max(10, Number(box.querySelector('#wpL')?.value) || 80);
            return `WORKPIECE(,,,"RECTANGLE",64,${za},${zi},-80,${w},${l})`;
          }
          if (wpType === 'MILL_CYL') {
            const xa = Math.max(10, Number(box.querySelector('#wpXA')?.value) || 100);
            return `WORKPIECE(,,,"CYLINDER",64,${za},${zi},-80,${xa})`;
          }
          const xa = Math.max(10, Number(box.querySelector('#wpXA')?.value) || 56);
          const zb = Number(box.querySelector('#wpZB')?.value) || (zi + 16);
          if (wpType === 'LATHE_CYL') {
            return `WORKPIECE(,,,"CYLINDER",192,${za},${zi},${zb},${xa})`;
          }
          const xi = Math.max(2, Math.min(xa - 2, Number(box.querySelector('#wpXI')?.value) || 24));
          return `WORKPIECE(,,,"PIPE",320,${za},${zi},${zb},${xa},${xi})`;
        };

        const updatePrev = () => {
          const prevEl = box.querySelector('#wpPreviewCode');
          if (prevEl) prevEl.textContent = computeWpCmd();
        };
        updatePrev();

        box.querySelector('#wpShapeSelect').addEventListener('change', (e) => {
          wpType = e.target.value;
          renderWpModal();
        });
        box.querySelectorAll('#wpFieldsHost input').forEach((inp) => inp.addEventListener('input', updatePrev));

        box.querySelector('#btnApplyWorkpiece').addEventListener('click', () => {
          const cmd = computeWpCmd();
          const lines = codeInput.value.split(/\r?\n/);
          const existingIdx = lines.findIndex((l) => /^\s*WORKPIECE\s*\(/i.test(l));
          if (existingIdx >= 0) {
            lines[existingIdx] = cmd;
          } else {
            // Wstaw tuż po początkowych komentarzach lub na samej górze
            let insIdx = 0;
            while (insIdx < lines.length && lines[insIdx].trim().startsWith(';')) insIdx++;
            lines.splice(insIdx, 0, cmd);
          }
          codeInput.value = lines.join('\n');
          window.CNCApp?.closeModal();
          compileAndStart(false);
          window.CNCApp?.toast('Zastosowano nową bryłę półfabrykatu WORKPIECE!');
        });
      }

      renderWpModal();
      modal.classList.add('open');
    });

    // 6. OKIENKO WYBORU I WSTAWIANIA NARZĘDZIA (JAK "SELECT TOOL" W SINUTRAIN)
    container.querySelector('#btnOpenToolPicker').addEventListener('click', () => {
      const modal = document.getElementById('appModal');
      const box = document.getElementById('appModalContent');
      if (!modal || !box) return;
      const userTools = window.CNCState.get().toolLibrary || [];
      const stdTools = machineMode === 'mill'
        ? [
            { cmd: 'T="FREZ_16" D1\nM6', desc: 'Frez walcowo-czołowy VHM Ø16 mm (90°)' },
            { cmd: 'T="FREZ_10" D1\nM6', desc: 'Frez walcowo-czołowy VHM Ø10 mm (90°)' },
            { cmd: 'T="FREZ_6" D1\nM6', desc: 'Frez walcowo-czołowy VHM Ø6 mm (kieszenie/rowki)' },
            { cmd: 'T="KULA_8" D1\nM6', desc: 'Frez kulowy Ø8 mm (R4 — powierzchnie 3D)' },
            { cmd: 'T="FAZOWNIK_16" D1\nM6', desc: 'Nawiertak / Fazownik 90° Ø16 mm (fazy i CYCLE60)' },
            { cmd: 'T="WIERTLO_8.5" D1\nM6', desc: 'Wiertło kręte 118° Ø8.5 mm (np. pod gwint M10)' }
          ]
        : [
            { cmd: 'T="ROUGHING_T80" D1', desc: 'Nóż zgrubny zewnętrzny CNMG 80° (r=0.8)' },
            { cmd: 'T="FINISH_T35" D1', desc: 'Nóż wykańczający profilowy VNMG 35° (r=0.4)' },
            { cmd: 'T="BORING_12" D1', desc: 'Wytaczak wewnętrzny do otworów i tulei (PIPE)' },
            { cmd: 'T="GROOVE_3" D1', desc: 'Przecinak / nóż do rowków szerokość 3 mm' },
            { cmd: 'T="THREAD_TOOL" D1', desc: 'Nóż do nacinania gwintów zewnętrznych (CYCLE97 / G33)' },
            { cmd: 'T="WIERTLO_10" D1', desc: 'Wiertło osiowe Ø10 mm w głowicy (wiercenie w X=0)' }
          ];

      box.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.75rem;">
          <h2 style="margin:0; font-size:1.16rem;">🔧 Wybierz narzędzie do programu (Select Tool)</h2>
          <button class="btn btn-sm" onclick="CNCApp.closeModal()">✕</button>
        </div>
        <p style="font-size:0.83rem; color:var(--text-muted); margin-top:0;">
          Kliknij narzędzie z Twojego Magazynu lub ze standardowego zestawu SinuTrain, aby wstawić wywołanie <code>T="..." D1</code> w miejscu kursora w edytorze:
        </p>

        <div style="font-weight:700; font-size:0.84rem; margin-bottom:0.4rem; color:var(--accent-primary);">1. Twój własny Magazyn Narzędzi (${userTools.length}):</div>
        <div style="display:flex; flex-direction:column; gap:0.35rem; margin-bottom:0.9rem;">
          ${userTools.length === 0
            ? `<div style="font-size:0.8rem; color:var(--text-muted);">Brak własnych narzędzi — możesz dodać je w dziale Kalkulatory → Własny Magazyn Narzędzi.</div>`
            : userTools.map((ut, idx) => `
                <button class="btn btn-sm" style="justify-content:space-between; text-align:left;" data-utidx="${idx}">
                  <span class="form-mono"><strong>T${ut.pocket}: "${ut.name}"</strong></span>
                  <span style="color:var(--text-muted);">Ø${ut.diameter} mm | R=${ut.cornerRadius || 0}</span>
                </button>
              `).join('')}
        </div>

        <div style="font-weight:700; font-size:0.84rem; margin-bottom:0.4rem; color:var(--accent-secondary);">2. Wzorcowe narzędzia symulatora (${machineMode === 'mill' ? 'Frezarka' : 'Tokarka'}):</div>
        <div style="display:flex; flex-direction:column; gap:0.35rem; margin-bottom:0.85rem;">
          ${stdTools.map((st, idx) => `
            <button class="btn btn-sm" style="justify-content:space-between; text-align:left;" data-stidx="${idx}">
              <code class="form-mono" style="color:var(--accent-primary);">${st.cmd.replace('\n', ' ')}</code>
              <span style="color:var(--text-muted); font-size:0.78rem;">${st.desc}</span>
            </button>
          `).join('')}
        </div>
      `;

      const insertAtCursor = (snippet) => {
        const start = codeInput.selectionStart ?? codeInput.value.length;
        const end = codeInput.selectionEnd ?? start;
        codeInput.value = codeInput.value.slice(0, start) + snippet + '\n' + codeInput.value.slice(end);
        window.CNCApp?.closeModal();
        compileAndStart(false);
        window.CNCApp?.toast('Wstawiono narzędzie do programu!');
      };

      box.querySelectorAll('[data-utidx]').forEach((b) => {
        b.addEventListener('click', () => {
          const ut = userTools[Number(b.getAttribute('data-utidx'))];
          if (ut) insertAtCursor(machineMode === 'mill' ? `T="${ut.name}" D1\nM6` : `T="${ut.name}" D1`);
        });
      });
      box.querySelectorAll('[data-stidx]').forEach((b) => {
        b.addEventListener('click', () => {
          const st = stdTools[Number(b.getAttribute('data-stidx'))];
          if (st) insertAtCursor(st.cmd);
        });
      });

      modal.classList.add('open');
    });

    const onResize = () => {
      if (!canvasHost.isConnected) return;
      const w = canvasHost.clientWidth || 600;
      const h = canvasHost.clientHeight || 500;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Start z pierwszym programem demonstracyjnym!
    compileAndStart(false);
    animate();

    simInstance = {
      loadExternalCode(newCode, mode = 'mill') {
        machineMode = mode;
        container.querySelectorAll('#simModeSeg .seg-btn').forEach((b) => {
          b.classList.toggle('active', b.getAttribute('data-mode') === machineMode);
        });
        codeInput.value = newCode;
        renderBlankControls();
        compileAndStart(false);
      },
      destroy() {
        isPlaying = false;
        if (rafId) cancelAnimationFrame(rafId);
        window.removeEventListener('resize', onResize);
        renderer.dispose();
      }
    };
  }

  window.CNCSimulator3D = {
    mount: mountSimulatorUI,
    DEMO_PROGRAMS
  };
})();
