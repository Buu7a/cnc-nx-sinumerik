/* ==========================================================================
   SINUMERIK & SINUTRAIN — INTERAKTYWNY PANEL STEROWANIA + KODY G/M + SKŁADNIA
   Obejmuje zarówno nowoczesny SINUMERIK Operate (828D / 840D sl / ONE w SinuTrain),
   jak i klasyczne ekrany HMI z instrukcji laboratoryjnych.
   ========================================================================== */
(function () {
  // GŁÓWNE OBSZARY OPERACYJNE (DOLNE KLAWISZE MENU / OPERATING AREAS W SINUTRAIN)
  const OPERATING_AREAS = [
    {
      id: 'machine',
      label: 'Machine',
      labelPl: 'Maszyna (Praca ręczna i automatyczna)',
      classicLabel: 'MASZYNA (JOG / MDA / AUTO)',
      modeBadge: 'JOG / MDA / AUTO',
      screenTitle: 'Ekran główny obróbki: Współrzędne MCS/WCS, T-F-S, Aktywne kody G i Bieżący blok',
      overview: 'Podstawowy ekran pracy operatora na maszynie i w SinuTrain. Jego zawartość oraz boczne i dolne klawisze softkey zmieniają się w zależności od wybranego trybu na pulpicie maszynowym MCP (JOG — ręczne ustawianie i bazowanie, MDA — wpisywanie pojedynczych komend, AUTO — wykonywanie programu NC/ShopMill/ShopTurn).',
      screenBlocks: [
        { title: 'Okno pozycji osi (WCS / MCS)', desc: 'Pokazuje aktualną pozycję osi X, Y, Z (lub średnicę ⌀X i Z na tokarce) oraz niesłychanie ważną kolumnę „Droga do celu” (Dist-to-go) — patrz na nią przy pierwszym dojeździe na Single Block!' },
        { title: 'Okno T, F, S (Narzędzie, Posuw, Wrzeciono)', desc: 'Wyświetla załadowane we wrzecionie narzędzie T i aktywny korektor D (np. D1), zadany i rzeczywisty posuw F (oraz % pokrętła override) i obroty wrzeciona S wraz z obciążeniem napędu [%].' },
        { title: 'Okno aktywnych funkcji G i M', desc: 'Pokazuje wszystkie aktualnie aktywne modalnie kody z poszczególnych grup (np. G0/G1, G17/G18, G90, G54, G40/G41, G94/G95/G96).' },
        { title: 'Podgląd wykonywanego programu (w AUTO)', desc: 'Podświetla aktualnie wykonywany blok NC. Pozwala śledzić przebieg krok po kroku przy aktywnym klawiszu SINGLE BLOCK.' }
      ],
      vSoftkeys: [
        { id: 'tsm', label: 'T, S, M', title: 'Okno T, S, M (w trybie JOG)', desc: 'Szybkie wywołanie wymiany narzędzia do wrzeciona (wybierz z listy + CYCLE START), włączenie obrotów wrzeciona (np. S1000 M3), aktywacja bazy punktu zerowego (np. G54!) oraz pojedynczych funkcji M (np. M8 chłodziwo) bez pisania programu!' },
        { id: 'meas_wp', label: 'Pomiar detalu\n(Meas. workp.)', title: 'Pomiar punktu zerowego przedmiotu (JOG)', desc: 'Służy do wyznaczenia bazy G54..G57 na fizycznej maszynie sondą pomiarową 3D albo dotykając obracającym się narzędziem krawędzi/czoła detalu (uwzględnia automatycznie promień frezu i zapisuje wynik prosto do wybranego G54!).' },
        { id: 'meas_tool', label: 'Pomiar narzęd.\n(Meas. tool)', title: 'Pomiar długości i średnicy narzędzia (JOG)', desc: 'Wyznacza korekcję geometryczną narzędzia (Długość L / X, Z oraz Promień R) na grzybku pomiarowym lub przez dotknięcie powierzchni odniesienia.' },
        { id: 'block_search', label: 'Wyszuk. bloku\n(Block search)', title: 'Wyszukiwanie bloku — wznowienie od środka programu (AUTO)', desc: 'Pozwala bezpiecznie wystartować przerwany program od wskazanej linii (np. po wymianie stępionej płytki!). Tryb „Z obliczeniami do konturu / do końca bloku” przelicza w tle wszystkie wcześniejsze bazy G54, narzędzia i obroty!' },
        { id: 'prog_ctrl', label: 'Ster. progr.\n(Prog. ctrl.)', title: 'Sterowanie przebiegiem programu (AUTO)', desc: 'Włącza tryby testowe: SKP (pomijanie bloków z ukośnikiem `/`), DRY (posuw próbny bez detalu), ROV (działanie pokrętła posuwu również na ruchy szybkie G0 — OBOWIĄZKOWE przy pierwszym teście programu!), M01 (aktywacja warunkowego stopu).' },
        { id: 'sim_rec', label: 'Nagryw. równ.\n(Sim. rec.)', title: 'Nagrywanie równoczesne na żywo (AUTO)', desc: 'Rysuje na ekranie usuwanie materiału 3D w czasie rzeczywistym równolegle z ruchem osi maszyny.' },
        { id: 'wcs_mcs', label: 'Ukł. wsp.\nMCS / WCS', title: 'Przełącznik widoku współrzędnych MCS <-> WCS', desc: 'Przełącza wyświetlacz osi pomiędzy układem maszynowym MCS (od punktu referencyjnego maszyny) a układem przedmiotu WCS (względem aktywnej bazy np. G54).' },
        { id: 'settings_jog', label: 'Ustawienia\n(Settings)', title: 'Ustawienia ograniczające (JOG)', desc: 'Pozwala ustawić maksymalne obroty wrzeciona dla stałej prędkości skrawania G96 oraz płaszczyznę wycofania.' }
      ]
    },
    {
      id: 'parameters',
      label: 'Parameters',
      labelPl: 'Parametry (Narzędzia, Punkty zerowe G54, Zmienne R)',
      classicLabel: 'OFFSET / PARAMETRY',
      modeBadge: 'TABELE DANYCH',
      screenTitle: 'Zarządzanie tabelą narzędzi, zużyciem (D1/D2), przesunięciami G54–G57 i zmiennymi R',
      overview: 'Drugi najczęściej używany obszar w SinuTrain i na obrabiarce. Tutaj przed uruchomieniem symulacji lub obróbki definiujesz wszystkie narzędzia w magazynie, wpisujesz korekcje zużycia ostrza (ΔL, ΔR / ΔØ) oraz sprawdzasz punkty zerowe przedmiotu G54..G59.',
      screenBlocks: [
        { title: 'Lista narzędzi (Tool list)', desc: 'Każde narzędzie ma: Miejsce w magazynie, Typ (frez, wiertło, gwintownik, zdzierak tokarski, wykańczak, przecinak), Nazwę (np. CUTTER10 lub ROUGHING_T80), Korektor D1, Geometrię (Długość L lub X/Z, Średnicę Ø lub Promień naroża R, Liczbę zębów N/z, Kierunek obrotów wrzeciona i Chłodziwo 1/2).' },
        { title: 'Zużycie narzędzia (Tool wear) — Trik z D1 i D2!', desc: 'Przechowuje dokładne odchyłki ΔDługość i ΔPromień (ΔØ). Wskazówka z Instrukcji 2: możesz utworzyć dla jednego frezu nową krawędź D2 (`Edges -> New edge`)! W D1 wpisz naddatek +0.2 mm (pod zgrubne przejście), a w D2 wpisz 0.000 mm (pod wykańczanie tym samym podprogramem konturu!).' },
        { title: 'Przesunięcia punktu zerowego (Work offset)', desc: 'Tabela baz G500, G54..G57 oraz rozszerzonych G505..G599. Każda baza posiada wiersz „zgrubny” i „dokładny” (fine) dla X, Y, Z oraz obrót wokół osi. W czystej symulacji SinuTrain bez fizycznej maszyny wartości w G54 mogą pozostać równe 0.' },
        { title: 'Zmienne użytkownika R (User variables / R parameters)', desc: 'Podgląd i edycja na żywo zmiennych globalnych R0..R299 używanych w programach parametrycznych i pętlach matematycznych.' }
      ],
      vSoftkeys: [
        { id: 'tool_list', label: 'Lista narzęd.\n(Tool list)', title: 'Lista narzędzi w magazynie i głowicy', desc: 'Dodawanie nowego narzędzia: ustaw kursor na pustej kieszeni -> kliknij `Nowe narzędzie` (New tool) -> wybierz typ (Frez / Wiertło / Nóż tokarski) -> wpisz nazwę, długość, średnicę/promień, liczbę ostrzy i kierunek wrzeciona! (Dla nieruchomego wiertła na tokarce pamiętaj o prawych obrotach!).' },
        { id: 'tool_wear', label: 'Zużycie narz.\n(Tool wear)', title: 'Tabela zużycia ostrza (Wear)', desc: 'Służy operatorowi na warsztacie do korygowania wymiarów w setnych częściach milimetra (np. gdy otwór z kompensacją G41 wyszedł o 0.03 mm za mały, zmniejszasz ΔR o -0.015 mm).' },
        { id: 'work_offs', label: 'Przes. p.zer.\n(Work offset)', title: 'Tabela punktów zerowych G54–G57', desc: 'Matematyczne przesunięcie od zera maszynowego M do punktu zerowego detalu W. Pamiętaj: funkcja G53 kasuje te przesunięcia TYLKO w jednym bloku!' },
        { id: 'r_vars', label: 'Zmienne R\n(R variables)', title: 'Zmienne parametryczne R0–R299', desc: 'Rejestry zmiennoprzecinkowe dostępne z każdego programu (np. `R1=50`, `R2=R1/2`, `G1 X=R2`).' },
        { id: 'new_tool', label: 'Nowe narz.\n(New tool)', title: 'Kreator nowego narzędzia', desc: 'Otwiera katalog ikon narzędzi frezarskich, wiertarskich i tokarskich (w tym wybór orientacji ostrza SL 1..9 dla noży tokarskich!).' },
        { id: 'edges', label: 'Krawędzie D\n(Edges)', title: 'Zarządzanie rejestrami korekcji D1..D9', desc: 'Pozwala dodać drugi korektor (np. D2) dla tego samego narzędzia (np. dla górnej i dolnej krawędzi frezu tarczowego do rowków albo zgrubna/wykańczająca).' },
        { id: 'load_unload', label: 'Załaduj /\nWyładuj', title: 'Załadunek narzędzia do magazynu z katalogu', desc: 'Przenosi zdefiniowane narzędzie z ogólnej szafy narzędziowej do konkretnego gniazda magazynu maszyny.' },
        { id: 'setting_data', label: 'Dane ustaw.\n(Setting data)', title: 'Dane ustawcze kanału', desc: 'Limity robocze pola pracy, prędkość JOG i ograniczenie obrotów wrzeciona.' }
      ]
    },
    {
      id: 'program',
      label: 'Program',
      labelPl: 'Edytor Programu (ISO G-code / ShopMill / ShopTurn)',
      classicLabel: 'PROGRAM (EDYCJA)',
      modeBadge: 'EDYTOR NC / WOP',
      screenTitle: 'Edytor aktywnego programu z maskami graficznymi programGUIDE oraz krokami ShopMill/ShopTurn',
      overview: 'Otwiera aktualnie edytowany program obróbkowy. W Sinumerik Operate możesz pisać czysty kod ISO G-code wspomagany graficznymi maskami cykli (programGUIDE) albo programować dialogowo blokami zabiegów w ShopMill / ShopTurn.',
      screenBlocks: [
        { title: 'Okno kodu ISO lub listy kroków WOP', desc: 'W trybie G-code widzisz ponumerowane bloki NC; w ShopMill/ShopTurn widzisz graficzne ikony operacji, klamry łączące kontur z obróbką oraz symbole ∇ (zgrubna) i ∇∇∇ (wykańczająca).' },
        { title: 'Dynamiczna pomoc graficzna (klawisz HELP / i)', desc: 'Podczas wypełniania dowolnego cyklu lub zabiegu ShopMill/ShopTurn po lewej stronie wyświetla się animowany schemat wyjaśniający dokładnie edytowany w tej chwili parametr (np. RTP, RFP, SDIS, DP)!' },
        { title: 'Funkcja Przekompiluj (Recompile / strzałka →)', desc: 'Jeśli ustawisz kursor na istniejącej w G-code linii `CYCLE83(...)` lub `POCKET3(...)` i wciśniesz strzałkę w prawo / `Recompile`, Sinumerik z powrotem otworzy czytelne okienko graficzne zamiast kazać Ci liczyć przecinki!' },
        { title: 'Wbudowana Symulacja (Simulation)', desc: 'Przed przejściem na maszynę (`NC Execute`) uruchamia symulację 2D/3D na półfabrykacie zdefiniowanym w nagłówku ShopMill/Turn lub w bloku `WORKPIECE(...)` (`Różne -> Część surowa` w G-code!).' }
      ],
      vSoftkeys: [
        { id: 'contour_sk', label: 'Kontur\n(Contour)', title: 'Graficzny Edytor Konturu (Wspomaganie geometrii)', desc: 'Pozwala wykreślić skomplikowany zarys ze stycznych łuków i prostych pod kątem bez ręcznego liczenia trygonometrii (działa zarówno w ShopMill/ShopTurn, jak i w programGUIDE G-code!).' },
        { id: 'drilling_sk', label: 'Wiercenie\n(Drilling)', title: 'Maski cykli wiertarskich i gwintarskich', desc: 'Wstawia cykle wiercenia prostego (CYCLE81/82), głębokiego (CYCLE83), gwintowania (CYCLE84/840), rozwiercania (CYCLE85) oraz szyków pozycji otworów (HOLES1, HOLES2, siatka CYCLE801) z opcją `Wywołanie modalne` (MCALL)!' },
        { id: 'milling_sk', label: 'Frezowanie\n(Milling)', title: 'Maski cykli frezarskich', desc: 'Planowanie płaszczyzny (CYCLE71), kieszeń prostokątna/okrągła (POCKET3/POCKET4), czop/wyspa (CYCLE76/77), rowki (SLOT1/SLOT2, LONGHOLE), frezowanie konturu (CYCLE72) i grawerowanie (CYCLE60).' },
        { id: 'turning_sk', label: 'Toczenie\n(Turning)', title: 'Maski cykli tokarskich', desc: 'Wybieranie zgrubne/wykańczające proste (CYCLE951) i konturowe z resztkami (CYCLE952), rowki (CYCLE930), podcięcia DIN 509/76 (CYCLE940) oraz gwinty (CYCLE99).' },
        { id: 'various_sk', label: 'Różne\n(Various)', title: 'Część surowa (Blank), Transformacje i Podprogramy', desc: 'W programie G-code kliknij `Różne -> Część surowa` (Blank), aby zdefiniować kostkę lub wałek dla symulacji graficznej! Zawiera też przesunięcia/obroty i powtórzenia.' },
        { id: 'sim_sk', label: 'Symulacja\n(Simulation)', title: 'Uruchomienie symulacji graficznej w SinuTrain', desc: 'Sprawdza poprawność składni, kolizje ruchu G0 z materiałem, wyświetla widok z góry / 3D / przekrój oraz wylicza dokładny czas maszynowy programu.' },
        { id: 'recompile_sk', label: 'Edytuj maskę\n(Recompile)', title: 'Ponowne otwarcie maski graficznej cyklu', desc: 'Otwiera formularz z opisami pól dla już wygenerowanego wywołania cyklu w kodzie ISO.' },
        { id: 'execute_sk', label: 'Wykonaj NC\n(Execute)', title: 'Przekazanie programu do wykonania w trybie AUTO', desc: 'Zamyka edytor, ładuje program do kanału wykonawczego NC i przełącza widok do obszaru `Machine` — teraz wystarczy wcisnąć zielony przycisk `CYCLE START`!' }
      ]
    },
    {
      id: 'prog_mgr',
      label: 'Program Manager',
      labelPl: 'Menedżer Programów (Pliki, Katalogi, USB)',
      classicLabel: 'PROGRAM MANAGER',
      modeBadge: 'SYSTEM PLIKÓW',
      screenTitle: 'Eksplorator plików NC: Przedmioty obrabiane (.WPD), Programy główne (.MPF) i Podprogramy (.SPF)',
      overview: 'Menedżer plików sterowania Sinumerik. Pozwala tworzyć nowe katalogi detali (`Obrabiane przedmioty` / Workpieces), nowe programy w standardzie `programGUIDE G-code` albo `ShopMill` / `ShopTurn`, a także kopiować postprocesorowany kod z pendrive\'a USB lub sieci zakładowej.',
      screenBlocks: [
        { title: 'Obrabiane przedmioty (Workpieces — katalogi .WPD)', desc: 'Najlepsza praktyka organizacji: jeden folder detalu zawiera razem program główny (.MPF), podprogramy konturów (.SPF) oraz listę narzędzi/ustawień.' },
        { title: 'Programy obróbki (Part programs — .MPF)', desc: 'Główne programy sterujące zakończone instrukcją `M30` lub `M2`.' },
        { title: 'Podprogramy (Subprograms — .SPF)', desc: 'Procedury wielokrotnego użytku zakończone komendą `M17` lub `RET` (wywoływane w programie głównym przez podanie samej nazwy pliku lub `L...`).' }
      ],
      vSoftkeys: [
        { id: 'new_prog', label: 'Nowy\n(New)', title: 'Tworzenie nowego programu (G-code / ShopMill / ShopTurn)', desc: 'Po kliknięciu `Nowy` wybierasz format programu: `programGUIDE G code` (kod ISO + cykle) albo `ShopMill` / `ShopTurn` (programowanie krokowe WOP) i wpisujesz nazwę (bez spacji i polskich znaków!).' },
        { id: 'open_prog', label: 'Otwórz\n(Open)', title: 'Otwarcie wybranego pliku w edytorze', desc: 'Przechodzi bezpośrednio do edycji wybranego programu.' },
        { id: 'copy_paste', label: 'Kopiuj /\nWklej', title: 'Kopiowanie i przenoszenie programów (NC <-> USB)', desc: 'Pozwala skopiować kod wygenerowany w NX CAM z nośnika USB do pamięci NC obrabiarki.' },
        { id: 'select_nc', label: 'Wybierz\n(Select)', title: 'Wybór programu do obróbki produkcyjnej', desc: 'Ładuje wskazany program bezpośrednio do kanału AUTO bez wchodzenia w jego edycję.' }
      ]
    },
    {
      id: 'diagnostics',
      label: 'Diagnostics',
      labelPl: 'Diagnostyka (Alarmy, Błędy składni i PLC)',
      classicLabel: 'DIAGNOSTYKA / ALARMY',
      modeBadge: 'ROZWIĄZYWANIE BŁĘDÓW',
      screenTitle: 'Lista aktywnych alarmów NC/PLC, dziennik zdarzeń i dokładne wskazanie błędnego bloku',
      overview: 'Gdy SinuTrain lub maszyna zatrzyma symulację/obróbkę z komunikatem na czerwonym pasku u góry (np. błąd składni, niezamknięty kontur, brak posuwu F, nieosiągalny promień łuku lub niemożliwa kompensacja G41), tutaj znajdziesz dokładny numer alarmu, numer błędnej linii oraz ikonę sposobu skasowania alarmu!',
      screenBlocks: [
        { title: 'Jak rozpoznać czym skasować alarm? (Ikony kasowania)', desc: 'Obok każdego alarmu Sinumerik rysuje symbol przycisku: kółko z pionową kreską = wymagany restart zasilania (Power ON); przekreślony trójkąt/klawisz `RESET` = wciśnij przycisk RESET na pulpicie MCP (większość błędów G-code!); romb z daszkiem = klawisz `ALARM CANCEL`.' },
        { title: 'Najczęstsze numery alarmów programistycznych Sinumerik', desc: '• **12080**: Błąd składni w bloku (literówka w nazwie komendy lub brak `=` przy `CR=20`) • **10750 / 10751 / 10762**: Błąd kompensacji promienia G41/G42 (np. próba włączenia G41 w łuku G2/G3 albo promień frezu większy niż wewnętrzny promień naroża!) • **14000 / 14011**: Nieznany podprogram lub brak pliku • **14040**: Błąd punktu końcowego okręgu (niezgodne I/J/K ze współrzędnymi X/Y!) • **10860**: Brak zaprogramowanego posuwu F dla G1/G2/G3!' }
      ],
      vSoftkeys: [
        { id: 'alarm_list', label: 'Lista alarm.\n(Alarm list)', title: 'Aktywne alarmy zatrzymujące maszynę', desc: 'Pokazuje aktualne błędy z pełnym opisem przyczyny.' },
        { id: 'alarm_log', label: 'Dziennik\n(Alarm log)', title: 'Historia wcześniejszych alarmów i komunikatów', desc: 'Chronologiczny zapis zdarzeń z datą i godziną.' },
        { id: 'help_alarm', label: 'Pomoc (?)\n(Help)', title: 'Wbudowana dokumentacja błędu Siemens', desc: 'Po zaznaczeniu alarmu wciśnij klawisz `i / HELP`, aby przeczytać oficjalną instrukcję naprawy błędu krok po kroku!' }
      ]
    },
    {
      id: 'setup',
      label: 'Setup',
      labelPl: 'Uruchamianie / Konfiguracja (Dane maszynowe i Serwis)',
      classicLabel: 'URUCHAMIANIE / SYSTEM',
      modeBadge: 'KONFIGURACJA',
      screenTitle: 'Dane maszynowe, poziomy dostępu (Hasło producenta / Evening), kopie archiwalne i licencje',
      overview: 'Obszar konfiguracji systemowej sterowania Sinumerik (chroniony poziomami dostępu kluczyka lub hasła, np. w SinuTrain fabryczne hasło serwisowe Siemensa to zazwyczaj `SUNRISE`). W codziennej pracy programisty używany głównie do zmiany języka interfejsu (Change Language — np. Polski <-> Angielski!) oraz tworzenia archiwów projektu (.ARC).',
      screenBlocks: [
        { title: 'Zmiana języka w SinuTrain (Change Language)', desc: 'W SinuTrain przełączysz język całego sterowania (np. między polskim a angielskim z instrukcji) jednym przyciskiem softkey `Zmień język` / `Change language` w tym obszarze!' },
        { title: 'Archiwa danych uruchomieniowych (System data)', desc: 'Pozwala wyeksportować kompletny stan maszyny wirtualnej wraz z tabelą narzędzi i programami.' }
      ],
      vSoftkeys: [
        { id: 'chg_lang', label: 'Zmień język\n(Language)', title: 'Natychmiastowe przełączenie języka HMI (PL / EN / DE)', desc: 'Niezwykle przydatne, gdy uczysz się z anglojęzycznych instrukcji ShopMill/ShopTurn na polskim SinuTrain lub odwrotnie!' },
        { id: 'mach_data', label: 'Dane masz.\n(Mach. data)', title: 'Parametry maszynowe MD (Ogólne, Kanałowe, Osiowe)', desc: 'Konfiguracja kinematyki i napędów obrabiarki (tylko serwis).' }
      ]
    }
  ];

  // PRZYCISKI PULPITU MASZYNOWEGO MCP (MACHINE CONTROL PANEL)
  const MCP_KEYS = [
    { id: 'jog', label: 'JOG', type: 'mode', desc: 'Tryb pracy ręcznej: przejazdy osiami klawiszami +X/-X/+Y/-Y/+Z/-Z lub kółkiem ręcznym (Handwheel), bazowanie detalu, pomiar narzędzi oraz okno T,S,M.' },
    { id: 'mda', label: 'MDA', type: 'mode', desc: 'Manual Data Automatic: wpisujesz krótki fragment G-code (np. `G54 G0 X0 Y0` lub wymianę narzędzia) i wykonujesz jednorazowo przyciskiem CYCLE START.' },
    { id: 'auto', label: 'AUTO', type: 'mode', desc: 'Tryb pracy automatycznej: wykonywanie kompletnego programu NC, ShopMill lub ShopTurn wybranego w Program Managerze.' },
    { id: 'sbl', label: 'SINGLE BLOCK', type: 'func', desc: 'Praca krokowa (blok po bloku)! Po każdym wierszu G-code maszyna zatrzymuje ruch i czeka na kolejne wciśnięcie CYCLE START. OBOWIĄZKOWY tryb przy pierwszym uruchomieniu nowego programu!' },
    { id: 'reset', label: 'RESET //', type: 'func', desc: 'Przerywa bieżący program, cofa wskaźnik wykonania na sam początek programu i kasuje większość alarmów programistycznych.' },
    { id: 'cstop', label: 'CYCLE STOP', type: 'stop', desc: 'Natychmiast zatrzymuje ruch posuwowy osi (wrzeciono kręci się dalej!). Wznowienie ruchu następuje po wciśnięciu CYCLE START.' },
    { id: 'cstart', label: 'CYCLE START', type: 'start', desc: 'Uruchamia lub wznawia wykonywanie programu w AUTO / MDA oraz zatwierdza polecenia w oknie T,S,M.' },
    { id: 'override', label: 'FEED / SPINDLE %', type: 'func', desc: 'Potencjometry korekcji posuwu (0%–120%) oraz obrotów wrzeciona (50%–120%). Skręcenie FEED na 0% bezpiecznie zamraża ruch osi w ułamku sekundy podczas dojazdu do detalu!' }
  ];

  // KOMPLETNY SŁOWNIK KODÓW G, M ORAZ ROZSZERZEŃ SINUMERIK
  const SINUMERIK_GCODES = [
    // Ruchy i płaszczyzny
    { code: 'G0 / G00', group: 'Ruch (Gr. 1)', title: 'Ruch szybki (pozycjonujący jałowy)', syntax: 'G0 X50 Y30 Z2', desc: 'Przemieszczenie z maksymalną prędkością maszyny. ZAKAZ kontaktu z materiałem — zawsze zatrzymuj G0 w bezpiecznej odległości ok. 2 mm od półfabrykatu! Na części starszych maszyn tor G0 w XY może być łamany pod kątem 45°.' },
    { code: 'G1 / G01', group: 'Ruch (Gr. 1)', title: 'Interpolacja prostoliniowa robocza', syntax: 'G1 X100 Y20 Z-5 F450', desc: 'Ruch roboczy po linii prostej z zaprogramowanym posuwem F (wymaga wcześniejszego lub bieżącego podania F!).' },
    { code: 'G2 / G3 (I, J, K / CR=)', group: 'Ruch (Gr. 1)', title: 'Interpolacja kołowa CW (G2) / CCW (G3)', syntax: 'G2 X30 Y40 CR=20  |  G3 X30 Y40 I15 J0', desc: 'Ruch po łuku w aktywnej płaszczyźnie (G17/G18/G19). Dwa sposoby zapisu w Sinumeriku: 1) Współrzędne środka `I, J, K` liczone PRZYROSTOWO od punktu startowego łuku (wymagane dla pełnego okręgu 360°!); 2) Promień **`CR=`** ze znakiem `+` dla kąta ≤ 180° oraz znakiem `-` (np. `CR=-20`) dla kąta > 180°!' },
    { code: 'CIP', group: 'Ruch (Gr. 1)', title: 'Okrąg przez punkt pośredni (3D / 2D)', syntax: 'CIP X50 Y0 I1=25 J1=25', desc: 'Unikalna i niezwykle wygodna funkcja Sinumerika! Zamiast liczyć środek lub promień łuku, podajesz punkt końcowy `(X, Y, Z)` oraz dowolny punkt pośredni leżący na łuku `(I1=, J1=, K1=)`!' },
    { code: 'G4', group: 'Przerwa (Gr. 0)', title: 'Postój czasowy (niemodalny)', syntax: 'G4 F1.5  (1.5 sekundy)  |  G4 S10  (10 obrotów wrzeciona)', desc: 'Wstrzymuje posuw na zadany czas pod adresm `F` [s] lub liczbę obrotów pod adresem `S` (np. wygładzenie dna rowka lub pogłębienia). Działa tylko w tym jednym bloku.' },
    { code: 'G17 / G18 / G19', group: 'Płaszczyzna (Gr. 2)', title: 'Wybór płaszczyzny interpolacji i korekcji', syntax: 'G17 (XY - frezarka) | G18 (ZX - tokarka) | G19 (YZ)', desc: 'Określa płaszczyznę łuków G2/G3, współrzędnych biegunowych, kompensacji promienia G41/G42 oraz oś narzędzia dla cykli!' },

    // Wymiarowanie i Układy biegunowe / lokalne
    { code: 'G90 / G91 & AC() / IC()', group: 'Wymiarowanie (Gr. 3)', title: 'Wymiarowanie absolutne (G90) i przyrostowe (G91)', syntax: 'G90 X100 Y50  |  G1 X=AC(100) Y=IC(-15)', desc: 'W Sinumeriku oprócz modalnych G90/G91 możesz w jednym bloku mieszać oba sposoby za pomocą `AC(...)` (absolutnie) oraz `IC(...)` (przyrostowo od bieżącej pozycji)! Na tokarce przy G90 X to średnica, a przy G91 — przyrost na stronę (chyba że aktywne DIAM90/DIAMON).' },
    { code: 'G70 / G71', group: 'Jednostki (Gr. 6)', title: 'Jednostki calowe (G70) i milimetrowe (G71)', syntax: 'G71 ; układ metryczny [mm]', desc: 'UWAGA NA RÓŻNICĘ Z FANUC! W Sinumeriku milimetry to **G71**, a cale to **G70** (w Fanuc jest to G21/G20).' },
    { code: 'DIAMON / DIAMOF / DIAM90', group: 'Toczenie', title: 'Programowanie osi X na średnicę vs na promień', syntax: 'DIAMON ; X zawsze średnicowo | DIAM90 ; G90 średnica, G91 na stronę', desc: 'Standard tokarski: w trybie `DIAM90` (opisanym w Instrukcji 5) współrzędne absolutne `G90 X40` oznaczają średnicę Ø40, a przyrostowe `G91 X-2` oznaczają zebranie 2 mm na stronę!' },
    { code: 'G111 + AP= + RP=', group: 'Układ biegunowy', title: 'Współrzędne biegunowe w Sinumeriku', syntax: 'G111 X18.5 Y15\nG0 AP=0 RP=25\nAP=60', desc: '`G111 X... Y...` definiuje biegun (środek okręgu). Następnie `RP=` zadaje promień wodzący [mm], a `AP=` kąt [°] liczony od osi +X przeciwnie do wskazówek zegara (oba adresy są modalne — idealne do rozkładu otworów i wielokątów!).' },

    // Fazki, zaokrąglenia i kąty w konturach
    { code: 'CHF= / CHR= / RND= / RNDM=', group: 'Geometria konturu', title: 'Automatyczne fazy i zaokrąglenia naroży między blokami', syntax: 'G1 X50 Y0 RND=6\nG1 X50 Y40 CHR=2\nG1 X0 Y40', desc: 'Genialne skróty Sinumerika: dopisanie na końcu bloku `RND=6` automatycznie wstawia styczny łuk R6 pomiędzy tym a następnym odcinkiem! `CHR=2` wstawia fazkę o szerokości przyprostokątnej 2 mm (45° przy kącie prostym), a `CHF=2.828` zadaje długość skośnej ścięcia fazy. `RNDM=` działa modalnie na każdym kolejnym narożu aż do `RNDM=0`!' },
    { code: 'ANG=', group: 'Geometria konturu', title: 'Programowanie prostej pod zadanym kątem', syntax: 'G1 X60 ANG=150', desc: 'Zamiast liczyć na kalkulatorze brakującą drugą współrzędną końca stożka lub skosu z tangensa, podajesz tylko jedną znaną współrzędną końcową (X lub Y/Z) oraz kąt nachylenia `ANG=` (mierzony od dodatniej osi poziomej płaszczyzny: +X we frezowaniu G17, +Z w toczeniu G18)!' },

    // Kompensacja promienia
    { code: 'G40 / G41 / G42 + D1..Dn', group: 'Kompensacja (Gr. 7)', title: 'Kompensacja promienia narzędzia (10 zasad!)', syntax: 'T="FREZ16" D1\nG1 G41 X10 Y10 F400\n...kontur...\nG1 G40 X0 Y0', desc: '`G41` = narzędzie z LEWEJ strony konturu patrząc w kierunku ruchu (frezowanie współbieżne konturu zewnętrznego CW i wewnętrznego CCW!). `G42` = z prawej strony. `G40` = odwołanie. ZASADY: 1) Włączaj i wyłączaj WYŁĄCZNIE w bloku prostoliniowym `G0` lub `G1` (nigdy w G2/G3!). 2) Wchodź i wychodź z konturu STYCZNIE. 3) Pamiętaj o wywołaniu korektora `D1`!' },

    // Posuwy i obroty wrzeciona
    { code: 'G94 / G95', group: 'Posuw (Gr. 5)', title: 'Posuw minutowy [mm/min] vs na obrót [mm/obr]', syntax: 'G94 F800 (frezarka)  |  G95 F0.25 (tokarka)', desc: '`G94` = mm/min (domyślny dla frezowania). `G95` = mm/obr (domyślny dla toczenia oraz wygodny przy wierceniu/gwintowaniu).' },
    { code: 'G96 / G97 + LIMS= / G26 S...', group: 'Wrzeciono (Gr. 17)', title: 'Stała prędkość skrawania Vc [m/min] i Limit obrotów!', syntax: 'G96 S220 LIMS=3000 M4  (lub G26 S3000)', desc: '`G96 S220` utrzymuje stałą prędkość skrawania 220 m/min, zwiększając obroty wrzeciona w miarę zbliżania noża do osi X=0! ZAWSZE ograniczaj maks. obroty komendą **`LIMS=3000`** (nowy Sinumerik) lub **`G26 S3000`** (starszy zapis ISO z Instrukcji 5). ZAKAZ używania G96 do wiercenia osiowego (X=0) i gwintowania — przed nimi przełącz na stałe obroty `G97 S1200`!' },

    // Bazy i Transformacje (Frames)
    { code: 'G53 / G54..G57 / G505..G599', group: 'Układy wsp. (Gr. 8)', title: 'Układ maszynowy (G53) i Przesunięcia zerowe przedmiotu', syntax: 'G54 ; aktywacja bazy detalu\nG53 G0 Z0 D0 ; bezpieczny wyjazd w MCS!', desc: '`G54..G57` to modalne bazy przedmiotu. `G53` wyłącza bazy detalu NIEMODALNIE (tylko w tej jednej linii!) — służy do bezpiecznego odjazdu wrzeciona w układzie maszynowym.' },
    { code: 'TRANS / ATRANS / ROT / AROT / SCALE / MIRROR', group: 'Transformacje (Frames)', title: 'Programowalne przesunięcia, obroty, skala i lustro układu!', syntax: 'ATRANS X50 Y20\nAROT RPL=30\n...obróbka...\nTRANS ; skasowanie wszystkich ramek!', desc: 'Potężne ramki geometryczne Sinumerika! Zapis z literą `A` z przodu (`ATRANS`, `AROT`, `ASCALE`, `AMIRROR`) dodaje kolejną transformację PRZYROSTOWO do bieżącego układu, a bez `A` (`TRANS`, `ROT`) zastępuje poprzednią. Samotne `TRANS` w pustym bloku kasuje wszystkie aktywne przesunięcia/obroty/lustra wracając do czystego G54!' },

    // Programowanie strukturalne, R-parametry i Cykle
    { code: 'MCALL', group: 'Cykle', title: 'Modalne wywołanie i odwołanie cyklu obróbkowego', syntax: 'MCALL CYCLE81(10, 0, 2, -15, )\nG0 X20 Y20\nX60 Y20\nMCALL ; odwołanie!', desc: 'Po linii `MCALL CYCLE...` każdy kolejny blok z ruchem pozycjonującym automatycznie wykonuje ten cykl w nowej pozycji! Samotne słowo `MCALL` w osobnym wierszu wyłącza tryb modalny (odpowiednik G80 w Fanuc).' },
    { code: 'R0..R299, IF / GOTOF / GOTOB / REPEAT', group: 'Parametry i Pętle', title: 'Zmienne R, obliczenia matematyczne i pętle skoków', syntax: 'R1=0\nSTART_WARSTWY:\nR1=R1-2\nG1 Z=R1 F300\n...\nIF R1>-10 GOTOB START_WARSTWY', desc: 'Sinumerik obsługuje pełną matematykę (`+ - * / SIN() COS() TAN() SQRT() ABS()`) na zmiennych `R0..R299`, etykiety zakończone dwukropkiem `ETYKIETA:`, skoki w przód (`GOTOF`) i w tył (`GOTOB`) oraz powtarzanie sekcji programu `REPEAT START KONIEC P=5`!' },

    // Funkcje pomocnicze M
    { code: 'M0 / M1 / M2 / M30 / M17', group: 'Funkcje M (Program)', title: 'Zatrzymania i zakończenie programu / podprogramu', syntax: 'M0 ; stop bezwarunkowy | M1 ; warunkowy | M30 ; koniec programu | M17 ; koniec podprogramu', desc: '`M0` zatrzymuje posuw na końcu bloku (np. na kontrolę wymiaru suwmiarką lub odwrócenie detalu). `M1` działa tylko po włączeniu opcji M01 w panelu. `M30` (lub `M2`) kończy program główny, wyłącza wrzeciono/chłodziwo i przewija program na początek. `M17` / `RET` wraca z podprogramu.' },
    { code: 'M3 / M4 / M5 / SPOS=', group: 'Funkcje M (Wrzeciono)', title: 'Kierunek obrotów, Stop i Pozycjonowanie kątowe wrzeciona', syntax: 'S2500 M3  |  M5  |  SPOS=0', desc: '`M3` = prawe obroty (standard na frezarce i dla wierteł), `M4` = lewe obroty (częsty standard dla noży tokarskich umieszczonych za osią obrotu!), `M5` = stop wrzeciona, `SPOS=90` = zorientowane zatrzymanie wrzeciona na kącie 90°.' },
    { code: 'M6 / M7 / M8 / M9', group: 'Funkcje M (Maszyna)', title: 'Wymiana narzędzia (M6) oraz Chłodziwo (M7/M8/M9)', syntax: 'T="FREZ10" D1\nM6\nS3500 M3 M8', desc: '`M6` wykonuje fizyczną wymianę narzędzia na frezarce (na większości tokarek CNC z głowicą rewolwerową zmiana następuje po samym wywołaniu `T... D1` bez `M6` — zawsze najpierw odjedź na bezpieczny punkt wymiany!). `M8` = chłodziwo zewnętrzne (zalewowe), `M7` = chłodzenie wewnętrzne przez wrzeciono (IKZ) / mgła, `M9` = wyłączenie chłodziwa.' },

    // ZAAWANSOWANE PROGRAMOWANIE WYSOKIEGO POZIOMU I KINEMATYKA 5X / MILL-TURN (DANE Z DOKUMENTACJI SIEMENS)
    { code: 'DEF INT / REAL / BOOL / STRING', group: 'Język Wysokiego Poziomu', title: 'Własne nazwane zmienne lokalne (LUD) i globalne (GUD)', syntax: 'DEF INT LICZNIK\nDEF REAL SREDNICA = 45.5\nDEF STRING[24] NAZWA_DETALU = "KORPUS"', desc: 'Zamiast trudnych do zapamiętania zmiennych `R1..R99`, Sinumerik pozwala na samym początku programu (przed pierwszym ruchem!) zadeklarować czytelne zmienne typowane i tablice `DEF REAL TAB[10]`. Zmienne globalne `GUD` są pamiętane nawet po wyłączeniu maszyny!' },
    { code: 'FOR..ENDFOR / WHILE..ENDWHILE / IF..ENDIF', group: 'Język Wysokiego Poziomu', title: 'Pętle strukturalne i instrukcje warunkowe jak w C/Pascalu', syntax: 'FOR LICZNIK = 1 TO 6 STEP 1\n  G0 AP=LICZNIK*60 RP=30\n  CYCLE81(10,0,2,-12,)\nENDFOR', desc: 'Pełne sterowanie strukturalne w kodzie NC bez używania skoków `GOTOB`: pętle licznikowe `FOR .. TO .. ENDFOR`, pętle warunkowe `WHILE (warunek) .. ENDWHILE`, `REPEAT .. UNTIL (warunek)`, rozbudowane `IF (..) .. ELSE .. ENDIF` oraz `CASE .. OF`!' },
    { code: '$P_UIFR / $AA_IW / $TC_DP & STOPRE', group: 'Zmienne Systemowe ($)', title: 'Odczyt pozycji osi na żywo, zapis bazy G54 z kodu i STOPRE!', syntax: 'STOPRE ; zatrzymaj czytanie w przod!\nR10 = $AA_IW[Z] ; aktualna pozycja Z w WCS\n$P_UIFR[1,Z,TR] = 120.5 ; nadpisz G54 w osi Z!', desc: 'Zmienne z dolarem `$` dają bezpośredni dostęp do jądra NCK: `$AA_IW[X]` zwraca bieżącą pozycję w WCS (`$AA_IM[X]` w MCS), `$P_UIFR[1,X,TR]` pozwala programowo modyfikować tabelę G54 (`[1]`=G54, `[2]`=G55), a `$TC_DP` odczytuje promień/zużycie narzędzia. **UWAGA:** Przed odczytem zmiennych czasu rzeczywistego ZAWSZE wstaw instrukcję **`STOPRE`** (*Stop Preprocessing*), aby sterownik nie odczytał wartości z wyprzedzeniem kilkunastu bloków!' },
    { code: 'MSG("...") & M0', group: 'Komunikacja z Operatorem', title: 'Wyświetlanie własnych komunikatów na górnym pasku ekranu', syntax: 'MSG("SPRAWDZ WYMIAR OTWORU H7 SUWMIARKA!")\nM0\nMSG() ; wygaszenie komunikatu', desc: 'Wyświetla wyraźną instrukcję dla operatora na pasku komunikatów Sinumerika (np. przed zatrzymaniem `M0` na odwrócenie detalu w imadle lub pomiar kontrolny). Puste `MSG()` kasuje napis.' },
    { code: 'TRAORI / TRANSMIT / TRACYL', group: 'Transformacje Kinematyczne 5X & C', title: 'Symultaniczne 5 osi (TRAORI) oraz Frezowanie Czoła/Walca na Tokarce!', syntax: 'TRAORI ; wlacz kompensacje 5X RTCP\n...\nTRAFOOF ; wylacz transformacje!', desc: '• **`TRAORI`**: 5-osiowa orientacja narzędzia (sterownik sam przelicza wychylenia głowicy/stołu A/B/C tak, by czubek frezu trzymał idealną pozycję XYZ na detalu!). • **`TRANSMIT`**: pozwala na tokarce z osią C (bez osi Y!) programować kieszenie i kontury na czole wałka w zwykłych współrzędnych prostokątnych `X, Y`! • **`TRACYL`**: „rozwija” pobocznicę walca na płaszczyznę — programujesz zwykły płaski rowek lub napis, a tokarka nawija go na obracający się walec! Kasowanie wszystkich transformacji: **`TRAFOOF`**.' },
    { code: 'G64 / G642 / COMPCAD / FFWON', group: 'Dynamika HSM (Gr. 10)', title: 'Praca ciągła ze wygładzaniem naroży i kompresorem wielomianowym 3D', syntax: 'G642 FFWON COMPCAD ; płynna obróbka 3D HSM', desc: 'W przeciwieństwie do `G60` (dokładne hamowanie do zera w każdym punkcie bloku!), `G64` / `G642` utrzymuje płynną prędkość posuwu na styku odcinków, `FFWON` włącza sterowanie wyprzedzające prędkości (Feedforward — brak błędu nadążania na łukach!), a `COMPCAD` zamienia tysiące krótkich odcinków G1 z CAM na gładkie splajny (wszystkie te funkcje automatycznie zestawia cykl **`CYCLE832`**!).' },
    { code: 'SUPA & MEAS=1', group: 'Bezpieczeństwo i Sonda', title: 'Bezpieczny wyjazd maszynowy (SUPA) i Ruch pomiarowy sondy (MEAS)', syntax: 'SUPA G0 Z0 D0 ; wyjazd pod sufit maszyny!\nMEAS=1 G1 Z-10 F200 ; ruch z sonda!', desc: '• **`SUPA`** (niemodalne): jeszcze silniejsze niż `G53` — wyłącza w jednym bloku absolutnie WSZYSTKIE bazy G54, ramki `TRANS/ROT` i korekty, gwarantując bezpieczny odjazd do punktu wymiany narzędzi! • **`MEAS=1`**: blok pomiarowy — zatrzymuje oś natychmiast w chwili zadziałania styku sondy nr 1 i zapisuje współrzędną uderzenia w zmiennej `$AA_MW[Z]`!' }
  ];

  window.CNCData = window.CNCData || {};
  window.CNCData.sinumerikPanel = {
    operatingAreas: OPERATING_AREAS,
    mcpKeys: MCP_KEYS,
    gcodes: SINUMERIK_GCODES
  };
})();
