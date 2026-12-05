/* ==========================================================================
   SIEMENS NX CAM (NX 2412 EXPLORER UI + CLASSIC DIALOG) — KOMPENDIUM WIEDZY
   Pełne opisy fundamentów, setupu, 26 operacji oraz każdego węzła drzewka ustawień
   w języku polskim i angielskim (PL + EN).
   ========================================================================== */
(function () {
  // Wspólne węzły drzewka Eksploratora NX 2412 (dopasowane do rodziny operacji)
  const SHARED_NODES = {
    toolAxis3x: {
      id: 'tool_axis',
      pl: 'Oś narzędzia i korekcja promienia',
      en: 'Tool Axis & CutCom',
      classicEn: 'Main -> Tool Axis / Non Cutting Moves -> More -> Cutter Compensation',
      summary: 'Definiuje kierunek osi wrzeciona/narzędzia (w 3 osiach zwykle +ZM układu MCS) oraz sterowanie korekcją promienia narzędzia w sterowniku maszyny (G41/G42).',
      groups: [
        {
          titlePl: 'Oś narzędzia',
          titleEn: 'Tool Axis',
          params: [
            {
              pl: 'Oś narzędzia',
              en: 'Tool Axis',
              values: '+ZM Axis (Domyślnie) | Określ wektor (Specify Vector) | Normalna do pierwszej ścianki',
              desc: 'Określa orientację osi obrotu narzędzia podczas obróbki. W obróbce 3-osiowej jest to zawsze oś +ZM aktywnego układu MCS_MILL. W obróbce 3+2 (indeksowanej) wskazuje się wektor pochylonej ścianki, co w postprocesorze Sinumerika wygeneruje transformację CYCLE800.',
              rec: '3 osie: Oś +ZM | 3+2 osie: Wektor normalny do obrabianej płaszczyzny'
            }
          ]
        },
        {
          titlePl: 'Korekcja promienia narzędzia (CutCom)',
          titleEn: 'Cutter Compensation',
          params: [
            {
              pl: 'Korekcja promienia narzędzia',
              en: 'Cutter Compensation',
              values: 'Brak (None) | Wszystkie przejścia wykańczające (All Finish Passes) | Ostatnie przejście wykańczające (Final Finish Pass)',
              desc: 'Włącza wyprowadzanie kodów G41/G42 i G40 w kodzie NC, aby operator na maszynie mógł korygować wymiar detalu w tabeli zużycia narzędzia (ΔR / ΔØ w Sinumeriku) bez ponownego generowania programu w CAM. Wymaga zdefiniowania liniowego lub łukowego ruchu wejścia/wyjścia w Ruchach pomocniczych!',
              rec: 'Zgrubna: Brak | Dokładne ścianki 2D pod tolerancję (np. H7): Ostatnie przejście wykańczające'
            },
            {
              pl: 'Lokalizacja wyjścia danych styku / Środek narzędzia',
              en: 'Output Contact / Tracking Data',
              values: 'Wyłączone (środek narzędzia) | Włączone (punkt styku)',
              desc: 'Określa czy współrzędne X/Y w kodzie NC odpowiadają osi frezu (wtedy w sterowniku wpisuje się tylko zużycie ΔR ≈ 0.02 mm), czy konturowi detalu (wtedy w sterowniku musi być wpisany pełny promień R np. 5.000 mm).',
              rec: 'Ustal jeden standard na warsztacie! Najbezpieczniej: Środek narzędzia + korekcja zużycia (Wear) ΔR = 0 w maszynie'
            },
            {
              pl: 'Minimalny ruch dla włączenia kompensacji',
              en: 'Minimum Move / Plane Change',
              values: 'np. 2.0 mm / 120% promienia',
              desc: 'Chroni przed alarmem sterownika CNC (np. Alarm 10750/10751 w Sinumeriku) podczas aktywacji G41/G42 na zbyt krótkim odcinku dobiegu.',
              rec: 'Dobieg liniowy min. > R narzędzia (gdy sterownik kompensuje pełny promień)'
            }
          ]
        }
      ]
    },

    nonCuttingMill: {
      id: 'non_cutting',
      pl: 'Ruchy pomocnicze',
      en: 'Non Cutting Moves',
      classicEn: 'Non Cutting Moves (Engage / Retract / Start/Drill Points / Transfer/Rapid / Avoidance)',
      summary: 'Kontroluje wszystkie ruchy, w których narzędzie wchodzi w materiał (Engage), wychodzi z materiału (Retract) oraz przemieszcza się nad detalem i między regionami (Transfer/Rapid). Kluczowe dla trwałości narzędzia i unikania kolizji!',
      groups: [
        {
          titlePl: 'Wejście (Obszar zamknięty i otwarty)',
          titleEn: 'Engage (Closed Area / Open Area)',
          params: [
            {
              pl: 'Typ wejścia — Obszar zamknięty (kieszeń)',
              en: 'Closed Area -> Engage Type',
              values: 'Spirala (Helical) | Rampa po kształcie (Ramp on Shape) | Zanurzenie pionowe (Plunge)',
              desc: 'Sposób zagłębiania frezu, gdy nie może wejść z zewnątrz przygotówki. Frezy składane i większość VHM źle znoszą pionowe wiercenie (Plunge), bo w osi frezu prędkość skrawania Vc = 0. Spirala (Helical) daje najłagodniejsze obciążenie.',
              rec: 'Spirala (Helical): Średnica = 65–85% D, Kąt wejścia (Ramp Angle) = 1.5°–3° (stal) lub 3°–7° (aluminium), Wysokość = 1–2 mm'
            },
            {
              pl: 'Typ wejścia — Obszar otwarty (z zewnątrz)',
              en: 'Open Area -> Engage Type',
              values: 'Łuk (Arc) | Liniowy (Linear) | Taki sam jak zamknięty (Same as Closed)',
              desc: 'Sposób najazdu frezu, gdy może wejść z boku poza półfabrykatem. Wejście po łuku stycznym (Arc) eliminuje uderzenie ostrza w krawędź i ślady na ściance wykańczanej.',
              rec: 'Łuk (Arc): Promień = 50–80% D, Kąt łuku = 90°–120°, Wysokość = 0 mm, Minimalny prześwit = 2 mm'
            }
          ]
        },
        {
          titlePl: 'Wycofanie (Wyjście z materiału)',
          titleEn: 'Retract',
          params: [
            {
              pl: 'Typ wycofania',
              en: 'Retract Type',
              values: 'Taki sam jak wejście (Same as Engage) | Łuk (Arc) | Uniesienie (Lift) | Brak',
              desc: 'Sposób odjazdu po zakończeniu ścieżki skrawającej. Na ściankach wykańczających używaj łuku stycznego, aby nie zostawić pionowej rysy od odprężenia ugiętego frezu!',
              rec: 'Wykańczanie ścianek: Łuk styczny | Zgrubna: Uniesienie (Lift) pod kątem lub mały łuk'
            }
          ]
        },
        {
          titlePl: 'Przeniesienie / Szybkie (Transfer / Rapid)',
          titleEn: 'Transfer / Rapid (Within Regions & Between Regions)',
          params: [
            {
              pl: 'W obrębie regionu — Typ przejścia',
              en: 'Within Regions -> Transfer Type',
              values: 'Najkrótsza ścieżka / Gładkie (Smooth) | Poprzednia płaszczyzna (Previous Plane) | Płaszczyzna bezpieczna (Clearance)',
              desc: 'Steruje ruchem między kolejnymi przejściami w tej samej kieszeni. Poprzednia płaszczyzna lub Gładkie drastycznie skraca czas obróbki względem ciągłego podnoszenia do głównej płaszczyzny bezpiecznej MCS.',
              rec: 'Zgrubna / HSM: Poprzednia płaszczyzna (Previous Plane) + Bezpieczny dystans 1–2 mm lub Gładkie (Smooth)'
            },
            {
              pl: 'Pomiędzy regionami — Odległość bezpieczna',
              en: 'Between Regions -> Clearance',
              values: 'Użyj odziedziczonej (z MCS_MILL) | Płaszczyzna automatyczna (Automatic Plane) | Obwiednia / Walec',
              desc: 'Wysokość szybkich przejazdów G0 nad detalem i łapami mocującymi między oddalonymi gniazdami. Płaszczyzna automatyczna dodaje zadany dystans ponad najwyższy punkt części, przygotówki i obiektów chronionych.',
              rec: 'Użyj odziedziczonej z MCS_MILL (Płaszczyzna automatyczna = 2–10 mm; przy łapach dociskowych sprawdź Obiekty chronione!)'
            }
          ]
        },
        {
          titlePl: 'Wygładzanie ruchów pomocniczych',
          titleEn: 'Smoothing',
          params: [
            {
              pl: 'Wygładzanie przejść',
              en: 'Transfer Smoothing',
              values: 'Włączone / Wyłączone',
              desc: 'Zaokrągla ostre załamania ruchów łączących, co odciąża serwonapędy maszyny przy wysokich posuwach (szczególnie w Szybkiej obróbce zgrubnej / Adaptive Milling).',
              rec: 'Włączone dla obróbek dynamicznych HSM'
            }
          ]
        }
      ]
    },

    feedsMill: {
      id: 'feeds_speeds',
      pl: 'Posuwy i obroty',
      en: 'Feeds and Speeds',
      classicEn: 'Feeds and Speeds',
      summary: 'Przelicza parametry technologiczne (Vc i fz) na obroty wrzeciona S [obr/min] i posuw minutowy F [mm/min] oraz pozwala zróżnicować posuwy dla wejścia, skrawania i odjazdów.',
      groups: [
        {
          titlePl: 'Ustawienia automatyczne (Kalkulator wbudowany)',
          titleEn: 'Automatic Settings',
          params: [
            {
              pl: 'Prędkość skrawania (m/min) i Posuw na ostrze (mm/ostrze)',
              en: 'Surface Speed (Vc) & Feed per Tooth (fz)',
              values: 'Zależne od materiału ISO i narzędzia (zatwierdź Enter i kliknij ikonę kalkulatora!)',
              desc: 'UWAGA (częsta pułapka w NX!): Po wpisaniu Vc lub fz należy wcisnąć Enter/Tab ORAZ kliknąć ikonę przeliczenia obok pola Obroty / Posuw roboczy — inaczej w kodzie NC zostaną stare lub zerowe wartości! Wzory: n = (1000·Vc)/(π·D), Vf = n·z·fz.',
              rec: 'Zawsze sprawdź po przeliczeniu, czy pola Prędkość obr. wrzeciona (RPM) i Posuw roboczy (mmpm) są niezerowe!'
            }
          ]
        },
        {
          titlePl: 'Posuwy szczegółowe i optymalizacja',
          titleEn: 'More Feeds (Engage, Stepover, Retract, Rapid)',
          params: [
            {
              pl: 'Posuw wejścia (Engage) / Pierwsze cięcie (First Cut)',
              en: 'Engage Feed / First Cut Feed',
              values: '% posuwu roboczego (np. 50%–70%) lub mm/min',
              desc: 'Zmniejsza posuw podczas zagłębiania śrubowego/osiowego oraz podczas pierwszego przejścia pełną szerokością frezu (pełny rowek ae = 100% D), chroniąc płytki i ostrza VHM przed wykruszeniem.',
              rec: 'Wejście (Engage): 40–60% posuwu roboczego | Pierwsze cięcie w pełnym materiale: 60–75%'
            },
            {
              pl: 'Automatyczna optymalizacja prędkości posuwu (w narożach)',
              en: 'Optimize Feed Rate when Generating',
              values: 'Wyłączona / Zwolnienie w narożach wewnętrznych',
              desc: 'W narożach wewnętrznych kąt opasania frezu gwałtownie rośnie, a rzeczywisty posuw na krawędzi zewnętrznej jest większy niż w osi narzędzia. Opcja automatycznie redukuje F w narożach.',
              rec: 'Warto włączyć przy wykańczaniu ciasnych naroży wewnętrznych twardych stali'
            }
          ]
        }
      ]
    },

    toleranceSafety: {
      id: 'tolerance_safety',
      pl: 'Tolerancja i odległość bezpieczna',
      en: 'Tolerance and Clearance',
      classicEn: 'Cutting Parameters -> Stock -> Intol/Outtol & Non Cutting Moves -> Avoidance',
      summary: 'Kontroluje dokładność aproksymacji powierzchni 3D cięciwami (Intol / Outtol — bezpośredni wpływ na gładkość detalu i płynność ruchów CNC) oraz płaszczyzny bezpieczeństwa.',
      groups: [
        {
          titlePl: 'Tolerancja ścieżki',
          titleEn: 'Tolerance (Intol / Outtol)',
          params: [
            {
              pl: 'Tolerancja wewnętrzna / zewnętrzna',
              en: 'Intol / Outtol',
              values: 'Zgrubna: 0.03–0.10 mm | Półwykańczająca: 0.01–0.02 mm | Wykańczająca: 0.003–0.01 mm',
              desc: 'Określa maksymalne dopuszczalne odchylenie wygenerowanych odcinków G1 od matematycznej powierzchni modelu CAD (do wewnątrz i na zewnątrz materiału). Zbyt duża tolerancja przy wykańczaniu da widoczne „fasetki” na detalu; zbyt mała (np. 0.0005 mm) przy zgrubnej niepotrzebnie wydłuży czas generowania ścieżki 10-krotnie.',
              rec: 'MILL_ROUGH: 0.05 mm | MILL_FINISH: 0.005–0.01 mm (+ CYCLE832 w Sinumeriku dla wygładzania HSM!)'
            }
          ]
        }
      ]
    },

    collisionCheck: {
      id: 'collision',
      pl: 'Sprawdzanie kolizji',
      en: 'Collision Checking',
      classicEn: 'Cutting Parameters -> More -> Collision Check',
      summary: 'Automatycznie sprawdza kolizje nie-skrawających elementów narzędzia (chwyt / Shank, szyjka / Neck, oprawka / Holder) z częścią, obiektami chronionymi i 3D IPW podczas generowania ścieżki.',
      groups: [
        {
          titlePl: 'Kontrola oprawki i chwytu',
          titleEn: 'Holder & Shank Clearance',
          params: [
            {
              pl: 'Sprawdź kolizję oprawki (Holder) i chwytu (Shank)',
              en: 'Check Tool and Holder',
              values: 'Włączone + Przytnij ścieżkę (Trim) lub Raportuj kolizję',
              desc: 'Jeśli frez jest zbyt krótki do głębokiej formy, NX wykryje zbliżenie oprawki do ścianki detalu i przytnie nieosiągalne fragmenty ścieżki (np. wykorzystywane w strategii krótki frez + długi frez w Konturowaniu obszaru!).',
              rec: 'Prześwit oprawki (Holder Clearance): 0.5–1.5 mm | Prześwit chwytu (Shank Clearance): 0.2–0.5 mm'
            },
            {
              pl: 'Sprawdź naruszenie (Gouge Checking)',
              en: 'Gouge Check',
              values: 'Włączone',
              desc: 'Zapobiega podcięciu powierzchni części przez krawędź skrawającą na skomplikowanych przejściach powierzchniowych 3D.',
              rec: 'Zawsze włączone (wyjątek: celowe wiercenie w punkcie niezamodelowanym CAD)'
            }
          ]
        }
      ]
    },

    machineControl: {
      id: 'machine_ctrl',
      pl: 'Kontrola narzędzia, program i obrabiarka',
      en: 'Machine Control (Start / End of Path Events)',
      classicEn: 'Machine Control -> Start of Path Events / End of Path Events (UDE)',
      summary: 'Pozwala dodać zdarzenia zdefiniowane przez użytkownika (UDE — User Defined Events) tłumaczone przez postprocesor na specyficzne kody maszynowe (chłodziwo M8/M7, przedmuch powietrza, CYCLE832 High Speed Settings, pomiar sondą).',
      groups: [
        {
          titlePl: 'Zdarzenia początku i końca ścieżki (UDE)',
          titleEn: 'Start / End Events & Coolant',
          params: [
            {
              pl: 'Chłodziwo (Coolant) / CYCLE832 / Blok opcjonalny',
              en: 'Coolant / High Speed Machining Event',
              values: 'Coolant ON (Flood M8 / Thru-Tool M7 / Air) | Sinumerik CYCLE832',
              desc: 'Wstawia polecenia technologiczne przed rozpoczęciem lub po zakończeniu operacji. Dla frezowania powierzchni 3D na Sinumeriku kluczowe jest włączenie UDE High Speed Settings (generuje CYCLE832(0.01, _FINISH, 1)), bez którego maszyna może szarpać na gęstej chmurze punktów G1.',
              rec: 'Węglik na sucho/powietrze w twardej stali lub mocna emulsja pod ciśnieniem w aluminium i nierdzewce'
            }
          ]
        }
      ]
    },

    optionsCustomize: {
      id: 'options',
      pl: 'Opcje (i Dostosowanie okna)',
      en: 'Options & Customize Dialog',
      classicEn: 'Options -> Customize Dialog / Edit Display',
      summary: 'Ustawienia koloru ścieżki, zapisu 3D IPW oraz kluczowa w NX 2412 funkcja „Dostosuj okno dialogowe”, pozwalająca wyciągnąć ukryte fabrycznie parametry (np. Narzędzie odniesienia czy Kąt stromości)!',
      groups: [
        {
          titlePl: 'Dostosowanie nowego interfejsu NX 2412',
          titleEn: 'Other -> Customize Dialog',
          params: [
            {
              pl: 'Dostosuj okno dialogowe',
              en: 'Customize Dialog',
              values: 'Opcje -> Inne -> Dostosuj okno dialogowe',
              desc: 'W nowym Eksploratorze NX (np. NX 2212–2412) część zaawansowanych opcji bywa domyślnie ukryta w szablonie! Aby je odsłonić (np. „Narzędzie odniesienia” lub „Kąt stromości” w Cavity Mill): otwórz Opcje -> Dostosuj okno dialogowe -> zaznacz węzeł docelowy (np. Grupa:Bazowy) -> wybierz „Obiekt z możliwością dostosowania” -> wyszukaj parametr i kliknij [+] Dodaj do okna dialogowego.',
              rec: 'Wskazówka złota: Możesz też wpisać szukaną nazwę w polu „Wyszukaj” na samej górze lewego drzewka okna operacji!'
            }
          ]
        }
      ]
    }
  };

  // FUNDAMENTY I KONFIGURACJA SETUPU NX CAM
  const NX_FUNDAMENTALS = [
    {
      id: 'nx-fund-navigators',
      titlePl: '4 Widoki Nawigatora Operacji (Operation Navigator)',
      titleEn: '4 Views of Operation Navigator',
      badge: 'Setup Bazowy',
      summary: 'Każda operacja w NX CAM ma jednocześnie 4 „rodziców” (Program, Narzędzie, Geometria, Metoda) i dziedziczy po nich parametry. Przełączanie między tymi 4 widokami to podstawa pracy w NX.',
      details: [
        '**1. Widok kolejności programów (`Program Order View`)**: Decyduje o dokładnej kolejności wykonywania operacji w kodzie G-code (np. folder `1234`) oraz o kolejności symulacji `3D IPW`! **UWAGA:** Operacje testowe lub wycofane ZAWSZE przenoś do folderu `Nieużywane elementy` (`Unused Items`), inaczej `Rest Milling` (Użyj 3D IPW) uzna materiał za już wybrany!',
        '**2. Widok obrabiarki / narzędzi (`Machine Tool View`)**: Struktura magazynu narzędziowego (`GENERIC_MACHINE -> CARRIER -> POCKET_01, POCKET_02...`). Numer kieszeni `POCKET_xx` wyznacza numer narzędzia `T` w kodzie NC. Narzędzia pobierasz z biblioteki (`ugt0201_...` / `ugt0202_...`) lub tworzysz ręcznie. *Pułapka:* Po zatwierdzeniu narzędzia z biblioteki kliknij `Anuluj` w powracającym pustym oknie kreatora, by nie utworzyć duplikatu!',
        '**3. Widok geometrii (`Geometry View`)**: Zawiera układ współrzędnych maszyny **`MCS_MILL`** (punkt zerowy `G54` i globalna `Płaszczyzna bezpieczna`) oraz podrzędny obiekt **`WORKPIECE`** (definicja `Części`, `Przygotówki` oraz `Obiektów chronionych` jak łapy/imadło).',
        '**4. Widok metod obróbki (`Machining Method View`)**: Grupy `MILL_ROUGH` (zgrubna, domyślny naddatek np. 0.5–1.0 mm, luźniejsza tolerancja `0.03 mm`), `MILL_SEMI_FINISH`, `MILL_FINISH` (naddatek `0 mm`, ostra tolerancja `0.005–0.01 mm`), `DRILL_METHOD`. Uwaga przy planowaniu na gotowo w metodzie `MILL_ROUGH`: trzeba ręcznie odznaczyć dziedziczenie naddatku dna i wpisać `0 mm`!'
      ]
    },
    {
      id: 'nx-fund-workpiece-mcs',
      titlePl: 'WORKPIECE, Przygotówka, Obiekty chronione i MCS_MILL',
      titleEn: 'WORKPIECE (Part, Blank, Check) & MCS Setup',
      badge: 'Geometria & Bezpieczeństwo',
      summary: 'Poprawne zdefiniowanie układu MCS i obiektu WORKPIECE przed pierwszą operacją chroni przed kolizją na maszynie i pozwala automatycznie liczyć 3D IPW.',
      details: [
        '**Otwieranie złożeń (Krytyczne!)**: Przed wejściem do aplikacji `Wytwarzanie` (`Plik -> Otwórz -> Opcje`) zawsze ustaw zakres wczytywania na **`Wczytaj wszystkie komponenty` (`Fully Load`)**, aby bryły modelu i przygotówki nie były uproszczone.',
        '**`MCS_MILL` (Układ współrzędnych NC)**: Ustaw początek w miejscu łatwym do nabazowania sondą na maszynie (np. środek górnej powierzchni przygotówki lub środek otworu bazowego). Sprawdź zwrot osi **`+ZM`** (musi celować od stołu/detalu w górę ku wrzecionu!). W sekcji `Odległość bezpieczna` wybierz **`Płaszczyzna automatyczna`** (np. `2–10 mm`).',
        '**`WORKPIECE -> Określ część` (`Specify Part`)**: Wskaż całą bryłę gotowego detalu (upewnij się w filtrze wyboru, że wskazujesz bryłę `Obiekt`, a nie pojedynczą ściankę).',
        '**`WORKPIECE -> Określ przygotówkę` (`Specify Blank`)**: Najczęściej `Blok graniczny` (`Bounding Block` — pamiętaj o zatwierdzaniu wymiarów klawiszem `Enter` i sprawdzeniu zwrotu `Z+`/`Z-`), `Walec graniczny` (toczenie/okrągłe detale), `Geometria` (własna bryła odlewu/odkuwki) lub `IPW z innej części`.',
        '**`WORKPIECE -> Geometria obiektów chronionych` (`Specify Check`)**: Wskaż łapy dociskowe, śruby, szczęki imadła. W operacjach ustaw `Naddatek od obiektów chronionych` (np. `3–5 mm`), a NX automatycznie ominie oprzyrządowanie!'
      ]
    },
    {
      id: 'nx-fund-ipw-vs-reftool',
      titlePl: '3D IPW vs Narzędzie odniesienia + Analiza naddatku',
      titleEn: '3D In-Process Workpiece (IPW) vs Reference Tool',
      badge: 'Obróbka Resztek',
      summary: 'Jedno z najważniejszych rozróżnień w NX CAM przy obróbce resztek (Rest Milling / Cavity Mill / Flowcut).',
      details: [
        '**`Obiekt IPW = Użyj 3D` (`3D IPW`)**: NX śledzi **rzeczywistą bryłę półfabrykatu** po wszystkich wcześniejszych operacjach znajdujących się wyżej w `Widoku programu`. Uwzględnia splanowane naddatki, niewybrane głębokie kieszenie (gdzie poprzedni frez był za krótki) i realne wejścia.',
        '**`Narzędzie odniesienia` (`Reference Tool`)**: Metoda czysto **geometryczna/teoretyczna**! NX zakłada, że wskazane większe narzędzie obrobiło absolutnie każdy zakamarek detalu, do którego geometrycznie mogła wejść jego średnica — **NIE sprawdza**, czy poprzednia operacja w ogóle tam dotarła! Świetne i błyskawiczne do obróbki wykańczającej promieni w narożach (`Flowcut Reference Tool`), ale przy zgrubnych resztkach bezpieczniejsze jest `3D IPW`!',
        '**Pułapka**: Nigdy nie wskazuj aktualnego mniejszego frezu jako `Narzędzia odniesienia` — zawsze wybieraj **większe narzędzie z poprzedniej operacji**!',
        '**Analiza rozkładu naddatku (`Widok 3D IPW -> Analizuj IPW`)**: Generuje mapę kolorów pokazującą dokładnie w milimetrach, gdzie na modelu pozostał naddatek technologiczny, a gdzie materiał wynika z ograniczeń geometrycznych (zbyt duża średnica D lub promień naroża R1 frezu).'
      ]
    },
    {
      id: 'nx-fund-fbm',
      titlePl: 'Nawigator cech CAM (FBM) i Optymalizacja Sekwencji',
      titleEn: 'Machining Feature Navigator & Sequence Optimization',
      badge: 'Automatyzacja Otworów',
      summary: 'Rozpoznawanie parametryczne cech (`Find Features`) automatycznie wykrywa dziesiątki otworów, stopni i kieszeni w bryle 3D i grupuje je wg średnic.',
      details: [
        '**Krok 1 — `Wyszukaj cechy` (`Find Features`)**: W `Nawigatorze cech CAM` wybierz `Typ = Rozpoznanie parametryczne`, wskaż bryłę części i zaznacz szukane cechy (np. `HOLES` i `STEPS`; dostępne też `POCKETS`, `SLOTS`, `SIDE_NOTCHES`).',
        '**Krok 2 — `Cechy grupy` (`Group Features`)**: Automatycznie tworzy foldery cech o identycznych średnicach i głębokościach (np. `FG_STEP1HOLE` pod `WORKPIECE`).',
        '**Krok 3 — Optymalizacja kolejności (`Geometria cech -> Sekwencja`)**: Domyślna kolejność z CAD bywa chaotyczna. Użyj `Przesuń na górę` dla otworu startowego przy MCS, a następnie wybierz `Optymalizacja = Najkrótsza ścieżka` lub `Kierunek główny (XM/YM)` z szykiem `Zig` / `Zygzak` i kliknij ikonę `Zmiana kolejności na liście`!'
      ]
    },
    {
      id: 'nx-fund-barrel-tools',
      titlePl: 'Frezy Baryłkowe (Circle-Segment / Tangent & Lens Barrel Tools)',
      titleEn: 'Barrel / Circle-Segment Cutters in NX CAM',
      badge: 'Technologia 5X / HSM',
      summary: 'Rewolucja w wykańczaniu 3D i 5-osiowym: zastąpienie małego promienia frezu kulistego (np. R4) wycinkiem łuku o gigantycznym promieniu (np. R250–R1000 mm!) pozwala zwiększyć krok wierszowania 5–8 razy bez utraty gładkości!',
      details: [
        '**Rodzaje frezów kołowo-wycinkowych w NX CAM**: **1) Stożkowo-baryłkowe (`Taper Barrel`)** — do stromych i głębokich ścianek matryc oraz łopatek wirników w 5 osiach; **2) Soczewkowe (`Lens Barrel`)** — do powierzchni niestromych i dennych nawet na 3-osiowych centrach CNC!; **3) Owalne (`Oval Barrel`)** — uniwersalne przejścia promieniowe.',
        '**Parametr punktu styku (`Contact Height / % Arc`)**: W operacjach `Guiding Curves` (stałych i zmiennych 5X) oraz `Tangent Barrel Milling` NX precyzyjnie utrzymuje zadany punkt styku na dużym łuku baryłki (np. 50% wysokości łuku), automatycznie dobierając kąt pochylenia bocznego narzędzia `Tilt`.',
        '**Efekt produkcyjny**: Zamiast kroku `ae = 0.25 mm` dla frezu kulistego Ø8 (R4), frez stożkowo-baryłkowy o promieniu bocznym `R500 mm` osiąga identyczną wysokość grzebienia `Scallop = 0.002 mm` przy kroku **`ae = 2.8 mm`** — skracając czas wykańczania formy z 3 godzin do 20 minut!'
      ]
    },
    {
      id: 'nx-fund-isv-post',
      titlePl: 'Weryfikacja CLSF vs Symulacja Kinematyczna Kodem NC (IS&V / CSE) i Post Configurator',
      titleEn: 'Toolpath Verify vs G-Code Driven Machine Simulation (CSE) & Postprocessing',
      badge: 'Postprocesor & Cyfrowy Bliźniak',
      summary: 'Dlaczego na maszynach wieloosiowych 3+2 / 5X oraz centrach tokarsko-frezarskich sama animacja ścieżki IPW nie wystarczy i jak działa symulacja napędzana rzeczywistym kodem G-code.',
      details: [
        '**`Weryfikuj ścieżkę narzędzia` (`Verify Tool Path`)**: Symuluje wewnętrzny zapis pośredni NX (**CLSF** — *Cutter Location Source File*) — widzi narzędzie, oprawkę i `WORKPIECE`, ale **nie widzi** korpusu wrzeciennika, stołu uchylnego, konika, limitów krańcówek osi ani ruchów wygenerowanych wewnątrz makr postprocesora!',
        '**`Symuluj obrabiarkę` (`Simulate Machine` — silnik CSE Sinumerik/Fanuc/Heidenhain)**: NX najpierw przepuszcza operacje przez postprocesor, a wirtualny jądro sterownika (np. wirtualny kernel **Sinumerik VNCK / CSE**) interpretuje **prawdziwy kod G-code** (`CYCLE800`, `TRAORI`, `CYCLE83`, wymianę narzędzia `M6`) na pełnej bryle 3D obrabiarki, wykrywając przekroczenie limitów osi obrotowych (np. `B -120°/+30°`) i kolizje osłon wrzeciona ze stołem!',
        '**`Konfigurator postprocesora` (`Post Configurator`)**: Nowoczesne narzędzie NX CAM zastępujące starszy *Post Builder*. Posiada gotowe warstwy certyfikowane dla **Sinumerik 840D sl / 828D / ONE** obsługujące automatycznie `CYCLE800`, `TRAORI`, `CYCLE832` oraz cykle wiertarskie i tokarskie.'
      ]
    }
  ];

  // KOMPLETNY KATALOG OPERACJI NX CAM (26 OPERACJI WE WSZYSTKICH GRUPACH)
  const NX_OPERATIONS = [
    // ==================== 1. MILL_PLANAR ====================
    {
      id: 'op-floor-wall',
      category: 'mill_planar',
      categoryLabelPl: 'Frezowanie planarne 2.5D (mill_planar)',
      namePl: 'Dno i ścianka boczna (oraz Dno i ścianka z IPW)',
      nameEn: 'Floor and Wall / Floor and Wall with IPW',
      subtypeCode: 'FLOOR_WALL / FLOOR_WALL_IPW',
      icon: '📐',
      bestFor: 'Wykańczanie i zgrubna obróbka płaskich den kieszeni, półek, występów, rowków przelotowych oraz pionowych ścianek części pryzmatycznych 2.5D na bazie szybkiego wskazywania ścianek bryły.',
      whatItDoes: 'Nowoczesna, inteligentna operacja 2.5D w NX CAM zastępująca w większości zastosowań starszy Planar Mill. Zamiast mozolnego tworzenia krzywych granicznych (Boundaries), wskazujesz bezpośrednio płaskie powierzchnie dna (Cut Area Floor), a NX sam rozpoznaje przyległe ścianki pionowe, wyspy i otwarte krawędzie przygotówki. Wariant „with IPW” dodatkowo widzi materiał 3D pozostawiony przez wcześniejsze operacje.',
      tools: 'Frezy walcowo-czołowe VHM (End Mill), głowice nasadzane i frezy płytkowe 90° (np. D16–D63).',
      tipsAndTraps: [
        'Rozdzielenie obróbki dna i ścianki dla najwyższej jakości: w operacji obrabiającej dno ustaw „Naddatek od ścianek bocznych = 0.5–1.0 mm”, a ścianki wykończ osobną operacją profilową z „Naddatkiem od dna = 0.05–0.1 mm”, aby czoło frezu nie porysowało gotowego dna!',
        'Jeśli obrabiasz detal zamocowany łapami, dodaj łapy do „Obiektów chronionych” w WORKPIECE i wpisz w Bazowy -> Naddatek: „Naddatek od obiektów chronionych = 3–5 mm”.',
        'W rowku przelotowym lepiej ręcznie wskazać dno i 2 ścianki boczne zamiast automatycznych ścianek.'
      ],
      explorerNodes: [
        {
          id: 'main',
          pl: 'Bazowy',
          en: 'Main',
          classicEn: 'Main Dialog (Specify Cut Area Floor, Wall Geometry, Cut Pattern, Path Settings)',
          summary: 'Główne centrum sterowania operacją Dno i ścianka boczna: wybór powierzchni dna, automatyczne ścianki, szyk skrawania, krok promieniowy/osiowy oraz naddatki.',
          groups: [
            {
              titlePl: 'Geometria obszaru skrawania',
              titleEn: 'Geometry (Cut Area Floor & Walls)',
              params: [
                {
                  pl: 'Określ dno obszaru obróbki',
                  en: 'Specify Cut Area Floor',
                  values: 'Wybór 1 lub wielu płaskich ścianek (można na różnych wysokościach Z!)',
                  desc: 'Wskazuje poziome powierzchnie determinujące poziom dna obróbki. NX automatycznie przedłuża ścieżkę na otwartych krawędziach poza zarys części.',
                  rec: 'Wskaż wszystkie półki obrabiane tym samym narzędziem'
                },
                {
                  pl: 'Ścianki boczne automatycznie',
                  en: 'Automatic Auxiliary Floor / Automatic Walls',
                  values: 'Zaznaczone (Tak) | Odznaczone (ręczny wybór w Geometria ścianek bocznych)',
                  desc: 'Automatycznie wykrywa wszystkie pionowe ścianki i wyspy stykające się z wybranym dnem i chroni je przed podcięciem.',
                  rec: 'Zaznaczone dla kieszeni/półek; odznaczone gdy chcesz wskazać tylko wybrane ścianki rowka'
                }
              ]
            },
            {
              titlePl: 'Ustawienia ścieżki i Szyk skrawania',
              titleEn: 'Path Settings (Cut Pattern, Stepover, Depth per Cut)',
              params: [
                {
                  pl: 'Szyk skrawania',
                  en: 'Cut Pattern',
                  values: 'Wzdłuż części (Follow Part) | Wzdłuż obrzeży (Follow Periphery) | Profil (Profile) | Zig | Zygzak (Zig Zag) | Zig z profilem | Szybka obróbka (Adaptive)',
                  desc: 'Kształt toru narzędzia w płaszczyźnie XY: „Wzdłuż części” świetnie sprawdza się w zamkniętych kieszeniach z wyspami; „Wzdłuż obrzeży” wchodzi z zewnątrz na otwartych półkach; „Zygzak” najszybszy do planowania i otwartych rowków; „Profil” robi tylko jedno przejście przy ściance.',
                  rec: 'Otwarte półki: Wzdłuż obrzeży | Zamknięte kieszenie: Wzdłuż części | Rowki i płaszczyzny: Zygzak'
                },
                {
                  pl: 'Szerokość skrawania (Odległość maksymalna / ae)',
                  en: 'Stepover (Constant / % Tool Flat)',
                  values: '% Płaskiej średnicy (np. 50%–75%) lub Stała [mm]',
                  desc: 'Szerokość wierszowania promieniowego ae. Uwaga: dla frezów z promieniem naroża R1 „% Płaskiej średnicy” (% Tool Flat) liczy procent z efektywnej płaskiej części czoła (D - 2·R1), aby na dnie nie zostały grzebienie!',
                  rec: '60%–75% Płaskiej średnicy narzędzia'
                },
                {
                  pl: 'Głębokość skrawania (ap) i Zawiera obszar obróbki',
                  en: 'Floor Blank Thickness & Depth per Cut',
                  values: 'Objętość skrawania (od przygotówki / 3D IPW / Grubość naddatku dna) + Głębokość max [mm]',
                  desc: 'Określa ile materiału leży nad dnem i na ile warstw osiowych Z podzielić obróbkę.',
                  rec: 'ap = 0.25–0.5 D (zgrubnie) lub 0 mm (jedno przejście wykańczające dno)'
                }
              ]
            },
            {
              titlePl: 'Naddatki (Stock)',
              titleEn: 'Stock (Part, Floor, Check)',
              params: [
                {
                  pl: 'Naddatek od ścianek bocznych / Naddatek od dna / Od obiektów chronionych',
                  en: 'Wall Stock / Floor Stock / Check Stock',
                  values: 'np. Ścianka = 0.5 mm, Dno = 0.0 mm, Obiekty chronione = 3.0 mm',
                  desc: 'Niezależne naddatki na ściankach pionowych i na dnie (pamiętaj o odznaczeniu checkboxa „Zastosuj taki sam naddatek końcowy od dna jak dla części”, gdy chcesz wykończyć dno na 0 mm w metodzie MILL_ROUGH!).',
                  rec: 'Dno gotowe = 0 mm, Ścianki pod konturowanie = 0.3–1.0 mm, Łapy mocujące = 3–5 mm'
                }
              ]
            }
          ]
        },
        {
          id: 'geometry',
          pl: 'Geometria',
          en: 'Geometry',
          classicEn: 'Geometry (Workpiece, Wall Geometry, Trim Boundaries)',
          summary: 'Pozwala ręcznie doprecyzować ścianki boczne, granice przycięcia oraz obiekty chronione wyłącznie dla tej operacji.',
          groups: [
            {
              titlePl: 'Ścianki i ograniczenia',
              titleEn: 'Walls & Trim Boundaries',
              params: [
                {
                  pl: 'Geometria ścianek bocznych / Granice przycięcia',
                  en: 'Specify Wall Geometry / Specify Trim Boundaries',
                  values: 'Ścianki / Krzywe zamknięte lub otwarte',
                  desc: 'Pozwala wykluczyć fragment powierzchni dna (Trim) lub ręcznie wskazać ścianki ograniczające strefę pracy frezu.',
                  rec: 'Stosuj gdy automatyczne rozpoznawanie ścianek obejmuje zbyt duży obszar'
                }
              ]
            }
          ]
        },
        {
          id: 'start_points',
          pl: 'Punkty startu i łączenia',
          en: 'Start Points / Regions',
          classicEn: 'Non Cutting Moves -> Start/Drill Points & Cutting Parameters -> Containment',
          summary: 'Steruje punktami wstępnego nawiercenia pod zagłębienie w kieszeni oraz wydłużeniem ścieżki na otwartych krawędziach.',
          groups: [
            {
              titlePl: 'Wydłużenia i punkty wejścia',
              titleEn: 'Path Extension & Pre-drill Points',
              params: [
                {
                  pl: 'Wydłużenie ścieżki / Wyjście narzędzia poza krawędź',
                  en: 'Extend at Edges / Tool Runout',
                  values: 'np. 2–5 mm lub 50%–55% średnicy narzędzia',
                  desc: 'Gwarantuje, że oś frezu wyjedzie poza otwartą krawędź półki i nie zostawi nieobrobionych promieni w narożach zewnętrznych.',
                  rec: '55% średnicy przy otwartym planowaniu lub 2–3 mm wydłużenia stycznej'
                }
              ]
            }
          ]
        },
        {
          id: 'strategy',
          pl: 'Strategia',
          en: 'Strategy',
          classicEn: 'Cutting Parameters -> Strategy / Corners / More',
          summary: 'Kierunek frezowania (współbieżny/przeciwbieżny), wygładzanie naroży, kolejność obróbki regionów i czyszczenie wysp.',
          groups: [
            {
              titlePl: 'Parametry strategii skrawania',
              titleEn: 'Cut Direction, Cut Order & Corners',
              params: [
                {
                  pl: 'Kierunek skrawania',
                  en: 'Cut Direction',
                  values: 'Współbieżny (Climb) | Przeciwbieżny (Conventional) | Mieszany (Mixed dla Zygzak)',
                  desc: 'Na sztywnych maszynach CNC zawsze preferujemy frezowanie współbieżne (Climb) — daje mniejsze tarcie, lepszą gładkość i wyrzuca wiór za narzędzie.',
                  rec: 'Współbieżny (Climb); wyjątek: surowa zgorzelina żeliwna/kuta -> Przeciwbieżny'
                },
                {
                  pl: 'Kolejność przejść i Wygładzanie naroży',
                  en: 'Cut Order (Level First / Depth First) & Corner Smoothing',
                  values: 'Najpierw głębokość (Depth First — kończy jedną kieszeń do dna przed przejazdem do kolejnej) | Wygładzanie naroży',
                  desc: '„Najpierw głębokość” eliminuje jałowe przeloty G0 między wieloma kieszeniami na każdym poziomie Z. Wygładzanie naroży zamienia ostre zwroty 90° na płynne łuki.',
                  rec: 'Wiele gniazd: Najpierw głębokość (Depth First) + Wygładzanie naroży wewnętrznych'
                }
              ]
            }
          ]
        },
        SHARED_NODES.toolAxis3x,
        SHARED_NODES.nonCuttingMill,
        SHARED_NODES.feedsMill,
        SHARED_NODES.toleranceSafety,
        SHARED_NODES.collisionCheck,
        SHARED_NODES.machineControl,
        SHARED_NODES.optionsCustomize
      ]
    },

    {
      id: 'op-face-milling',
      category: 'mill_planar',
      categoryLabelPl: 'Frezowanie planarne 2.5D (mill_planar)',
      namePl: 'Frezowanie ścianek – Zig Zag / Planowanie czołowe',
      nameEn: 'Face Milling / Face Milling Manual',
      subtypeCode: 'FACE_MILLING / FACE_MILLING_AREA',
      icon: '▭',
      bestFor: 'Planowanie górnej powierzchni przygotówki na wymiar wyjściowy Z0 głowicą frezarską (np. D40, D50, D63, D80) w jednym lub kilku przejściach.',
      whatItDoes: 'Dedykowana operacja do splanowania czoła bloku lub odlewu. Automatycznie wyprowadza środek głowicy poza obrys przygotówki (Tool Runout), dodaje rozszerzenie pierwszego i ostatniego przejścia oraz pozwala kontrolować wyjście osi głowicy tak, by unikać niekorzystnego zgrubienia wióra przy wejściu.',
      tools: 'Głowice czołowe płytkowe 45° (najłagodniejsza praca!) lub 90° (gdy jest stopień pionowy), np. ugt0202_001 D40 z=4.',
      tipsAndTraps: [
        'PUŁAPKA z Zajęć 05: Jeśli tworzysz operację Planowania w metodzie MILL_ROUGH (która ma domyślny naddatek np. 0.5 lub 1 mm), ODZNACZ opcję „Zastosuj taki sam naddatek końcowy od dna jak dla części” i wpisz „Naddatek od dna = 0 mm”, inaczej nie splanujesz przygotówki na gotowo!',
        'Szerokość skrawania ae dla głowicy dobieraj na poziomie 65%–75% średnicy (unikaj prowadzenia osi symetrii głowicy idealnie po krawędzi materiału — powoduje to drgania przy wyjściu płytki!).'
      ],
      explorerNodes: [
        {
          id: 'main',
          pl: 'Bazowy',
          en: 'Main',
          classicEn: 'Main + Cutting Parameters',
          summary: 'Wybór płaskiej ścianki docelowej, szyku Zig/ZigZag, wybiegu głowicy poza materiał oraz grubości zbieranego naddatku z góry przygotówki.',
          groups: [
            {
              titlePl: 'Obszar i Szyk planowania',
              titleEn: 'Cut Area & Pattern',
              params: [
                {
                  pl: 'Określ obszar obróbki i Naddatek od dna',
                  en: 'Specify Cut Area & Floor Stock',
                  values: 'Górna ścianka detalu | Naddatek od dna = 0.0 mm (odznacz dziedziczenie z części!)',
                  desc: 'Wskazuje docelowy poziom Z po splanowaniu. Przygotówka Z+ (np. +2 mm) określa ilość zbieranego materiału.',
                  rec: 'Naddatek od dna = 0 mm (lub 0.1–0.2 mm na przejście wykańczające)'
                },
                {
                  pl: 'Typ szyku, Wyjście narzędzia i Rozszerzenie ścieżek',
                  en: 'Cut Pattern (Zig Zag / Zig), Tool Runout, First/Last Pass Extension',
                  values: 'ZigZag | Wyjście narzędzia = 50%–60% D | Rozszerzenie 1. i ost. ścieżki = 30%–40% D',
                  desc: '„Wyjście narzędzia” decyduje, jak daleko środek głowicy wyjedzie poza detal przed nawrotem (50%+ gwarantuje całkowite wyjście płytek z materiału lub płynny nawrót po łuku).',
                  rec: 'Szerokość = 70–75% D, Wyjście = 55% D, Kąt szyku = 0° (wzdłuż dłuższego boku X)'
                },
                {
                  pl: 'Grubość przygotówki / Głębokość skrawania',
                  en: 'Blank Distance / Depth per Cut',
                  values: 'np. Przygotówka z 3D IPW lub ręcznie 2–4 mm, ap max = 1.5–3.0 mm (lub 30% FL)',
                  desc: 'Dzieli wysoki naddatek odlewu/bloku na bezpieczną liczbę warstw Z dla wielkości płytki.',
                  rec: 'Dla płytki 12 mm: max ap = 2.5–3.5 mm + ostatnia warstwa wykańczająca 0.3 mm'
                }
              ]
            }
          ]
        },
        SHARED_NODES.toolAxis3x,
        SHARED_NODES.nonCuttingMill,
        SHARED_NODES.feedsMill,
        SHARED_NODES.toleranceSafety,
        SHARED_NODES.collisionCheck,
        SHARED_NODES.machineControl,
        SHARED_NODES.optionsCustomize
      ]
    },

    {
      id: 'op-profile-2d-wall',
      category: 'mill_planar',
      categoryLabelPl: 'Frezowanie planarne 2.5D (mill_planar)',
      namePl: 'Ścianka boczna profilu 2D (z dnem / bez dna)',
      nameEn: '2D Profile Wall with Floor / 2D Profile Wall without Floor',
      subtypeCode: 'PLANAR_PROFILE / WALL_PROFILING',
      icon: '📏',
      bestFor: 'Dokładne konturowanie wykańczające zewnętrznych obrysów detalu, wysp, dokładnych kieszeni i gniazd pod łożyska (często z kompensacją G41/G42 w sterowniku!).',
      whatItDoes: 'Prowadzi frez obwodowo wzdłuż wskazanych pionowych (lub pochylonych) ścianek bocznych. Wariant „z dnem” opiera głębokość Z o wskazaną powierzchnię dna; wariant „bez dna” schodzi do dolnej krawędzi wskazanych ścianek (idealny do obrysów zewnętrznych przelotowych, gdzie można dodać wydłużenie dolne o 0.5–1 mm poniżej detalu, by nie został grat!).',
      tools: 'Monolityczne frezy walcowe VHM wieloostrzowe (z=4..6, np. D10, D12, D16, D20) o dużej sztywności.',
      tipsAndTraps: [
        'Wskazówka z Zajęć 05 i 08: Przy wskazywaniu ścianek bocznych uskoku NIE zaznaczaj zamodelowanych ścianek faz na górnej krawędzi — fazę wykonasz osobną operacją fazownikiem!',
        'Jeśli dno kieszeni było już wykończone wcześniej, ustaw „Naddatek od dna = 0.1 mm”, aby czoło frezu konturującego ściankę nie tarło po gotowym dnie.',
        'Zawsze stosuj wejście i wyjście po ŁUKU STYCZNYM (Arc) i w razie tolerowanych wymiarów włącz korekcję promienia (CutCom -> Final Finish Pass).'
      ],
      explorerNodes: [
        {
          id: 'main',
          pl: 'Bazowy',
          en: 'Main',
          classicEn: 'Main (Wall Geometry, Floor, Stock, Multipasses)',
          summary: 'Wybór ścianek bocznych, opcjonalnego dna, podział głębokości osiowej (ap) oraz liczba przejść bocznych (Dodatkowe przejścia).',
          groups: [
            {
              titlePl: 'Geometria ścianek i dna',
              titleEn: 'Wall & Floor Selection',
              params: [
                {
                  pl: 'Określ geometrię ścianek bocznych + Obszar dna',
                  en: 'Specify Wall Geometry & Specify Floor',
                  values: 'Pojedyncze lub styczne ścianki pionowe + opcjonalna płaszczyzna dna',
                  desc: 'Definiuje zarys profilu 2D. W wariancie „bez dna” można zadać przesunięcie dolnej krawędzi (Bottom Offset = -1 mm), aby wyjść na czysto przy konturze zewnętrznym (uwaga na imadło!).',
                  rec: 'Reguła „Ścianki styczne” przyspiesza zaznaczanie zaokrąglonych obrysów'
                },
                {
                  pl: 'Głębokość skrawania, Dodatkowe przejścia i Szerokość',
                  en: 'Depth per Cut & Additional Passes (Multipasses)',
                  values: 'Głębokość skrawania (np. 5–15 mm lub 0 = pełna wysokość FL) | Dodatkowe przejścia = 0..3',
                  desc: 'Pozwala zebrać większy naddatek boczny w kilku równoległych przejściach odsuwanych promieniowo oraz podzielić wysoką ściankę na warstwy Z (lub wykończyć na pełną wysokość ostrza w jednym przejściu bez schodków!).',
                  rec: 'Wykańczanie ścianki: 1 przejście na pełną wysokość ostrza (jeśli FL > wysokość ścianki) + Przejście zerowe (Spring Pass) dla dokładnych gniazd'
                }
              ]
            }
          ]
        },
        {
          id: 'strategy',
          pl: 'Strategia (Spirala / Zagłębianie ciągłe)',
          en: 'Strategy',
          classicEn: 'Cutting Parameters -> Strategy',
          summary: 'Tryb zagłębiania profilowego: poziomami Z lub ciągłą linią śrubową (Helical / Ramp by Depth) bez śladów wejścia/wyjścia na każdym poziomie!',
          groups: [
            {
              titlePl: 'Tryb zagłębiania na zamkniętym profilu',
              titleEn: 'Profile Cut Mode',
              params: [
                {
                  pl: 'Zagłębianie po ramie / helisie wzdłuż profilu',
                  en: 'Ramp by Depth / Angle',
                  values: 'Poziomy stałe Z | Rampa wg głębokości / kąta',
                  desc: 'Na zamkniętych otworach i wyspach pozwala schodzić płynnie spiralą wokół zarysu bez zatrzymywania posuwu i robienia nowych wejść na każdym poziomie Z.',
                  rec: 'Frezowanie gniazd pod łożyska i czopów: Rampa wg głębokości + płaski objazd na samym dole'
                }
              ]
            }
          ]
        },
        SHARED_NODES.toolAxis3x,
        SHARED_NODES.nonCuttingMill,
        SHARED_NODES.feedsMill,
        SHARED_NODES.toleranceSafety,
        SHARED_NODES.collisionCheck,
        SHARED_NODES.machineControl,
        SHARED_NODES.optionsCustomize
      ]
    },

    {
      id: 'op-planar-mill-groove-text',
      category: 'mill_planar',
      categoryLabelPl: 'Frezowanie planarne 2.5D (mill_planar)',
      namePl: 'Frezowanie planarne (Granice), Rowki T i Grawerowanie tekstu',
      nameEn: 'Planar Mill / Groove Milling / Planar Text',
      subtypeCode: 'PLANAR_MILL / GROOVE_MILLING / PLANAR_TEXT',
      icon: '🔠',
      bestFor: 'Obróbka oparta na krzywych/szkicach 2D (gdy nie ma modelu bryłowego 3D!), podcięcia pod pierścienie Segera i rowki teowe frezem tarczowym/T-slot oraz grawerowanie numerów części na płaskiej powierzchni.',
      whatItDoes: 'Klasyczny Planar Mill operuje na granicach krzywych (Part Boundary, Blank Boundary, Trim Boundary, Check Boundary) z określeniem strony materiału (Inside / Outside) oraz otwartości poszczególnych odcinków (Open / Closed). Groove Milling bezpiecznie wprowadza frez tarczowy z boku w podcięcie, a Planar Text zamienia napis NX (Note) na pojedynczą linię graweru.',
      tools: 'Frezy VHM, frezy tarczowo-piłkowe / teowe (T-Cutter), grawerki stożkowe VHM (np. 30°/60°/90° R0.1).',
      tipsAndTraps: [
        'W Groove Milling (frez tarczowy) krytyczne jest prawidłowe zdefiniowanie dwóch punktów śledzenia narzędzia (Tracking Points: góra i dół tarczy), aby NX wiedział, gdzie wypada szerokość rowka!',
        'W Planar Text używaj czcionek jednoelementowych (Single-stroke / Stick font, np. „blockfont”) i małej głębokości skrawania ap = 0.1–0.3 mm.'
      ],
      explorerNodes: [
        {
          id: 'main',
          pl: 'Bazowy i Granice',
          en: 'Main & Boundaries',
          classicEn: 'Part / Blank / Check / Trim Boundaries + Floor Plane',
          summary: 'Definicja płaskich krzywych zarysu (Wewnątrz/Na zewnątrz, Styczna/Włączona) oraz poziomu Z dna (Specify Floor).',
          groups: [
            {
              titlePl: 'Granice krzywych i Dno',
              titleEn: 'Boundaries & Floor',
              params: [
                {
                  pl: 'Granice części (Part Boundaries) i Płaszczyzna dna (Floor)',
                  en: 'Specify Part Boundaries (Inside/Outside, Tanto/On) & Specify Floor',
                  values: 'Krzywe/Krawędzie | Strona materiału: Wewnątrz (wyspa) lub Na zewnątrz (kieszeń) | Pozycja: Styczna (Tanto) lub Na krzywej (On)',
                  desc: 'Opcja „Na krzywej” (On) prowadzi sam środek frezu idealnie po narysowanym szkicu (idealne do rowków smarowych i grawerowania!).',
                  rec: 'Ścieżka środkiem szkicu: Szyk = Profil, Pozycja narzędzia = Na (On)'
                }
              ]
            }
          ]
        },
        SHARED_NODES.toolAxis3x,
        SHARED_NODES.nonCuttingMill,
        SHARED_NODES.feedsMill,
        SHARED_NODES.toleranceSafety,
        SHARED_NODES.collisionCheck,
        SHARED_NODES.machineControl,
        SHARED_NODES.optionsCustomize
      ]
    },

    // ==================== 2. MILL_CONTOUR (3D) ====================
    {
      id: 'op-cavity-mill',
      category: 'mill_contour',
      categoryLabelPl: 'Frezowanie objętościowe i 3D (mill_contour)',
      namePl: 'Frezowanie matrycowe (Obróbka zgrubna 3D)',
      nameEn: 'Cavity Mill',
      subtypeCode: 'CAVITY_MILL',
      icon: '🧱',
      bestFor: 'Podstawowa, uniwersalna obróbka zgrubna dowolnych brył 3D, form wtryskowych, matryc, odlewów oraz kieszeni wielopoziomowych, a także obróbka zgrubna naroży z Narzędziem odniesienia lub 3D IPW.',
      whatItDoes: 'Oblicza objętość materiału jako różnicę pomiędzy Przygotówką (Blank / 3D IPW) a Częścią (Part), a następnie tnie tę objętość płaszczyznami prostopadłymi do osi narzędzia (poziomami Z) i usuwa materiał warstwa po warstwie, zostawiając zdefiniowany naddatek na wykańczanie (schodkowy na skosach).',
      tools: 'Frezy składane na płytki okrągłe/kwadratowe/wysokoposuwowe (np. D20–D50), frezy zgrubne VHM z promieniem naroża R0.8–R3.',
      tipsAndTraps: [
        'Optymalizacja z Zajęć 01: W grupie Strategia włącz „Wygładzanie = Wszystkie przejścia” (usuwa szarpnięcia w narożach) oraz „Przejścia otwarte = Naprzemienny kierunek obróbki” (drastycznie redukuje puste przejazdy na otwartych występach)!',
        'Zajęcia 05: Jeśli chcesz zostawić 1 mm naddatku na ściankach pionowych, ale 0 mm na płaskich półkach, w grupie Geometria ODZNACZ „Zastosuj taki sam naddatek od dna”!',
        'Zajęcia 03: Aby użyć Cavity Mill do resztek z „Narzędziem odniesienia” w NX 2412, wyciągnij parametr przez Opcje -> Dostosuj okno dialogowe -> Grupa:Bazowy, albo użyj w Bazowy -> Zakres opcji „Obiekt IPW = Użyj 3D”.'
      ],
      explorerNodes: [
        {
          id: 'main',
          pl: 'Bazowy',
          en: 'Main',
          classicEn: 'Main (Cut Pattern, Stepover, Global Depth per Cut, IPW Scope)',
          summary: 'Szyk skrawania, szerokość wierszowania ae, globalna głębokość warstwy Z (ap) oraz zakres 3D IPW / Narzędzie odniesienia.',
          groups: [
            {
              titlePl: 'Ustawienia ścieżki (Szyk, Szerokość ae, Głębokość ap)',
              titleEn: 'Path Settings',
              params: [
                {
                  pl: 'Szyk skrawania',
                  en: 'Cut Pattern',
                  values: 'Wzdłuż części (Follow Part) | Wzdłuż obrzeży (Follow Periphery) | Trochoidalny (Trochoidal) | Profil | Zygzak',
                  desc: '„Wzdłuż części” odsuwa ścieżkę od wszystkich ścianek modelu (najbezpieczniejszy uniwersalny szyk dla gniazd i form). „Wzdłuż obrzeży” wchodzi z zewnątrz przygotówki ku środkowi (świetny na rdzenie i otwarte matryce). „Trochoidalny” chroni frez VHM w wąskich szczelinach.',
                  rec: 'Gniazda matryc: Wzdłuż części | Występy/ stemple: Wzdłuż obrzeży (60%–75% średnicy)'
                },
                {
                  pl: 'Globalna głębokość skrawania (Odległość maksymalna)',
                  en: 'Global Depth per Cut -> Distance',
                  values: 'Stała (Constant), np. 1.0–4.0 mm zależnie od płytki/frezu',
                  desc: 'Maksymalny krok osiowy Z między kolejnymi poziomami obróbki. NX automatycznie dopasuje poziomy pośrednie, jeśli w detalu występują płaskie półki (Island Top)!',
                  rec: 'Frez płytkowy D20: 1.5–3.0 mm | Frez High-Feed (wysoki posuw): 0.4–1.0 mm przy dużym fz!'
                }
              ]
            },
            {
              titlePl: 'Zakres (3D IPW / Narzędzie odniesienia)',
              titleEn: 'Scope (In-Process Workpiece / Reference Tool)',
              params: [
                {
                  pl: 'Obiekt IPW',
                  en: 'IPW -> Use 3D / None',
                  values: 'Brak (cała przygotówka z WORKPIECE) | Użyj 3D (Use 3D — widzi poprzednie operacje np. planowanie!)',
                  desc: 'Gdy wcześniej splanowano górę detalu lub wykonano zgrubną obróbkę większą głowicą, „Użyj 3D” zapobiega frezowaniu powietrza na już usuniętych warstwach.',
                  rec: 'Dla pierwszej operacji: Brak | Dla każdej kolejnej operacji zgrubnej: Użyj 3D'
                },
                {
                  pl: 'Narzędzie odniesienia (ukryte domyślnie w NX 2412)',
                  en: 'Reference Tool',
                  values: 'Brak | Wcześniejszy większy frez (np. WALCOWY_12 przy pracy WALCOWY_8)',
                  desc: 'Oblicza geometryczne naroża niedostępne dla większego narzędzia. Udostępniane przez Opcje -> Dostosuj okno dialogowe.',
                  rec: 'Stosuj świadomie — pamiętaj, że nie uwzględnia rzeczywistego niewybranego materiału po krótkim narzędziu (od tego jest 3D IPW)!'
                }
              ]
            }
          ]
        },
        {
          id: 'geometry',
          pl: 'Geometria',
          en: 'Geometry',
          classicEn: 'Geometry + Cutting Parameters -> Stock',
          summary: 'Nadpisywanie obszaru skrawania, obiektów chronionych (Check), granic przycięcia (Trim) oraz rozdzielanie naddatku bocznego i dennego.',
          groups: [
            {
              titlePl: 'Obszar, Ochrona i Naddatki',
              titleEn: 'Cut Area, Check Geometry & Part/Floor Stock',
              params: [
                {
                  pl: 'Naddatek boczny części vs Naddatek od dna',
                  en: 'Part Side Stock / Part Floor Stock (Use Floor Same As Side)',
                  values: 'Domyślnie z MILL_ROUGH (np. 0.5–1.0 mm) | Rozdzielone (np. bok 1.0 mm, dno 0.2 mm)',
                  desc: 'Odznaczenie „Zastosuj taki sam naddatek od dna” pozwala zostawić inny naddatek na ściankach i inny na płaskich poziomych powierzchniach.',
                  rec: 'Pod obróbkę cieplną lub półwykańczanie 3D: 0.5–1.0 mm równomiernie'
                },
                {
                  pl: 'Określ obiekty chronione / Obszar skrawania',
                  en: 'Specify Check / Specify Cut Area',
                  values: 'Ścianki / Bryły oprzyrządowania lub chronionych występów',
                  desc: 'Pozwala wykluczyć z obróbki delikatne ścianki lub ochronić zaciski mocujące.',
                  rec: 'Zawsze weryfikuj filtr selekcji (Pojedyncza ścianka vs Bryła)'
                }
              ]
            }
          ]
        },
        {
          id: 'cut_levels',
          pl: 'Poziomy obróbki',
          en: 'Cut Levels',
          classicEn: 'Cut Levels',
          summary: 'Szczegółowa edycja zakresów wysokości Z! Pozwala podzielić bryłę na przedziały o różnym kroku Z (np. mniejszy ap głęboko w formie, gdzie frez łatwiej wpada w drgania) oraz ograniczyć górny i dolny poziom Z.',
          groups: [
            {
              titlePl: 'Typ zakresu i przedziały głębokości Z',
              titleEn: 'Range Type & Depth Ranges',
              params: [
                {
                  pl: 'Typ zakresu',
                  en: 'Range Type',
                  values: 'Automatyczny (Automatic) | Pojedynczy (Single — ręczny Góra/Dół) | Określony przez użytkownika (User Defined — wiele stref)',
                  desc: 'Automatyczny wykrywa wszystkie płaskie półki modelu (Critical Depths) i dzieli przestrzeń między nimi. „Pojedynczy” pozwala zatrzymać obróbkę na zadanej głębokości Z (np. gdy obrabiasz tylko górną połowę detalu w pierwszym zamocowaniu w imadle!).',
                  rec: 'Obróbka w imadle do szczęk: ustaw dolny poziom Z np. 2 mm powyżej szczęk!'
                },
                {
                  pl: 'Tylko na dnie zakresu (Only at Range Bottom)',
                  en: 'Range Depth -> Constant vs Only at Range Bottom',
                  values: 'Stała (Constant) | Tylko na dnie zakresu',
                  desc: 'Przydatne do zebrania pojedynczego poziomu na płaskich wyspach bez cięcia warstw pośrednich.',
                  rec: 'Standardowo: Stała (Constant)'
                }
              ]
            }
          ]
        },
        {
          id: 'strategy',
          pl: 'Strategia',
          en: 'Strategy',
          classicEn: 'Cutting Parameters -> Strategy / Corners / Connections',
          summary: 'Kierunek skrawania, kolejność (Najpierw poziom vs Najpierw głębokość), wygładzanie naroży i naprzemienny kierunek na przejściach otwartych.',
          groups: [
            {
              titlePl: 'Kolejność, Naroża i Przejścia otwarte',
              titleEn: 'Order, Corner Smoothing & Open Passes',
              params: [
                {
                  pl: 'Kolejność przejść',
                  en: 'Cut Order',
                  values: 'Najpierw poziom (Level First) | Najpierw głębokość (Depth First)',
                  desc: '„Najpierw poziom” zbiera warstwę Z na całym detalu (dobre przy cienkich ściankach działowych między kieszeniami, żeby ich nie odkształcić jednostronnym parciem!). „Najpierw głębokość” wybiera jedną kieszeń do końca przed skokiem do drugiej (mniej ruchów G0).',
                  rec: 'Wiele oddzielnych kieszeni w masywnej płycie: Najpierw głębokość | Cienkie żebra: Najpierw poziom'
                },
                {
                  pl: 'Wygładzanie w narożach i Przejścia otwarte',
                  en: 'Smoothing (All Passes) & Open Passes (Alternate Cut Direction)',
                  values: 'Wygładzanie = Wszystkie przejścia (promień np. 10–20% D) | Przejścia otwarte = Naprzemienny kierunek obróbki',
                  desc: 'Eliminuje ostre zwroty 90° (chroniąc płytki i śruby kulowe) oraz pozwala frezować otwarte obszary w obie strony bez ciągłego odrywania narzędzia.',
                  rec: 'Zawsze włączaj oba w nowoczesnej obróbce zgrubnej!'
                },
                {
                  pl: 'Tolerowanie małych kieszeni (Minimum Material / Ignoruj małe otwory)',
                  en: 'Small Closed Areas -> Ignore',
                  values: 'Ignoruj obszary mniejsze niż np. 150%–200% D',
                  desc: 'Zapobiega wciskaniu grubego frezu w ciasne otwory, gdzie nie ma miejsca na bezpieczną helisę.',
                  rec: 'Włącz przy modelach z wieloma otworami pod śruby'
                }
              ]
            }
          ]
        },
        SHARED_NODES.toolAxis3x,
        SHARED_NODES.nonCuttingMill,
        SHARED_NODES.feedsMill,
        SHARED_NODES.toleranceSafety,
        SHARED_NODES.collisionCheck,
        SHARED_NODES.machineControl,
        SHARED_NODES.optionsCustomize
      ]
    },

    {
      id: 'op-adaptive-milling',
      category: 'mill_contour',
      categoryLabelPl: 'Frezowanie objętościowe i 3D (mill_contour)',
      namePl: 'Szybka obróbka zgrubna (Frezowanie adaptacyjne / HSM)',
      nameEn: 'Adaptive Milling',
      subtypeCode: 'ADAPTIVE_MILLING',
      icon: '🌀',
      bestFor: 'Wysokowydajna obróbka zgrubna HSM (High Speed / High Efficiency Machining) stali, nierdzewki, tytanu i aluminium monolitycznymi frezami VHM na dużą głębokość ap (nawet 1.5–2.5×D) i małe ae (8%–15% D)!',
      whatItDoes: 'Utrzymuje stały kąt opasania narzędzia i stałą grubość wióra poprzez płynne ruchy trochoidalno-adaptacyjne bez nagłych skoków obciążenia w narożach! Zamiast płytkich warstw, wykorzystuje całą długość ostrza frezu VHM (równomierne zużycie zamiast wypalania samego wierzchołka) oraz opcję mikro-podniesienia przy ruchach powrotnych i domiaru schodków od dołu do góry (Bottom-Up Cutting).',
      tools: 'Monolityczne frezy węglikowe VHM z powłoką AlTiN/TiSiN (4–7 ostrzy z łamaczem wióra i zmienną geometrią helisy).',
      tipsAndTraps: [
        'EFEKT ŚCIEŃCZENIA WIÓRA (Chip Thinning): Przy małym ae = 10% D rzeczywista grubość wióra hex jest znacznie mniejsza niż zadane fz! Dlatego posuw na ostrze fz w Adaptive Milling zwiększa się o 40%–100% względem katalogowego (sprawdź w naszym Kalkulatorze Frezowania!).',
        'Włącz „Od dołu do góry” (Bottom-Up / Low-Step Rest) przy pochyłych ściankach 3D: NX najpierw wytnie głębokie warstwy 2×D, a potem wróci od dołu w górę, ścinając duże „schodki” pod wykańczanie!'
      ],
      explorerNodes: [
        {
          id: 'main',
          pl: 'Bazowy',
          en: 'Main',
          classicEn: 'Main (Stepover, Depth of Cut, Bottom-Up Cutting, Stock)',
          summary: 'Dobór małej szerokości skrawania ae, dużej głębokości osiowej ap oraz dożynania schodków od dołu do góry (Bottom-Up).',
          groups: [
            {
              titlePl: 'Parametry skrawania HSM',
              titleEn: 'Adaptive Path Settings',
              params: [
                {
                  pl: 'Szerokość skrawania (ae) i Głębokość skrawania (ap)',
                  en: 'Stepover & Axial Depth per Cut',
                  values: 'Stal/Nierdzewka: ae = 8%–15% D, ap = 1.5–2.0×D (lub 45%–80% FL) | Alu: ae = 20%–35% D',
                  desc: 'Serce obróbki dynamicznej. W Zajęciach 09 stosowano też bezpieczny wariant uczelniany (ae = 60% D, ap = 45% FL) dla miększych materiałów/krótszych narzędzi, natomiast na produkcyjnych centrach CNC w stali stosuje się małe ae (10% D) i duże ap + wysokie Vc/Vf.',
                  rec: 'Produkcyjnie VHM w stali C45/42CrMo4: ae = 10–12% D, ap = 1.5–2×D, Vc = 220–280 m/min!'
                },
                {
                  pl: 'Skrawanie od dołu do góry (Między poziomami zgrubnymi)',
                  en: 'Bottom Up Cutting -> Minimum Cut Depth',
                  values: 'Włączone, Minimalny krok = np. 1.0–1.5 mm',
                  desc: 'Po wycięciu głównego poziomu np. co 20 mm, frez jedzie od dołu w górę po pochylonych ścianach formy z krokiem np. 1.5 mm, zostawiając idealnie równy naddatek bez gigantycznych schodów!',
                  rec: 'Koniecznie włącz przy formach 3D i powierzchniach swobodnych!'
                }
              ]
            }
          ]
        },
        {
          id: 'strategy',
          pl: 'Strategia (Mikro-podniesienie i Filary)',
          en: 'Strategy (Micro-Lift & Pillar Cutting)',
          classicEn: 'Strategy',
          summary: 'Kontroluje szybkie ruchy powrotne z mikro-uniesieniem nad dnem (bez podnoszenia do Z bezpiecznego!) oraz automatyczne ścinanie cienkich „słupków” resztkowych.',
          groups: [
            {
              titlePl: 'Ruchy powrotne i słupki',
              titleEn: 'Low Height Transfer & Pillar Removal',
              params: [
                {
                  pl: 'Wysokość przeniesienia (Micro-Lift) i Posuw przejścia',
                  en: 'Low Transfer Height & Reposition Feed Rate',
                  values: 'Wysokość uniesienia = 0.25–0.5 mm, Posuw powrotny = 5000–12000 mm/min (wysokie G1 zamiast G0!)',
                  desc: 'Zamiast podnosić narzędzie do góry po każdym łuku trochoidy, frez unosi się tylko o 0.3 mm (by nie rysować dna) i wraca płynnym łukiem z wysokim posuwem roboczym G1.',
                  rec: 'Wysokość = 0.3–0.5 mm + szybki posuw G1 (np. 8000 mm/min — stabilniejszy niż nieliniowe G0!)'
                },
                {
                  pl: 'Usuwanie cienkich filarów (Pillar Cutting)',
                  en: 'Cut Pillars',
                  values: 'Włączone (max szerokość słupka np. 30% D)',
                  desc: 'Zapobiega powstawaniu na środku kieszeni cienkiej igły materiału, która mogłaby się ułamać i zakleszczyć we frezie, ścinając ją zawczasu od góry.',
                  rec: 'Zawsze włączone!'
                }
              ]
            }
          ]
        },
        SHARED_NODES.toolAxis3x,
        SHARED_NODES.nonCuttingMill,
        SHARED_NODES.feedsMill,
        SHARED_NODES.toleranceSafety,
        SHARED_NODES.collisionCheck,
        SHARED_NODES.machineControl,
        SHARED_NODES.optionsCustomize
      ]
    },

    {
      id: 'op-rest-milling',
      category: 'mill_contour',
      categoryLabelPl: 'Frezowanie objętościowe i 3D (mill_contour)',
      namePl: 'Frezowanie resztek (Zgrubne i półwykańczające z 3D IPW)',
      nameEn: 'Rest Milling',
      subtypeCode: 'REST_MILLING',
      icon: '🧩',
      bestFor: 'Usuwanie materiału pozostawionego po obróbce zgrubnej większym frezem (np. frezem D10 R1 po D20, a potem D6 po D10) w narożach wewnętrznych, wąskich kieszeniach i na dużych schodkach.',
      whatItDoes: 'Dedykowany podtyp Cavity Mill fabrycznie skonfigurowany do pracy z „Obiekt IPW = Użyj 3D”. Analizuje rzeczywistą bryłę półfabrykatu pozostałą po poprzednich operacjach w tym samym programie NC i generuje ścieżki wyłącznie tam, gdzie grubość pozostałego materiału przekracza zadany naddatek + wartość minimalnego zbieranego materiału.',
      tools: 'Mniejsze frezy walcowe lub torusowe VHM (Bull-nose, np. D10 R1, D8 R1, D6 R0.5).',
      tipsAndTraps: [
        'KRYTYCZNA ZASADA (Zajęcia 02): W Widoku programu przed operacją Rest Milling muszą znajdować się WYŁĄCZNIE faktycznie wykonywane wcześniejsze operacje we właściwej kolejności! Wszystkie kopie testowe przenieś do „Nieużywanych elementów” (Unused Items)!',
        'Ustaw parametr „Minimalna grubość usuwanego materiału” (Minimum Material Removed, np. 0.2–0.5 mm), aby frez nie skrobał mikroskopijnych szpilek IPW wynikających z tolerancji siatki 3D — oszczędza to nawet 40% czasu obróbki!'
      ],
      explorerNodes: [
        {
          id: 'main',
          pl: 'Bazowy',
          en: 'Main',
          classicEn: 'Main (IPW = Use 3D, Depth per Cut, Minimum Material Removed)',
          summary: 'Konfiguracja 3D IPW, gęstości warstw Z (mniejszej niż w obróbce zgrubnej!) oraz progu minimalnego zbieranego materiału.',
          groups: [
            {
              titlePl: 'Zakres 3D IPW i Parametry ścieżki',
              titleEn: 'IPW Scope & Cut Settings',
              params: [
                {
                  pl: 'Obiekt IPW i Minimalny usuwany materiał',
                  en: 'IPW = Use 3D & Minimum Material Thickness',
                  values: 'Obiekt IPW = Użyj 3D | Minimalny materiał = 0.2–0.5 mm',
                  desc: 'Odfiltrowuje obszary, w których poprzedni frez zostawił już docelowy naddatek, eliminując jałowe „muskanie” ścianek.',
                  rec: 'Użyj 3D + Min. materiał = 0.3 mm'
                },
                {
                  pl: 'Globalna głębokość skrawania (ap) i Szerokość (ae)',
                  en: 'Global Depth per Cut & Stepover',
                  values: 'np. ap = 0.3–1.5 mm, ae = 40%–60% średnicy',
                  desc: 'Mniejszy krok Z niż w pierwszej zgrubnej pozwala wyrównać schodki przed wykańczaniem powierzchnią kulistą/torusową.',
                  rec: 'Dla D10 R1 po D20: ap = 0.5–1.0 mm, ae = 50% D, Najpierw głębokość (Depth First)!'
                }
              ]
            }
          ]
        },
        SHARED_NODES.toolAxis3x,
        SHARED_NODES.nonCuttingMill,
        SHARED_NODES.feedsMill,
        SHARED_NODES.toleranceSafety,
        SHARED_NODES.collisionCheck,
        SHARED_NODES.machineControl,
        SHARED_NODES.optionsCustomize
      ]
    },

    {
      id: 'op-plunge-milling',
      category: 'mill_contour',
      categoryLabelPl: 'Frezowanie objętościowe i 3D (mill_contour)',
      namePl: 'Frezowanie wgłębne (Osiowe wcinanie zgrubne)',
      nameEn: 'Plunge Milling',
      subtypeCode: 'PLUNGE_MILLING',
      icon: '⬇️',
      bestFor: 'Zgrubne wybieranie bardzo głębokich kieszeni i wysokich ścianek przy ekstremalnym wysięgu narzędzia (L/D > 4–5), a także zgrubne podcinanie trudnoskrawalnych superstopów (Inconel, Tytan).',
      whatItDoes: 'Zamiast frezować bokiem (gdzie siła promieniowa ugina długi frez i wywołuje silny karb/drgania chatter), narzędzie pracuje jak wiertło — wcina się pionowo raz koło razu wzdłuż ścianek lub siatki punktów, zamieniając siły zginające na korzystne siły osiowe skierowane prosto w łożyska wrzeciona!',
      tools: 'Specjalne głowice do frezowania wgłębnego (Plunge Cutters) lub frezy płytkowe zdolne do wcinania osiowego.',
      tipsAndTraps: [
        'Krok boczny między wcięciami (Stepover) nie może przekraczać szerokości czynnej płytki czołowej (zwykle 20%–35% D)!',
        'Przed wycofaniem na górę narzędzie musi odsunąć się od ścianki o 0.2–0.5 mm (Retract Clearance), by nie rysować powierzchni podczas ruchu powrotnego.'
      ],
      explorerNodes: [
        {
          id: 'main',
          pl: 'Bazowy',
          en: 'Main',
          classicEn: 'Main (Plunge Stepover, Step Ahead, Retract Distance)',
          summary: 'Odległość kroku naprzód wzdłuż ścianki, szerokość wcięcia promieniowego i bezpieczny odskok przy wycofaniu.',
          groups: [
            {
              titlePl: 'Siatka wcięć pionowych',
              titleEn: 'Plunge Grid & Step Ahead',
              params: [
                {
                  pl: 'Krok w przód (Step Ahead) i Szerokość wcięcia',
                  en: 'Max Step Ahead & Stepover',
                  values: 'Step Ahead = 30%–50% D, Stepover = 15%–30% D (mniejszy niż szerokość płytki!)',
                  desc: 'Kontroluje gęstość pionowych uderzeń skrawających tak, aby w osi narzędzia nie zostawał rdzeń materiału.',
                  rec: 'Zawsze sprawdź katalogową maks. szerokość wcięcia ae_max dla danej głowicy Plunge!'
                }
              ]
            }
          ]
        },
        SHARED_NODES.toolAxis3x,
        SHARED_NODES.nonCuttingMill,
        SHARED_NODES.feedsMill,
        SHARED_NODES.toleranceSafety,
        SHARED_NODES.collisionCheck,
        SHARED_NODES.machineControl,
        SHARED_NODES.optionsCustomize
      ]
    },

    {
      id: 'op-zlevel-profile',
      category: 'mill_contour',
      categoryLabelPl: 'Frezowanie objętościowe i 3D (mill_contour)',
      namePl: 'Obróbka warstwicowa profilu – strome (Z-Level)',
      nameEn: 'Zlevel Profile (Steep)',
      subtypeCode: 'ZLEVEL_PROFILE / ZLEVEL_PROFILE_STEEP',
      icon: '🏔️',
      bestFor: 'Wykańczanie i półwykańczanie stromych ścianek 3D (kąt pochylenia > 30°–65°), gniazd form wtryskowych, matryc i głębokich kieszeni z pochylonymi ścianami.',
      whatItDoes: 'Przecina wskazane powierzchnie 3D poziomymi płaszczyznami (jak warstwice na mapie topograficznej) i obrabia obwód modelu stałym lub adaptacyjnym krokiem Z. Może pracować wyłącznie na stromych obszarach (w parze z Konturowaniem obszaru dla płaskich miejsc) albo wykończyć całą kieszeń wraz z dnem po włączeniu opcji „Obróbka między poziomami”!',
      tools: 'Frezy kuliste (Ball Mill, np. D6 R3, D10 R5) lub torusowe z promieniem naroża (Bull-Nose, np. D8 R2, D12 R2 — świetne gdy forma ma płaskie dno!).',
      tipsAndTraps: [
        'KLASYCZNA PUŁAPKA Z ZAJĘĆ 07: Domyślnie „Obróbka warstwicowa profilu – strome” ma ograniczony Zakres stromości, więc pomija dno i łagodne promienie! Jeśli chcesz wykończyć nią całą kieszeń: 1) ustaw „Zakres stromości = Brak”, 2) w Poziomy obróbki zmień na „Optymalnie” (zagęszcza Z na skosach), 3) w Strategia -> Pomiędzy poziomami włącz „Obróbka między poziomami = Tak”!',
        'Z kolei w procesie dzielonym (Zajęcia 09): ustaw „Zakres stromości = Tylko strome” i Kąt = 30°..65° (taki sam jak w następnej operacji Konturowanie obszaru!), aby obie operacje idealnie się uzupełniły!',
        'Włącz w Strategii płynne łączenie poziomów po pochylni/spirali (Ramp Between Levels), aby na gładkiej ściance formy nie było pionowego śladu po wejściach na każdym poziomie Z!'
      ],
      explorerNodes: [
        {
          id: 'main',
          pl: 'Bazowy',
          en: 'Main',
          classicEn: 'Main (Steep Containment, Global Depth per Cut, Merge Distance)',
          summary: 'Zakres stromości (Brak vs Tylko strome + Kąt graniczny) oraz bazowy krok warstwic Z.',
          groups: [
            {
              titlePl: 'Ustawienia ścieżki i Stromość',
              titleEn: 'Steepness & Depth Settings',
              params: [
                {
                  pl: 'Zakres stromości i Kąt',
                  en: 'Steep Containment (None / Steep Only) & Angle',
                  values: 'Tylko strome (np. Kąt = 45° lub 65°) | Brak (None — obrabia aż do dna)',
                  desc: 'Definiuje minimalne nachylenie ścianki względem poziomu XY, od którego generowane są warstwice Z.',
                  rec: 'Tylko ścianki: Tylko strome (45°–65°) | Całe gniazdo jedną operacją: Brak + Obróbka między poziomami'
                },
                {
                  pl: 'Odległość scalania (Merge Distance)',
                  en: 'Merge Distance',
                  values: 'np. 2.0–5.0 mm',
                  desc: 'Jeśli przerwa na danym poziomie Z jest mała, łączy dwa sąsiednie odcinki warstwic w jeden ciągły przejazd bez wycofania narzędzia.',
                  rec: '30%–60% średnicy narzędzia'
                }
              ]
            }
          ]
        },
        {
          id: 'geometry',
          pl: 'Geometria',
          en: 'Geometry',
          classicEn: 'Geometry -> Specify Cut Area',
          summary: 'Wybór ścianek obszaru obróbki (np. regułą „Ścianki styczne” dla wnętrza formy, aby nie frezować zewnętrznych boków bloku!).',
          groups: [
            {
              titlePl: 'Obszar wykańczania',
              titleEn: 'Cut Area Selection',
              params: [
                {
                  pl: 'Określ obszar obróbki',
                  en: 'Specify Cut Area',
                  values: 'Ścianki modelu (np. Reguła = Ścianki styczne)',
                  desc: 'Ogranicza operację wyłącznie do wybranych powierzchni gniazda lub występu.',
                  rec: 'Kliknij dno formy z aktywną regułą „Ścianki styczne”, by jednym kliknięciem wybrać całe płynne wnętrze gniazda!'
                }
              ]
            }
          ]
        },
        {
          id: 'cut_levels',
          pl: 'Poziomy obróbki',
          en: 'Cut Levels',
          classicEn: 'Cut Levels (Constant vs Optimized / Scallop)',
          summary: 'Decyduje o rozmieszczeniu warstw Z: stały krok mm albo inteligentny tryb „Optymalnie” zagęszczający warstwy na pochyłościach i zaokrągleniach!',
          groups: [
            {
              titlePl: 'Przedział i Zagęszczanie poziomów Z',
              titleEn: 'Range Depth (Constant / Optimized)',
              params: [
                {
                  pl: 'Poziomy obróbki i Odległość maksymalna',
                  en: 'Cut Levels = Constant | Optimized (Scallop)',
                  values: 'Stała (np. 0.2–1.0 mm) | Optymalnie (zagęszcza warstwy na małych kątach nachylenia)',
                  desc: 'Przy „Stała” na pionowej ściance krok 0.5 mm jest gęsty, ale na łagodnym promieniu R10 daje wielkie odstępy w poziomie! „Optymalnie” automatycznie zmniejsza krok Z tam, gdzie ścianka kładzie się ku poziomowi.',
                  rec: 'Formy z promieniami dennymi: Poziomy obróbki = Optymalnie!'
                }
              ]
            }
          ]
        },
        {
          id: 'strategy',
          pl: 'Strategia (Między poziomami i Spirala)',
          en: 'Strategy (Cut Between Levels & Helical Connection)',
          classicEn: 'Cutting Parameters -> Strategy / Connections',
          summary: 'Obróbka płaskich obszarów między poziomami Z oraz bezśladowe spiralne przejścia pomiędzy warstwami.',
          groups: [
            {
              titlePl: 'Pomiędzy poziomami i Łączenie warstw',
              titleEn: 'Between Levels & Level-to-Level Transfer',
              params: [
                {
                  pl: 'Obróbka między poziomami i Procent płaskiej średnicy',
                  en: 'Cut Between Levels & Stepover (% Tool Flat / % Diameter)',
                  values: 'Tak / Nie | Szerokość = 25%–50% płaskiej średnicy (lub 5%–15% D dla kulistego)',
                  desc: 'Wstawia poziome przejścia powierzchniowe na dnie i łagodnych półkach między sąsiednimi warstwicami Z.',
                  rec: 'Włącz (Tak), gdy Z-Level ma wykończyć również dno gniazda'
                },
                {
                  pl: 'Przejście między poziomami (Połączenia)',
                  en: 'Level to Level -> Ramp on Part / Staggered / Direct',
                  values: 'Pochylnia na części (Ramp on Part — ciągle po spirali!) | Przesunięte (Stagger) | Użyj ruchów pomocniczych',
                  desc: '„Pochylnia na części” zamienia zamknięte poziomy Z w jedną nieprzerwaną spiralę od góry do dołu — zero śladów wejścia/wyjścia i superpłynna praca wrzeciona!',
                  rec: 'Zamknięte gniazda i czopy: Pochylnia na części (Ramp on Part, kąt 1°–2°)'
                }
              ]
            }
          ]
        },
        SHARED_NODES.toolAxis3x,
        SHARED_NODES.nonCuttingMill,
        SHARED_NODES.feedsMill,
        SHARED_NODES.toleranceSafety,
        SHARED_NODES.collisionCheck,
        SHARED_NODES.machineControl,
        SHARED_NODES.optionsCustomize
      ]
    },

    {
      id: 'op-area-mill',
      category: 'mill_contour',
      categoryLabelPl: 'Frezowanie objętościowe i 3D (mill_contour)',
      namePl: 'Konturowanie obszaru (Powierzchnie niestrome i Regiony)',
      nameEn: 'Area Mill / Contour Area',
      subtypeCode: 'CONTOUR_AREA',
      icon: '🌊',
      bestFor: 'Wykańczanie powierzchni 3D niestromych (łagodnie pofalowanych < 45°–65°) oraz kompletna obróbka hybrydowa (Strome + Niestrome w jednej operacji) i dzielenie głębokich form na Regiony pod krótki i długi frez!',
      whatItDoes: 'Rzutuje wybrany szyk skrawania (Zygzak, Wzdłuż obrzeży, Koncentryczny, Promieniowy) na wskazane ścianki modelu 3D. Posiada potężny menedżer „Regiony obróbki” (Cut Regions), który dzieli detal wg kąta stromości i kolizji oprawki, pozwalając wyłączyć głębokie kolizyjne regiony dla krótkiego sztywnego frezu i zaimportować tylko te pominięte regiony do kolejnej operacji z długim narzędziem!',
      tools: 'Frezy kuliste VHM (Ball End Mill D4–D16) oraz frezy torusowe (Bull-Nose).',
      tipsAndTraps: [
        'PUŁAPKA Z ZAJĘĆ 04: Zawsze wskaż ścianki w „Geometria -> Określ obszar obróbki” (pamiętaj ukryć wcześniej przygotówkę Ctrl+B!), bo bez tego operacja zacznie jeździć po pionowych ścianach zewnętrznych kostki!',
        'STRATEGIA KRÓTKI + DŁUGI FREZ (Zajęcia 04): 1) W operacji krótkim sztywnym frezem wejdź w Geometria -> Regiony obróbki -> „Utwórz listę regionów” i odznacz wiersze z czerwoną ikoną kolizji oprawki. 2) Skopiuj operację, zmień frez na długi, a w Regiony obróbki wybierz „Utwórz z = Importuj” (zaimportuje tylko wcześniej odrzucone głębokie regiony!).'
      ],
      explorerNodes: [
        {
          id: 'main',
          pl: 'Bazowy',
          en: 'Main',
          classicEn: 'Main -> Drive Method: Area Milling (Steep and Non-Steep)',
          summary: 'Wybór trybu stromości (Tylko niestrome vs Strome i niestrome), kąta granicznego oraz osobnych szyków dla obszarów płaskich i stromych.',
          groups: [
            {
              titlePl: 'Zakres stromości i Podwójny Szyk skrawania',
              titleEn: 'Steep Containment, Non-Steep Pattern & Steep Pattern',
              params: [
                {
                  pl: 'Zakres stromości i Kąt stromości',
                  en: 'Steep Option (Non-steep Only / Steep and Non-steep) & Steep Angle',
                  values: 'Brak stromości (Non-steep Only) | Strome i niestrome (np. Kąt = 45°–65°) + Zakładka (Overlap = 0.5–1.0 mm)',
                  desc: 'W trybie „Strome i niestrome” jedna operacja obrabia łagodne górki wybranym szykiem powierzchniowym, a strome ścianki — obróbką warstwicową!',
                  rec: 'Kąt stromości = 55°–65° + Nałożenie regionów (Overlap) = 0.5 mm dla płynnego przejścia bez progu'
                },
                {
                  pl: 'Obróbka niestromych obszarów — Szyk i Szerokość',
                  en: 'Non-Steep Cut Pattern & Stepover (Scallop / Constant)',
                  values: 'Wzdłuż obrzeży (Follow Periphery) | Zygzak | Koncentryczny + Szerokość = Wysokość grzebienia (Scallop np. 0.002–0.01 mm) lub % średnicy',
                  desc: 'Dla frezów kulistych ustawienie „Wysokość grzebienia” (Scallop Height) automatycznie zagęszcza ścieżkę na krzywiznach, utrzymując identyczną chropowatość teoretyczną na całym modelu!',
                  rec: 'Wykańczanie kulą: Wysokość grzebienia (Scallop) = 0.003–0.008 mm lub Stała 5%–10% D'
                },
                {
                  pl: 'Obróbka stromych obszarów — Szyk i Głębokość Z',
                  en: 'Steep Cut Pattern & Depth per Cut',
                  values: 'Obróbka warstwicowa zig / zygzak / ciągła + Krok Z (np. 0.2–0.5 mm)',
                  desc: 'Aktywne w trybie łączonym „Strome i niestrome”.',
                  rec: 'Obróbka warstwicowa ciągła / zig (współbieżnie!)'
                }
              ]
            }
          ]
        },
        {
          id: 'geometry',
          pl: 'Geometria (i Regiony obróbki!)',
          en: 'Geometry & Cut Regions',
          classicEn: 'Geometry -> Specify Cut Area & Cut Regions Manager',
          summary: 'Wskazanie obrabianych ścianek oraz interaktywny menedżer „Regiony obróbki” z analizą kolizji oprawki, podziałem kolorystycznym i importem pominiętych regionów.',
          groups: [
            {
              titlePl: 'Menedżer Regionów Obróbki (Cut Regions)',
              titleEn: 'Cut Regions (Create / Import / Preview / Holder Collision)',
              params: [
                {
                  pl: 'Źródło regionu (Utwórz z: Operacja vs Importuj)',
                  en: 'Region Source -> Create From: Operation | Import',
                  values: 'Operacja (wylicza listę regionów R_1..R_n) | Importuj (pobiera wyłączone regiony z poprzedniej operacji)',
                  desc: 'Pozwala podejrzeć na modelu podział kolorystyczny na regiony płaskie, niestrome i strome, zmienić kolejność ich obróbki oraz odznaczyć regiony z kolizją krótkiej oprawki, by obrobić je w drugiej operacji długim frezem.',
                  rec: 'Użyj „Utwórz oddzielne regiony dla płaskich obszarów” oraz „Kolejność = Strome najpierw” lub „Góra-dół”'
                }
              ]
            }
          ]
        },
        SHARED_NODES.toolAxis3x,
        SHARED_NODES.nonCuttingMill,
        SHARED_NODES.feedsMill,
        SHARED_NODES.toleranceSafety,
        SHARED_NODES.collisionCheck,
        SHARED_NODES.machineControl,
        SHARED_NODES.optionsCustomize
      ]
    },

    {
      id: 'op-flowcut-corner',
      category: 'mill_contour',
      categoryLabelPl: 'Frezowanie objętościowe i 3D (mill_contour)',
      namePl: 'Frezowanie naroży – Narzędzie odniesienia (Flowcut)',
      nameEn: 'Flowcut Reference Tool / Single / Multiple',
      subtypeCode: 'FLOWCUT_REF_TOOL / ZLEVEL_CORNER',
      icon: '📐',
      bestFor: 'Wykańczanie wewnętrznych promieni, wklęsłych przejść między żebrami a dnem oraz wąskich naroży 3D, do których nie dotarł większy frez wykańczający (np. frez R2.5 po frezie R6 w Zajęciach 09!).',
      whatItDoes: 'Oblicza wstęgę materiału pozostawioną we wszystkich wklęsłych zaokrągleniach modelu przez zadane większe „Narzędzie odniesienia” (Reference Tool) i prowadzi mniejszy frez precyzyjnie wzdłuż lub w poprzek rynny naroża (osobno dobierając najlepszy szyk dla stromych naroży pionowych i płaskich naroży dennych!).',
      tools: 'Małe frezy kuliste (Ball Mill D2–D8) lub torusowe (np. z modyfikowanym promieniem R1=2.5 mm po narzędziu R1=6 mm).',
      tipsAndTraps: [
        'Zajęcia 09: Zawsze ustaw nieco większą zakładkę (Overlap = 0.3–0.8 mm) na granicach wyliczonego naroża, aby przejście między powierzchnią po dużym frezie a narożem po małym frezie było płynne i niewyczuwalne pod palcem!',
        'Dla stromych pionowych naroży między żebrami często lepiej sprawdza się szyk „Wzdłuż obrzeży” lub „Obróbka warstwicowa zygzak”, a dla płaskich rowków dennych — „Wzdłuż obrzeży” wzdłuż osi naroża.'
      ],
      explorerNodes: [
        {
          id: 'main',
          pl: 'Bazowy',
          en: 'Main',
          classicEn: 'Main -> Reference Tool & Steep/Non-Steep Flowcut Patterns',
          summary: 'Wskazanie większego Narzędzia odniesienia oraz konfiguracja szyków i gęstości ścieżki w stromych i niestromych fragmentach naroży.',
          groups: [
            {
              titlePl: 'Narzędzie odniesienia i Szyki w narożach',
              titleEn: 'Reference Tool & Corner Cut Patterns',
              params: [
                {
                  pl: 'Bazowy -> Zakres -> Narzędzie odniesienia',
                  en: 'Reference Tool',
                  values: 'Poprzednie większe narzędzie wykańczające (musi mieć większe D lub większy promień naroża R1!)',
                  desc: 'NX symuluje toczącą się kulę/torus narzędzia odniesienia po ściankach „Obszaru obróbki” i wyznacza strefy styku dwupunktowego (wklęsłe naroża).',
                  rec: 'Dokładnie ten sam frez, którym wykonano poprzedzające Konturowanie obszaru / Z-Level!'
                },
                {
                  pl: 'Obróbka niestromych i stromych obszarów naroża',
                  en: 'Non-Steep & Steep Pattern + Stepover',
                  values: 'Wzdłuż obrzeży (Follow Periphery) | Zig | Zygzak | Obróbka warstwicowa zygzak | Szerokość = 10%–20% D',
                  desc: 'Pozwala prowadzić frez wzdłuż biegu promienia lub poprzecznymi wahadłowymi ruchami „podpierającymi” promień z obu stron.',
                  rec: 'Szerokość = 10%–20% średnicy mniejszego frezu dla wysokiej klasy gładkości promienia'
                }
              ]
            }
          ]
        },
        SHARED_NODES.toolAxis3x,
        SHARED_NODES.nonCuttingMill,
        SHARED_NODES.feedsMill,
        SHARED_NODES.toleranceSafety,
        SHARED_NODES.collisionCheck,
        SHARED_NODES.machineControl,
        SHARED_NODES.optionsCustomize
      ]
    },

    {
      id: 'op-guiding-curves-streamline',
      category: 'mill_contour',
      categoryLabelPl: 'Frezowanie objętościowe i 3D (mill_contour)',
      namePl: 'Stała oś – Krzywe prowadzące / Linia przepływu / Stałe konturowanie',
      nameEn: 'Fixed Axis Guiding Curves / Streamline / Fixed Contour',
      subtypeCode: 'GUIDING_CURVES / STREAMLINE / FIXED_CONTOUR',
      icon: '〰️',
      bestFor: 'Lustrzane wykańczanie złożonych powierzchni swobodnych 3D (łopatki, kanały dolotowe, powierzchnie aerodynamiczne, zaokrąglenia o zmiennym promieniu), gdzie ścieżka ma idealnie płynąć za kształtem krawędzi (Morphing)!',
      whatItDoes: 'Najnowocześniejsza strategia wykańczająca w NX CAM. Wskazujesz 1 krzywą prowadzącą (stały offset po powierzchni 3D!) albo 2 lub więcej krzywych prowadzących (Morph — płynne przejście kształtu od pierwszej krzywej do drugiej!), a NX generuje perfekcyjnie równoodległe na powierzchni 3D ścieżki bez przeskoków i podniesień narzędzia.',
      tools: 'Frezy kuliste VHM/CBN (Ball Mill) oraz frezy baryłkowe (Barrel / Lens Cutters — pozwalają na 5× większy krok ae przy tej samej gładkości!).',
      tipsAndTraps: [
        'Krzywe prowadzące (Guiding Curves) w nowym NX niemal całkowicie zastąpiły starszą metodę Streamline — są szybsze w obliczeniach, tolerują luki/otwory w powierzchniach i gwarantują idealnie stałą wysokość grzebienia (Scallop) w 3D!',
        'Upewnij się, że krzywe prowadzące leżą na granicach wybranego „Obszaru obróbki” lub tuż przy nich.'
      ],
      explorerNodes: [
        {
          id: 'main',
          pl: 'Bazowy (Krzywe prowadzące i Szyk)',
          en: 'Main (Guiding Curves, Cut Pattern: Morph / Constant Offset)',
          classicEn: 'Drive Method: Guiding Curves / Streamline',
          summary: 'Wybór 1 lub wielu krzywych prowadzących, trybu interpolacji między krzywymi (Przekształcenie / Stałe odsunięcie) oraz kroku Scallop.',
          groups: [
            {
              titlePl: 'Krzywe prowadzące i Interpolacja 3D',
              titleEn: 'Guide Curves & Pattern',
              params: [
                {
                  pl: 'Krzywa prowadząca 1 / Krzywa 2 i Tryb szyku',
                  en: 'Guide Curve 1..n & Pattern (Morph / Constant Offset / Around)',
                  values: 'Stałe odsunięcie (1 krzywa) | Przekształcenie / Morph (między 2 krzywymi) | Spiralnie (dla zamkniętych pętli!)',
                  desc: '„Morph” płynnie zmienia kształt toru od kształtu krawędzi A do kształtu krawędzi B. Jeśli pętla jest zamknięta, tryb „Helikalny/Spiralny” tworzy jedną nieprzerwaną ścieżkę bez ani jednego przejścia bocznego!',
                  rec: 'Zamknięte kanały i kopuły: Zamknięte pętle + Szyk spiralny + stały krok 0.1–0.3 mm'
                }
              ]
            }
          ]
        },
        SHARED_NODES.toolAxis3x,
        SHARED_NODES.nonCuttingMill,
        SHARED_NODES.feedsMill,
        SHARED_NODES.toleranceSafety,
        SHARED_NODES.collisionCheck,
        SHARED_NODES.machineControl,
        SHARED_NODES.optionsCustomize
      ]
    },

    // ==================== 3. FAZOWANIE I GRATOWANIE ====================
    {
      id: 'op-chamfer-deburr',
      category: 'cam_legacy',
      categoryLabelPl: 'Fazowanie i Gratowanie (cam_legacy / mill_planar / mill_contour)',
      namePl: 'Fazowanie modelowane 3D / Fazowanie planarne / Gratowanie 3-osiowe',
      nameEn: 'Model Chamfer (Poprzednie fazy modelowane 3D) / Planar Deburring / 3-Axis Deburring',
      subtypeCode: 'MODEL_CHAMFER / PLANAR_DEBURRING / DEBURRING_3X',
      icon: '📐',
      bestFor: 'Wykonywanie faz konstrukcyjnych zamodelowanych w CAD (np. 1×45°, 3×45°) oraz automatyczne załamywanie ostrych, niezamodelowanych krawędzi na gotowym detalu bezpośrednio na maszynie!',
      whatItDoes: 'Prowadzi fazownik stożkowy (np. 90° czyli 45° na stronę) z zadanym odsunięciem wierzchołka stożka poniżej dolnej krawędzi fazy tak, aby skrawanie odbywało się środkową częścią stożkowego ostrza, a nie samym szpicem (gdzie Vc ≈ 0)! Nowe operacje Deburring automatycznie wykrywają wszystkie ostre krawędzie bryły i omijają wewnętrzne naroża przed podcięciem.',
      tools: 'Fazowniki VHM/HSS 90° (45° na stronę, np. ugt0205_001), nawiertaki NC 90°/120°, frezy kuliste lub lizakowe (Lollipop) przy gratowaniu 3D.',
      tipsAndTraps: [
        'WSKAZÓWKA Z ZAJĘĆ 05 i 09: Średnica nominalna fazownika (np. D20 lub D30) to średnica maksymalna góry stożka! Rzeczywista średnica styku z krawędzią wynosi często tylko D_ef = 4..8 mm — weź to pod uwagę dobierając obroty wrzeciona n, żeby nie skrawać ze zbyt niską prędkością Vc!',
        'Przy dużych fazach (np. 3–5 mm w Zajęciach 05) podziel naddatek na warstwy: „Grubość przygotówki ścianki bocznej = 5 mm”, „Głębokość skrawania = 2 mm”, „Dodatkowe przejścia = 1”, aby nie złamać fazownika!',
        'Zawsze sprawdź w symulacji IPW, czy czubek stożka schodzący poniżej fazy nie koliduje z dnem kieszeni ani ze szczękami imadła!'
      ],
      explorerNodes: [
        {
          id: 'main',
          pl: 'Bazowy',
          en: 'Main',
          classicEn: 'Main (Specify Wall/Chamfer Geometry, Chamfer Size, Offset)',
          summary: 'Wskazanie zamodelowanych ścianek faz (lub ostrych krawędzi), odsunięcie wierzchołka fazownika oraz podział dużej fazy na kilka przejść.',
          groups: [
            {
              titlePl: 'Geometria fazy i Odsunięcie ostrza',
              titleEn: 'Chamfer Geometry, Apex Offset & Multipasses',
              params: [
                {
                  pl: 'Określ geometrię ścianek bocznych (fazy) i Odsunięcie fazowania',
                  en: 'Specify Chamfer Walls / Edges & Chamfer Offset',
                  values: 'Zamodelowane ścianki faz (lub automatyczne ostre krawędzie) | Odsunięcie = 1.0–3.0 mm (lub % FL)',
                  desc: 'Przesuwa narzędzie tak, by krawędź fazy wypadła w połowie czynnej długości stożka fazownika, a nie na jego ostrym czubku.',
                  rec: 'Odsunięcie dolne = 1.0–2.0 mm (sprawdź prześwit nad dnem kieszeni!)'
                },
                {
                  pl: 'Grubość przygotówki i Głębokość skrawania (dla dużych faz)',
                  en: 'Wall Blank Thickness, Depth per Cut & Additional Passes',
                  values: 'Mała faza (< 1 mm): 1 przejście | Duża faza (2–5 mm): Głębokość = 1.5–2 mm + Dodatkowe przejścia',
                  desc: 'Chroni narzędzie przed nadmierną siłą skrawania przy szerokich fazach spawalniczych i konstrukcyjnych.',
                  rec: 'Fazy > 1.5 mm w stali dziel na 2–3 przejścia!'
                }
              ]
            }
          ]
        },
        SHARED_NODES.toolAxis3x,
        SHARED_NODES.nonCuttingMill,
        SHARED_NODES.feedsMill,
        SHARED_NODES.toleranceSafety,
        SHARED_NODES.collisionCheck,
        SHARED_NODES.machineControl,
        SHARED_NODES.optionsCustomize
      ]
    },

    // ==================== 4. HOLE_MAKING (OTWORY I GWINTY) ====================
    {
      id: 'op-spot-drilling',
      category: 'hole_making',
      categoryLabelPl: 'Wykonywanie otworów (hole_making)',
      namePl: 'Wiercenie wstępne (Nawiercanie / Punktowanie)',
      nameEn: 'Spot Drilling / Centering',
      subtypeCode: 'SPOT_DRILLING',
      icon: '🎯',
      bestFor: 'Nawiercanie pod wiertła kręte HSS/VHM (zapobiega „zbiciu” i zejściu osi wiertła na początku wiercenia) z jednoczesnym wykonaniem czystej fazki wejściowej otworu jednym narzędziem NC 90°!',
      whatItDoes: 'Generuje cykl wiercenia krótkiego (w Sinumeriku CYCLE81 lub CYCLE82 z postojem na dnie) w środkach wskazanych cech otworów lub punktów. Pozwala zadać głębokość nie wprost w osi Z, lecz poprzez oczekiwaną „Średnicę fazy” (np. D_spot = 10.6 mm pod otwór Ø10 daje gotową fazkę 0.3×45°!).',
      tools: 'Nawiertak sztywny NC 90° lub 120° (Spot Drill, np. ugt0322_019 D10/D12/D16). Uwaga: pod wiertło VHM 140° stosuj nawiertak o kącie WIĘKSZYM lub równym (np. 142°–145°), albo nie wierć wstępnie (samo fazowanie PO wierceniu VHM), żeby naroża wiertła VHM nie uderzyły pierwsze w stożek 90°!',
      tipsAndTraps: [
        'ZŁOTA ZASADA WARSZTATOWA: Pod wiertła HSS (118°) nawiertak 90° centruje idealnie ścin. Pod nowoczesne wiertła monolityczne VHM (135°–140°) stożek 90° spowoduje wykruszenie zewnętrznych naroży wiertła VHM przy wejściu! Dla VHM albo wierć od razu bez nawiercania i fazuj PO wierceniu, albo użyj nawiertaka 142°!',
        'Zajęcia 06: Zawsze optymalizuj kolejność otworów w oknie „Geometria cech -> Sekwencja” (Najkrótsza ścieżka lub Kierunek główny XM + Zygzak)!'
      ],
      explorerNodes: [
        {
          id: 'main',
          pl: 'Bazowy (Geometria cech i Cykl)',
          en: 'Main (Feature Geometry, Cycle Type, Depth / Dia)',
          classicEn: 'Main -> Specify Feature Geometry & Cycle Parameters',
          summary: 'Wybór otworów (lub grupy FBM z Nawigatora cech CAM), optymalizacja sekwencji przejazdów oraz głębokość lub średnica nawiercenia.',
          groups: [
            {
              titlePl: 'Geometria cech i Sekwencja przejazdów',
              titleEn: 'Specify Feature Geometry & Sequence Optimization',
              params: [
                {
                  pl: 'Określ geometrię cech + Sekwencja (Najkrótsza ścieżka / Zig / Zygzak)',
                  en: 'Feature Geometry List + Reorder (Shortest Path / Primary Direction)',
                  values: 'Grupa cech FBM (np. FG_STEP1HOLE) lub ręczne wskazanie otworów | Najkrótsza ścieżka / Zygzak',
                  desc: 'Ustaw otwór najbliższy MCS na górze listy („Przesuń na górę”), wybierz metodę optymalizacji i kliknij przycisk „Zmiana kolejności na liście”.',
                  rec: 'Siatka regularna otworów: Kierunek główny + Zygzak | Rozrzucone otwory: Najkrótsza ścieżka'
                },
                {
                  pl: 'Typ cyklu i Limit głębokości (Głębokość / Średnica)',
                  en: 'Cycle = Drill / Dwell (CYCLE81 / CYCLE82) & Depth / Diameter',
                  values: 'Głębokość modelu / Użytkownika (np. 2–3 mm) lub Średnica stożka (Diameter = D_otworu + 2·faza)',
                  desc: 'Zadanie przez „Średnicę” (np. 11.0 mm dla otworu Ø10 z nawiertakiem 90°) automatycznie wylicza głębokość Z tak, aby po przewierceniu na wylot została idealna fazka 0.5×45°!',
                  rec: 'Dla nawiertaka 90° pod HSS: Średnica = D_wiertła + 0.6..1.0 mm + Postój DTB = 0.2 s (CYCLE82)'
                }
              ]
            }
          ]
        },
        SHARED_NODES.toolAxis3x,
        SHARED_NODES.nonCuttingMill,
        SHARED_NODES.feedsMill,
        SHARED_NODES.toleranceSafety,
        SHARED_NODES.collisionCheck,
        SHARED_NODES.machineControl,
        SHARED_NODES.optionsCustomize
      ]
    },

    {
      id: 'op-drilling-deep',
      category: 'hole_making',
      categoryLabelPl: 'Wykonywanie otworów (hole_making)',
      namePl: 'Wiercenie i Wiercenie głębokie (Peck / Chip Break)',
      nameEn: 'Drilling / Deep Hole Drilling',
      subtypeCode: 'DRILLING / DEEP_HOLE_DRILLING',
      icon: '🔩',
      bestFor: 'Wiercenie otworów nieprzelotowych i przelotowych na pełną głębokość w jednym ciągu (VHM z chłodzeniem wewnętrznym do 5×D) lub z łamaniem wióra / pełnym wycofaniem odwiórowującym (CYCLE83 dla głębokich otworów!).',
      whatItDoes: 'Rozpoznaje z modelu 3D średnicę i rzeczywistą głębokość walcową otworu, automatycznie uwzględnia wysokość stożka wiertła (Tip Angle, np. 118° lub 140°) przy otworach przelotowych, sprawdza stan 3D IPW (np. gdy wiercisz z dna wcześniej wyfrezowanej kieszeni!) i wyprowadza w postprocesorze Sinumerika wywołania modalne MCALL CYCLE81 / CYCLE82 / CYCLE83.',
      tools: 'Wiertła kręte VHM (z chłodzeniem przez wrzeciono IKZ M7 lub zewnętrznym M8), wiertła HSS-Co, wiertła składane na płytki (U-Drill 2×D–4×D).',
      tipsAndTraps: [
        'PUŁAPKA Z ZAJĘĆ 06 (Wiercenie w punkcie niezamodelowanym): Jeśli wskazujesz „Punkt na ściance” tam, gdzie w bryle CAD nie ma wyciętego otworu, NX słusznie zgłosi ostrzeżenie o naruszeniu modelu części (Gouge)! W tym jednym przypadku jest to zachowanie celowe.',
        'Przy otworach przelotowych ustaw „Limit głębokości = Przelotowe” + odległość przejścia na wylot (Breakthrough Distance = 1.0–2.0 mm poniżej stożka wiertła), uważając na stół maszynowy lub podkładki pod detalem!'
      ],
      explorerNodes: [
        {
          id: 'main',
          pl: 'Bazowy (Cykl, Głębokość do wierzchołka vs walca)',
          en: 'Main (Cycle Type: Standard / Peck / Chip Break, Depth Limit)',
          classicEn: 'Main -> Cycle & Feature Geometry',
          summary: 'Wybór cyklu maszynowego (CYCLE81 / CYCLE83 z łamaniem lub wycofaniem), kontrola głębokości stożka (Tip vs Shoulder) oraz 3D IPW.',
          groups: [
            {
              titlePl: 'Cykl wiercenia i Głębokość',
              titleEn: 'Cycle Parameters & Depth Reference',
              params: [
                {
                  pl: 'Cykl (Wiercenie standardowe / Głębokie Peck / Łamanie wióra)',
                  en: 'Cycle -> Drill | Drill, Deep (CYCLE83 VARI=1) | Drill, Break Chip (CYCLE83 VARI=0)',
                  values: 'Standardowe (CYCLE81) | Głębokie odwiórowanie (CYCLE83 VARI=1) | Łamanie wióra (CYCLE83 VARI=0) + Krok (Stepover/FDEP)',
                  desc: 'Dla wierteł HSS powyżej 2–3×D używaj CYCLE83 z pełnym wycofaniem (VARI=1) i krokiem 1.0–1.5×D. Uwaga: Wierteł VHM z wewnętrznym chłodziwem (IKZ 20–40 bar) NIE wycofuje się co chwilę do góry (ryzyko wpadnięcia wióra pod ostrze!), lecz wierci w jednym ciągu!',
                  rec: 'HSS bez IKZ: Głębokie Peck (krok 1.5×D) | VHM z IKZ do 5–8×D: Standardowe w jednym ciągu!'
                },
                {
                  pl: 'Odniesienie głębokości (Wierzchołek / Część walcowa / Przelotowe)',
                  en: 'Depth Reference -> Tool Tip | Tool Shoulder | Through',
                  values: 'Z modelu cech | Przelotowe (Through + wybieg 1–2 mm)',
                  desc: 'Określa czy zadana głębokość liczy się do samego czubka wiertła, czy do pełnej średnicy części walcowej (NX sam dolicza Δl = D / (2·tan(σ/2)) ≈ 0.3·D dla 118°!).',
                  rec: 'Otwór pod gwint nieprzelotowy: pamiętaj o zapasie na stożek wiertła i nakrój gwintownika!'
                }
              ]
            }
          ]
        },
        SHARED_NODES.toolAxis3x,
        SHARED_NODES.nonCuttingMill,
        SHARED_NODES.feedsMill,
        SHARED_NODES.toleranceSafety,
        SHARED_NODES.collisionCheck,
        SHARED_NODES.machineControl,
        SHARED_NODES.optionsCustomize
      ]
    },

    {
      id: 'op-tapping-thread-milling',
      category: 'hole_making',
      categoryLabelPl: 'Wykonywanie otworów (hole_making)',
      namePl: 'Gwintowanie (Sztywne CYCLE84) i Frezowanie gwintu',
      nameEn: 'Tapping / Thread Milling',
      subtypeCode: 'TAPPING / THREAD_MILLING',
      icon: '🌀',
      bestFor: 'Wykonywanie gwintów wewnętrznych gwintownikiem maszynowym/wygniatakiem (Tapping -> CYCLE84) oraz bezpieczne frezowanie gwintów po helisie (Thread Milling — zerowe ryzyko złamania gwintownika w drogiej formie!).',
      whatItDoes: 'Tapping synchronizuje obroty wrzeciona z posuwem osi Z dokładnie wg skoku gwintu (Vf = n · P, w Sinumeriku cykl sztywnego gwintowania CYCLE84). Thread Milling prowadzi frez gwintowy jednorzędowy lub grzebieniowy po interpolacji śrubowej G2/G3 od dołu otworu ku górze (współbieżnie dla gwintu prawego!) z możliwością korekcji średnicy podziałowej w G41/G42!',
      tools: 'Gwintowniki maszynowe skrętne (do nieprzelotowych!) / ze skośną powierzchnią natarcia / z prostymi rowkami (przelotowe), wygniataki, frezy do gwintów VHM.',
      tipsAndTraps: [
        'ŚREDNICA WIERTŁA POD GWINT: Dla gwintu nacinanego d_w ≈ D - P (np. M10×1.5 -> Ø8.5 mm; M8×1.25 -> Ø6.8 mm). Dla gwintu WYGNIATANEGO otwór musi być większy: d_w ≈ D - 0.45·P (np. M10×1.5 -> Ø9.3 mm)!',
        'Dlaczego frezujemy gwinty od dołu do góry (Bottom-Up)? Dla gwintu prawego wejście na środek otworu do dna i rozkręcenie helisy G3 w górę z obrotami M3 daje FREZOWANIE WSPÓŁBIEŻNE i wypycha wióry nad narzędziem, nie zakleszczając ich na dnie otworu ślepego!'
      ],
      explorerNodes: [
        {
          id: 'main',
          pl: 'Bazowy (Skok P, Synchronizacja i Kierunek helisy)',
          en: 'Main (Pitch, Rigid Tapping / Helical Thread Mill)',
          classicEn: 'Main -> Cycle / Pitch / Radial Passes',
          summary: 'Skok gwintu z tabeli lub modelu, prędkość wycofania wrzeciona (w CYCLE84 np. 1.5–2× szybciej przy wyjeździe!) lub podział przejść promieniowych przy frezowaniu gwintu.',
          groups: [
            {
              titlePl: 'Parametry gwintowania / frezowania gwintu',
              titleEn: 'Thread Pitch, Depth & Passes',
              params: [
                {
                  pl: 'Skok gwintu (Pitch) i Głębokość gwintu',
                  en: 'Pitch [mm] & Thread Depth',
                  values: 'Z cechy gwintu CAD lub ręcznie (np. P = 1.5 mm dla M10, głębokość min. 2–3 mm płycej niż otwór!)',
                  desc: 'W Tapping posuw musi ściśle wynikać ze skoku P. W Thread Milling można podzielić nacinanie zarysu na 2–3 przejścia promieniowe (np. 65% + 35% głębokości ząbka) i włączyć korekcję CutCom G41!',
                  rec: 'Otwór ślepy pod gwintownik: zostaw min. 2.5–3×P wolnego miejsca do dna walcowego otworu!'
                }
              ]
            }
          ]
        },
        SHARED_NODES.toolAxis3x,
        SHARED_NODES.nonCuttingMill,
        SHARED_NODES.feedsMill,
        SHARED_NODES.toleranceSafety,
        SHARED_NODES.collisionCheck,
        SHARED_NODES.machineControl,
        SHARED_NODES.optionsCustomize
      ]
    },

    {
      id: 'op-boring-reaming',
      category: 'hole_making',
      categoryLabelPl: 'Wykonywanie otworów (hole_making)',
      namePl: 'Rozwiercanie, Wytaczanie dokładne i Frezowanie otworów',
      nameEn: 'Reaming / Boring / Hole Milling',
      subtypeCode: 'REAMING / BORING / HOLE_MILLING',
      icon: '⭕',
      bestFor: ' Wykonywanie otworów pasowanych w klasie dokładności IT6–IT7 (np. Ø20H7 pod kołki ustalające i łożyska) za pomocą rozwiertaka (CYCLE85), głowicy wytaczarskiej (CYCLE86 z orientowanym odjazdem wrzeciona!) lub interpolacji helikalnej frezem.',
      whatItDoes: 'Reaming wyprowadza cykl rozwiercania z kontrolowanym posuwem roboczym zarówno przy wjeździe, jak i przy wyjeździe (CYCLE85), aby nie porysować gładkiej ścianki. Boring (CYCLE86) po dojściu wytaczadła do dna zatrzymuje wrzeciono w zadanej pozycji kątowej SPOS, odsuwa ostrze od ścianki o 0.2 mm i wyjeżdża bez zostawiania pionowej rysy powrotnej!',
      tools: 'Rozwiertaki maszynowe HSS-E/VHM (naddatek na średnicy tylko 0.15–0.3 mm!), głowice wytaczarskie mikrometryczne (D\'Andrea / Kaiser), frezy VHM.',
      tipsAndTraps: [
        'Naddatek pod rozwiertak NIE może być ani za duży (zatrze łysinki rozwiertaka), ani za mały (rozwiertak będzie wygniatał zamiast skrawać): dla Ø8–Ø20 zostaw po wiertle/frezowaniu dokładnie 0.2–0.3 mm na średnicy i zmniejsz Vc o połowę względem wiercenia, a posuw fn zwiększ (0.15–0.30 mm/obr)!'
      ],
      explorerNodes: [
        {
          id: 'main',
          pl: 'Bazowy (Cykl CYCLE85 / CYCLE86 / Helisa)',
          en: 'Main (Cycle: Bore / Bore Nodrag / Ream / Helical)',
          classicEn: 'Main',
          summary: 'Dobór cyklu wycofania roboczego (Ream CYCLE85) lub zorientowanego odsunięcia wytaczaka od ścianki (Bore Nodrag CYCLE86).',
          groups: [
            {
              titlePl: 'Zachowanie narzędzia przy wyjeździe z dokładnego otworu',
              titleEn: 'Retract Behavior',
              params: [
                {
                  pl: 'Wycofanie z posuwem roboczym vs Zorientowane odsunięcie (No-Drag)',
                  en: 'Feed Out (CYCLE85) vs Orient Spindle & Shift (CYCLE86)',
                  values: 'Rozwiertak: Posuw roboczy w górę (np. 100–200% F) | Wytaczak jednoostrzowy: Stop SPOS + odskok 0.2 mm + G0',
                  desc: 'Zapobiega spiralnej lub pionowej rysie wyjściowej na lustrze otworu H7.',
                  rec: 'Dla gniazd łożyskowych na frezarce bez wytaczadła: Hole Milling po helisie + korekcja G41!'
                }
              ]
            }
          ]
        },
        SHARED_NODES.toolAxis3x,
        SHARED_NODES.nonCuttingMill,
        SHARED_NODES.feedsMill,
        SHARED_NODES.toleranceSafety,
        SHARED_NODES.collisionCheck,
        SHARED_NODES.machineControl,
        SHARED_NODES.optionsCustomize
      ]
    },

    // ==================== 5. TURNING (TOCZENIE CNC W NX CAM) ====================
    {
      id: 'op-turn-face-rough',
      category: 'turning',
      categoryLabelPl: 'Toczenie CNC (turning)',
      namePl: 'Planowanie czoła i Toczenie zgrubne zewnętrzne / wewnętrzne',
      nameEn: 'Face Turning / Rough Turn OD / Rough Bore ID',
      subtypeCode: 'FACE_TURNING / ROUGH_TURN_OD / ROUGH_BORE_ID',
      icon: '🔄',
      bestFor: 'Planowanie czoła wałka (z wyjściem za oś X = -1.6·r_ε, by nie został dzyndzel w środku!) oraz zgrubne wzdłużne/poprzeczne toczenie stopni wałka i wytaczanie otworów na bazie automatycznego konturu przekroju 2D (TURNING_WORKPIECE).',
      whatItDoes: 'W środowisku tokarskim NX CAM generuje przekrój osiosymetryczny bryły 3D (Spindle / Turning Workpiece -> Cross Section) i na bieżąco śledzi 2D/3D Turning IPW! Automatycznie ogranicza wejście noża w podcięcia zgodnie z kątem przystawienia κr i kątem wierzchołkowym płytki (zapobiegając podcięciu konturu tyłem płytki CNMG 80°!).',
      tools: 'Noże zgrubne zewnętrzne (np. PCLNR / DCLNR z płytką CNMG 120408 κr=95°, WNMG 080408), wytaczaki wewnętrzne (S20S-SCLCR / S25T-MWLNR).',
      tipsAndTraps: [
        'STAŁA PRĘDKOŚĆ SKRAWANIA (CSS / G96): W Posuwy i obroty zawsze ustawiaj G96 (m/min) ORAZ maksymalny limit obrotów wrzeciona (Max RPM -> LIMS=3000 / G26 S3000 w Sinumeriku), bo przy planowaniu czoła do X=0 obroty rozkręcą uchwyt do niebezpiecznego maksimum!',
        'Przy wytaczaniu wewnętrznym (Rough Bore ID) ustaw kierunek odskoku (Retract) DO OSI otworu (-X), a nie w górę (+X), bo rozbijesz wytaczak o górną ściankę otworu!'
      ],
      explorerNodes: [
        {
          id: 'main',
          pl: 'Bazowy (Strategia wzdłużna/poprzeczna, Głębokość ap, Płaszczyzny ograniczeń)',
          en: 'Main (Cut Strategy: Linear Zig / Contour, Depth of Cut, Trim Planes)',
          classicEn: 'Main (Cut Regions, Strategy, Depth, Stock)',
          summary: 'Wybór kierunku cięć (wzdłużnie do osi Z lub poprzecznie w X), głębokości warstwy ap na stronę, ograniczeń osiowych/promieniowych oraz ochrony przed wcinaniem w podcięcia.',
          groups: [
            {
              titlePl: 'Region skrawania i Podcięcia (Reversal)',
              titleEn: 'Cut Region, Axial/Radial Trim Planes & Undercuts',
              params: [
                {
                  pl: 'Płaszczyzna przycięcia osiowego 1 i 2 (Axial Trim Plane)',
                  en: 'Axial Trim Plane 1 / 2 & Radial Trim Plane',
                  values: 'Punkt na modelu (np. 3–5 mm przed szczękami uchwytu tokarskiego!)',
                  desc: 'Ogranicza strefę zgrubnego toczenia w osi Z tak, aby nóż nie wjechał w szczęki uchwytu (lub zatrzymuje toczenie przed rowkiem odcinającym).',
                  rec: 'Zawsze ustaw Axial Trim Plane z bezpiecznym zapasem min. 3–5 mm od czoła szczęk!'
                },
                {
                  pl: 'Pomijaj podcięcia (Omit Reversals) i Głębokość ap',
                  en: 'Reversal Mode (Omit / Cut) & Level Depth (ap)',
                  values: 'Pomiń podcięcia (Omit — zostaw dla noża 35°!) | ap = 1.5–4.0 mm na stronę',
                  desc: 'Nóż zgrubny CNMG 80° (κr=95°) nie może wchodzić za strome kołnierze — „Omit” bezpiecznie przejeżdża prosto nad podcięciem, które wybierzesz w następnej operacji nożem VNMG 35°!',
                  rec: 'Zdzierak 80°: Omit Reversals, UX (średnicowo/promieniowo wg ustawienia) = 0.3–0.5 mm, UZ = 0.1–0.2 mm'
                }
              ]
            }
          ]
        },
        {
          id: 'feeds_turn',
          pl: 'Posuwy i obroty (G96 CSS + Limit RPM!)',
          en: 'Feeds and Speeds (Constant Surface Speed & Max Spindle Speed)',
          classicEn: 'Feeds and Speeds',
          summary: 'Stała prędkość skrawania Vc [m/min], posuw na obrót fn [mm/obr] oraz obowiązkowe ograniczenie maksymalnych obrotów wrzeciona.',
          groups: [
            {
              titlePl: 'Parametry toczenia (G96 / G95 / LIMS)',
              titleEn: 'Surface Speed, Feed per Rev & Max RPM',
              params: [
                {
                  pl: 'Prędkość skrawania (m/min), Max RPM i Posuw (mm/obr)',
                  en: 'Surface Speed (G96), Max Spindle Speed (LIMS/G26) & Cut Feed (mmpr G95)',
                  values: 'np. Stal C45: Vc = 200–260 m/min, Max RPM = 2500–3500, fn = 0.20–0.35 mm/obr',
                  desc: 'Generuje w kodzie Sinumerika G96 S220 LIMS=3000 i G95 F0.25.',
                  rec: 'Zgrubnie: fn ≈ 0.25–0.40 mm/obr (nie przekraczaj 50% promienia naroża r_ε płytki!)'
                }
              ]
            }
          ]
        },
        SHARED_NODES.nonCuttingMill,
        SHARED_NODES.toleranceSafety,
        SHARED_NODES.collisionCheck,
        SHARED_NODES.machineControl,
        SHARED_NODES.optionsCustomize
      ]
    },

    {
      id: 'op-turn-finish',
      category: 'turning',
      categoryLabelPl: 'Toczenie CNC (turning)',
      namePl: 'Toczenie wykańczające zewnętrzne i wewnętrzne (Finish Turn OD/ID)',
      nameEn: 'Finish Turn OD / Finish Bore ID',
      subtypeCode: 'FINISH_TURN_OD / FINISH_BORE_ID',
      icon: '✨',
      bestFor: 'Wykańczanie konturu wałka i otworu na gotowo pod tolerancje pasowań (np. h6, k6, H7) i niską chropowatość Ra z pełną kontrolą kierunku skrawania na stromych kołnierzach i podcięciach.',
      whatItDoes: 'Prowadzi smukły nóż wykańczający (np. DNMG 55° lub VNMG 35°) po docelowym profilu 2D przekroju z uwzględnieniem promienia naroża płytki r_ε, pozwalając automatycznie dzielić kontur tak, aby wysokie ścianki czołowe były toczone zawsze z góry w dół (Down-only) zamiast ciągnięcia płytki „pod górę”.',
      tools: 'Noże wykańczające zewnętrzne (SDJCR/L 55°, SVJBR/L 35° z r_ε = 0.2–0.4 mm lub płytki Wiper) oraz wytaczaki wykańczające.',
      tipsAndTraps: [
        'KOMPENSACJA PROMIENIA NAROŻA (SL 1..9): Wyobraź sobie kwadracik opisany na okrągłym narożu płytki — przecięcie stycznych (punkt P z pomiaru na sondzie) nie dotyka stożków ani łuków! Zawsze włączaj CutCom (G41/G42) lub generuj ścieżkę na środek naroża z korekcją w CAM!',
        'Płytki typu Wiper (wielopromieniowe naroże dogładzające) pozwalają podwoić posuw wykańczający fn (np. 0.25 zamiast 0.12 mm/obr) przy zachowaniu lustrzanego Ra < 0.8 µm na walcu i czole!'
      ],
      explorerNodes: [
        {
          id: 'main',
          pl: 'Bazowy (Kierunek obróbki na ściankach, Podcięcia i CutCom)',
          en: 'Main (Strategy: Steep/Face Direction, Undercuts & Spring Passes)',
          classicEn: 'Main (Finish Strategy & Multi-Ramp)',
          summary: 'Sterowanie odwracaniem kierunku toczenia na wysokich kołnierzach, przejściem zerowym (Spring Pass) oraz korekcją promienia płytki.',
          groups: [
            {
              titlePl: 'Strategia wykańczania profilu tokarskiego',
              titleEn: 'Direction Control & Cutter Compensation',
              params: [
                {
                  pl: 'Odwracanie kierunku na ściankach czołowych (Down-only) i Zakładka',
                  en: 'Alternate Direction on Steep Walls & Overlap',
                  values: 'Skrawanie tylko w dół po kołnierzach + Zakładka (Overlap) = 1.0–2.0 mm na walcu + G42/G41',
                  desc: 'Eliminuje wyrywanie materiału i zmianę kąta podparcia płytki podczas wychodzenia po wysokim kołnierzu.',
                  rec: 'fn wykańczające = 0.08–0.15 mm/obr (Ra ≈ f² / (32·r_ε) · 1000 [µm]!)'
                }
              ]
            }
          ]
        },
        SHARED_NODES.nonCuttingMill,
        SHARED_NODES.toleranceSafety,
        SHARED_NODES.collisionCheck,
        SHARED_NODES.machineControl,
        SHARED_NODES.optionsCustomize
      ]
    },

    {
      id: 'op-turn-groove-partoff',
      category: 'turning',
      categoryLabelPl: 'Toczenie CNC (turning)',
      namePl: 'Toczenie rowków i Odcinanie detalu z przechwytem (Groove / Part Off)',
      nameEn: 'Groove OD / ID / Face & Part Off',
      subtypeCode: 'GROOVE_OD / GROOVE_FACE / PART_OFF',
      icon: '🔪',
      bestFor: 'Wykonywanie rowków zewnętrznych, wewnętrznych i czołowych (szerokich i wąskich) oraz odcinanie gotowego detalu od pręta (wraz z fazowaniem tylnej krawędzi przed samym odcięciem i obsługą łapacza części / przeciwwrzeciona!).',
      whatItDoes: 'Groove OD dla szerokich wybranych kieszeni stosuje strategię naprzemiennego wcinania pionowego (Plunge Zig-Zag — siły tylko wzdłuż listwy!) z pozostawieniem cienkiego schodkowego naddatku, który zbiera przejściem profilującym z obu boków ku środkowi rowka! Part Off wcina przecinak do średnicy pośredniej, cofa się by sfazować krawędź odcinaną (brak ostrego gratu po ucięciu!) i docina do X = -1.0 mm ze zredukowanym posuwem i stałymi obrotami.',
      tools: 'Listwy i noże rowkujące / przecinające (szerokość 1.5–6.0 mm; płytki neutralne N lub skośne R/L minimalizujące „dzyndzel” na odciętym czole!).',
      tipsAndTraps: [
        'PUŁAPKA RUCHU G0 W ROWKU: Punkt śledzenia przecinaka to zazwyczaj lewe lub prawe naroże płytki! Zawsze wyjeżdżaj z rowka CZYSTO PROMIENIOWO w osi +X powyżej średnicy zewnętrznej, zanim wykonasz jakikolwiek ruch w osi Z!',
        'Podczas odcinania (Part Off), około 4–5 mm przed osią obrotu przełącz wrzeciono na stałe obroty G97 (lub niski limit LIMS=800) i zmniejsz posuw o 50% (np. fn = 0.04 mm/obr), aby odlatujący detal nie wyrwał płytki!'
      ],
      explorerNodes: [
        {
          id: 'main',
          pl: 'Bazowy (Sekwencja wcięć Plunge, Łamanie wióra i Faza przy odcięciu)',
          en: 'Main (Groove Stepover, Pecking & Part-Off Corner Chamfer)',
          classicEn: 'Main (Groove / Part-Off Parameters)',
          summary: 'Szerokość przeskoku bocznego między wcięciami (% szerokości płytki), głębokość łamania wióra (Peck) oraz automatyczne sfazowanie krawędzi przed odcięciem.',
          groups: [
            {
              titlePl: 'Parametry wcinania rowkowego i odcinania',
              titleEn: 'Plunge Stepover & Parting Sequence',
              params: [
                {
                  pl: 'Krok boczny wcinania (% szerokości ostrza) i Łamanie wióra',
                  en: 'Stepover (% Insert Width) & Peck Depth',
                  values: 'Stepover = 65%–80% szerokości płytki | Peck = 2–4 mm z cofnięciem 0.2 mm',
                  desc: 'Zapobiega powstawaniu cienkich blaszek materiału między wcięciami oraz zwija wstęgę wióra tak, by zmieściła się w wąskim rowku.',
                  rec: 'Przy wykańczaniu ścianek szerokiego rowka zawsze jedź Z GÓRY DO DNA z lewej i z prawej strony ku środkowi!'
                }
              ]
            }
          ]
        },
        SHARED_NODES.nonCuttingMill,
        SHARED_NODES.toleranceSafety,
        SHARED_NODES.collisionCheck,
        SHARED_NODES.machineControl,
        SHARED_NODES.optionsCustomize
      ]
    },

    {
      id: 'op-turn-thread-teach',
      category: 'turning',
      categoryLabelPl: 'Toczenie CNC (turning)',
      namePl: 'Toczenie gwintów (Thread Turn) i Tryb uczenia (Teach Mode)',
      nameEn: 'Thread Turn OD/ID & Turn Teach Mode',
      subtypeCode: 'THREAD_OD / THREAD_ID / TEACH_MODE',
      icon: '🔩',
      bestFor: 'Wieloprzejściowe nacinanie gwintów metrycznych, calowych, rurowych, trapezowych i wielozwojnych (CYCLE97 / CYCLE99) oraz ręczne budowanie sekwencji pomocniczych (przechwyt przeciwwrzecionem, podjazd konika, wyciąganie pręta chwytakiem w Teach Mode).',
      whatItDoes: 'Thread Turn automatycznie wylicza głębokość zarysu gwintu (Crest-to-Root), dobiera malejące zagłębienia o stałym przekroju wióra pod kątem wcinania skośnego (np. 29° lub naprzemiennie Flank Infeed dla dużych gwintów trapezowych Tr!) i wyprowadza cykl maszynowy. Teach Mode pozwala klikać kolejne pojedyncze ruchy noża z natychmiastowym podglądem 2D Turning IPW.',
      tools: 'Noże gwintarskie pełnoprofilowe (60° ISO, 55° Whitworth/BSP, 30° Tr) oraz szczęki/chwytaki bar-puller w Teach Mode.',
      tipsAndTraps: [
        'OBOWIĄZKOWO G97: Podczas całego gwintowania tokarskiego obroty wrzeciona MUSZĄ być stałe (G97 [obr/min])! Zostaw zawsze dobieg przed gwintem (Engage/Accelerate) równy min. 2.5–4×P, aby serwonapęd osi Z zdążył zsynchronizować prędkość z wrzecionem zanim ostrze dotknie materiału!'
      ],
      explorerNodes: [
        {
          id: 'main',
          pl: 'Bazowy (Skok, Głębokość, Kąt dosyłu 29° i Stały przekrój)',
          en: 'Main (Crest/Root Line, Pitch, Infeed Angle & Constant Area)',
          classicEn: 'Main (Thread Parameters)',
          summary: 'Wskazanie linii wierzchołków gwintu, skoku P, kąta wcinania (29° / naprzemiennego), liczby przejść lub stałego przekroju wióra oraz przejść wygładzających (Spring Passes).',
          groups: [
            {
              titlePl: 'Konfiguracja zarysu i dosyłu gwintu',
              titleEn: 'Thread Geometry & Infeed',
              params: [
                {
                  pl: 'Metoda zagłębiania i Kąt wcinania skośnego',
                  en: 'Infeed Type (Constant Area / Degressive) & Angle (29° / Alternating)',
                  values: 'Stały przekrój wióra + Kąt 29° (gwinty 60°) lub Naprzemiennie z obu boków (gwinty Tr > P=3 mm)',
                  desc: 'Odciąża prawą krawędź płytki i zapewnia prawidłowe zwijanie wióra bez wyrywania boków gwintu.',
                  rec: 'Dodaj 1–2 przejścia zerowe wygładzające (Spring Passes) na pełnej głębokości!'
                }
              ]
            }
          ]
        },
        SHARED_NODES.nonCuttingMill,
        SHARED_NODES.toleranceSafety,
        SHARED_NODES.collisionCheck,
        SHARED_NODES.machineControl,
        SHARED_NODES.optionsCustomize
      ]
    },

    // ==================== 6. MILL_MULTI-AXIS (4/5 OSI) ====================
    {
      id: 'op-variable-contour-5x',
      category: 'mill_multi-axis',
      categoryLabelPl: 'Frezowanie wieloosiowe 4/5-osiowe (mill_multi-axis)',
      namePl: 'Zmienne krzywe prowadzące / Zmienne konturowanie / Swarf 5-osiowy',
      nameEn: 'Variable Axis Guiding Curves / Variable Contour / Swarf Drive',
      subtypeCode: 'VARIABLE_GUIDING_CURVES / VARIABLE_CONTOUR / SWARF_DRIVE',
      icon: '🛸',
      bestFor: 'Jednoczesna (symultaniczna) obróbka 5-osiowa wirników, podcięć form, głębokich kieszeni krótkim pochylonym frezem (Lead/Tilt) oraz obróbka skośnych ścian prostokreślnych całą boczną krawędzią frezu (Swarf)!',
      whatItDoes: 'Oprócz prowadzenia punktu styku narzędzia po powierzchni 3D, dynamicznie steruje wektorem osi narzędzia (4 i 5 oś obrotowa A/B/C; w Sinumeriku aktywacja TRAORI!), pozwalając utrzymać idealny kąt wyprzedzenia i pochylenia bocznego (np. Lead = 10°–15°, by nigdy nie skrawać zerowym punktem czubka kuli!) oraz automatycznie odchylać oś narzędzia przy wykryciu zbliżenia oprawki do ścianki (Tilt to Avoid Collision)!',
      tools: 'Frezy kuliste, lizakowe (Lollipop do podcięć), stożkowo-kuliste (Tapered Ball) oraz baryłkowe (Tangent/Circle Segment Barrel).',
      tipsAndTraps: [
        'DLACZEGO POCHYLAMY FREZ KULISTY O 10°–15°? W osi obrotu frezu kulistego prędkość skrawania wynosi dokładnie 0 m/min (materiał jest miażdżony zamiast skrawany). Nadanie kąta wyprzedzenia (Lead Angle = 12°) na maszynie 5-osiowej radykalnie poprawia jakość lustra powierzchni i trwałość narzędzia!',
        'Funkcja „Pochyl oś narzędzia przy kolizji” (Collision Avoidance -> Tilt Tool Axis) pozwala obrobić głębokie gniazdo krótkim sztywnym frezem 3-osiowo, a pochyla stół 5-osiowy TYLKO tam, gdzie oprawka zbliża się do pionowej ściany!'
      ],
      explorerNodes: [
        {
          id: 'main',
          pl: 'Bazowy i Oś narzędzia 5X',
          en: 'Main & Multi-Axis Tool Axis (Lead / Tilt / Swarf / Away from Point)',
          classicEn: 'Drive Method + Tool Axis (Relative to Drive / Swarf / Interpolate Vector)',
          summary: 'Wybór geometrii prowadzącej (Krzywe prowadzące / Ścianka boczna Swarf) oraz prawa sterowania wektorem osi narzędzia 5X.',
          groups: [
            {
              titlePl: 'Sterowanie osią narzędzia 5X i Unikanie kolizji',
              titleEn: '5-Axis Tool Axis Control & Smooth Tilt',
              params: [
                {
                  pl: 'Oś narzędzia: Względem napędu (Lead / Tilt) | Od punktu / linii | Swarf',
                  en: 'Tool Axis -> Relative to Drive (Lead/Tilt) | Away from Point/Line | Swarf',
                  values: 'Kąt wyprzedzenia (Lead) = 10°–15°, Pochylenie boczne (Tilt) = 0° | Swarf = równolegle do ścianki prostokreślnej',
                  desc: 'W trybie „Od punktu” (Away from Point umieszczonego nad gniazdem) frez naturalnie odchyla oprawkę od wszystkich otaczających ścian głębokiej kieszeni.',
                  rec: 'W kodzie Sinumerika wymaga transformacji 5-osiowej TRAORI + wygładzania CYCLE832!'
                }
              ]
            }
          ]
        },
        SHARED_NODES.nonCuttingMill,
        SHARED_NODES.feedsMill,
        SHARED_NODES.toleranceSafety,
        SHARED_NODES.collisionCheck,
        SHARED_NODES.machineControl,
        SHARED_NODES.optionsCustomize
      ]
    },

    // ==================== ROZSZERZONE OPERACJE Z DOKUMENTACJI SIEMENS NX 2406/2412 ====================
    {
      id: 'op-groove-milling',
      category: 'mill_planar',
      categoryLabelPl: 'Frezowanie planarne 2.5D (mill_planar)',
      namePl: 'Frezowanie rowków obwodowych i teowych (T-Slot / Seger)',
      nameEn: 'Groove Milling / T-Slot Milling',
      subtypeCode: 'GROOVE_MILLING',
      icon: '🗜️',
      bestFor: 'Wykonywanie wewnętrznych i zewnętrznych rowków pod pierścienie osadcze Segera, o-ringi boczne, uszczelnienia oraz rowków teowych (T-slot) w stołach i przyrządach frezami tarczowymi.',
      whatItDoes: 'Bezpiecznie wprowadza frez tarczowo-piłkowy lub frez T-slot poza materiałem na odpowiednią wysokość Z, wcina się promieniowo warstwami do pełnej głębokości podcięcia i wykańcza jednocześnie lub osobno górną, dolną oraz boczną ściankę rowka, wykorzystując podwójne punkty śledzenia ostrza (Tracking Points).',
      tools: 'Frezy tarczowe VHM/HSS lub składane (T-Cutter, Woodruff Keyseat Cutter, frezy piłkowe do rowków Segera).',
      tipsAndTraps: [
        'KRYTYCZNE — PUNKTY ŚLEDZENIA (Tracking Points): Jeśli szerokość rowka w modelu wynosi np. 4.00 mm (H13), a Twoja tarcza ma grubość 3.00 mm, NX automatycznie wykona przejście przy górnej krawędzi rowka (używając górnego punktu śledzenia tarczy) oraz drugie przejście przy dolnej krawędzi rowka (używając dolnego punktu śledzenia)!',
        'Zawsze sprawdź w Ruchach pomocniczych, aby wycofanie (Retract) najpierw wyjechało promieniowo Z PODCIĘCIA poza ściankę otworu/czopa, zanim jakikolwiek ruch podniesie oś Z — inaczej urwiesz tarczę o sufit rowka!'
      ],
      explorerNodes: [
        {
          id: 'main',
          pl: 'Bazowy (Geometria rowka, Punkty śledzenia i Warstwy)',
          en: 'Main (Groove Geometry, Stepover & Ceiling/Floor Stock)',
          classicEn: 'Main (Groove Geometry, Radial Cut Depth, Floor/Ceiling Passes)',
          summary: 'Wskazanie ścianek rowka podciętego, podział głębokości promieniowej na warstwy oraz osobne naddatki dla sufitu, dna i ścianki rowka.',
          groups: [
            {
              titlePl: 'Geometria podcięcia i Podział warstw promieniowych',
              titleEn: 'Groove Walls & Radial Passes',
              params: [
                {
                  pl: 'Geometria rowka + Głębokość promieniowa na przejście',
                  en: 'Specify Groove Geometry & Max Radial Depth of Cut',
                  values: 'Ścianki wewnętrznego/zewnętrznego rowka | Krok promieniowy = 0.5–2.5 mm (lub % średnicy szyjki)',
                  desc: 'Dzieli głębokie podcięcie na bezpieczne obwodowe przejścia spiralne lub koncentryczne tak, by wiór nie zakleszczył się w wąskiej szczelinie.',
                  rec: 'Dla wąskich piłek VHM (< 2 mm): mały krok promieniowy ae = 0.3–0.8 mm i obfite spłukiwanie chłodziwem M8!'
                },
                {
                  pl: 'Kolejność obróbki ścianek (Środek -> Góra -> Dół)',
                  en: 'Cut Sequence (Middle First, then Ceiling & Floor)',
                  values: 'Odciążenie środka rowka -> Wykończenie sufitu i podstawy',
                  desc: 'Pierwsze przejście wycina środek szczeliny z zapasem od góry i dołu, a ostatnie zbiera czysto górną i dolną płaszczyznę rowka bez zacierania obiema stronami tarczy naraz.',
                  rec: 'Zawsze odciążaj środek rowka przed kalibrowaniem szerokości pod pierścień Segera!'
                }
              ]
            }
          ]
        },
        SHARED_NODES.toolAxis3x,
        SHARED_NODES.nonCuttingMill,
        SHARED_NODES.feedsMill,
        SHARED_NODES.toleranceSafety,
        SHARED_NODES.collisionCheck,
        SHARED_NODES.machineControl,
        SHARED_NODES.optionsCustomize
      ]
    },

    {
      id: 'op-cleanup-corners-2d',
      category: 'mill_planar',
      categoryLabelPl: 'Frezowanie planarne 2.5D (mill_planar)',
      namePl: 'Czyszczenie naroży planarnych 2D (Resztki 2.5D)',
      nameEn: 'Cleanup Corners / Planar Rest Milling',
      subtypeCode: 'CLEANUP_CORNERS',
      icon: '📐',
      bestFor: 'Błyskawiczne wybranie pionowych promieni wewnętrznych w kieszeniach pryzmatycznych 2.5D mniejszym frezem (np. Ø6 po Ø16) bez konieczności przeliczania ciężkiego 3D IPW całej bryły.',
      whatItDoes: 'Analizuje wskazane płaskie dno i pionowe ścianki względem średnicy zadanego „Narzędzia odniesienia” (Reference Tool) i generuje wieloprzejściowe wycinanie samych pionowych klinów materiału w narożach kieszeni i wokół wysp.',
      tools: 'Frezy walcowe VHM mniejsze niż promień wewnętrzny naroża kieszeni (np. D4, D6, D8).',
      tipsAndTraps: [
        'Aby nie złamać małego frezu w narożu (gdzie kąt opasania nagle skacze do 180°!), nigdy nie jedź w naroże jednym ruchem profilowym — ustaw kilka przejść promieniowych lub łukowe ruchy trochoidalne/wygładzone!'
      ],
      explorerNodes: [
        {
          id: 'main',
          pl: 'Bazowy (Narzędzie odniesienia i Zakładka)',
          en: 'Main (Reference Tool, Overlap & Stepover)',
          classicEn: 'Main + Cutting Parameters -> Reference Tool',
          summary: 'Wybór poprzedniego większego frezu, odległości zakładki na ściance prostej oraz kroku promieniowego w narożu.',
          groups: [
            {
              titlePl: 'Parametry domiaru naroży 2D',
              titleEn: 'Reference Tool & Overlap',
              params: [
                {
                  pl: 'Narzędzie odniesienia i Odległość zakładki (Overlap)',
                  en: 'Reference Tool & Overlap Distance',
                  values: 'Poprzedni frez (np. D16) | Zakładka = 0.5–1.5 mm, Szerokość ae = 25%–40% D',
                  desc: 'Rozszerza wejście małego frezu nieco wcześniej na już obrobioną ściankę, zapewniając łagodne styczne zebranie klina resztkowego.',
                  rec: 'Overlap = 1.0 mm + wejście po łuku stycznym (Arc)!'
                }
              ]
            }
          ]
        },
        SHARED_NODES.toolAxis3x,
        SHARED_NODES.nonCuttingMill,
        SHARED_NODES.feedsMill,
        SHARED_NODES.toleranceSafety,
        SHARED_NODES.collisionCheck,
        SHARED_NODES.machineControl,
        SHARED_NODES.optionsCustomize
      ]
    },

    {
      id: 'op-contour-text-3d',
      category: 'mill_contour',
      categoryLabelPl: 'Frezowanie objętościowe i 3D (mill_contour)',
      namePl: 'Grawerowanie tekstu na powierzchniach 3D (Contour Text)',
      nameEn: 'Contour Text / 3D Engraving',
      subtypeCode: 'CONTOUR_TEXT',
      icon: '✒️',
      bestFor: 'Grawerowanie oznaczeń części, logo, numerów gniazd formowych i skal na zakrzywionych, walcowych, stożkowych lub swobodnych powierzchniach 3D!',
      whatItDoes: 'Rzutuje tekst adnotacji CAD (Drafting Note / Curve Text) wzdłuż wektora projekcji prosto na zakrzywione ścianki modelu 3D i prowadzi czubek grawerki lub małego frezu kulistego na stałej głębokości względem krzywizny powierzchni (`Depth` liczona od powierzchni 3D!).',
      tools: 'Grawerki stożkowe VHM (30°/60°/90° z promieniem R0.1–R0.2), małe frezy kuliste VHM/PKD (Ø0.5–Ø2.0 mm).',
      tipsAndTraps: [
        'Ustaw ujemny „Naddatek od części” lub parametr „Głębokość graweru” na 0.08–0.25 mm i użyj wysokich obrotów wrzeciona (12 000–24 000 obr/min) przy małym fz = 0.01–0.02 mm/ostrze.',
        'W NX 2412 możesz powiązać tekst z wyrażeniem parametrycznym (Expression), automatyzując numerację kolejnych gniazd formy!'
      ],
      explorerNodes: [
        {
          id: 'main',
          pl: 'Bazowy (Tekst CAD, Powierzchnia 3D i Głębokość)',
          en: 'Main (Specify Text, Cut Area & Engraving Depth)',
          classicEn: 'Main (Text Geometry, Part Surface, Depth)',
          summary: 'Wskazanie napisu PMI/Note, ścianek docelowych bryły 3D oraz głębokości wcięcia liter poniżej powierzchni.',
          groups: [
            {
              titlePl: 'Projekcja napisu na powierzchnię 3D',
              titleEn: 'Text & Depth Settings',
              params: [
                {
                  pl: 'Określ tekst + Głębokość grawerowania',
                  en: 'Specify Text & Depth / Part Stock',
                  values: 'Obiekt tekstu NX | Głębokość = 0.1–0.3 mm (1 lub 2 warstwy Z)',
                  desc: 'Śledzi krzywiznę powierzchni w 3 osiach (lub 5 osiach z osią normalną do ścianki w wariancie wieloosiowym).',
                  rec: 'Tolerancja Intol/Outtol = 0.002–0.005 mm, aby łuki małych liter nie wyszły kanciaste!'
                }
              ]
            }
          ]
        },
        SHARED_NODES.toolAxis3x,
        SHARED_NODES.nonCuttingMill,
        SHARED_NODES.feedsMill,
        SHARED_NODES.toleranceSafety,
        SHARED_NODES.collisionCheck,
        SHARED_NODES.machineControl,
        SHARED_NODES.optionsCustomize
      ]
    },

    {
      id: 'op-zlevel-undercut',
      category: 'mill_contour',
      categoryLabelPl: 'Frezowanie objętościowe i 3D (mill_contour)',
      namePl: 'Obróbka warstwicowa podcięć 3D (Zlevel Undercut)',
      nameEn: 'Zlevel Undercut',
      subtypeCode: 'ZLEVEL_UNDERCUT',
      icon: '🪝',
      bestFor: 'Wykańczanie i półwykańczanie obszarów podciętych (ujemny kąt pochylenia ścianki — niewidocznych z góry z osi +ZM!) na maszynie 3-osiowej bez konieczności posiadania 5 osi!',
      whatItDoes: 'Dedykowana operacja w nowych wydaniach NX CAM (2212–2412): automatycznie rozpoznaje nawisy i podcięcia na wskazanych ściankach i generuje bezpieczne warstwice Z z wykorzystaniem bocznej/górnej kuli frezu lizakowego (Lollipop / Spherical Mill) lub frezu tarczowego T-slot, gwarantując brak zahaczenia szyjki narzędzia o występ nad podcięciem!',
      tools: 'Frezy lizakowe / kuliste pełne z podciętą szyjką (Spherical / Lollipop Mill, np. kula Ø8 na szyjce Ø4) oraz frezy tarczowe z promieniem naroża.',
      tipsAndTraps: [
        'Średnica szyjki (Neck Diameter) i długość podcięcia (Relief Length) narzędzia MUSZĄ być dokładnie wpisane w definicji narzędzia w NX — to na ich podstawie NX liczy, jak głęboko pod nawis może bezpiecznie sięgnąć kula bez otarcia szyjką o krawędź górną!'
      ],
      explorerNodes: [
        {
          id: 'main',
          pl: 'Bazowy (Obszar podcięcia i Krok warstwic Z)',
          en: 'Main (Cut Area, Depth per Cut & Neck Clearance)',
          classicEn: 'Main (Zlevel Undercut)',
          summary: 'Wskazanie podciętych ścianek, gęstości poziomów Z oraz bezpiecznego prześwitu szyjki narzędzia od krawędzi nawisu.',
          groups: [
            {
              titlePl: 'Kontrola podcięcia i Szyjki frezu',
              titleEn: 'Undercut Levels & Shank/Neck Clearance',
              params: [
                {
                  pl: 'Poziomy obróbki podcięcia i Bezpieczny prześwit szyjki',
                  en: 'Depth per Cut (Constant / Optimized) & Neck Clearance',
                  values: 'Krok Z = 0.15–0.4 mm | Prześwit szyjki (Shank/Neck Clearance) = 0.2–0.5 mm',
                  desc: 'Automatycznie przycina zasięg ścieżki dokładnie w miejscu, gdzie szyjka frezu zbliżyłaby się na mniej niż zadany dystans do krawędzi nawisu.',
                  rec: 'Ruchy wejścia i wyjścia (Engage/Retract): Poziomy łuk styczny od strony otwartej przestrzeni!'
                }
              ]
            }
          ]
        },
        SHARED_NODES.toolAxis3x,
        SHARED_NODES.nonCuttingMill,
        SHARED_NODES.feedsMill,
        SHARED_NODES.toleranceSafety,
        SHARED_NODES.collisionCheck,
        SHARED_NODES.machineControl,
        SHARED_NODES.optionsCustomize
      ]
    },

    {
      id: 'op-fixed-contour-drives',
      category: 'mill_contour',
      categoryLabelPl: 'Frezowanie objętościowe i 3D (mill_contour)',
      namePl: 'Stałe konturowanie — Wszystkie metody napędowe (Fixed Contour)',
      nameEn: 'Fixed Contour (Surface Area, Radial, Spiral, Boundary, Curve/Point)',
      subtypeCode: 'FIXED_CONTOUR',
      icon: '🧭',
      bestFor: 'Uniwersalna, konfigurowalna operacja wykańczająca 3D, gdy potrzebujesz specyficznego rzutu ścieżki: promieniowego jak szprychy koła (Radial), spiralnego od środka (Spiral), dokładnego prowadzenia po parametrycznych izoliniach UV powierzchni (Surface Area) lub fazowania/grawerowania wzdłuż krzywej 3D.',
      whatItDoes: 'Działa w oparciu o dwustopniową logikę NX: najpierw generuje punkty napędowe na wybranej „Metodzie napędu” (Drive Method: *Krzywe prowadzące, Obszar powierzchni UV, Linia przepływu Streamline, Granica Boundary, Spiralna, Promieniowa, Krzywa/Punkt, Ścieżka narzędzia*), a następnie rzutuje je wzdłuż zadanego „Wektora rzutowania” (Projection Vector) na „Geometrię części” (Part) z pełną ochroną przed podcięciem!',
      tools: 'Frezy kuliste, torusowe oraz baryłkowe.',
      tipsAndTraps: [
        'Metoda „Obszar powierzchni” (Surface Area) wymaga spójnego układu parametrów UV wskazanych ścianek — jeśli ścianki pochodzą z zaimportowanego pliku STEP i mają porozrzucane kierunki UV, zamiast Surface Area wybierz zawsze „Krzywe prowadzące” (Guiding Curves) lub „Konturowanie obszaru” (Area Mill)!'
      ],
      explorerNodes: [
        {
          id: 'main',
          pl: 'Bazowy (Wybór Metody Napędu i Wektora Rzutowania)',
          en: 'Main (Drive Method & Projection Vector)',
          classicEn: 'Main -> Drive Method + Projection Vector',
          summary: 'Wybór jednej z 8 metod generowania geometrii napędowej oraz kierunku rzutowania punktów na bryłę części.',
          groups: [
            {
              titlePl: 'Metody napędu (Drive Methods) w Fixed Contour',
              titleEn: 'Drive Methods Overview',
              params: [
                {
                  pl: 'Metoda napędu (Drive Method)',
                  en: 'Curve/Point | Spiral | Radial | Boundary | Surface Area | Streamline | Guiding Curves',
                  values: 'Spiralna (okrągłe talerze/soczewki) | Promieniowa (kołnierze/gniazda zaworowe) | Krzywa/Punkt (rowki smarowe 3D)',
                  desc: 'Pozwala idealnie dopasować układ śladów obróbkowych do kształtu i kierunku pracy współpracującej części mechanicznej.',
                  rec: 'Okrągłe wypukłe/wklęsłe czasze: Szyk Spiralny od środka bez szwu | Rowki 3D: Krzywa/Punkt'
                },
                {
                  pl: 'Wektor rzutowania (Projection Vector)',
                  en: 'Projection Vector -> Tool Axis | Specify Vector | Normal to Drive | Toward Line/Point',
                  values: 'Oś narzędzia (+ZM — domyślnie w 3X) | Normalna do napędu (dla Surface Area)',
                  desc: 'Określa z jakiego kierunku punkty z powierzchni napędowej są rzutowane na właściwą bryłę detalu.',
                  rec: 'W 3 osiach: Oś narzędzia (Tool Axis)'
                }
              ]
            }
          ]
        },
        SHARED_NODES.toolAxis3x,
        SHARED_NODES.nonCuttingMill,
        SHARED_NODES.feedsMill,
        SHARED_NODES.toleranceSafety,
        SHARED_NODES.collisionCheck,
        SHARED_NODES.machineControl,
        SHARED_NODES.optionsCustomize
      ]
    },

    {
      id: 'op-multiaxis-deburring',
      category: 'mill_multi-axis',
      categoryLabelPl: 'Frezowanie wieloosiowe 4/5-osiowe (mill_multi-axis)',
      namePl: 'Automatyczne Gratowanie 3 / 4 / 5-osiowe (Multi-Axis Deburring)',
      nameEn: '3-Axis / 4-Axis / 5-Axis Deburring',
      subtypeCode: 'MULTI_AXIS_DEBURRING / THREE_AXIS_DEBURRING',
      icon: '✨',
      bestFor: 'Całkowicie automatyczne stępienie i fazowanie ostrych krawędzi (niezamodelowanych w CAD!) na skomplikowanych korpusach lotniczych, hydraulicznych i motoryzacyjnych bez ręcznego klikania setek krawędzi pilnikiem na warsztacie!',
      whatItDoes: 'Jednym przyciskiem skanuje całą bryłę 3D, wykrywa wszystkie ostre krawędzie zewnętrzne (np. kąt styku ścianek > 30°), pomija krawędzie już zaokrąglone i generuje bezkolizyjną ścieżkę fazowania o stałej szerokości (Constant Width, np. 0.2 mm) lub stałej głębokości w 3, 4 lub 5 osiach z automatycznym omijaniem oprawki!',
      tools: 'Frezy kuliste VHM (Ball Mill Ø2–Ø6 — działają pod każdym kątem nachylenia w 5X!), frezy lizakowe (Lollipop — gratują też dolne krawędzie otworów poprzecznych!) oraz fazowniki 90° (w 3X i 3+2).',
      tipsAndTraps: [
        'W obróbce wieloosiowej 5X używaj FREZU KULISTEGO zamiast stożkowego fazownika — kula pozwala płynnie zmieniać kąt osi narzędzia w ciasnych narożach przy zachowaniu identycznej szerokości fazki na całej krawędzi!',
        'Opcja „Ignoruj otwory mniejsze niż...” wyklucza drobne otwory gwintowane już sfazowane wcześniej nawiertakiem.'
      ],
      explorerNodes: [
        {
          id: 'main',
          pl: 'Bazowy (Automatyczne wykrywanie krawędzi i Rozmiar fazy)',
          en: 'Main (Automatic Edge Detection, Edge Shape: Chamfer / Round, Size)',
          classicEn: 'Main (Deburring Geometry & Edge Definition)',
          summary: 'Automatyczna detekcja ostrych krawędzi modelu (lub ręczne wykluczenie wybranych), szerokość gratowania (np. 0.15–0.5 mm) i bezpieczny odstęp w narożach wewnętrznych.',
          groups: [
            {
              titlePl: 'Detekcja krawędzi i Wymiar stępienia',
              titleEn: 'Edge Detection & Chamfer Width',
              params: [
                {
                  pl: 'Wykrywanie krawędzi + Kształt (Faza vs Zaokrąglenie wieloprzejściowe)',
                  en: 'Auto Detect Edges (Min Angle) & Chamfer Constant Width / Rounding',
                  values: 'Automatyczne (wszystkie ostre krawędzie) | Stała szerokość = 0.15–0.4 mm (1 przejście) lub Zaokrąglenie (3–5 przejść kulą)',
                  desc: 'Pozwala uzyskać zarówno klasyczną płaską mikro-fazkę 0.2 mm w jednym przejeździe, jak i gładki promień R0.3 wymagany w przemyśle lotniczym.',
                  rec: 'Frez kulisty Ø4 + Stała szerokość = 0.2 mm + Automatyczne odchylanie osi narzędzia 5X od kolizji!'
                }
              ]
            }
          ]
        },
        SHARED_NODES.nonCuttingMill,
        SHARED_NODES.feedsMill,
        SHARED_NODES.toleranceSafety,
        SHARED_NODES.collisionCheck,
        SHARED_NODES.machineControl,
        SHARED_NODES.optionsCustomize
      ]
    },

    {
      id: 'op-hole-boss-milling',
      category: 'hole_making',
      categoryLabelPl: 'Wykonywanie otworów (hole_making)',
      namePl: 'Frezowanie otworów po helisie i Czopów walcowych (Hole / Boss Milling)',
      nameEn: 'Hole Milling / Boss Milling',
      subtypeCode: 'HOLE_MILLING / BOSS_MILLING',
      icon: '🌀',
      bestFor: 'Rozfrezowywanie dokładnych otworów pod łożyska i tuleje (jednym frezem wykonasz dowolną średnicę pasowaną np. Ø32H7, Ø35H7, Ø42H7 bez kupowania drogich rozwiertaków!), powiększanie otworów odlewanych oraz obróbka zewnętrznych okrągłych czopów (Boss Milling).',
      whatItDoes: 'Prowadzi frez walcowy ruchem śrubowym (Helical Interpolation G2/G3 + Z) od góry do dołu otworu lub czopa ze stałym skokiem osiowym (Pitch / mm na obrót), może wykonać kilka koncentrycznych przejść promieniowych przy dużym naddatku, płaski objazd wyrównujący dno oraz przejście wykańczające ze stycznym łukiem i kompensacją `G41`!',
      tools: 'Sztywne monolityczne frezy VHM (średnica frezu powinna wynosić optymalnie **50%–75% średnicy otworu** — unikaj frezu > 85% D_otworu, bo nie ma miejsca na odprowadzenie wióra!).',
      tipsAndTraps: [
        'KIERUNEK HELISY: Dla otworu wewnętrznego z prawymi obrotami wrzeciona `M3` interpolacja przeciwnie do wskazówek zegara **`G3` (CCW) od góry w dół** daje czyste **frezowanie współbieżne**! Z kolei dla zewnętrznego czopa (Boss Milling) współbieżność daje ruch zgodny ze wskazówkami zegara **`G2` (CW)**!',
        'Zawsze włącz Korekcję promienia (CutCom -> All Finish Passes) — operator jednym wpisem ΔR w Sinumeriku ustawi pasowanie H7 co do mikrometra!'
      ],
      explorerNodes: [
        {
          id: 'main',
          pl: 'Bazowy (Skok helisy, Przejścia promieniowe i CutCom)',
          en: 'Main (Axial Pitch, Radial Passes & Finish Pass)',
          classicEn: 'Main (Cut Pattern: Helical / Spiral, Pitch)',
          summary: 'Skok zagłębiania śrubowego na jeden obrót 360°, podział grubych ścianek na warstwy promieniowe oraz osobny przejazd wykańczający.',
          groups: [
            {
              titlePl: 'Parametry interpolacji śrubowej otworu / czopa',
              titleEn: 'Helical Pitch & Radial Layers',
              params: [
                {
                  pl: 'Skok osiowy helisy (Axial Pitch) i Przejścia promieniowe',
                  en: 'Axial Pitch [mm/rev or Ramp Angle] & Radial Stepover',
                  values: 'Skok na obrót = 0.5–2.5 mm (kąt helisy 1.5°–3°) | Dodatkowe przejście wykańczające boczne = 0.1–0.2 mm',
                  desc: 'Płynne ciągłe schodzenie po linii śrubowej eliminuje uderzenia wejściowe i gwarantuje idealną kołowość otworu.',
                  rec: 'Zgrubnie z otworu pełnego: kąt 2° + wykańczające przejście na pełnej głębokości z G41 i łukiem stycznym!'
                }
              ]
            }
          ]
        },
        SHARED_NODES.toolAxis3x,
        SHARED_NODES.nonCuttingMill,
        SHARED_NODES.feedsMill,
        SHARED_NODES.toleranceSafety,
        SHARED_NODES.collisionCheck,
        SHARED_NODES.machineControl,
        SHARED_NODES.optionsCustomize
      ]
    },

    {
      id: 'op-rotary-4axis',
      category: 'mill_multi-axis',
      categoryLabelPl: 'Frezowanie wieloosiowe 4/5-osiowe (mill_multi-axis)',
      namePl: 'Obróbka 4-osiowa obrotowa (Wałki krzywkowe, Ślimaki i Rowki na walcu)',
      nameEn: 'Rotary Floor / 4-Axis Rotary Milling',
      subtypeCode: 'ROTARY_FLOOR / ROTARY_ROUGHING',
      icon: '🔩',
      bestFor: 'Ciągła 4-osiowa obróbka na podzielnicy (oś A lub B) oraz tokarkach z osią C i narzędziami napędzanymi: ślimaki podajników, krzywki bębnowe, rowki śrubowe i kieszenie nawinięte na walec!',
      whatItDoes: 'Rozpoznaje walcowe dno obrabianego elementu wokół osi obrotu (Rotation Axis) i generuje wielowarstwowe zgrubne oraz wykańczające ścieżki z jednoczesnym obrotem 4. osi (w Sinumeriku może współpracować też z transformacją powierzchni walcowej `TRACYL`!). Pozwala odsunąć oś frezu poza oś obrotu (Offset from Centerline), aby poprawić warunki skrawania.',
      tools: 'Frezy walcowo-czołowe, torusowe i kuliste VHM.',
      tipsAndTraps: [
        'Upewnij się, że oś obrotu detalu w modelu pokrywa się dokładnie z osią obrotu układu `MCS` (np. osią XM dla podzielnicy A na stole frezarki albo osią ZM dla osi C tokarki)!'
      ],
      explorerNodes: [
        {
          id: 'main',
          pl: 'Bazowy (Oś obrotu 4X, Promień dna i Szyk osiowy/obwodowy)',
          en: 'Main (Rotation Axis, Floor Radius, Axial vs Rotary Cut Pattern)',
          classicEn: 'Main (Rotary Milling)',
          summary: 'Wskazanie osi obrotu 4. osi, minimalnego promienia rdzenia oraz wyboru cięcia wzdłuż osi wałka lub obwodowo wokół wałka.',
          groups: [
            {
              titlePl: 'Kinematyka 4-osiowa i Przesunięcie mimośrodowe',
              titleEn: 'Rotary Pattern & Offset from Axis',
              params: [
                {
                  pl: 'Szyk skrawania (Wzdłuż osi vs Wokół osi) i Odsunięcie od osi',
                  en: 'Cut Direction (Along Axis / Around Axis) & Axis Offset',
                  values: 'Wokół osi (ciągły obrót A/C) | Wzdłuż osi (indeksowane przejazdy wzdłużne X/Z)',
                  desc: 'Cięcie wzdłuż osi daje znacznie większą sztywność przy długich rowkach wpustowych, natomiast cięcie spiralne wokół osi świetnie sprawdza się przy ślimakach.',
                  rec: 'Sprawdź w postprocesorze obsługę posuwu odwrotnego czasu G93 (Inverse Time Feed) przy jednoczesnym ruchu X+A!'
                }
              ]
            }
          ]
        },
        SHARED_NODES.nonCuttingMill,
        SHARED_NODES.feedsMill,
        SHARED_NODES.toleranceSafety,
        SHARED_NODES.collisionCheck,
        SHARED_NODES.machineControl,
        SHARED_NODES.optionsCustomize
      ]
    },

    {
      id: 'op-multiaxis-rough-tube-impeller',
      category: 'mill_multi-axis',
      categoryLabelPl: 'Frezowanie wieloosiowe 4/5-osiowe (mill_multi-axis)',
      namePl: '5-Osiowa Obróbka Zgrubna, Kanały Rurowe (Tube) i Wirniki (Multi-Blade)',
      nameEn: 'Multi-Axis Roughing / Tube Milling / Multi-Blade Impeller',
      subtypeCode: 'MULTI_AXIS_ROUGHING / TUBE_ROUGH_FINISH / MULTI_BLADE',
      icon: '🚀',
      bestFor: 'Zaawansowana symultaniczna obróbka 5-osiowa głębokich zakrzywionych kanałów dolotowych głowic silnikowych (Tube Milling), wirników turbosprężarek i pomp (Multi-Blade: Rough, Hub, Blade,Splitter) oraz zgrubne 5-osiowe wybieranie adaptacyjne podciętych kieszeni!',
      whatItDoes: 'Multi-Axis Roughing łączy strategię Adaptive Milling (stały kąt opasania HSM!) z ciągłym 5-osiowym podążaniem osi narzędzia za krzywizną zakrzywionego dna i ścianek. Tube Milling prowadzi frez lizakowy/kulisty z obu końców zagiętego kolektora ze spotkaniem na środku, a moduł `mill_multi_blade` posiada dedykowaną geometrię `Blade / Hub / Shroud / Splitter` do kompletnej obróbki pojedynczego kanału międzyłopatkowego powielanego szykiem kołowym!',
      tools: 'Frezy stożkowo-kuliste (Tapered Ball Mill — wysoka sztywność w wąskich szczelinach między łopatkami!), frezy stożkowo-baryłkowe i lizakowe.',
      tipsAndTraps: [
        'Przy obróbce cienkich łopatek wirnika (Blade Finish) nie wykańczaj całej wysokości łopatki po wcześniejszym wybraniu całego materiału do dna piasty — łopatka zacznie wpadać w drgania jak kamerton! Stosuj obróbkę strefową (schodzenie naprzemiennie zgrubna + wykańczająca co 5–10 mm od wierzchołka ku piaście)!'
      ],
      explorerNodes: [
        {
          id: 'main',
          pl: 'Bazowy (Geometria kanału / Łopatki i Piasty)',
          en: 'Main (Floor/Ceiling or Hub/Shroud/Blade/Splitter & Center Curve)',
          classicEn: 'Main (Multi-Blade / Tube Geometry & Strategy)',
          summary: 'Definicja piasty (Hub), płaszcza zewnętrznego (Shroud), łopatek głównych (Blades), łopatek pośrednich (Splitters) lub krzywej środkowej kanału (Spine Curve).',
          groups: [
            {
              titlePl: 'Specjalistyczne sterowanie w kanałach i wirnikach 5X',
              titleEn: 'Smoothing & Blade Edge Rolling',
              params: [
                {
                  pl: ' Wygładzanie osi narzędzia 5X i Objazd krawędzi natarcia/spływu',
                  en: 'Tool Axis Smoothing & Leading/Trailing Edge Roll Over',
                  values: 'Płynna interpolacja wektora 5X + Zwolnienie posuwu na cienkiej krawędzi natarcia (np. 40% F)',
                  desc: 'Zapobiega gwałtownym obrotom osi B/C maszyny przy owijaniu frezu wokół ostrej krawędzi natarcia łopatki.',
                  rec: 'Obowiązkowo weryfikuj pełną symulacją maszynową G-code (Simulate Machine CSE z TRAORI)!'
                }
              ]
            }
          ]
        },
        SHARED_NODES.nonCuttingMill,
        SHARED_NODES.feedsMill,
        SHARED_NODES.toleranceSafety,
        SHARED_NODES.collisionCheck,
        SHARED_NODES.machineControl,
        SHARED_NODES.optionsCustomize
      ]
    },

    {
      id: 'op-probing-generic-motion',
      category: 'probing',
      categoryLabelPl: 'Pomiary Sondą na Maszynie i Ruchy Ręczne (probing / generic)',
      namePl: 'Pomiary Sondą Dotykową w NX CAM (Mill/Turn Probing) i Generic Motion',
      nameEn: 'Mill Probing / Turn Probing / Generic Motion (GMC)',
      subtypeCode: 'MILL_PROBING / GENERIC_MOTION',
      icon: '📡',
      bestFor: 'Programowanie automatycznego bazowania detalu sondą Renishaw/Blum prosto z modelu 3D (zapis do G54–G57 bez ręcznego kręcenia kółkiem!), kontrola wymiarów międzyoperacyjna z automatyczną korektą zużycia narzędzia (Closed-Loop) oraz ręczne sekwencje ruchów specjalnych (Generic Motion).',
      whatItDoes: 'Wskazujesz bezpośrednio na modelu 3D ściankę, otwór, czop, kieszeń lub narożnik, a NX CAM generuje bezkolizyjny najazd sondy pomiarowej i wyprowadza przez postprocesor natywne cykle pomiarowe sterownika (w Sinumeriku: **`CYCLE978`** dla powierzchni, **`CYCLE977`** dla otworu/czopa/rowka, **`CYCLE998`** dla pomiaru kąta skręcenia detalu!). Z kolei `Generic Motion` pozwala składać z klocków pojedyncze ruchy liniowe/obrotowe (np. dojazd konika, przedmuch dyszą, niestandardowy wyjazd z głębokiego podcięcia).',
      tools: 'Sondy przedmiotowe 3D (Touch Trigger Probe, np. Renishaw OMP60 / RMP60 / Blum TC50 z kulką rubinową Ø4 lub Ø6 mm).',
      tipsAndTraps: [
        'ZŁOTA ZASADA BEZPIECZEŃSTWA SONDY: Zawsze upewnij się w postprocesorze, że przejazdy sondy w pobliżu detalu używają **chronionego ruchu pomiarowego** (Protected Positioning — w Sinumeriku pomiarowy blok `MEAS=1 G1 ...`), który natychmiast zatrzymuje oś w ułamku milimetra przy niespodziewanym dotknięciu przeszkody, zamiast zwykłego ślepego `G0` (który roztrzaska trzpień sondy)!',
        'Nigdy nie włączaj obrotów wrzeciona `M3/M4` z zamontowaną sondą pomiarową!'
      ],
      explorerNodes: [
        {
          id: 'main',
          pl: 'Bazowy (Typ cyklu pomiarowego i Cel korekcji: G54 vs Narzędzie)',
          en: 'Main (Probe Cycle Type, Target Work Offset / Tool Offset & Tolerance)',
          classicEn: 'Main (Probing Parameters / Suboperations)',
          summary: 'Wybór mierzonej geometrii (Punkt pojedynczy, Otwór, Czop, Narożnik, Kąt 2-punktowy) oraz akcji po pomiarze (aktualizacja bazy G54, aktualizacja zużycia narzędzia ΔR lub raport tolerancji).',
          groups: [
            {
              titlePl: 'Parametry cyklu pomiarowego (Sinumerik CYCLE977 / 978 / 998)',
              titleEn: 'Measurement Target & Safe Zone (TSA)',
              params: [
                {
                  pl: 'Cel korekcji (Work Offset G54..G59 vs Tool Wear vs Tylko Inspekcja)',
                  en: 'Output Offset Update (Update WCS / Update Tool / Inspect Only)',
                  values: 'Aktualizuj bazę (np. S_MVAR=101 -> G54) | Aktualizuj zużycie narzędzia wcześniejszej operacji | Alarm przy przekroczeniu tolerancji',
                  desc: 'Pozwala całkowicie zautomatyzować produkcję: 1) sonda mierzy surowy odlew i ustawia G54, 2) frez robi otwór na półgotowo, 3) sonda mierzy otwór i koryguje ΔR, 4) frez trafia na gotowo w środek pola H7!',
                  rec: 'Strefa bezpieczeństwa pomiaru S_TSA = 2–5 mm (zatrzyma maszynę z alarmem, jeśli detal jest źle włożony w przyrząd!)'
                }
              ]
            }
          ]
        },
        SHARED_NODES.toleranceSafety,
        SHARED_NODES.collisionCheck,
        SHARED_NODES.machineControl,
        SHARED_NODES.optionsCustomize
      ]
    }
  ];

  // TABELA MAPOWANIA NOWY EKSPLORATOR (NX 2412) <-> KLASYCZNY INTERFEJS NX
  const NX_UI_MAPPING = [
    { explorerPl: 'Bazowy', explorerEn: 'Main', classicPath: 'Główne okno operacji (Main Dialog)', role: 'Najważniejsze parametry danej operacji: wybór obszaru, szyku, szerokości ae, głębokości ap, zakresu 3D IPW i naddatków bazowych.' },
    { explorerPl: 'Geometria', explorerEn: 'Geometry', classicPath: 'Geometry + Cutting Parameters -> Containment / Stock', role: 'Lokalne nadpisanie części, przygotówki, obiektów chronionych (Check), granic przycięcia (Trim) oraz menedżer Regionów obróbki.' },
    { explorerPl: 'Oś narzędzia i korekcja promienia', explorerEn: 'Tool Axis & CutCom', classicPath: 'Tool Axis + Non Cutting Moves -> More -> Cutter Compensation', role: 'Kierunek osi narzędzia (+ZM lub wektor 3+2/5X) oraz aktywacja korekcji promienia G41/G42 na przejściach wykańczających.' },
    { explorerPl: 'Poziomy obróbki / Punkty startu', explorerEn: 'Cut Levels / Start Points', classicPath: 'Cut Levels / Non Cutting Moves -> Start/Drill Points', role: 'Podział osi Z na strefy, poziomy stałe vs optymalne, ograniczenie Z-góra / Z-dół oraz punkty wstępnego nawiercenia i wydłużenia ścieżki.' },
    { explorerPl: 'Strategia', explorerEn: 'Strategy', classicPath: 'Cutting Parameters -> Strategy / Corners / Connections / More', role: 'Współbieżnie/przeciwbieżnie, kolejność (Najpierw poziom vs Najpierw głębokość), wygładzanie naroży, przejścia między poziomami i kierunek na przejściach otwartych.' },
    { explorerPl: 'Ruchy pomocnicze', explorerEn: 'Non Cutting Moves', classicPath: 'Non Cutting Moves (Engage / Retract / Transfer / Rapid)', role: 'Wejścia (Spirala w zamkniętym, Łuk w otwartym), wycofania, ruchy w obrębie regionu i bezpieczne przeloty G0 między regionami.' },
    { explorerPl: 'Posuwy i obroty', explorerEn: 'Feeds and Speeds', classicPath: 'Feeds and Speeds', role: 'Przelicznik Vc i fz/fn na obroty S i posuw F (zatwierdź Enter + kliknij ikonę kalkulatora!) oraz zwolnienia posuwu na wejściach i w narożach.' },
    { explorerPl: 'Tolerancja i odległość bezpieczna', explorerEn: 'Tolerance and Clearance', classicPath: 'Cutting Parameters -> Stock (Intol/Outtol) + Avoidance', role: 'Dokładność aproksymacji powierzchni 3D (Intol/Outtol) oraz lokalne płaszczyzny wycofania.' },
    { explorerPl: 'Sprawdzanie kolizji', explorerEn: 'Collision Checking', classicPath: 'Cutting Parameters -> More -> Collision Check', role: 'Ochrona przed kolizją oprawki (Holder) i chwytu (Shank) z modelem i 3D IPW (przycinanie ścieżki lub automatyczne odchylenie 5X).' },
    { explorerPl: 'Kontrola narzędzia, program', explorerEn: 'Machine Control', classicPath: 'Machine Control -> Start/End of Path Events', role: 'Zdarzenia UDE dla postprocesora: chłodziwo M8/M7, przedmuch powietrza, Sinumerik CYCLE832 High Speed Settings.' },
    { explorerPl: 'Opcje', explorerEn: 'Options', classicPath: 'Options -> Customize Dialog / Edit Display', role: 'Kolory wyświetlania ścieżki oraz kluczowe „Dostosuj okno dialogowe” do odkrywania ukrytych parametrów w NX 2412.' }
  ];

  window.CNCData = window.CNCData || {};
  window.CNCData.nxCam = {
    fundamentals: NX_FUNDAMENTALS,
    operations: NX_OPERATIONS,
    uiMapping: NX_UI_MAPPING
  };
})();
