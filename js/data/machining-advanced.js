/* ==========================================================================
   ZAAWANSOWANE KOMPENDIUM OBRÓBKI SKRAWANIEM, SYSTEMÓW NARZĘDZIOWYCH I SGP
   Opracowano na podstawie:
   - Z. Nowakowski (Politechnika Poznańska — Mechanik 2015, ATMiA 2008/2009) & Schunk
   - J.S. Agapiou (Metal Cutting Theory and Practice, Ch. 5) & G.T. Smith (Ch. 6)
   - W. Olszak (Obróbka skrawaniem, WNT), B. Storch (Podstawy obróbki skrawaniem)
   - K. Zaleski, J. Matuszak (Metrologia warstwy wierzchniej & Podstawy obróbki ubytkowej)
   - B. Meldner, J. Darlewski (Narzędzia skrawające w zautomatyzowanej produkcji)
   - J. Erbel (Encyklopedia technik wytwarzania, Tom II)
   ========================================================================== */
(function () {
  // ==========================================================================
  // 1A. INTERAKTYWNY DEKODER OPRAWEK TOKARSKICH ZEWNĘTRZNYCH (ISO 5608)
  // Przykład: P C L N R 25 25 M 12
  // ==========================================================================
  const HOLDER_EXT_SLOTS = [
    {
      pos: 1,
      title: '1. System mocowania płytki w gnieździe',
      options: {
        P: 'Dźwignia rozporowa przez otwór walcowy (P-system) — swobodny spływ wióra bez łapy od góry! Pierwszy wybór do dwustronnych płytek ujemnych (CNMG, WNMG, DNMG, VNMG).',
        D: 'Sztywny docisk dwukierunkowy (z góry i przez otwór, tzw. RC / D-clamp) — najwyższa stabilność indeksowania płytki przy toczeniu przerywanym, kopiowym i ciężkim (np. DCLNR, DDNNN).',
        M: 'Klin dociskowy przez otwór + łapa z góry (M-system) — klasyczne mocowanie wysokiej sztywności do średniej i ciężkiej obróbki (np. MWLNR, MCLNR).',
        S: 'Śruba ze łbem stożkowym (Torx) przez otwór (S-system) — kompaktowe mocowanie jednostronnych płytek dodatnich (CCMT, DCMT, VCMT, TCMT).',
        C: 'Łapa dociskowa tylko od góry (C-system) — dla płytek bez otworu (np. ceramika, CBN, płytki płaskie SNGN/CNGN).'
      }
    },
    {
      pos: 2,
      title: '2. Kształt pasującej płytki skrawającej',
      options: {
        C: 'Rombowa 80° — bardzo mocne naroże do toczenia wzdłużnego i planowania czoła (CNMG / CCMT).',
        W: 'Trygonalna 80° — 6 krawędzi skrawających w płytce dwustronnej WNMG (świetna ekonomia zgrubna).',
        D: 'Rombowa 55° — uniwersalna oprawka do toczenia profilowego i podcięć do ~27° (DNMG / DCMT).',
        V: 'Rombowa 35° — wąski profil do głębokich podcięć i wybierania resztek konturu do ~50° (VNMG / VCMT).',
        S: 'Kwadratowa 90° — ekstremalnie mocne naroże (8 krawędzi w SNMG) pod fazowanie i ciężkie zdzieranie pod kątem 45°/75°.',
        T: 'Trójkątna 60° — 3/6 krawędzi (TNMG / TCMT).',
        R: 'Okrągła — najwyższa wytrzymałość krawędzi pod superstopy, odkuwki i łagodne promienie.'
      }
    },
    {
      pos: 3,
      title: '3. Styl głowicy noża i główny kąt przystawienia κr',
      options: {
        L: 'κr = 95° (odsadzony) — NAJPOPULARNIEJSZY styl uniwersalny! Pozwala jednym nożem toczyć wzdłużnie do kołnierza 90° ORAZ planować czoło od zewnątrz do osi (5° luzu pomocniczego).',
        J: 'κr = 93° (odsadzony profilowy) — standard dla noży kopiowych z płytką 55°/35° (np. SDJCR, PDJNR, SVJBL).',
        A: 'κr = 90° (prosty do toczenia wzdłużnego bez planowania czoła).',
        F: 'κr = 90° (odsadzony czołowy — dedykowany głównie do planowania czół od osi na zewnątrz lub do osi).',
        K: 'κr = 75° (odsadzony do ciężkiego zdzierania płytką kwadratową, np. PSKNR — mocniejsze wejście bez kołnierza 90°).',
        D: 'κr = 45° (prosty do fazowania 45° i lekkiego zgrubnego wejścia w naskórek odkuwki, np. PSDNN).',
        V: 'κr = 72.5° (prosty symetryczny nóż kopiowy do kieszeni dwustronnych z płytką 35°, np. MVVNN).'
      }
    },
    {
      pos: 4,
      title: '4. Kąt przyłożenia płytki αn',
      options: {
        N: '0° (Płytka ujemna dwustronna) — oprawka sama nadaje ujemne pochylenie gniazda γo = -6° oraz αo = +6°!',
        C: '7° (Płytka dodatnia jednostronna) — mniejsze siły promieniowe Fp, idealna do smukłych wałków, stali nierdzewnej i aluminium.',
        B: '5° (Płytka dodatnia wzmocniona, np. VBMT w oprawce SVJBR).',
        P: '11° (Płytka dodatnia o bardzo lekkim skrawaniu, np. CPMT / TPUN).'
      }
    },
    {
      pos: 5,
      title: '5. Kierunek pracy noża (Prawy / Lewy / Neutralny)',
      options: {
        L: 'Lewy (Left) — NAJCZĘŚCIEJ wybierany w głowicy rewolwerowej tokarek CNC za osią obrotu (praca od konika do uchwytu z obrotami M04 lub płytką do dołu z M03!).',
        R: 'Prawy (Right) — standard na tokarkach konwencjonalnych z imakiem przed osią (praca od konika w stronę wrzeciona przy obrotach M03).',
        N: 'Neutralny (symetryczny) — umożliwia wcinanie i kopiowanie zarówno w lewo, jak i w prawo (np. MVVNN, PSDNN).'
      }
    },
    {
      pos: 6,
      title: '6. Wysokość trzonka h [mm] (wysokość osi ostrza)',
      options: {
        '12': '12 mm (małe tokarki stołowe i automaty wzdłużne Swiss-Type)',
        '16': '16 mm (lekkie tokarki CNC i konwencjonalne)',
        '20': '20 mm (standard średnich tokarek CNC z głowicą VDI30 / BMT45–55)',
        '25': '25 mm (najpopularniejszy standard przemysłowy tokarek CNC — VDI40 / BMT65!)',
        '32': '32 mm (ciężkie tokarki kłowe i karuzelowe)'
      }
    },
    {
      pos: 7,
      title: '7. Szerokość trzonka b [mm]',
      options: {
        '12': '12 mm',
        '16': '16 mm',
        '20': '20 mm',
        '25': '25 mm (przekrój kwadratowy 25×25 mm daje maksymalną sztywność skrętną i zgięciową)',
        '32': '32 mm'
      }
    },
    {
      pos: 8,
      title: '8. Długość całkowita oprawki l1 [mm]',
      options: {
        H: '100 mm (krótka sztywna oprawka do głowic rewolwerowych)',
        K: '125 mm (standard dla trzonków 16×16 oraz 20×20 mm)',
        M: '150 mm (standard dla trzonków 25×25 mm)',
        P: '170 mm (wydłużona do większych przekrojów 32×25 / 32×32 mm)',
        Q: '180 mm (długa)'
      }
    },
    {
      pos: 9,
      title: '9. Rozmiar krawędzi pasującej płytki l [mm]',
      options: {
        '06': '~6 mm (drobne wykańczanie)',
        '08': '~8 mm (np. popularna płytka WNMG 0804..)',
        '09': '~9.7 mm (np. CCMT 09T3..)',
        '11': '~11 mm (np. DCMT 11T3.. / DNMG 1104..)',
        '12': '~12.9 mm (przemysłowy standard CNMG 1204.. / SNMG 1204..)',
        '16': '~16.6 mm (np. VNMG 1604.. lub ciężka CNMG 1606..)'
      }
    }
  ];

  // ==========================================================================
  // 1A-BIS. INTERAKTYWNY DEKODER WYTACZAKÓW WEWNĘTRZNYCH (ISO)
  // Przykład: A 25 T - P C L N R 12  lub  E 16 R - S C L C R 09
  // ==========================================================================
  const BORING_BAR_SLOTS = [
    {
      pos: 1,
      title: '1. Materiał trzonka wytaczaka i chłodzenie (Kryterium L/D wg Meldnera i Sandvik)',
      options: {
        S: 'Stalowy pełny bez kanału chłodziwa — bezpieczna praca bez drgań do wysięgu maks. L ≤ 3.5–4 × d.',
        A: 'Stalowy z wewnętrznym kanałem chłodziwa kierowanym na ostrze — kluczowy do wypłukiwania wiórów z otworów nieprzelotowych (wysięg do 4 × d)!',
        E: 'Pełny węglik spiekany (VHM, moduł Younga E ≈ 600 GPa = 3× sztywniejszy od stali!) — praca bez drgań do wysięgu 5.5–6 × d!',
        C: 'Węglikowy z wewnętrznym chłodzeniem (lub trzonek stalowy z głowicą wymienną i chłodzeniem, zależnie od producenta — wysięg do 6 × d).',
        F: 'Wytaczak antywibracyjny z wbudowanym tłumikiem masowo-olejowym (np. Silent Tools) — eliminuje drgania samowzbudne na ekstremalnych wysięgach od 7 × d aż do 10–14 × d!'
      }
    },
    {
      pos: 2,
      title: '2. Średnica chwytu wytaczaka dm [mm] (decyduje o sztywności ~ d⁴ i D_min otworu!)',
      options: {
        '08': 'Ø8 mm (min. średnica otworu D_min ≈ 10–11 mm)',
        '10': 'Ø10 mm (min. średnica otworu D_min ≈ 12–13 mm)',
        '12': 'Ø12 mm (min. średnica otworu D_min ≈ 15–16 mm)',
        '16': 'Ø16 mm (min. średnica otworu D_min ≈ 20 mm)',
        '20': 'Ø20 mm (min. średnica otworu D_min ≈ 25 mm — zawsze wybieraj najgrubszy trzonek mieszczący się ze spływem wióra!)',
        '25': 'Ø25 mm (min. średnica otworu D_min ≈ 32 mm — od tego rozmiaru można już stosować mocne płytki ujemne P/D!)',
        '32': 'Ø32 mm (min. średnica otworu D_min ≈ 40 mm)',
        '40': 'Ø40 mm (min. średnica otworu D_min ≈ 50 mm)'
      }
    },
    {
      pos: 3,
      title: '3. Długość całkowita wytaczaka l1 [mm]',
      options: {
        K: '125 mm',
        M: '150 mm',
        Q: '180 mm',
        R: '200 mm',
        S: '250 mm',
        T: '300 mm',
        U: '350 mm',
        V: '400 mm'
      }
    },
    {
      pos: 4,
      title: '4. System mocowania płytki w głowicy wytaczaka',
      options: {
        S: 'Śruba Torx przez otwór — pierwszy wybór w małych i średnich otworach (małe opory płytek dodatnich CCMT/DCMT).',
        P: 'Dźwignia przez otwór — do większych wytaczaków (≥ Ø25 mm) z płytkami ujemnymi CNMG/DNMG/WNMG.',
        D: 'Sztywny docisk RC (z góry i przez otwór) — najwyższa powtarzalność i odporność na drgania przy dużych średnicach.',
        M: 'Klin + łapa z góry.'
      }
    },
    {
      pos: 5,
      title: '5. Kształt płytki',
      options: {
        C: 'Rombowa 80° (CCMT / CNMG) — pierwszy wybór do wytaczania wzdłużnego i planowania dna otworu.',
        D: 'Rombowa 55° (DCMT / DNMG) — do wytaczania profilowego i podcięć wewnętrznych.',
        V: 'Rombowa 35° (VCMT / VBMT) — do wąskich wybrani i kopiowania wewnętrznego.',
        W: 'Trygonalna 80° (WNMG / WCMT) — 6/3 mocnych naroży.',
        T: 'Trójkątna 60° (TCMT).'
      }
    },
    {
      pos: 6,
      title: '6. Kąt przystawienia κr w otworze (redukcja siły promieniowej Fp = mniej pisku!)',
      options: {
        L: 'κr = 95° — kieruje siłę skrawania osiowo wzdłuż wytaczaka zamiast odpychać go promieniowo! Minimalizuje drgania (chatter) i pozwala splanować płaskie dno 90°.',
        U: 'κr = 93° — standard wytaczaków profilowych z płytką 55° lub 35° (np. SDUCR, SVUCR).',
        Q: 'κr = 107.5° — zwiększony kąt (wg Meldnera rys. 3.1) do swobodnego kopiowania i podcinania czół wewnętrznych.',
        K: 'κr = 75° — do otworów przelotowych przy ciężkiej obróbce bez progu 90°.',
        F: 'κr = 90° — do podcinania czołowego od wewnątrz.'
      }
    },
    {
      pos: 7,
      title: '7. Kąt przyłożenia płytki αn',
      options: {
        C: '7° (Dodatnia) — OBOWIĄZKOWY wybór przy smukłych wytaczakach i otworach < Ø25–30 mm (zapobiega ocieraniu piętki płytki o wklęsłą ściankę otworu!).',
        P: '11° (Silnie dodatnia) — do bardzo małych otworów Ø8–14 mm i cienkościennych tulei.',
        B: '5° (Dodatnia wzmocniona).',
        N: '0° (Ujemna) — stosować wyłącznie w sztywnych wytaczakach o dużej średnicy (d ≥ 25–32 mm) przy obróbce zgrubnej.'
      }
    },
    {
      pos: 8,
      title: '8. Kierunek pracy wytaczaka',
      options: {
        R: 'Prawy (Right) — standard w wytaczaniu wewnętrznym przy obrotach prawych M03 (ostrze pracuje po właściwej stronie z odprowadzaniem wióra).',
        L: 'Lewy (Left) — do obrotów M04 lub wytaczania wycofującego od dna otworu na zewnątrz (back-boring).'
      }
    },
    {
      pos: 9,
      title: '9. Rozmiar krawędzi płytki l [mm]',
      options: {
        '06': '~6 mm (wytaczaki Ø8–12 mm, np. CCMT 060204)',
        '07': '~7.7 mm (wytaczaki Ø10–16 mm, np. DCMT 070204)',
        '08': '~8 mm (np. WNMG 080404)',
        '09': '~9.7 mm (wytaczaki Ø16–25 mm, np. CCMT 09T304)',
        '11': '~11 mm (wytaczaki Ø20–32 mm, np. DCMT 11T304)',
        '12': '~12.9 mm (duże wytaczaki ≥ Ø25–32 mm, np. CNMG 120408)'
      }
    }
  ];

  // ==========================================================================
  // 1B. INTERAKTYWNY DEKODER ŚCIERNIC SPOJONYCH WG PN-ISO 525
  // Przykład: 1 - 250×25×76.2 - 99A 60 K 7 V - 35 m/s
  // ==========================================================================
  const GRINDING_WHEEL_SLOTS = [
    {
      pos: 1,
      title: '1. Kształt geometryczny ściernicy (Typ wg ISO 525)',
      options: {
        '1': 'Typ 1 — Ściernica płaska prosta (podstawowa do szlifowania obwodowego wałków kłowego/bezkłowego oraz płaszczyzn).',
        '4': 'Typ 4 — Ściernica płaska dwustożkowa (do szlifowania obwiedniowego kół zębatych i gwintów).',
        '5': 'Typ 5 — Ściernica płaska z jednostronnym wybraniem (umożliwia podejście do kołnierza wałka).',
        '6': 'Typ 6 — Ściernica garnkowa walcowa (szlifowanie płaszczyzn czołem ściernicy i prowadnic).',
        '11': 'Typ 11 — Ściernica garnkowa stożkowa (standard na ostrzarkach uniwersalnych do ostrzenia frezów i rozwiertaków!).',
        '12': 'Typ 12 — Ściernica talerzowa (ostrzenie powierzchni natarcia frezów, przeciągaczy i pił).',
        '41': 'Typ 41 — Ściernica tarczowa płaska do przecinania.'
      }
    },
    {
      pos: 2,
      title: '2. Wymiary ściernicy D × T × H [mm] (Średnica zewn. × Szerokość × Otwór)',
      options: {
        '250×25×76.2': 'Ø250 × 25 × Ø76.2 mm (klasyczna szlifierka do płaszczyzn, otwór 3 cale)',
        '350×40×127': 'Ø350 × 40 × Ø127 mm (szlifierka kłowa do wałków, otwór 5 cali)',
        '400×50×127': 'Ø400 × 50 × Ø127 mm (produkcyjna szlifierka do wałków)',
        '150×10×32': 'Ø150 × 10 × Ø32 mm (ostrzarka narzędziowa)',
        '40×25×13': 'Ø40 × 25 × Ø13 mm (mała ściernica trzpieniowa/wewnętrzna do szlifowania otworów)'
      }
    },
    {
      pos: 3,
      title: '3. Rodzaj materiału ściernego (ziarna)',
      options: {
        '95A': 'Elektrokorund zwykły brązowy (~95% Al2O3, ciągliwy) — szlifowanie zgrubne stali konstrukcyjnych niehartowanych i odkuwek.',
        '99A': 'Elektrokorund szlachetny biały (>99% Al2O3, kruchy, łatwo samoostrzący!) — pierwszy wybór do szlifowania precyzyjnego stali hartowanych bez przypaleń!',
        CrA: 'Elektrokorund chromowy różowy — wykańczające szlifowanie stali stopowych, narzędziowych i gwintów.',
        SG: 'Elektrokorund submikrokrystaliczny ceramiczny (Sol-Gel / Cubitron) — mikro-wykruszanie nanokryształów, ogromna wydajność HEDG stali trudnoskrawalnych.',
        '98C': 'Węglik krzemu czarny (SiC) — obróbka materiałów kruchych i o niskiej wytrzymałości na rozciąganie: żeliwo szare, metale nieżelazne (mosiądz, Al), kamień.',
        '99C': 'Węglik krzemu zielony (SiC wysokiej czystości) — twardy i ostry: ostrzenie płytek z węglików spiekanych oraz ceramiki.',
        CBN: 'Regularny azotek boru (Borazon) — supertwarde szlifowanie stali szybkotnących HSS, stali narzędziowych >58 HRC i nadstopów niklu.',
        PKD: 'Diament syntetyczny (D) — wyłącznie do szlifowania i ostrzenia frezów/wierteł monolitycznych VHM, ceramiki, szkła i grafitu (zakaz do stali!).'
      }
    },
    {
      pos: 4,
      title: '4. Wielkość ziarna ściernego (numer ziarnistości wg FEPA)',
      options: {
        '36': 'F36 (Grube ~500 µm) — zgrubne zdzieranie dużych naddatków na dużych płaszczyznach, chłodna praca.',
        '46': 'F46 (Średnio-grube ~355 µm) — uniwersalne szlifowanie płaszczyzn i otworów bez zaklejania ściernicy.',
        '60': 'F60 (Średnie ~250 µm) — najpopularniejszy standard warsztatowy do szlifowania kłowego wałków i płaszczyzn (Ra ≈ 0.4–0.8 µm).',
        '80': 'F80 (Drobne ~180 µm) — dokładne szlifowanie wykańczające i profilowe z małym promieniem naroża (Ra ≈ 0.2–0.4 µm).',
        '120': 'F120 (Bardzo drobne ~106 µm) — ostrzenie narzędzi, szlifowanie gwintów i wykańczanie precyzyjne (Ra ≈ 0.16–0.32 µm).',
        '220': 'F220 (Mikroziarno ~58 µm) — lustrzane szlifowanie wykańczające i dogładzanie.'
      }
    },
    {
      pos: 5,
      title: '5. Stopień twardości ściernicy (siła wiązania ziarna przez spoiwo: A=miękka .. Z=twarda)',
      options: {
        H: 'Miękka (H) — do BARDZO TWARDYCH stali narzędziowych (>60 HRC), węglików i dużych powierzchni styku (czoło garnka): stępione ziarno natychmiast wypada i odsłania nowe ostre, chroniąc detal przed przypaleniem!',
        J: 'Średnio-miękka (J) — idealna do szlifowania płaszczyzn i otworów w stalach hartowanych oraz HSS.',
        K: 'Średnio-miękka/średnia (K) — ZŁOTY STANDARD uniwersalny do kłowego szlifowania wałków hartowanych i ulepszanych!',
        L: 'Średnia (L) — szlifowanie stali ulepszanych cieplnie i konstrukcyjnych.',
        M: 'Średnio-twarda (M) — do materiałów MIĘKKICH (stale niskowęglowe) i małego styku (ziarno tępi się wolno, więc spoiwo musi trzymać je dłużej).',
        P: 'Twarda (P) — do szlifowania kształtowego z zachowaniem ostrego naroża, okrawania i przecinania.'
      }
    },
    {
      pos: 6,
      title: '6. Numer struktury N (udział objętościowy ziarna Vz = 62 - 2·N [%])',
      options: {
        '5': 'Struktura zwarta (N=5 → Vz = 52% ziaren) — duże zagęszczenie ziaren, wysoka trwałość profilu naroża przy szlifowaniu gwintów i kształtek.',
        '7': 'Struktura średnia (N=7 → Vz = 48% ziaren) — uniwersalny standard do szlifowania wałków i płaszczyzn.',
        '9': 'Struktura otwarta (N=9 → Vz = 44% ziaren) — lepsze wnikanie chłodziwa i mniejsze nagrzewanie przy szlifowaniu otworów i płaszczyzn czołem.',
        '12': 'Struktura wielkoporowa (N=12 → Vz = 38% ziaren) — ogromne pory na wióry i chłodziwo: dedykowana do głębokiego szlifowania Creep-Feed / HEDG oraz materiałów ciągliwych i zalepiających!'
      }
    },
    {
      pos: 7,
      title: '7. Rodzaj spoiwa i dopuszczalna prędkość robocza vs [m/s]',
      options: {
        'V (35 m/s)': 'V — Spoiwo ceramiczne (Vitrified), vs ≤ 35 m/s: sztywne, kruche, porowate, całkowicie odporne na wodę, oleje i emulsje, łatwe do obciągania diamentem (80% szlifierek!).',
        'V (50 m/s)': 'V — Spoiwo ceramiczne wzmocnione pod szlifowanie szybkościowe HSG (vs = 50–63 m/s).',
        'B (63 m/s)': 'B — Spoiwo żywiczne / bakelitowe (Resinoid), vs ≤ 63–80 m/s: elastyczne i odporne na udary — standard do ściernic diamentowych/CBN (ostrzenie VHM/HSS) oraz tarcz do cięcia (uwaga: alkaliczne chłodziwo o pH > 9 degraduje żywicę!).',
        'M (40 m/s)': 'M — Spoiwo metalowe spiekane (brąz) dla ściernic PKD/CBN o ekstremalnej trwałości kształtu (wymaga specjalnego obciągania).',
        'G (80 m/s)': 'G — Spoiwo galwaniczne niklowe (jednowarstwowe CBN/PKD) — brak obciągania, agresywne chłodne szlifowanie szybkościowe HSG!'
      }
    }
  ];

  // ==========================================================================
  // 2A. TWARDE DANE BADAWCZE OPRAWEK FREZARSKICH (POLITECHNIKA POZNAŃSKA & SCHUNK)
  // ==========================================================================
  const HOLDER_BENCHMARKS = [
    {
      name: 'Oprawka Hydrauliczna (np. Schunk TENDO)',
      runout3d: '≤ 3 µm (realnie ~2–4 µm)',
      toolLifePP: 314,
      raPP: '0.78 µm',
      toolLifeSchunk: 181,
      costEurMin: '0.39 EUR/min (Najtańsza!)',
      stiffnessK: '21.8 N/µm (+240%)',
      dampingXi: 'ξ ≈ 0.071 (Komora olejowa!)',
      deflection56HRC: '12–40 µm (3× mniejsze!)',
      verdict: 'NAJWYŻSZA TRWAŁOŚĆ (+290% vs Weldon, +47% vs termiczna!). Tłumienie mikro-drgań przez olej chroni kruche ostrza VHM; zacisk jednym kluczem imbusowym, zwrot zakupu już po ~2.8 h pracy! Ograniczenie: max temp. pracy ~50–80°C (nie przegrzewać na sucho).'
    },
    {
      name: 'Oprawka Termoskurczowa (Shrink-Fit)',
      runout3d: '≤ 3 µm (na 5×d: ~5–7 µm)',
      toolLifePP: 213,
      raPP: '0.90 µm',
      toolLifeSchunk: 145,
      costEurMin: '0.48 EUR/min',
      stiffnessK: '8.9 N/µm',
      dampingXi: 'ξ ≈ 0.017 (Małe tłumienie)',
      deflection56HRC: '40–115 µm',
      verdict: 'Bardzo smukły kołnierz (kąt 3°–4.5°) niezastąpiony w głębokich formach 5-osiowych oraz ogromny moment zacisku i wyważenie HSM do 40 000 obr/min. Brak warstwy tłumiącej (monolityczna stal) i wymaga nagrzewnicy indukcyjnej.'
    },
    {
      name: 'Oprawka Poligonalna (Schunk TRIBOS-R / S)',
      runout3d: '≤ 3 µm (niezużywalna!)',
      toolLifePP: null,
      raPP: '~0.82 µm',
      toolLifeSchunk: 171,
      costEurMin: '0.41 EUR/min',
      stiffnessK: 'Wysoka (struktura komórkowa)',
      dampingXi: 'ξ ≈ 0.045 (Dobre tłumienie)',
      deflection56HRC: '18–55 µm',
      verdict: 'Trójkątno-poligonalny otwór odkształcany sprężyście w prasce hydraulicznej poza maszyną: brak jakichkolwiek części ruchomych, świetne wyważenie G2.5 do >50 000 obr/min w mikrofrezowaniu!'
    },
    {
      name: 'Oprawka z Tuleją Rozprężną (SINO-T) / Wałeczkowa (Multi Lock / powRgrip)',
      runout3d: '≤ 3–5 µm (na 3×d: ~7–9 µm)',
      toolLifePP: null,
      raPP: '~0.85 µm',
      toolLifeSchunk: 179,
      costEurMin: '0.39 EUR/min',
      stiffnessK: 'Bardzo wysoka (łożysko igiełkowe)',
      dampingXi: 'ξ ≈ 0.052 (Tarcie mikrostyków)',
      deflection56HRC: '15–45 µm',
      verdict: 'W konstrukcji wałeczkowej (Nikken Multi Lock) klatka z pochyłymi igiełkami podczas dokręcania wciąga tuleję bez skręcania frezu — potężny moment przenoszony do ciężkiego zgrubnego HPC i tłumienie drgań!'
    },
    {
      name: 'Tulejka Precyzyjna 8° z łożyskiem TiN (np. Nikken Slim Chuck)',
      runout3d: '~5–7 µm (nawet na 5×d!)',
      toolLifePP: 185,
      raPP: '0.88 µm',
      toolLifeSchunk: null,
      costEurMin: '~0.44 EUR/min',
      stiffnessK: 'Średnio-wysoka',
      dampingXi: 'ξ ≈ 0.035',
      deflection56HRC: '30–85 µm',
      verdict: 'Zredukowany kąt stożka tulejki z 16° (ER) do 8° podwaja siłę zacisku promieniowego, a łożyskowana nakrętka z pierścieniem TiN eliminuje skręcanie nacięć tulejki podczas dokręcania (bicie spada z 22 µm do 7 µm!).'
    },
    {
      name: 'Klasyczna Oprawka z Tulejką Zaciskową ER (DIN 6499, kąt 16°)',
      runout3d: '10–20 µm (na 5×d: 20–26 µm)',
      toolLifePP: 133,
      raPP: '0.99 µm',
      toolLifeSchunk: 128,
      costEurMin: '0.54 EUR/min (+38% drożej!)',
      stiffnessK: '6.4 N/µm (Histereza pod F=1kN!)',
      dampingXi: 'ξ ≈ 0.024',
      deflection56HRC: '45–130 µm',
      verdict: 'Najtańsza w zakupie i najbardziej uniwersalna (szeroki zakres zacisku do wierteł i gwintowników), ale skręcanie tulejki przez zwykłą nakrętkę powoduje bicie >15 µm, przez co tylko 1–2 ostrza frezu zbierają większość wióra!'
    },
    {
      name: 'Oprawka Weldon (DIN 1835B / DIN 6535 HB ze śrubą boczną)',
      runout3d: '18–30 µm',
      toolLifePP: 80,
      raPP: '1.69 µm (2× gorsze Ra!)',
      toolLifeSchunk: null,
      costEurMin: '> 0.72 EUR/min (Najdroższa w ekspl.!)',
      stiffnessK: 'Niesymetryczna',
      dampingXi: 'ξ ≈ 0.015',
      deflection56HRC: '> 140 µm + silny chatter',
      verdict: 'Śruba boczna wypycha chwyt frezu na jedną ściankę otworu (gwarantowane bicie ~20+ µm i niewyważenie w HSM!). W testach PP frez VHM zużył się do VB=0.3 mm już po 80 minutach (prawie 4× szybciej niż w hydraulicznej!). Stosować wyłącznie tam, gdzie priorytetem jest 100% blokada przed wyciągnięciem zgrubnego frezu o dużym λs.'
    }
  ];

  // ==========================================================================
  // 2B. ZŁĄCZA WRZECIONOWE DWUPOWIERZCHNIOWE I SYSTEMY MODUŁOWE
  // ==========================================================================
  const SPINDLE_INTERFACES = [
    {
      code: 'SK / BT / CAT (7:24 — styk jednopowierzchniowy)',
      standard: 'DIN 69871 / MAS 403 / ASME B5.50',
      contact: 'Tylko stożek 7:24 (16°35\'39") — szczelina czołowa ~1.5–3.2 mm',
      maxRpm: '10 000–12 000 obr/min',
      repeatability: 'Osiowa Z: ±10–30 µm przy wysokich obrotach | Promieniowa: 3–8 µm',
      details: 'Klasyczny pełny stożek (nie samohamowny — łatwe wypadanie z gniazda przy wymianie ATC). Wada w HSM: powyżej 12 000 obr/min siła odśrodkowa rozszerza wrzeciono, sprężyny talerzowe wciągają oprawkę w głąb osi +Z (błąd głębokości frezowania do 0.03 mm i zakleszczanie stożka po zatrzymaniu!), a kołysanie pod siłą promieniową wywołuje korozję cierną (fretting).'
    },
    {
      code: 'BIG-PLUS® (7:24 Sztywny Dual-Contact)',
      standard: 'Licencja BIG Daishowa (kompatybilny z SK/BT/CAT)',
      contact: 'Jednoczesny sztywny styk na stożku 7:24 ORAZ na czole wrzeciona!',
      maxRpm: '15 000–20 000 obr/min',
      repeatability: 'Osiowa Z i promieniowa: ≤ 2–3 µm (+40–60% sztywności zgięciowej)',
      details: 'Wymaga specjalnie przeszlifowanego czoła wrzeciona maszyny oraz oprawek w tolerancji Big-Plus (zwykłe oprawki BT pasują do wrzeciona Big-Plus, a oprawki Big-Plus do zwykłego wrzeciona, ale styk dwupłaszczyznowy zachodzi tylko w parze Big-Plus + Big-Plus!). Całkowicie eliminuje wciąganie w osi +Z i fretting.'
    },
    {
      code: 'Nikken 3LOCK / Showa D-F-C / AHO (7:24 Podatny Dual-Contact)',
      standard: 'Modyfikowane oprawki 7:24 (pasują do zwykłych wrzecion z gładkim czołem!)',
      contact: 'Stożek 7:24 + podatna tuleja / pierścień czołowy dociskany sprężynami talerzowymi lub rozciętym pierścieniem stożkowym',
      maxRpm: '14 000–18 000 obr/min',
      repeatability: 'Redukcja błędu zarysu Δw i chropowatości Ra o ~25% (badania Nowakowskiego)',
      details: 'Pozwalają uzyskać podparcie czołowe bez kupowania wrzeciona Big-Plus! Uwaga z badań Politechniki Poznańskiej (Mechanik 2015): ponieważ kołnierz czołowy ma ograniczoną sztywność sprężyn, przy bardzo ciężkim frezowaniu zgrubnym (ap > 5 mm, duża siła promieniowa Fr) po przekroczeniu siły wstępnego napięcia może nastąpić jednostronne odklejenie pierścienia od czoła wrzeciona — najlepsze efekty dają w obróbce półwykańczającej i wykańczającej!'
    },
    {
      code: 'HSK-A / HSK-E / HSK-F / HSK-T (Stożek drążony 1:10)',
      standard: 'DIN 69893 / ISO 12164',
      contact: 'Styk dwupłaszczyznowy: cienkościenny pusty stożek 1:10 + szeroki kołnierz czołowy',
      maxRpm: 'HSK-A63: 20 000–25 000 | HSK-E40/E50: 30 000–45 000+ obr/min',
      repeatability: 'Powtarzalność wymiany w X/Y/Z < 1.5–2 µm, 50% mniejsza masa od SK40!',
      details: 'Szczęki rozporowe od wewnątrz rozpychają elastyczny stożek i dociągają czoło oprawki do czoła wrzeciona. Ze wzrostem obrotów cienkościenny stożek HSK rozszerza się od siły odśrodkowej SZYBCIEJ niż masywne wrzeciono — siła zacisku ROŚNIE wraz z obrotami! Odmiany: HSK-A (z wycięciami pod ATC i wpustami), HSK-E/F (idealnie symetryczne BEZ wpustów i rowków — zero zaburzenia wyważenia w ultra-HSM!), HSK-T (ciasno pasowany wpust pod noże tokarskie w centrach Mill-Turn dla dokładności wysokości ostrza w osi Y ±0.01 mm).'
    },
    {
      code: 'Coromant Capto® (C3, C4, C5, C6, C8, C10)',
      standard: 'ISO 26623',
      contact: 'Stożkowo-poligonalny (trójkątny przekrój o łagodnych łukach 1:20) + styk czołowy',
      maxRpm: 'Do 20 000+ obr/min (oraz ogromny moment obrotowy w toczeniu!)',
      repeatability: '±2 µm w osi X, Y i Z (samocentrowanie bez żadnych wpustów i luzów!)',
      details: 'Uniwersalny standard nr 1 dla centrów wielozadaniowych Mill-Turn (np. DMG MORI NTX, Mazak Integrex): to samo gniazdo wrzeciona obrabia zarówno wirującymi frezami/wiertłami, jak i zablokowanymi nożami tokarskimi i wytaczakami! Kształt poligonalny rozkłada moment skręcający równomiernie na całym obwodzie bez karbów.'
    },
    {
      code: 'Kennametal KM™ / D\'Andrea MHD / Sandvik BTS / VDI & BMT',
      standard: 'Systemy modułowe tokarskie, wytaczarskie i głowic rewolwerowych',
      contact: 'Stożek 1:10 z zamkiem kulowym 55° (KM) / walcowo-stożkowy (MHD) / styk czołowy (BTS, BMT)',
      maxRpm: 'Zależnie od głowicy (napędzane BMT do 6 000–12 000 obr/min)',
      repeatability: 'KM & BTS: ±2–2.5 µm (wymiana głowicy w <30 s bez toczenia próbnego!)',
      details: '• Kennametal KM: mechanizm 2 kul pod kątem 55° daje przełożenie siły 3.5:1 (>31 kN docisku z 8.9 kN uciągu). • Badania ATMiA (Nowakowski & Ślimak): nóż zespolony BTS ma minimalnie niższą częstotliwość własną od jednolitego trzonka 25×32 (1933 Hz vs 2450 Hz), ale dzięki tarciu w styku modułowym aż 3-KROTNIE SZYBCIEJ wygasza drgania impulsowe (0.008 s vs 0.023 s)! • W głowicach tokarek CNC: system BMT (przykręcany 4 śrubami do płaskiego czoła tarczy) jest wielokrotnie sztywniejszy od klasycznego ząbkowanego chwytu okrągłego VDI (DIN 69880).'
    }
  ];

  // ==========================================================================
  // 2C. POMIAR NARZĘDZI (PRESETTING) I GOSPODARKA NARZĘDZIOWA (G.T. SMITH & MELDNER)
  // ==========================================================================
  const TOOL_MANAGEMENT_CARDS = [
    {
      title: '🔴 Bezstykowa Bramka Laserowa (np. Renishaw NC4 / Blum LaserControl)',
      badge: 'Pomiar przy pełnych obrotach HSM',
      points: [
        '**Pomiar dynamiczny przy roboczych obrotach wrzeciona**: Narzędzie przecina wiązkę lasera wirując np. z prędkością `12 000 obr/min` — system mierzy **rzeczywisty promień i długość uwzględniając bicie oprawki oraz odkształcenie wrzeciona** (wykrywa też jedno wyszczerbione ostrze w głowicy wielopłytkowej!).',
        '**Błyskawiczna kontrola złamania narzędzia (`Broken Tool Detection`)**: W zaledwie **`0.1–0.3 s`** po wyjściu małego wiertła `Ø0.5 mm` lub gwintownika z otworu sprawdza w cyklu, czy narzędzie jest całe, zanim następna operacja rozbije gwintownik o dno!',
        '**Zasada posuwu pomiarowego (G.T. Smith)**: Aby błąd dyskretyzacji na jeden obrót nie przekroczył `1 µm`, w ostatniej fazie najazdu posuw $V_f$ dobiera się z warunku $f_{\\text{obr}} = V_f / n \\le 0.001\\text{ mm/obr}$ (np. przy `3000 obr/min` posuw pomiarowy wynosi `3 mm/min`), a osłona powietrzna *MicroHole* i filtr odrzucania kropel chronią przed fałszywym wyzwoleniem przez chłodziwo.'
    ]
    },
    {
      title: '🟢 Sonda Stykowa Narzędziowa (Kostka TT140 / Ramię tokarskie Tool Eye)',
      badge: 'Standard na frezarkach 3X i tokarkach',
      points: [
        '**Zasada działania**: Na frezarce szlifowany krążek/kostka węglikowa na stole (dla frezów o średnicy większej niż trzpień — pomiar z powolnym lewym obrotem wrzeciona `M04`, aby ostrza nie nacięły trzpienia pomiarowego!). Na tokarce opuszczane ramię z czujnikiem 4-kierunkowym (`+X, -X, +Z, -Z`) automatycznie wpisuje `Length X` i `Length Z` do tabeli offsetów Sinumerika.',
        '**Kompensacja wydłużenia cieplnego wrzeciona (`Thermal Drift`)**: Rozgrzane po godzinie pracy wrzeciono potrafi wydłużyć się w osi `-Z` o **`10–35 µm`**! Cykliczny pomiar narzędzia (lub trzpienia wzorcowego) na sondzie w trakcie zmiany automatycznie koryguje dryft termiczny osi Z.'
      ]
    },
    {
      title: '🔭 Zewnętrzny Presetter Optyczny (np. Zoller) + Sister Tooling & RFID',
      badge: '8% czasu skrawania → wzrost produktywności',
      points: [
        '**Dlaczego ustawiamy narzędzia poza maszyną (`Off-machine Presetting`)?** Według przytaczanych przez G.T. Smitha badań przemysłowych MTTF, z `8736 h` w roku kalendarzowym przeciętna obrabiarka fizycznie skrawa wiór tylko przez ok. **8–15% czasu**, a ogromna część strat to przezbrajanie i pomiar narzędzi na stojącej maszynie. Zewnętrzny presetter z kamerą CCD mierzy długość, promień i bicie z dokładnością `±2 µm` podczas gdy CNC cały czas pracuje (oszczędność `~3 min` na każdym narzędziu i `>12.5%` wzrostu wydajności gniazda!).',
        '**Narzędzia bliźniacze (`Sister Tooling`) i Chipy RFID (`Balluff`)**: W produkcji seryjnej w magazynie umieszcza się duplikaty narzędzia (np. `T="FREZ_D12"` Duplo 1 i Duplo 2). Sterownik Sinumerik zlicza wyłącznie **aktywny czas posuwów roboczych `G01/G02/G03`** (lub liczbę detali) i po osiągnięciu trwałości Taylora (np. `45 min`) automatycznie pobiera narzędzie bliźniacze, a chip RFID w uchwycie oprawki wyklucza pomyłkę przy wpisywaniu korektorów!'
      ]
    }
  ];

  // ==========================================================================
  // 4A. METROLOGIA WARSTWY WIERZCHNIEJ (SGP) — SCHEMAT SVG KRZYWEJ ABBOTTA-FIRESTONE'A
  // ==========================================================================
  function renderAbbottFirestoneSvg() {
    return `
      <svg viewBox="0 0 980 346" style="width:100%; height:auto; display:block; background:var(--bg-surface-2); border:1px solid var(--border-strong); border-radius:var(--radius-sm);" role="img" aria-label="Porównanie profili o tym samym Ra oraz Krzywa udziału materiałowego Abbotta-Firestone'a Rpk Rk Rvk">
        <defs>
          <marker id="arrSgp" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
            <polygon points="0 0, 7 3.5, 0 7" fill="var(--text-muted)" />
          </marker>
        </defs>

        <!-- LEWY PANEL: DWA PROFILE O TYM SAMYM Ra = 1.6 um! -->
        <text x="16" y="24" fill="var(--text-main)" font-size="12.5" font-weight="700" font-family="Inter, sans-serif">1. Dlaczego samo Ra nie wystarcza? (Oba profile mają Ra = 1.6 µm!)</text>

        <!-- Profil A: Rsk > 0 (ostre grzbiety) -->
        <rect x="16" y="36" width="464" height="132" rx="6" fill="var(--bg-input)" stroke="var(--border-color)" />
        <text x="28" y="55" fill="#ef4444" font-size="11.5" font-weight="700" font-family="Inter, sans-serif">Profil A: Skośność dodatnia Rsk &gt; 0 (np. zwykłe toczenie)</text>
        <line x1="28" y1="108" x2="466" y2="108" stroke="var(--text-dim)" stroke-dasharray="4 3" stroke-width="1" />
        <text x="378" y="102" fill="var(--text-dim)" font-size="9.5" font-family="JetBrains Mono, monospace">Linia średnia m</text>
        <path d="M 30 126 Q 48 128 58 66 Q 68 128 88 126 Q 106 128 116 64 Q 126 128 146 126 Q 164 128 174 67 Q 184 128 204 126 Q 222 128 232 65 Q 242 128 262 126 Q 280 128 290 66 Q 300 128 320 126 Q 338 128 348 64 Q 358 128 378 126 Q 396 128 406 67 Q 416 128 436 126 L 462 126" fill="none" stroke="#ef4444" stroke-width="2.1" />
        <text x="28" y="152" fill="var(--text-muted)" font-size="10.2" font-family="Inter, sans-serif">⚠️ Ostre grzbiety szybko ścierają się pod naciskiem → utrata pasowania po dotarciu!</text>

        <!-- Profil B: Rsk < 0 (płaskowyż plateau - honowanie) -->
        <rect x="16" y="180" width="464" height="150" rx="6" fill="var(--bg-input)" stroke="var(--border-color)" />
        <text x="28" y="199" fill="#10b981" font-size="11.5" font-weight="700" font-family="Inter, sans-serif">Profil B: Skośność ujemna Rsk &lt; 0 — Plateau (np. honowanie)</text>
        <line x1="28" y1="238" x2="466" y2="238" stroke="var(--text-dim)" stroke-dasharray="4 3" stroke-width="1" />
        <path d="M 30 222 L 78 222 L 86 286 L 94 222 L 152 222 L 160 289 L 168 222 L 226 222 L 234 284 L 242 222 L 300 222 L 308 290 L 316 222 L 374 222 L 382 285 L 390 222 L 460 222" fill="none" stroke="#10b981" stroke-width="2.2" />
        <text x="28" y="306" fill="var(--text-muted)" font-size="10.2" font-family="Inter, sans-serif">✅ Płaskie grzbiety przenoszą nacisk, a głębokie rysy utrzymują film olejowy!</text>
        <text x="28" y="321" fill="var(--text-dim)" font-size="9.8" font-family="JetBrains Mono, monospace">Zastosowanie: tuleje cylindrowe, prowadnice, czopy pod panewki i uszczelnienia.</text>

        <!-- PRAWY PANEL: KRZYWA ABBOTTA-FIRESTONE'A (ISO 13565-2: Rpk, Rk, Rvk) -->
        <text x="498" y="24" fill="var(--text-main)" font-size="12.5" font-weight="700" font-family="Inter, sans-serif">2. Krzywa nośności Abbotta-Firestone'a (ISO 13565-2)</text>
        <rect x="498" y="36" width="466" height="294" rx="6" fill="var(--bg-input)" stroke="var(--border-color)" />

        <!-- Osie wykresu Rmr(c) [%] vs Wysokość c [um] -->
        <line x1="562" y1="58" x2="562" y2="282" stroke="var(--text-main)" stroke-width="1.5" />
        <line x1="562" y1="282" x2="918" y2="282" stroke="var(--text-main)" stroke-width="1.5" marker-end="url(#arrSgp)" />
        <text x="652" y="314" fill="var(--text-main)" font-size="11" font-weight="600" font-family="Inter, sans-serif">Udział materiałowy Rmr(c) [0% → 100%]</text>
        <text x="553" y="297" fill="var(--text-muted)" font-size="10" font-family="JetBrains Mono, monospace">0%</text>
        <text x="882" y="297" fill="var(--text-muted)" font-size="10" font-family="JetBrains Mono, monospace">100%</text>

        <!-- Poziomy podziału Rpk / Rk / Rvk -->
        <line x1="562" y1="100" x2="896" y2="100" stroke="var(--accent-primary)" stroke-dasharray="4 3" stroke-width="1.1" />
        <line x1="562" y1="216" x2="896" y2="216" stroke="var(--accent-primary)" stroke-dasharray="4 3" stroke-width="1.1" />

        <!-- Sieczna równoważna -->
        <line x1="562" y1="100" x2="896" y2="216" stroke="#f59e0b" stroke-width="1.6" stroke-dasharray="6 3" />

        <!-- Właściwa krzywa esowa Abbotta -->
        <path d="M 562 64 C 572 84, 585 95, 606 100 C 670 125, 778 186, 846 216 C 874 228, 888 248, 896 272" fill="none" stroke="var(--accent-secondary)" stroke-width="3" />

        <!-- Trójkąt Rpk i Trójkąt Rvk -->
        <polygon points="562,64 562,100 606,100" fill="rgba(239,68,68,0.22)" stroke="#ef4444" stroke-width="1.2" />
        <polygon points="846,216 896,216 896,272" fill="rgba(14,165,233,0.24)" stroke="#0ea5e9" stroke-width="1.2" />

        <!-- Pionowe linie Mr1 i Mr2 -->
        <line x1="606" y1="100" x2="606" y2="282" stroke="#ef4444" stroke-dasharray="3 3" stroke-width="1" />
        <text x="596" y="297" fill="#ef4444" font-size="10" font-weight="700" font-family="JetBrains Mono, monospace">Mr1</text>

        <line x1="846" y1="216" x2="846" y2="282" stroke="#0ea5e9" stroke-dasharray="3 3" stroke-width="1" />
        <text x="834" y="297" fill="#0ea5e9" font-size="10" font-weight="700" font-family="JetBrains Mono, monospace">Mr2</text>

        <!-- Etykiety stref -->
        <text x="514" y="86" fill="#ef4444" font-size="11.5" font-weight="800" font-family="JetBrains Mono, monospace">Rpk</text>
        <text x="616" y="86" fill="#ef4444" font-size="10.5" font-weight="600" font-family="Inter, sans-serif">Wierzchołki ścierane przy docieraniu</text>

        <text x="518" y="162" fill="var(--accent-primary)" font-size="12" font-weight="800" font-family="JetBrains Mono, monospace">Rk</text>
        <text x="692" y="150" fill="var(--text-main)" font-size="11" font-weight="700" font-family="Inter, sans-serif">Rdzeń nośny profilu (Rk)</text>
        <text x="692" y="166" fill="var(--text-muted)" font-size="10" font-family="Inter, sans-serif">Decyduje o trwałości eksploatacyjnej</text>

        <text x="514" y="248" fill="#0ea5e9" font-size="11.5" font-weight="800" font-family="JetBrains Mono, monospace">Rvk</text>
        <text x="626" y="248" fill="#0ea5e9" font-size="10.5" font-weight="600" font-family="Inter, sans-serif">Doliny smarne (zasobniki oleju Rvk)</text>
      </svg>
    `;
  }

  // ==========================================================================
  // 4A–4C. TABELE PARAMETRÓW SGP, USTAWIEŃ PROFILOGRAFOMETRU I KIERUNKOWOŚCI
  // ==========================================================================
  const SGP_PARAMETERS = [
    { sym: 'Ra / Rq', norm: 'ISO 4287', group: 'Amplitudowe średnie', desc: 'Ra = średnie arytmetyczne odchylenie profilu od linii średniej; Rq = odchylenie średniokwadratowe (RMS, dla profilu sinusoidalnego Rq ≈ 1.11·Ra; czulsze na pojedyncze rysy). Uwaga: Ra NIE odróżnia grzbietów od wgłębień!' },
    { sym: 'Rz / Rt', norm: 'ISO 4287', group: 'Wysokościowe pionowe', desc: 'Rz = średnia z największych wysokości profilu (wzniesienie Rp + wgłębienie Rv) z 5 odcinków elementarnych lr; Rt = całkowita wysokość między najwyższym pikiem a najgłębszą rysą na całym odcinku pomiarowym ln (krytyczna dla wytrzymałości zmęczeniowej i szczelności!).' },
    { sym: 'Rp / Rv', norm: 'ISO 4287', group: 'Wzniesienia vs Doliny', desc: 'Rp = wysokość najwyższego wzniesienia ponad linię średnią; Rv = głębokość najniższego wgłębienia. Stosunek Rp/Rz < 0.5 wskazuje na korzystny profil płaskowyżowy.' },
    { sym: 'Rsk (Skośność)', norm: 'ISO 4287', group: 'Asymetria rozkładu rzędnych', desc: 'Rsk = 0: profil symetryczny (np. szlifowanie losowe). Rsk > 0: ostre szczyty i płaskie dna (toczenie/frezowanie — szybkie zużycie początkowe!). Rsk < 0: płaskie wierzchołki i głębokie wąskie rowki smarne (honowanie/nagniatanie — idealna współpraca ślizgowa!).' },
    { sym: 'Rku (Kurtoza)', norm: 'ISO 4287', group: 'Smukłość/ostrość pików', desc: 'Nachylenie krzywej gęstości rzędnych: Rku = 3 dla rozkładu normalnego Gaussa; Rku > 3 oznacza bardzo ostre, szpilkowate piki/rysy; Rku < 3 oznacza łagodne, zaokrąglone fale profilu.' },
    { sym: 'RSm', norm: 'ISO 4287', group: 'Odstępowe poziome', desc: 'Średnia szerokość (krok) elementów profilu wzdłuż osi X [mm] — w toczeniu i frezowaniu czołowym RSm odpowiada bezpośrednio posuwowi na obrót fn [mm/obr]!' },
    { sym: 'Rpk / Rk / Rvk', norm: 'ISO 13565-2', group: 'Krzywa Abbotta-Firestone\'a', desc: 'Rpk = zredukowana wysokość wierzchołków (ścierana w pierwszych godzinach docierania); Rk = wysokość rdzenia nośnego; Rvk = zredukowana głębokość dolin utrzymujących olej smarowy; Mr1 i Mr2 [%] = udziały graniczne.' },
    { sym: 'Sa / Sz / Ssk', norm: 'ISO 25178', group: 'Topografia 3D (powierzchniowa)', desc: 'Odpowiedniki 3D mierzone optycznie/konfokalnie na obszarze powierzchni zamiast jednej linii 2D (niezależne od kierunku przejazdu igły profilografometru).' }
  ];

  // TABELA USTAWIEŃ PROFILOGRAFOMETRU WARSZTATOWEGO WG PN-EN ISO 4288
  const PROFILOMETER_CUTOFF_TABLE = [
    { raRange: 'Ra ≤ 0.02 µm', rzRange: 'Rz ≤ 0.1 µm', lc: '0.08 mm', ln: '0.40 mm', lt: '0.48 mm', rTip: '2 µm', example: 'Docieranie wzorców, polerowanie optyczne, superfinish' },
    { raRange: '0.02 < Ra ≤ 0.1 µm', rzRange: '0.1 < Rz ≤ 0.5 µm', lc: '0.25 mm', ln: '1.25 mm', lt: '1.50 mm', rTip: '2 µm', example: 'Dokładne szlifowanie wykańczające, honowanie, nagniatanie' },
    { raRange: '0.1 < Ra ≤ 2.0 µm', rzRange: '0.5 < Rz ≤ 10.0 µm', lc: '0.80 mm (Standard!)', ln: '4.00 mm (5×0.8)', lt: '4.80 mm', rTip: '2 lub 5 µm', example: '90% pomiarów na CNC: wykańczające toczenie, frezowanie, rozwiercanie H7 i szlifowanie!' },
    { raRange: '2.0 < Ra ≤ 10.0 µm', rzRange: '10.0 < Rz ≤ 50.0 µm', lc: '2.50 mm', ln: '12.50 mm (5×2.5)', lt: '15.0 mm', rTip: '5 lub 10 µm', example: 'Toczenie i frezowanie półwykańczające/zgrubne, wiercenie (wymaga min. 15 mm wolnej ścianki!)' },
    { raRange: '10.0 < Ra ≤ 80.0 µm', rzRange: '50.0 < Rz ≤ 200 µm', lc: '8.00 mm', ln: '40.00 mm', lt: '48.0 mm', rTip: '10 µm', example: 'Bardzo ciężkie zdzieranie zgrubne, odlewy surowe, cięcie piłą' }
  ];

  // SYMBOLE KIERUNKOWOŚCI STRUKTURY POWIERZCHNI WG ISO 1302 (ZALESKI & ERBEL)
  const SURFACE_LAY_SYMBOLS = [
    { sym: '=', name: 'Równoległa', process: 'Struganie wzdłużne, przeciąganie, szlifowanie obwodowe płaszczyzn równolegle do rzutu', note: 'Ślady obróbki biegną równolegle do krawędzi rzutu na rysunku (Uwaga: profilografometr mierzymy ZAWSZE PROSTOPADLE do śladów!).' },
    { sym: '⊥', name: 'Prostopadła', process: 'Toczenie wzdłużne wałka (widok boczny), frezowanie walcowe w poprzek', note: 'Ślady prostopadłe do linii odniesienia rzutu.' },
    { sym: 'X', name: 'Skrzyżowana (ukośna w 2 kier.)', process: 'Honowanie (gładzenie oscylacyjne tulei cylindrowych, kąt siatki 30°–60°), frezowanie czołowe dwustronne', note: 'Najlepsza retencja filmu olejowego na ściankach cylindrów i prowadnic!' },
    { sym: 'M', name: 'Wielokierunkowa / Losowa', process: 'Docieranie luźnym ścierniwem, polerowanie, szlifowanie planetarne', note: 'Brak wyróżnionego kierunku śladów — świetna pod uszczelnienia statyczne i dynamiczne.' },
    { sym: 'C', name: 'Kołowa (współśrodkowa)', process: 'Planowanie czoła na tokarce (widok od czoła) — ślad spirali Archimedesa!', note: 'Korzystna na przylgniach kołnierzy z uszczelką płaską (rowki zamykają drogę wycieku promieniowego!).' },
    { sym: 'R', name: 'Promieniowa', process: 'Specjalne szlifowanie/skrobanie promieniowe od środka na zewnątrz', note: 'NIE stosować pod kołnierze ciśnieniowe (promieniowe rysy ułatwiają przeciek!).' },
    { sym: 'P', name: 'Punktowa / Cząsteczkowa (niekierunkowa)', process: 'Elektrodrążenie wgłębne EDM (kratery wyładowań), kulowanie (shot-peening), piaskowanie, ECM', note: 'Izotropowa struktura kraterowa — doskonale trzyma smar w tłocznikach i formach.' }
  ];

  // ==========================================================================
  // 5. GEOMETRIA OSTRZA WG PN-ISO 3002-1 — SCHEMAT SVG (UKŁAD NARZĘDZIA VS ROBOCZY Δh)
  // ==========================================================================
  function renderToolGeometrySvg() {
    return `
      <svg viewBox="0 0 880 325" style="width:100%; height:auto; display:block; background:var(--bg-surface-2); border:1px solid var(--border-strong); border-radius:var(--radius-sm);" role="img" aria-label="Geometria ostrza noża tokarskiego wg PN-ISO 3002-1 oraz wpływ ustawienia ostrza powyżej osi obrotu Delta h">
        <!-- PANEL 1: WIDOK W PŁASZCZYŹNIE PODSTAWOWEJ Pr (Kąty przystawienia kr, kr', er) -->
        <rect x="14" y="14" width="275" height="297" rx="6" fill="var(--bg-input)" stroke="var(--border-color)" />
        <text x="24" y="34" fill="var(--text-main)" font-size="12" font-weight="700" font-family="Inter, sans-serif">A. Płaszczyzna Pr (widok z góry)</text>

        <!-- Obrabiany wałek w przekroju z uskokiem ap -->
        <path d="M 30 72 L 152 72 L 168 122 L 274 122 L 274 52 L 30 52 Z" fill="rgba(59,130,246,0.18)" stroke="var(--accent-primary)" stroke-width="1.5" />
        <text x="40" y="66" fill="var(--text-main)" font-size="10" font-family="JetBrains Mono, monospace">Przedmiot obrabiany (← posuw f)</text>
        <line x1="152" y1="72" x2="275" y2="72" stroke="var(--text-dim)" stroke-dasharray="4 3" />
        <text x="235" y="99" fill="var(--accent-primary)" font-size="11" font-weight="700" font-family="JetBrains Mono, monospace">ap</text>

        <!-- Płytka i trzonek noża -->
        <polygon points="168,122 146,192 198,214 218,150" fill="rgba(245,158,11,0.25)" stroke="#f59e0b" stroke-width="2.2" />
        <rect x="150" y="192" width="54" height="95" fill="var(--bg-surface-2)" stroke="var(--text-muted)" stroke-width="1.5" />
        <text x="157" y="250" fill="var(--text-muted)" font-size="10" font-family="JetBrains Mono, monospace">Trzonek</text>

        <!-- Linia kierunku posuwu pozioma przez wierzchołek (168,122) -->
        <line x1="55" y1="122" x2="268" y2="122" stroke="var(--text-muted)" stroke-dasharray="4 3" stroke-width="1.2" />
        <!-- Przedłużenie głównej krawędzi S i pomocniczej S' -->
        <line x1="168" y1="122" x2="138" y2="55" stroke="#ef4444" stroke-dasharray="3 2" stroke-width="1.3" />
        <line x1="168" y1="122" x2="245" y2="164" stroke="#10b981" stroke-dasharray="3 2" stroke-width="1.3" />

        <text x="86" y="114" fill="#ef4444" font-size="12" font-weight="800" font-family="JetBrains Mono, monospace">κr (np. 95°)</text>
        <text x="218" y="140" fill="#10b981" font-size="11.5" font-weight="800" font-family="JetBrains Mono, monospace">κr'</text>
        <text x="169" y="166" fill="#f59e0b" font-size="12" font-weight="800" font-family="JetBrains Mono, monospace">εr</text>
        <text x="24" y="299" fill="var(--text-muted)" font-size="10.5" font-family="JetBrains Mono, monospace">Zawsze: κr + εr + κr' = 180°</text>

        <!-- PANEL 2: PRZEKRÓJ ORTOGONALNY Po (Klin ostrza: gamma_o, beta_o, alfa_o) -->
        <rect x="301" y="14" width="268" height="297" rx="6" fill="var(--bg-input)" stroke="var(--border-color)" />
        <text x="311" y="34" fill="var(--text-main)" font-size="12" font-weight="700" font-family="Inter, sans-serif">B. Przekrój Po (klin skrawający)</text>

        <!-- Pionowa płaszczyzna skrawania Ps i pozioma Pr przez wierzchołek (395, 165) -->
        <line x1="395" y1="55" x2="395" y2="270" stroke="var(--text-dim)" stroke-dasharray="4 3" stroke-width="1.2" />
        <line x1="320" y1="165" x2="548" y2="165" stroke="var(--text-dim)" stroke-dasharray="4 3" stroke-width="1.2" />
        <text x="322" y="159" fill="var(--text-dim)" font-size="10" font-family="JetBrains Mono, monospace">Pr (poziom)</text>
        <text x="401" y="69" fill="var(--text-dim)" font-size="10" font-family="JetBrains Mono, monospace">Ps (Vc ↓)</text>

        <!-- Klin ostrza z dodatnim gamma_o i alfa_o -->
        <polygon points="395,165 535,118 535,255 425,255" fill="rgba(16,185,129,0.20)" stroke="#10b981" stroke-width="2.3" />
        <!-- Wiór spływający po natarciu -->
        <path d="M 378 92 Q 392 152 465 130" fill="none" stroke="var(--accent-primary)" stroke-width="3" />
        <text x="422" y="112" fill="var(--accent-primary)" font-size="10.5" font-weight="700" font-family="Inter, sans-serif">Spływ wióra</text>

        <!-- Oznaczenia kątów gamma_o, beta_o, alfa_o -->
        <text x="455" y="156" fill="#f59e0b" font-size="12.5" font-weight="800" font-family="JetBrains Mono, monospace">+γo (natarcia)</text>
        <text x="448" y="202" fill="#10b981" font-size="12.5" font-weight="800" font-family="JetBrains Mono, monospace">βo (ostrza)</text>
        <text x="399" y="248" fill="#ef4444" font-size="12" font-weight="800" font-family="JetBrains Mono, monospace">αo (przyłoż.)</text>
        <text x="312" y="299" fill="var(--text-muted)" font-size="10.5" font-family="JetBrains Mono, monospace">Zawsze: αo + βo + γo = 90°</text>

        <!-- PANEL 3: UKŁAD ROBOCZY — BŁĄD USTAWIENIA NOŻA POWYŻEJ OSI (+Δh)! -->
        <rect x="581" y="14" width="285" height="297" rx="6" fill="var(--bg-input)" stroke="var(--border-color)" />
        <text x="591" y="34" fill="var(--text-main)" font-size="12" font-weight="700" font-family="Inter, sans-serif">C. Układ roboczy: Nóż powyżej osi (+Δh)</text>

        <!-- Okrąg wałka (środek 675, 175, R=64) -->
        <circle cx="675" cy="175" r="64" fill="rgba(59,130,246,0.16)" stroke="var(--accent-primary)" stroke-width="2" />
        <line x1="600" y1="175" x2="848" y2="175" stroke="var(--text-dim)" stroke-dasharray="5 3" stroke-width="1.2" />
        <circle cx="675" cy="175" r="3" fill="var(--text-main)" />
        <text x="612" y="170" fill="var(--text-muted)" font-size="10" font-family="JetBrains Mono, monospace">Oś obrotu</text>

        <!-- Punkt styku ostrza powyżej osi o Δh: (731, 144) -->
        <line x1="675" y1="175" x2="731" y2="144" stroke="#f59e0b" stroke-width="1.5" />
        <line x1="731" y1="144" x2="848" y2="144" stroke="#ef4444" stroke-dasharray="3 3" stroke-width="1.2" />
        <text x="795" y="163" fill="#ef4444" font-size="11.5" font-weight="800" font-family="JetBrains Mono, monospace">+Δh</text>

        <!-- Styczna płaszczyzna robocza Pse odchylona o kąt tau! -->
        <line x1="704" y1="96" x2="762" y2="200" stroke="#ef4444" stroke-width="1.7" />
        <!-- Nóż ustawiony poziomo -->
        <polygon points="731,144 845,118 845,188 756,192" fill="rgba(239,68,68,0.22)" stroke="#ef4444" stroke-width="2" />

        <text x="591" y="261" fill="var(--text-main)" font-size="10.5" font-weight="700" font-family="JetBrains Mono, monospace">sin(τ) = 2·Δh / D</text>
        <text x="591" y="279" fill="#10b981" font-size="10.5" font-family="JetBrains Mono, monospace">• γ_oe = γo + τ (rośnie)</text>
        <text x="591" y="297" fill="#ef4444" font-size="10.5" font-weight="700" font-family="JetBrains Mono, monospace">• α_oe = αo - τ (MALEJE → tarcie!)</text>
      </svg>
    `;
  }

  // ==========================================================================
  // 6A. TABELA NADDATKÓW NA ROZWIERCANIE POD PASOWANIA DOKŁADNE (H7) — OLSZAK & REA
  // ==========================================================================
  const REAMING_ALLOWANCES_H7 = [
    { range: 'Ø 3 do 5 mm', deltaDiaSteel: '0.10 – 0.15 mm', deltaDiaAlu: '0.12 – 0.20 mm', exampleH7: 'Pod Ø4 H7 → wiertło Ø3.85 – 3.90 mm', vcHss: '8–14 m/min', vcVhm: '18–35 m/min', fn: '0.08–0.15 mm/obr' },
    { range: 'Ø >5 do 10 mm', deltaDiaSteel: '0.15 – 0.20 mm', deltaDiaAlu: '0.20 – 0.25 mm', exampleH7: 'Pod Ø8 H7 → wiertło Ø7.80 mm | Pod Ø10 H7 → Ø9.80 mm!', vcHss: '10–16 m/min', vcVhm: '22–45 m/min', fn: '0.12–0.25 mm/obr' },
    { range: 'Ø >10 do 16 mm', deltaDiaSteel: '0.20 – 0.25 mm', deltaDiaAlu: '0.25 – 0.30 mm', exampleH7: 'Pod Ø12 H7 → wiertło Ø11.80 mm | Pod Ø16 H7 → Ø15.75–15.80 mm', vcHss: '10–16 m/min', vcVhm: '25–50 m/min', fn: '0.18–0.32 mm/obr' },
    { range: 'Ø >16 do 25 mm', deltaDiaSteel: '0.25 – 0.30 mm', deltaDiaAlu: '0.30 – 0.40 mm', exampleH7: 'Pod Ø20 H7 → wiertło/wytoczenie Ø19.70 – 19.75 mm', vcHss: '8–14 m/min', vcVhm: '25–50 m/min', fn: '0.22–0.40 mm/obr' },
    { range: 'Ø >25 do 40 mm', deltaDiaSteel: '0.30 – 0.40 mm', deltaDiaAlu: '0.35 – 0.50 mm', exampleH7: 'Pod Ø30 H7 → rozwiercić/wytoczyć wstępnie na Ø29.65 mm', vcHss: '8–12 m/min', vcVhm: '20–45 m/min', fn: '0.28–0.50 mm/obr' },
    { range: 'Ø >40 do 60 mm', deltaDiaSteel: '0.40 – 0.50 mm', deltaDiaAlu: '0.45 – 0.60 mm', exampleH7: 'Pod Ø50 H7 → wytoczyć wstępnie na Ø49.55 mm', vcHss: '6–10 m/min', vcVhm: '20–40 m/min', fn: '0.35–0.60 mm/obr' }
  ];

  // ==========================================================================
  // 6B. TABELA NADDATKÓW NA SZLIFOWANIE WAŁKÓW PO TOCZENIU / HARTOWANIU (NA ŚREDNICĘ)
  // ==========================================================================
  const GRINDING_ALLOWANCES_TABLE = [
    { diaRange: 'Ø do 18 mm', lenShort: '0.20 – 0.25 mm', lenMed: '0.25 – 0.35 mm', lenLong: '0.35 – 0.45 mm', note: 'Dla smukłych wałków po hartowaniu uwzględnij strzałkę ugięcia cieplnego!' },
    { diaRange: 'Ø >18 do 30 mm', lenShort: '0.25 – 0.30 mm', lenMed: '0.30 – 0.40 mm', lenLong: '0.40 – 0.50 mm', note: 'Klasyczny naddatek ~0.3 mm na średnicy (0.15 mm na stronę) — zawsze wykonaj podcięcie DIN 509!' },
    { diaRange: 'Ø >30 do 50 mm', lenShort: '0.30 – 0.35 mm', lenMed: '0.35 – 0.45 mm', lenLong: '0.45 – 0.60 mm', note: 'Przy nawęglaniu naddatek szlifierski nie może przekroczyć 25–30% grubości warstwy nawęglonej!' },
    { diaRange: 'Ø >50 do 80 mm', lenShort: '0.35 – 0.45 mm', lenMed: '0.45 – 0.55 mm', lenLong: '0.55 – 0.70 mm', note: 'Szlifowanie zgrubne ae ≈ 0.01–0.03 mm/przejście + wykańczające + wyiskrzanie (0.00 mm).' },
    { diaRange: 'Ø >80 do 120 mm', lenShort: '0.40 – 0.50 mm', lenMed: '0.50 – 0.65 mm', lenLong: '0.65 – 0.85 mm', note: 'Stosuj obfite chłodzenie (strumień pod ciśnieniem w klin ściernica–wałek), by uniknąć przypaleń (+σ).' }
  ];

  // ==========================================================================
  // 6A–6C. PROCESY ZAAWANSOWANE (GŁĘBOKIE WIERCENIE, ŚCIERNE, UZĘBIENIA, EROZYJNE)
  // ==========================================================================
  const ADVANCED_PROCESS_GUIDES = [
    {
      id: 'proc-reaming-gundrill',
      category: 'Zaawansowana Obróbka Otworów (Olszak Rozdz. 10)',
      title: 'Rozwiercanie otworów H7 oraz Głębokie wiercenie wiertłami lufowymi (Gundrilling L = 10D–100D)',
      summary: 'Dlaczego za mały naddatek niszczy tolerancję H7 oraz obowiązkowa 6-krokowa sekwencja wejścia długiego wiertła lufowego na CNC.',
      points: [
        '**3 złote zasady rozwiercania pod `H7`**: 1) **NIGDY nie zostawiaj zbyt małego naddatku** (np. `0.03 mm` na średnicy) — poniżej minimalnej grubości warstwy skrawanej $h_{\\min}$ rozwiertak zamiast skrawać zaczyna sprężyście rozpychać, wygniatać i zacierać ściankę otworu! 2) Prędkość skrawania rozwiertaka wynosi ok. **`50%` prędkości wiercenia**, natomiast posuw na obrót jest **`2× większy`** (dzięki 6–8 ostrzom!), 3) Nigdy nie wycofuj rozwiertaka na lewych obrotach `M04` (zakleszczenie wiórków za łysinką prowadzącą rysuje gotowy otwór!).',
        '**Uwaga na oś otworu**: Klasyczny wieloostrzowy rozwiertak (zwłaszcza w oprawce pływającej) **kopiuje prostoliniowość i położenie osi po wiertle**! Jeśli wymagana jest wysoka dokładność rozstawu osi (`±0.01 mm`), przed rozwiertakiem roztocz otwór krótkim sztywnym wytaczakiem!',
        '**Wiercenie głębokich otworów wiertłem lufowym (`Gundrilling`, $L > 10\\text{–}100D$)**: Jednoostrzowe niesymetryczne wiertło z łysinkami prowadzącymi samocentruje się wyłącznie wewnątrz otworu! Poza otworem długie wiertło na wysokich obrotach uległoby natychmiastowemu wyboczeniu („efekt bicza”) i złamaniu! **Obowiązkowa sekwencja G-code**: 1) Wywierć sztywnym krótkim wiertłem VHM **otwór pilotowy** o głębokości $1.5\\text{–}2D$ w tolerancji `H7/H8` i kącie dna $\\ge 140^\\circ\\text{–}150^\\circ$; 2) Wprowadź wiertło lufowe do dna pilota z zatrzymanym wrzecionem lub bardzo wolnymi obrotami (`300 obr/min`); 3) Włącz chłodziwo wysokociśnieniowe HPC (`40–100 bar`); 4) Rozpędź wrzeciono do obrotów roboczych; 5) Wierć **jednym ciągłym ruchem BEZ wycofywania łamiącego wiór (`CYCLE83` zakazany!)**; 6) Po osiągnięciu głębokości zatrzymaj obroty (`M05`), wyłącz HPC i dopiero wyjedź `G00/G01` z otworu!',
        '**Systemy BTA (jednorurowy) vs Eżektorowy (dwururowy)** dla średnic $\\varnothing > 18\\text{–}20\\text{ mm}$: Chłodziwo podawane jest na zewnątrz rury wiertarskiej, a wióry są wypłukiwane **wewnątrz rury** (zero rysowania obrobionej już gładzi otworu przez gorące wióry!).'
      ]
    },
    {
      id: 'proc-abrasive-finishing',
      category: 'Obróbka Ścierna i Gładkościowa (Olszak Rozdz. 12 & Erbel Rozdz. 12–16)',
      title: 'Szlifowanie precyzyjne, Creep-Feed (HEDG), Honowanie, Superfinish, Docieranie i Nagniatanie',
      summary: 'Dobór warunków szlifowania bez przypaleń, obciąganie ściernicy oraz procesy osiągające Ra = 0.02–0.16 µm i korzystne naprężenia ściskające.',
      points: [
        '**Kinematyka szlifowania i obciąganie (`Dressing`)**: Prędkość obwodowa ściernicy $v_s = \\frac{\\pi D_s n_s}{60\\,000}\\text{ [m/s]}$ wynosi standardowo `25–35 m/s` (w HSG `60–120 m/s`), a stosunek prędkości ściernicy do wałka $q = v_s / v_w \\approx 60\\text{–}120$. Charakter tej samej ściernicy zmienia się przez **obciąganie diamentem**: duży posuw poosiowy obciągacza (mały stopień pokrycia $U_d = 2\\text{–}3$) otwiera ostrą ściernicę do chłodnego zdzierania; bardzo wolny posuw obciągacza ($U_d = 6\\text{–}8$) wygładza wierzchołki ziaren pod niskie `Ra`!',
        '**Szlifowanie głębokie (`Creep-Feed / HEDG`)**: Zamiast 50 szybkich przejść po `0.02 mm`, zdejmujemy **cały naddatek `2–10 mm` w JEDNYM przejściu** z bardzo wolnym posuwem stołu (`50–400 mm/min`) ściernicą wielkoporową (`struktura N=12`) przy ogromnym wydatku chłodziwa (idealne do profili łopatek turbin Inconel i rowków w pełnym hartowanym materiale!).',
        '**Honowanie (Gładzenie)**: Głowica z osełkami rozprężnymi wykonuje jednocześnie ruch obrotowy i posuwisto-zwrotny, tworząc siatkę rys krzyżowych (`symbol X`, kąt $30^\\circ\\text{–}60^\\circ$) o profilu *plateau* (`Rsk < 0`, wysoki `Rvk` smarny, `Ra = 0.08–0.32 µm`) oraz poprawia walcowość otworu.',
        '**Dogładzanie oscylacyjne (`Superfinish`) i Docieranie (`Lapping`)**: *Superfinish* używa drobnoziarnistych osełek dociskanych małym ciśnieniem (`0.1–0.3 MPa`) z szybką krótką oscylacją (`15–40 Hz`, skok `2–5 mm`) — usuwa bezpostaciową, przegrzaną po szlifowaniu **warstwę Beilby\'ego** i zatrzymuje się samoczynnie po przerwaniu filmu olejowego (`Ra = 0.02–0.08 µm`)! *Docieranie* luźnym ziarnem w paście na żeliwnym docieraku zapewnia najwyższą płaskość płytek wzorcowych i szczelność gniazd zaworowych.',
        '**Nagniatanie powierzchniowe (toczne rolkami/kulką lub ślizgowe diamentem)**: Bezwiórowa obróbka plastyczna na tokarce/centrum CNC! Obniża chropowatość z `Ra 1.6` do **`Ra 0.1–0.3 µm`** w jednym szybkim przejściu, utwardza warstwę wierzchnią i wprowadza **głębokie naprężenia ściskające ($-\\sigma$)** podnoszące wytrzymałość zmęczeniową wału o **30–60%**!'
      ]
    },
    {
      id: 'proc-broaching-gears-edm',
      category: 'Przeciąganie, Uzębienia & Obróbki Erozyjne (Olszak Rozdz. 9, Erbel Rozdz. 8, 14, 17)',
      title: 'Przeciąganie wielowypustów, Obróbka uzębień (Ślimakowa / Fellows / Skiving) oraz EDM, WEDM, ECM i Waterjet',
      summary: 'Kiedy obróbka wieloostrzowa i niekonwencjonalna zastępuje frezowanie na centrach CNC.',
      points: [
        '**Przeciąganie (`Broaching`)**: Narzędzie wieloostrzowe, w którym kolejne zęby są wyższe o posuw na ostrze $a_z = 0.02\\text{–}0.12\\text{ mm}$ (część skrawająca zgrubna $\\to$ wykańczająca $\\to$ kalibrująca o $a_z = 0$). Wykonuje gotowy otwór wielowypustowy lub rowek wpustowy w `H7` i `Ra 0.8 µm` w **10–20 sekund**! Warunek płynności bez drgań: w materiale muszą pracować jednocześnie **co najmniej 3 kolejne ostrza** ($z_c \\ge 3$), a objętość wrębów wiórowych musi pomieścić zwinięty wiór ($k_V \\approx 3\\text{–}5$).',
        '**Obróbka kół zębatych**: • **Kształtowa** (frez modułowy krążkowy/palcowy na podzielnicy — mniejsza dokładność zarysu ewolwenty). • **Obwiedniowa**: 1) **Frezowanie ślimakowe (`Gear Hobbing`)** — najwyższa wydajność dla uzębień zewnętrznych prostych i śrubowych ($n_{\\text{przedm}} = n_{\\text{frezu}} \\cdot k / z$, gdzie $k$ = krotność ślimaka, $z$ = liczba zębów koła); 2) **Dłutowanie kółkiem Fellowsa** — umożliwia nacinanie **uzębień wewnętrznych** oraz kół blokowych blisko kołnierza!; 3) **Power Skiving** — nowoczesne obwiedniowe skrawanie uzębień wewnętrznych i zewnętrznych na 5-osiowych centrach Mill-Turn z zsynchronizowanym wrzecionem ($5\\text{–}8\\times$ szybciej niż dłutowanie!).',
        '**Obróbka elektroerozyjna (`EDM` wgłębna i drutowa `WEDM`)**: Bezsiłowe wyładowania iskrowe w dielektryku ($8\\,000\\text{–}12\\,000^\\circ\\text{C}$) obrabiają każdy materiał przewodzący prąd niezależnie od twardości (węglik spiekany, stal `65 HRC`, Inconel — ostre naroża wewnętrzne i wąskie szczeliny!). Uwaga technologa: pozostawia cienką przetopioną kruchą **„białą warstwę” (`recast layer`) z naprężeniami rozciągającymi $+\\sigma$**, którą w odpowiedzialnych matrycach usuwa się przejściami wykańczającymi *skim cuts* lub polerowaniem.',
        '**Obróbka elektrochemiczna (`ECM`) i Wodno-ścierna (`AWJ Waterjet`)**: • **`ECM`** (rozpuszczanie anodowe w elektrolicie bez wyładowań iskrowych): **zerowe zużycie elektrody roboczej** i **całkowity brak strefy wpływu ciepła oraz naprężeń własnych** (łopatki silników lotniczych!). • **`AWJ Waterjet`** (woda pod ciśnieniem `380–600 MPa` + ścierniwo granatowe `Garnet 80 mesh`): całkowicie „zimne” wycinanie tytanu, aluminium, szkła, kompozytów CFRP i grubych płyt stalowych bez zahartowania krawędzi (głowica 5X kompensuje naturalną stożkowatość szczeliny cięcia).'
      ]
    }
  ];

  window.CNCData = window.CNCData || {};
  window.CNCData.machiningAdv = {
    holderExtSlots: HOLDER_EXT_SLOTS,
    boringBarSlots: BORING_BAR_SLOTS,
    grindingWheelSlots: GRINDING_WHEEL_SLOTS,
    holderBenchmarks: HOLDER_BENCHMARKS,
    spindleInterfaces: SPINDLE_INTERFACES,
    toolManagementCards: TOOL_MANAGEMENT_CARDS,
    sgpParameters: SGP_PARAMETERS,
    profilometerCutoffTable: PROFILOMETER_CUTOFF_TABLE,
    surfaceLaySymbols: SURFACE_LAY_SYMBOLS,
    reamingAllowancesH7: REAMING_ALLOWANCES_H7,
    grindingAllowancesTable: GRINDING_ALLOWANCES_TABLE,
    advancedProcessGuides: ADVANCED_PROCESS_GUIDES,
    renderAbbottFirestoneSvg,
    renderToolGeometrySvg
  };
})();
