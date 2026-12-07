/* ==========================================================================
   OBRÓBKA SKRAWANIEM, DOBÓR NARZĘDZI, DEKODER ISO PŁYTEK/OPRAWEK I TABELE
   Opracowano na podstawie: Przewodnik NF, Przewodnik NT, Sandvik C-2920-40
   oraz Poradnik Mechanika REA (Tabellenbuch Metall).
   ========================================================================== */
(function () {
  // GRUPY MATERIAŁOWE ISO 513 (P, M, K, N, S, H) + OPÓR WŁAŚCIWY kc1
  const ISO_MATERIALS = [
    {
      code: 'P',
      name: 'Stale (niestopowe, niskostopowe, do ulepszania, staliwo)',
      color: '#2563eb',
      examples: 'S235, S355, C45 (1.0503), 42CrMo4 (40HM), 16MnCr5, C55',
      kc1: 1800,
      mc: 0.25,
      vcTurn: '180–340 m/min',
      vcMillVhm: '140–240 m/min',
      vcDrillHss: '25–40 m/min (VHM: 80–140)',
      fzMill10: 0.055,
      fnTurnMed: 0.25,
      notes: 'Wiór ciągły wstęgowy; kontrola łamania wióra zależy od geometrii łamacza (-PF/-PM/-PR). Pierwszy wybór powłoki: CVD (TiCN+Al2O3) do toczenia, PVD AlTiN/AlCrN do frezów VHM.'
    },
    {
      code: 'M',
      name: 'Stale nierdzewne i kwasoodporne (austenityczne, duplex)',
      color: '#ca8a04',
      examples: '1.4301 (AISI 304 / 0H18N9), 1.4404 (316L), 1.4462 (Duplex)',
      kc1: 2150,
      mc: 0.25,
      vcTurn: '120–220 m/min',
      vcMillVhm: '80–150 m/min',
      vcDrillHss: '12–20 m/min (VHM: 50–85)',
      fzMill10: 0.045,
      fnTurnMed: 0.20,
      notes: 'Silna skłonność do umacniania zgniotowego i narostu na ostrzu (BUE)! Stosuj ostre dodatnie płytki (np. CCMT/DCGT -MM/-MF), nigdy nie dopuszczaj do tarcia ostrza bez wióra (fz > promień zaokrąglenia krawędzi ER) i podawaj obfite chłodziwo pod ciśnieniem!'
    },
    {
      code: 'K',
      name: 'Żeliwa (szare GJL, sferoidalne GJS, ciągliwe)',
      color: '#dc2626',
      examples: 'EN-GJL-250 (GG25), EN-GJS-400-15 (GGG40), EN-GJS-600',
      kc1: 1150,
      mc: 0.28,
      vcTurn: '160–320 m/min',
      vcMillVhm: '120–210 m/min',
      vcDrillHss: '20–32 m/min (VHM: 80–130)',
      fzMill10: 0.065,
      fnTurnMed: 0.30,
      notes: 'Wiór odpryskowy krótki, silne zużycie ścierne + twardy naskórek odlewniczy. Węgliki z grubą powłoką Al2O3 lub ceramika/CBN — najczęściej obróbka NA SUCHO (ze sprężonym powietrzem), aby uniknąć pęknięć cieplnych płytek!'
    },
    {
      code: 'N',
      name: 'Metale nieżelazne (Stopy aluminium PA6/PA11, miedź, mosiądz)',
      color: '#16a34a',
      examples: 'EN AW-2017A (PA6), AW-6082 (PA4), AW-7075 (PA9), AlSi9Cu3, CuZn39Pb3',
      kc1: 700,
      mc: 0.25,
      vcTurn: '350–900 m/min',
      vcMillVhm: '280–800+ m/min',
      vcDrillHss: '45–85 m/min (VHM: 140–250)',
      fzMill10: 0.075,
      fnTurnMed: 0.25,
      notes: 'Wymaga BARDZO OSTRYCH, polerowanych ostrzy o dużym kącie natarcia (płytki szlifowane klasy G: CCGT/VCGT -AL/-AM, frezy 2–3 ostrzowe DLC/ZrN lub niepowlekane). Unikaj grubych ciemnych powłok TiAlN (klejenie aluminium do ostrza)!'
    },
    {
      code: 'S',
      name: 'Superstopy żaroodporne (Inconel, Hastelloy) i Stopy tytanu',
      color: '#ea580c',
      examples: 'Inconel 718, Nimonic, Waspaloy, Ti6Al4V (Grade 5)',
      kc1: 2600,
      mc: 0.25,
      vcTurn: '35–75 m/min',
      vcMillVhm: '30–65 m/min',
      vcDrillHss: '6–12 m/min (VHM: 25–45)',
      fzMill10: 0.04,
      fnTurnMed: 0.16,
      notes: 'Bardzo niskie przewodnictwo cieplne — całe ciepło skupia się w ostrzu! Niska prędkość Vc, sztywne mocowanie, płytki okrągłe (R) dla redukcji karbu oraz wysokociśnieniowe chłodziwo kierowane w strefę skrawania.'
    },
    {
      code: 'H',
      name: 'Stale hartowane (45–68 HRC) i żeliwo zabielone',
      color: '#64748b',
      examples: '1.2379 (NC11LV 60 HRC), 1.2344 (WCLV 52 HRC), 16MnCr5 nawęglana 62 HRC',
      kc1: 3200,
      mc: 0.30,
      vcTurn: '90–180 m/min (CBN)',
      vcMillVhm: '60–140 m/min (TiSiN)',
      vcDrillHss: 'Tylko VHM spec.: 25–50 m/min',
      fzMill10: 0.03,
      fnTurnMed: 0.10,
      notes: 'Toczenie na twardo płytkami CBN (zastępuje szlifowanie!) z ujemną fazką ochronną krawędzi; frezowanie HSM małymi przybraniami ae/ap frezami VHM z powłoką nano-TiSiN na sucho / z chłodzeniem powietrzem!'
    }
  ];

  // DANE DO INTERAKTYWNEGO DEKODERA PŁYTEK TOKARSKICH ISO 1832
  const ISO_INSERT_SLOTS = [
    {
      pos: 1,
      title: '1. Kształt płytki (i kąt naroża)',
      options: {
        C: 'Rombowa 80° — pierwszy wybór do zgrubnego toczenia wzdłużnego i planowania (mocne naroże + 4 krawędzie w CNMG)',
        D: 'Rombowa 55° — uniwersalna do wykańczania i profilowania stożków do ~30°',
        V: 'Rombowa 35° — smukła płytka do głębokich podcięć i wybierania resztek (mniejsza wytrzymałość naroża)',
        W: 'Trygonalna 80° — ekonomiczna płytka zgrubna (aż 6 krawędzi skrawających w WNMG!)',
        T: 'Trójkątna 60° — 3/6 krawędzi, dobra dostępność do kołnierzy 90°',
        S: 'Kwadratowa 90° — bardzo mocne naroże (8 krawędzi w SNMG), brak możliwości jednoczesnego toczenia wzdłużnego i do kołnierza 90° (κr=45° lub 75°)',
        R: 'Okrągła — najwyższa wytrzymałość krawędzi do ciężkiej obróbki profilowej i superstopów'
      }
    },
    {
      pos: 2,
      title: '2. Kąt przyłożenia αn (Ujemna vs Dodatnia)',
      options: {
        N: '0° (Płytka ujemna dwustronna!) — najmocniejsza i najtańsza w przeliczeniu na ostrze, wymaga pochylenia gniazda w oprawce (np. PCLNR); do toczenia zewnętrznego i dużych otworów (> Ø25–32)',
        C: '7° (Płytka dodatnia jednostronna!) — małe siły skrawania, mniejsze drgania! Pierwszy wybór do wytaczania małych otworów, cienkich wałków, stali nierdzewnej i aluminium (np. CCMT / CCGT)',
        B: '5° (Dodatnia, np. VBMT / SVJBR)',
        P: '11° (Dodatnia o bardzo lekkim skrawaniu, np. CPMT / płytki frezarskie APMT)',
        E: '20° (Bardzo duży kąt przyłożenia pod miękkie stopy i precyzyjne mikro-toczenie)'
      }
    },
    {
      pos: 3,
      title: '3. Klasa tolerancji wymiarowej płytki',
      options: {
        M: 'Standardowa dokładność (płytka prasowana i spiekana bez szlifowania obwodu — 90% zastosowań w stali i żeliwie)',
        G: 'Wysoka dokładność (±0.025 mm — płytka precyzyjnie szlifowana na obwodzie, ostra krawędź np. CCGT / VCGT do aluminium i precyzyjnego wykańczania!)',
        U: 'Tolerancja zgrubna dla dużych płytek zgrubnych',
        E: 'Bardzo wysoka dokładność indeksowania (±0.025 mm na wszystkich wymiarach)'
      }
    },
    {
      pos: 4,
      title: '4. Sposób mocowania i łamacz wióra',
      options: {
        G: 'Otwór walcowy + łamacz wióra PO OBU STRONACH (dwustronna płytka ujemna, np. CNMG, WNMG, DNMG)',
        T: 'Otwór ze stożkiem pod śrubę + łamacz z JEDNEJ STRONY (standard dla dodatnich płytek na śrubę: CCMT, DCMT, VCMT, APMT)',
        M: 'Otwór walcowy + łamacz tylko z jednej strony',
        A: 'Otwór walcowy BEZ łamacza wióra',
        N: 'Bez otworu i bez łamacza (mocowana łapą dociskową od góry)'
      }
    },
    {
      pos: 5,
      title: '5. Rozmiar płytki (długość krawędzi l [mm])',
      options: {
        '06': 'Długość krawędzi ~6 mm (małe wytaczaki od Ø8–10 mm, np. CCMT 060204)',
        '08': 'Długość krawędzi ~8 mm (popularna WNMG 080408)',
        '09': 'Długość krawędzi ~9.7 mm (standard średni CCMT 09T308)',
        '11': 'Długość krawędzi ~11 mm (np. DCMT 11T304, TCMT 110204)',
        '12': 'Długość krawędzi ~12.9 mm (najpopularniejszy standard tokarski CNMG 120408!)',
        '16': 'Długość krawędzi ~16.6 mm (np. VNMG 160404, ciężka CNMG 160612)'
      }
    },
    {
      pos: 6,
      title: '6. Grubość płytki s [mm]',
      options: {
        '02': 's = 2.38 mm (małe płytki 06/11)',
        '03': 's = 3.18 mm (np. płytki frezarskie APMT 1003)',
        T3: 's = 3.97 mm (wzmocniony standard nowoczesnych płytek CCMT 09T3 / DCMT 11T3!)',
        '04': 's = 4.76 mm (standard CNMG 1204 / WNMG 0804 / VNMG 1604)',
        '06': 's = 6.35 mm (ciężka obróbka zgrubna)'
      }
    },
    {
      pos: 7,
      title: '7. Promień naroża r_ε [mm]',
      options: {
        '01': 'r_ε = 0.1 mm (precyzyjne mikro-wykańczanie z posuwem fn = 0.03–0.06 mm/obr)',
        '02': 'r_ε = 0.2 mm (drobne wykańczanie, małe drgania na wiotkich wałkach)',
        '04': 'r_ε = 0.4 mm (uniwersalny standard do wykańczania! Max posuw ~0.20 mm/obr)',
        '08': 'r_ε = 0.8 mm (uniwersalny standard do obróbki średniej i zgrubnej! Max posuw ~0.40 mm/obr)',
        '12': 'r_ε = 1.2 mm (ciężkie zgrubne zdzieranie dużymi posuwami fn = 0.35–0.60 mm/obr)',
        '16': 'r_ε = 1.6 mm (bardzo ciężkie toczenie zgrubne)'
      }
    },
    {
      pos: 8,
      title: '8. Łamacz wióra producenta (zakres ap / fn)',
      options: {
        PF: 'Finishing dla stali ISO P (małe ap = 0.2–1.5 mm, małe fn = 0.08–0.22 mm/obr)',
        PM: 'Medium dla stali ISO P — pierwszy wybór uniwersalny (ap = 0.8–4.5 mm, fn = 0.15–0.40 mm/obr)',
        PR: 'Roughing dla stali ISO P — ciężkie zdzieranie (ap = 2.5–8 mm, jednostronny lub otwarty łamacz)',
        MM: 'Medium dla stali nierdzewnych ISO M (ostra krawędź zmniejszająca zgniot)',
        AM: 'Geometria polerowana o dużym kącie natarcia do stopów aluminium ISO N (np. Garant AM / Sandvik AL)'
      }
    }
  ];

  // KOMPENDIUM TEORII I DOBORU NARZĘDZI (ARTYKUŁY WIKI)
  const MACHINING_ARTICLES = [
    {
      id: 'art-climb-vs-conv',
      category: 'Frezowanie',
      title: 'Frezowanie współbieżne vs przeciwbieżne i Efekt rozrzedzenia wióra (Chip Thinning)',
      summary: 'Dlaczego na CNC prawie zawsze frezujemy współbieżnie oraz kiedy TRZEBA zwiększyć posuw na ostrze fz nawet dwukrotnie!',
      points: [
        '**Frezowanie współbieżne (`Climb / Down-cut`)**: Ostrze wchodzi w materiał od MAKSYMALNEJ grubości wióra i wychodzi na zero. Brak tarcia ślizgowego na wejściu, mniejsze wydzielanie ciepła w detalu, siła dociska przedmiot do stołu, a wióry są wyrzucane ZA frez (nie są powtórnie mielone!). Standard dla 95% operacji CNC.',
        '**Frezowanie przeciwbieżne (`Conventional / Up-cut`)**: Ostrze zaczyna od grubości 0 mm (ślizga się i utwardza powierzchnię zgniotem!) i wyrywa materiał ku górze przy wyjściu. Stosowane dziś wyłącznie przy surowych odlewach z twardą piaszczystą skorupą/zgorzeliną (ostrze podważa skorupę od czystego metalu zamiast w nią uderzać) lub na wyrobionych maszynach konwencjonalnych bez śrub kulowych.',
        '**Zjawisko ścieńczenia/rozrzedzenia wióra (`Radial Chip Thinning`)**: Gdy szerokość skrawania $a_e$ jest mniejsza niż promień frezu ($a_e < 0.5 \\cdot D$), ostrze zbiera znacznie cieńszy wiór $h_{ex}$ niż wpisane $f_z$! Przy $a_e = 10\\% \\cdot D$ (np. w `Adaptive Milling`) aby utrzymać katalogową grubość wióra $h_{ex}$ i nie zatrzeć ostrza, posuw $f_z$ wylicza się ze wzoru: $$f_{z,\\text{skoryg}} = \\frac{h_{ex}}{2 \\sqrt{\\frac{a_e}{D} \\left(1 - \\frac{a_e}{D}\\right)}}$$ (dla $a_e = 10\\% D$ mnożnik wynosi aż **$1.67\\times$**!).'
      ]
    },
    {
      id: 'art-pocket-entry-methods',
      category: 'Frezowanie & Narzędzia',
      title: 'Metody zagłębiania frezu w pełny materiał oraz Frezy VHM vs Składane',
      summary: 'Zasady technologiczne z Instrukcji 4 i Przewodnika NF: jak nie złamać frezu przy wejściu w zamknięte gniazdo.',
      points: [
        '**Hierarchia bezpieczeństwa zagłębiania w gniazdo (Instrukcja 4)**: 1) Najbezpieczniej (dla dużych kieszeni): wywiercić otwór startowy wiertłem i wejść frezem w pustą przestrzeń; 2) **Zagłębianie po linii śrubowej (`Helical`)** lub **skośne (`Ramping`)** o kącie $1.5^\\circ\\text{–}4^\\circ$ (promień helisy nieznacznie mniejszy od promienia frezu + 1 pełny płaski obrót na dole dla wyrównania stożka!); 3) Ostateczność: pionowe wiercenie frezem monolitycznym z ostrzem przechodzącym przez oś przy zredukowanym posuwie **$v_{f\\downarrow} = 0.25 \\cdot v_f$**!',
        '**Złota zasada dla frezów składanych (`Przewodnik NF`)**: NIGDY nie łącz jednocześnie maksymalnego katalogowego $a_e$ i maksymalnego $a_{p,\\max}$! Jeśli pracujesz z dużym $a_p$ (blisko długości płytki), zmniejsz $a_e$ do $10\\%\\text{–}15\\% D$; jeśli pracujesz szeroko ($a_e = 30\\%\\text{–}60\\% D$), ogranicz $a_p$ do $1.5\\text{–}2.5\\text{ mm}$.',
        '**Systemy chwytów frezarskich**: Chwyt walcowy gładki **DIN 6535 HA (`h6`)** — najwyższa osiowość (bicie $< 3\\text{ µm}$) do oprawek termokurczliwych, hydraulicznych i tulejek ER; chwyt ze spłaszczeniem **Weldon DIN 6535 HB** — zabezpiecza frez przed wyciągnięciem przy ciężkim zgrubnym zdzieraniu, ale ma większe bicie promieniowe (niezalecany do wykańczania HSM!).'
      ]
    },
    {
      id: 'art-turning-rules',
      category: 'Toczenie & Gwinty',
      title: 'Dobór noży tokarskich, Kąt przystawienia κr oraz Liczba przejść przy gwintowaniu',
      summary: 'Kompendium z Instrukcji 5, Instrukcji 6 i Przewodnika NT: oprawki lewe/prawe, minimalna średnica wytaczaka i tabela przejść gwintu.',
      points: [
        '**Dlaczego na tokarkach CNC dobieramy najczęściej oprawki LEWE (np. `SCLCL` / `PCLNL`) i obroty `M04`?** W większości skośnołożowych tokarek CNC głowica rewolwerowa znajduje się **za osią obrotu** (powyżej przedmiotu). Aby siła skrawania dociskała suport do prowadnic, wrzeciono obraca się w lewo (`M04` — lub `M03` z nożem zamocowanym płytką do dołu dla lepszego spływu wiórów w dół!).',
        '**Dobór kąta wierzchołkowego płytki (`C 80° -> D 55° -> V 35°`)**: Zawsze wybieraj największy możliwy kąt naroża! Płytka `CNMG 80°` przy $\\kappa_r = 95^\\circ$ służy do zgrubnego planowania i toczenia wzdłużnego bez podcięć; do kopiałowego schodzenia za kołnierz użyj `DNMG 55°` (do ~$27^\\circ$ podcięcia) lub `VNMG 35°` (do głębokich kieszeni do ~$50^\\circ$).',
        '**Wytaczanie otworów**: Kryterium nr 1 jest **minimalna średnica otworu $D_{\\min}$** wytaczaka oraz wysięg $L/D_m$: do $3\\text{–}4\\times D_m$ wystarczy trzonek stalowy (`S`/`A`), dla $5\\text{–}6\\times D_m$ stosuj trzonek węglikowy (`E`), a powyżej $7\\times D_m$ wytaczak z tłumikiem drgań (*Silent Tools*)!',
        '**Zalecana liczba przejść przy toczeniu gwintu (`Przewodnik NT`)**: Skok $P=0.75 \\to 4\\text{–}7$ przejść | $P=1.0 \\to 4\\text{–}8$ | $P=1.25 \\to 5\\text{–}9$ | $P=1.5 \\to 6\\text{–}10$ | $P=2.0 \\to 7\\text{–}12$ | $P=2.5 \\to 8\\text{–}14$ | $P=3.0 \\to 9\\text{–}16$ (zawsze ze stałym przekrojem wióra `DEGRESSIVE` i wcinaniem skośnym $29^\\circ$!).'
      ]
    },
    {
      id: 'art-wear-troubleshooting',
      category: 'Diagnostyka Warsztatowa',
      title: 'Mechanizmy zużycia ostrza i Rozwiązywanie problemów na maszynie (Sandvik)',
      summary: 'Szybka ściąga operatora i technologa: co zmienić, gdy ostrze pęka, piszczy (chatter), nawija wiór lub tworzy narost.',
      points: [
        '**Drgania i pisk (`Chatter`)**: 1) Skróć wysięg narzędzia, 2) W toczeniu zmniejsz promień naroża płytki $r_\\varepsilon$ (np. z `08` na `04` — mniejszy odpór promieniowy!) i zbliż kąt $\\kappa_r$ do $90^\\circ\\text{–}95^\\circ$, 3) We frezowaniu zmniejsz $a_p$ (przy głowicy $45^\\circ$) lub $a_e$ i lekko pofaluj obroty wrzeciona $\\pm 10\\%$.',
        '**Narost na ostrzu (`BUE — Built-Up Edge` w nierdzewce, miękkiej stali i aluminium)**: Zbyt NISKA prędkość skrawania $V_c$! Zwiększ $V_c$ o $20\\%\\text{–}35\\%$, zmień płytkę na ostrzejszą dodatnią i popraw dopływ chłodziwa.',
        '**Szybkie starcie powierzchni przyłożenia (`VB`) lub krater cieplny (`KT`)**: Zbyt WYSOKA prędkość skrawania $V_c$! Obniż $V_c$ o $15\\%\\text{–}25\\%$ lub wybierz twardszy, bardziej odporny na ścieranie gatunek węglika (np. przejście z P35 na P15).',
        '**Długi, wstęgowy wiór owijający się wokół detalu w toczeniu**: Zbyt mały posuw $f_n$ lub zbyt płytkie $a_p$ — łamacz wióra jeszcze „nie pracuje”! Zwiększ posuw $f_n$ o $20\\%\\text{–}30\\%$ lub wybierz drobniejszy łamacz wykańczający (`-PF` zamiast `-PM`).'
      ]
    },
    {
      id: 'art-coatings-materials',
      category: 'Materiały Narzędziowe & Powłoki',
      title: 'Nowoczesne powłoki PVD / CVD (TiAlN, AlCrN, TiSiN, DLC) oraz Ceramika, CBN i PKD',
      summary: 'Przemysłowy dobór materiałów ostrza i powłok ochronnych pod wysokie temperatury, obróbkę na sucho, stopy aluminium i stale hartowane 65 HRC.',
      points: [
        '**Powłoki PVD na frezach VHM i płytkach**: • **`TiAlN / AlTiN`** (fioletowo-czarna, max temp. **$750^\\circ\\text{–}850^\\circ\\text{C}$**): w wysokiej temperaturze wydziela na powierzchni twardą barierę tlenku glinu $\\text{Al}_2\\text{O}_3$ — idealna do stali, żeliwa i szybkiej obróbki na sucho! • **`AlCrN`** (szaro-grafitowa, max temp. **$900^\\circ\\text{–}1100^\\circ\\text{C}$**): najwyższa odporność na szok cieplny i udarowe frezowanie zgrubne stali oraz Inconelu! • **`TiSiN / nACo`** (nanokompozytowa do **$1100^\\circ\\text{–}1200^\\circ\\text{C}$**, twardość $> 3800\\text{ HV}$): dedykowana do frezowania stali hartowanych **50–68 HRC**! • **`DLC / ZrN`** (tęczowa/złota, niski współczynnik tarcia $\\mu \\approx 0.1$, max **$300^\\circ\\text{C}$**): bezkonkurencyjna do **aluminium ISO N, miedzi i tworzyw** — zapobiega nalepianiu wióra (nie używać do stali!).',
        '**Powłoki grubowarstwowe CVD (`TiCN + Al2O3 + TiN`, $8\\text{–}18\\text{ µm}$)**: Pierwszy wybór do średniego i ciężkiego toczenia stali (`ISO P`) i żeliwa (`ISO K`) z wysokimi prędkościami $V_c = 250\\text{–}400\\text{ m/min}$ — potężna bariera cieplna.',
        '**Materiały supertwarde**: • **`Cermet`** (węglikotytan — lustrzane wykańczanie stali bez narostu!), • **`Ceramika (SiAlON / Whisker)`** (toczenie i frezowanie Inconelu z prędkością $V_c = 250\\text{–}800\\text{ m/min}$ zamiast $40\\text{ m/min}$ węglikiem!), • **`CBN` (Regularny Azotek Boru)** — toczenie i frezowanie stali hartowanych $> 55\\text{ HRC}$ (zamiast szlifowania!), • **`PKD / PCD` (Polikrystaliczny Diament)** — obróbka wysokokrzemowych stopów Al-Si, grafitu i kompozytów węglowych CFRP (**ZAKAZ** używania diamentu do żelaza i stali — węgiel z diamentu rozpuszcza się chemicznie w żelazie powyżej $650^\\circ\\text{C}$!).'
      ]
    },
    {
      id: 'art-spindle-tapers-holders',
      category: 'Oprawki i Systemy Mocowania',
      title: 'Stożki wrzecionowe (SK40 / BT40 vs HSK-A63 vs Capto C6) oraz Oprawki Narzędziowe',
      summary: 'Dlaczego powyżej 14 000 obr/min stożek SK40 traci dokładność osi Z oraz kiedy używać tulejek ER, Weldona, oprawek hydraulicznych i termokurczliwych.',
      points: [
        '**Stożki strome `SK40` (DIN 69871) / `BT40` / `CAT40` (zbieżność 7:24)**: Klasyczny, mocny standard do $10\\,000\\text{–}12\\,000\\text{ obr/min}$ (styk tylko na powierzchni stożkowej — chyba że wersja *Big-Plus*!). Przy bardzo wysokich obrotach siła odśrodkowa rozszerza gniazdo wrzeciona, a sprężyny wciągają oprawkę głębiej w oś +Z (błąd głębokości do $0.03\\text{ mm}$ i ryzyko zakleszczenia!).',
        '**`HSK-A63` (DIN 69893 — pusty chwyt ze stykiem dwupłaszczyznowym!)**: Standard nowoczesnych centrów 5-osiowych i HSM ($18\\,000\\text{–}42\\,000\\text{ obr/min}$). Cienkościenny stożek pod wpływem siły odśrodkowej sam rozszerza się razem z wrzecionem, a kołnierz opiera się sztywno o czoło wrzeciona — **zerowe wciąganie w osi Z** i powtarzalność wymiany $< 2\\text{ µm}$!',
        '**`Coromant Capto` (`C5 / C6 / C8` — ISO 26623)**: Stożkowo-poligonalny (trójkątny o zaokrąglonych bokach) styk dwupłaszczyznowy bez wpustów! Przenosi ogromny moment obrotowy zarówno w centrach tokarsko-frezarskich (Mill-Turn), jak i ciężkich frezarkach.',
        '**Porównanie bicia i sztywności oprawek frezarskich**: • **`Weldon`** (śruba boczna): zero wyciągnięcia frezu, ale duże bicie ($15\\text{–}25\\text{ µm}$) i niewyważenie — tylko do klasycznej zgrubnej! • **`Tulejka zaciskowa ER`** (`ER16/ER32`): uniwersalna do wierteł i małych frezów (bicie $8\\text{–}15\\text{ µm}$; wersje precyzyjne ER-UP $< 5\\text{ µm}$). • **`Oprawka hydrauliczna` (Hydro-Chuck)**: bicie $< 3\\text{ µm}$, świetnie tłumi mikro-drgania przy wykańczaniu i wierceniu VHM, zaciskana jednym kluczem imbusowym! • **`Oprawka termokurczliwa` (Shrink-Fit)**: smukły kształt do głębokich form 5X, ogromna siła zacisku i bicie $< 3\\text{ µm}$ (wymaga nagrzewnicy indukcyjnej). *(Pełne tabele badań trwałości Schunk i Politechniki Poznańskiej znajdziesz w zakładce „🔧 Oprawki, Stożki HSM & Sondy”)*.'
      ]
    },
    {
      id: 'art-coolants-wear-iso3685',
      category: 'Zużycie PN-ISO 3685, Ciepło & Chłodziwa',
      title: 'Krzywa zużycia Lorenza (PN-ISO 3685), Bilans ciepła, Chłodzenie HPC / MQL i Stężenie emulsji',
      summary: 'Dokładne kryteria stępienia ostrza VB i KT, dokąd ucieka 80% ciepła w HSM oraz jak kontrolować emulsję refraktometrem (wg Olszaka, Storcha i Zaleskiego).',
      points: [
        '**Krzywa zużycia Lorenza i wskaźniki stępienia wg `PN-ISO 3685`**: Ostrze przechodzi 3 fazy: I) szybkie starcie początkowe (docieranie mikro-nierówności krawędzi), II) stabilne zużycie normalne (liniowy przyrost), III) **zużycie przyspieszone / katastroficzne stępienie ostrza (`KSO`)** — wymianę narzędzia planujemy ZAWSZE pod koniec strefy II! Główne kryteria geometryczne: **`VB_B = 0.2–0.3 mm`** (średnie starcie powierzchni przyłożenia — wykańczanie/węgliki; zgrubnie max `0.4–0.6 mm`), **`VB_N`** (zużycie wrębowe/karbowe na głębokości $a_p$ przy naskórku i Inconelu — zwalczamy małym kątem $\\kappa_r = 45^\\circ$ lub płytką okrągłą!), **`KT`** (głębokość krateru dyfuzyjnego na natarciu: $KT \\le 0.06 + 0.3 \\cdot f$).',
        '**Bilans cieplny skrawania i zakres temperatur narostu (`BUE`)**: Przy klasycznych niskich prędkościach znaczna część ciepła wnika w detal i ostrze, natomiast w obróbce szybkościowej **HSM/HSC aż `75–85%` ciepła ucieka razem z wiórem** (`10–15%` w detal, zaledwie `2–8%` w ostrze!). Narost na ostrzu (*BUE*) powstaje w strefie średnich temperatur $\\Theta \\approx 250^\\circ\\text{–}450^\\circ\\text{C}$ ($V_c \\approx 18\\text{–}60\\text{ m/min}$ dla stali) i zanika powyżej $600^\\circ\\text{C}$.',
        '**Strategie chłodzenia (`Na sucho` vs `MQL` vs `HPC 70 bar`)**: • **Obróbka na sucho / ze sprężonym powietrzem**: zalecana we frezowaniu stali hartowanych i żeliwa węglikami powlekanymi `AlTiN/TiSiN` — ciągłe zalewanie przerywanego skrawania zimną wodą wywołuje **pęknięcia grzebieniowe (szok cieplny)** na ostrzu! • **`MQL` (Minimalne smarowanie mgłą olejową `10–50 ml/h`)**: świetne w wierceniu i frezowaniu aluminium oraz stali konstrukcyjnych bez szoku termicznego. • **`HPC` (High Pressure Coolant `40–150 bar` przez wrzeciono)**: klin hydrauliczny podrywający i łamiący wiór przy toczeniu Inconelu/tytanu oraz niezbędny w głębokim wierceniu VHM/lufowym!',
        '**Kontrola emulsji refraktometrem na warsztacie**: Standardowe stężenie emulsji wodno-olejowej do frezowania i toczenia wynosi **`6–8%`**, natomiast do trudnego gwintowania, rozwiercania, przeciągania i obróbki Inconelu/nierdzewki **`9–12%`**! Pamiętaj o **współczynniku refraktometru** z karty oleju (np. `1.4×`: odczyt `5°Brix` na skali $\\times 1.4 = 7\\%$ rzeczywistego stężenia!). Przy dolewaniu wody zawsze lej cienką emulsję (`1–2%`), bo odparowuje sama woda, a nie koncentrat!'
      ]
    },
    {
      id: 'art-machinability-special',
      category: 'Skrawalność Materiałów (Olszak & Zaleski)',
      title: 'Wskaźnik skrawalności k_vc i specyfika obróbki Tytanu, Inconelu, Al-Si, Magnezu i Kompozytów',
      summary: 'Porównanie skrawalności względem stali wzorcowej C45 (k_vc = 1.0) oraz krytyczne zasady BHP przy skrawaniu stopów magnezu i kompozytów CFRP.',
      points: [
        '**Względny wskaźnik skrawalności $k_{vc}$ (odniesiony do stali ulepszonej `C45 = 1.0`)**: • Mosiądz automatowy / Stopy `Al-Mg`: **$3.5\\text{–}6.0$** | • Stal automatowa `11SMn30`: **$1.3\\text{–}1.6$** | • Żeliwo szare `GJL-250`: **$0.9\\text{–}1.2$** | • Stal stopowa `42CrMo4`: **$0.7\\text{–}0.85$** | • Stal austenityczna `1.4301 (304)`: **$0.4\\text{–}0.55$** | • Stop tytanu `Ti6Al4V`: **$0.18\\text{–}0.35$** | • Nadstopy niklu `Inconel 718`: **$0.08\\text{–}0.15$** (ponad $8\\times$ niższa prędkość skrawania niż C45!).',
        '**Stopy Tytanu (`Ti6Al4V`)**: Ekstremalnie niska przewodność cieplna ($\\lambda \\approx 7\\text{ W/mK}$ — $7\\times$ niższa niż stali!) i mały moduł Younga ($E \\approx 114\\text{ GPa}$ — detal „sprężynuje” i odpycha się od ostrza!). Zasada: ostre dodatnie ostrza, umiarkowane $V_c = 45\\text{–}70\\text{ m/min}$, zawsze stały posuw bez zatrzymywania narzędzia w kontakcie z detalem oraz obfite chłodzenie pod ciśnieniem.',
        '**Wysokokrzemowe stopy aluminium (`AlSi > 12%`, tłoki/bloki) i Kompozyty `CFRP`**: Twarde kryształy krzemu oraz włókna węglowe działają jak ściernica — zwykły frez VHM tępi się w kilka minut! Stosuj ostrza z **polikrystalicznego diamentu (`PKD / PCD`)** lub powłoki diamentowe CVD oraz odciąg pyłu grafitowo-węglowego (pył CFRP przewodzi prąd i powoduje zwarcia w szafie sterowniczej CNC!).',
        '**Stopy Magnezu (`AZ91` — Ostrzeżenie pożarowe!)**: Doskonała skrawalność i bardzo małe siły skrawania, ale **drobny pył i cienkie wióry magnezowe ulegają samozapłonowi** przy stępionym ostrzu ($>450^\\circ\\text{C}$), a w kontakcie z emulsją wodną wydzielają **wybuchowy wodór $\\text{H}_2$**! Zasady: bardzo ostre ostrza, unikanie mikro-posuwów $<0.02\\text{ mm}$, obróbka na sucho lub ze specjalnym olejem mineralnym; **BEZWZGLĘDNY ZAKAZ gaszenia magnezu wodą** (wyłącznie gaśnice proszkowe klasy **D** lub suchy piasek/wióry żeliwne!).'
      ]
    }
  ];

  // TABELE WARSZTATOWE: GWINTY METRYCZNE I RUROWE + TOLERANCJE ISO + CHROPOWATOŚĆ
  const THREAD_TABLE = [
    { size: 'M3', pitch: 0.5, drillCut: 2.5, drillForm: 2.78, h3: 0.31, type: 'Metryczny zwykły' },
    { size: 'M4', pitch: 0.7, drillCut: 3.3, drillForm: 3.68, h3: 0.43, type: 'Metryczny zwykły' },
    { size: 'M5', pitch: 0.8, drillCut: 4.2, drillForm: 4.64, h3: 0.49, type: 'Metryczny zwykły' },
    { size: 'M6', pitch: 1.0, drillCut: 5.0, drillForm: 5.55, h3: 0.61, type: 'Metryczny zwykły' },
    { size: 'M8', pitch: 1.25, drillCut: 6.8, drillForm: 7.44, h3: 0.77, type: 'Metryczny zwykły' },
    { size: 'M10', pitch: 1.5, drillCut: 8.5, drillForm: 9.32, h3: 0.92, type: 'Metryczny zwykły' },
    { size: 'M12', pitch: 1.75, drillCut: 10.2, drillForm: 11.2, h3: 1.07, type: 'Metryczny zwykły' },
    { size: 'M16', pitch: 2.0, drillCut: 14.0, drillForm: 15.1, h3: 1.23, type: 'Metryczny zwykły' },
    { size: 'M20', pitch: 2.5, drillCut: 17.5, drillForm: 18.85, h3: 1.53, type: 'Metryczny zwykły' },
    { size: 'M24', pitch: 3.0, drillCut: 21.0, drillForm: 22.65, h3: 1.84, type: 'Metryczny zwykły' },
    { size: 'M8×1', pitch: 1.0, drillCut: 7.0, drillForm: 7.55, h3: 0.61, type: 'Drobnozwojny MF' },
    { size: 'M10×1', pitch: 1.0, drillCut: 9.0, drillForm: 9.55, h3: 0.61, type: 'Drobnozwojny MF' },
    { size: 'M12×1.5', pitch: 1.5, drillCut: 10.5, drillForm: 11.3, h3: 0.92, type: 'Drobnozwojny MF' },
    { size: 'M16×1.5', pitch: 1.5, drillCut: 14.5, drillForm: 15.3, h3: 0.92, type: 'Drobnozwojny MF' },
    { size: 'M20×1.5', pitch: 1.5, drillCut: 18.5, drillForm: 19.3, h3: 0.92, type: 'Drobnozwojny MF' },
    { size: 'G 1/8" (28 TPI)', pitch: 0.907, drillCut: 8.8, drillForm: null, h3: 0.58, type: 'Rurowy walcowy BSP (55°)' },
    { size: 'G 1/4" (19 TPI)', pitch: 1.337, drillCut: 11.8, drillForm: null, h3: 0.86, type: 'Rurowy walcowy BSP (55°)' },
    { size: 'G 3/8" (19 TPI)', pitch: 1.337, drillCut: 15.25, drillForm: null, h3: 0.86, type: 'Rurowy walcowy BSP (55°)' },
    { size: 'G 1/2" (14 TPI)', pitch: 1.814, drillCut: 19.0, drillForm: null, h3: 1.16, type: 'Rurowy walcowy BSP (55°)' },
    { size: '1/4"-20 UNC', pitch: 1.270, drillCut: 5.1, drillForm: 5.75, h3: 0.78, type: 'Calowy zunifikowany UNC (60°)' },
    { size: '5/16"-18 UNC', pitch: 1.411, drillCut: 6.6, drillForm: 7.30, h3: 0.87, type: 'Calowy zunifikowany UNC (60°)' },
    { size: '3/8"-16 UNC', pitch: 1.588, drillCut: 8.0, drillForm: 8.80, h3: 0.97, type: 'Calowy zunifikowany UNC (60°)' },
    { size: '1/2"-13 UNC', pitch: 1.954, drillCut: 10.8, drillForm: 11.80, h3: 1.20, type: 'Calowy zunifikowany UNC (60°)' },
    { size: '1/4"-28 UNF', pitch: 0.907, drillCut: 5.5, drillForm: 5.95, h3: 0.56, type: 'Calowy drobnozwojny UNF (60°)' },
    { size: '3/8"-24 UNF', pitch: 1.058, drillCut: 8.5, drillForm: 9.05, h3: 0.65, type: 'Calowy drobnozwojny UNF (60°)' },
    { size: 'Tr 16×4', pitch: 4.0, drillCut: 12.2, drillForm: null, h3: 2.25, type: 'Trapezowy symetryczny ISO (30°)' },
    { size: 'Tr 20×4', pitch: 4.0, drillCut: 16.2, drillForm: null, h3: 2.25, type: 'Trapezowy symetryczny ISO (30°)' },
    { size: 'Tr 24×5', pitch: 5.0, drillCut: 19.2, drillForm: null, h3: 2.75, type: 'Trapezowy symetryczny ISO (30°)' }
  ];

  // TABELA ODCHYŁEK POPULARNYCH TOLERANCJI ISO [µm] WG ZAKRESÓW WYMIARÓW (REA / ISO 286)
  const ISO_TOLERANCE_BANDS = [
    { min: 3, max: 6, H7: [0, 12], H8: [0, 18], g6: [-4, -12], h6: [0, -8], js6: [-4, 4], k6: [1, 9], m6: [4, 12], p6: [12, 20], f7: [-10, -22] },
    { min: 6, max: 10, H7: [0, 15], H8: [0, 22], g6: [-5, -14], h6: [0, -9], js6: [-4.5, 4.5], k6: [1, 10], m6: [6, 15], p6: [15, 24], f7: [-13, -28] },
    { min: 10, max: 18, H7: [0, 18], H8: [0, 27], g6: [-6, -17], h6: [0, -11], js6: [-5.5, 5.5], k6: [1, 12], m6: [7, 18], p6: [18, 29], f7: [-16, -34] },
    { min: 18, max: 30, H7: [0, 21], H8: [0, 33], g6: [-7, -20], h6: [0, -13], js6: [-6.5, 6.5], k6: [2, 15], m6: [8, 21], p6: [22, 35], f7: [-20, -41] },
    { min: 30, max: 50, H7: [0, 25], H8: [0, 39], g6: [-9, -25], h6: [0, -16], js6: [-8, 8], k6: [2, 18], m6: [9, 25], p6: [26, 42], f7: [-25, -50] },
    { min: 50, max: 80, H7: [0, 30], H8: [0, 46], g6: [-10, -29], h6: [0, -19], js6: [-9.5, 9.5], k6: [2, 21], m6: [11, 30], p6: [32, 51], f7: [-30, -60] },
    { min: 80, max: 120, H7: [0, 35], H8: [0, 54], g6: [-12, -34], h6: [0, -22], js6: [-11, 11], k6: [3, 25], m6: [13, 35], p6: [37, 59], f7: [-36, -71] },
    { min: 120, max: 180, H7: [0, 40], H8: [0, 63], g6: [-14, -39], h6: [0, -25], js6: [-12.5, 12.5], k6: [3, 28], m6: [15, 40], p6: [43, 68], f7: [-43, -83] }
  ];

  // TOLERANCJE OGÓLNE WARSZTATOWE ISO 2768-1 (f / m / c)
  const ISO_2768_TABLE = [
    { range: '0.5 do 3 mm', f: '±0.05 mm', m: '±0.10 mm', c: '±0.20 mm' },
    { range: '> 3 do 6 mm', f: '±0.05 mm', m: '±0.10 mm', c: '±0.30 mm' },
    { range: '> 6 do 30 mm', f: '±0.10 mm', m: '±0.20 mm', c: '±0.50 mm' },
    { range: '> 30 do 120 mm', f: '±0.15 mm', m: '±0.30 mm', c: '±0.80 mm' },
    { range: '> 120 do 400 mm', f: '±0.20 mm', m: '±0.50 mm', c: '±1.20 mm' },
    { range: '> 400 do 1000 mm', f: '±0.30 mm', m: '±0.80 mm', c: '±2.00 mm' }
  ];

  // CHROPOWATOŚĆ POWIERZCHNI Ra <-> Rz <-> PROCES
  const ROUGHNESS_TABLE = [
    { ra: '0.2 µm', rz: '1.0–1.6 µm', classN: 'N4 (∇∇∇)', process: 'Szlifowanie wykańczające, honowanie, toczenie diamentem PKD / CBN' },
    { ra: '0.4 µm', rz: '2.0–3.2 µm', classN: 'N5 (∇∇∇)', process: 'Szlifowanie kłowe, dokładne rozwiercanie VHM, precyzyjne toczenie wiper' },
    { ra: '0.8 µm', rz: '4.0–6.3 µm', classN: 'N6 (∇∇)', process: 'Dokładne toczenie i frezowanie wykańczające HSM, rozwiercanie H7' },
    { ra: '1.6 µm', rz: '8.0–10 µm', classN: 'N7 (∇∇)', process: 'Standardowe wykańczające toczenie i frezowanie CNC (powierzchnie przylegania)' },
    { ra: '3.2 µm', rz: '12.5–16 µm', classN: 'N8 (∇)', process: 'Półwykańczające frezowanie i toczenie, wiercenie wiertłem VHM' },
    { ra: '6.3 µm', rz: '25–32 µm', classN: 'N9 (∇)', process: 'Obróbka zgrubna (Cavity Mill / Stock Removal), wiercenie HSS' },
    { ra: '12.5 µm', rz: '50–63 µm', classN: 'N10', process: 'Ciężkie zdzieranie zgrubne dużymi posuwami, przecinanie piłowe' }
  ];

  // ZNORMALIZOWANE PODCIĘCIA SZLIFIERSKIE (DIN 509) I WYJŚCIA GWINTU (DIN 76)
  const UNDERCUT_DIN_TABLE = [
    { std: 'DIN 509 — E 0.4 × 0.2', diaRange: '> Ø3 do Ø10 mm', r: '0.4 mm', t1: '0.2 mm', widthF: '2.0 mm', usage: 'Szlifowanie tylko pobocznicy czopa (małe średnice)' },
    { std: 'DIN 509 — E 0.6 × 0.2', diaRange: '> Ø10 do Ø18 mm', r: '0.6 mm', t1: '0.2 mm', widthF: '2.0 mm', usage: 'Szlifowanie pobocznicy walca Ø10–18' },
    { std: 'DIN 509 — E 0.8 × 0.3', diaRange: '> Ø18 do Ø80 mm', r: '0.8 mm', t1: '0.3 mm', widthF: '2.5 mm', usage: 'Najpopularniejsze podcięcie walcowe pod łożyska Ø18–80!' },
    { std: 'DIN 509 — F 0.6 × 0.2', diaRange: '> Ø10 do Ø18 mm', r: '0.6 mm', t1: '0.2 mm (+0.1 w czole)', widthF: '2.0 mm', usage: 'Szlifowanie walca ORAZ czoła kołnierza oporowego' },
    { std: 'DIN 509 — F 0.8 × 0.3', diaRange: '> Ø18 do Ø80 mm', r: '0.8 mm', t1: '0.3 mm (+0.2 w czole)', widthF: '2.5 mm', usage: 'Szlifowanie walca i kołnierza dla czopów Ø18–80' },
    { std: 'DIN 76 — Gwint P = 1.0 mm', diaRange: 'np. M6 / M8×1', r: '0.5 mm', t1: 'dg = d - 1.35 mm', widthF: 'g1 = 2.5 mm (A) / 1.6 (B)', usage: 'Podcięcie wyjścia gwintu zewnętrznego (CYCLE96)' },
    { std: 'DIN 76 — Gwint P = 1.5 mm', diaRange: 'np. M10 / M12×1.5', r: '0.8 mm', t1: 'dg = d - 2.0 mm', widthF: 'g1 = 3.8 mm (A) / 2.4 (B)', usage: 'Podcięcie wyjścia gwintu M10×1.5' },
    { std: 'DIN 76 — Gwint P = 2.0 mm', diaRange: 'np. M16×2.0', r: '1.0 mm', t1: 'dg = d - 2.6 mm', widthF: 'g1 = 5.0 mm (A) / 3.2 (B)', usage: 'Podcięcie wyjścia gwintu M16×2.0' }
  ];

  window.CNCData = window.CNCData || {};
  window.CNCData.machining = {
    isoMaterials: ISO_MATERIALS,
    isoInsertSlots: ISO_INSERT_SLOTS,
    articles: MACHINING_ARTICLES,
    threads: THREAD_TABLE,
    toleranceBands: ISO_TOLERANCE_BANDS,
    iso2768: ISO_2768_TABLE,
    roughness: ROUGHNESS_TABLE,
    undercutsDin: UNDERCUT_DIN_TABLE
  };
})();
