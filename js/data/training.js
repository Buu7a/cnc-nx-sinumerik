/* ==========================================================================
   CENTRUM SZKOLENIOWE: LABORATORIA KROK-PO-KROKU + INTERAKTYWNE QUIZY + FISZKI
   Na podstawie kompletnego zestawu instrukcji NX CAM (Zajęcia 01–09) oraz
   Sinumerik / ShopMill / ShopTurn (Instrukcje 1–6).
   ========================================================================== */
(function () {
  const TRAINING_LABS = [
    {
      id: 'lab-nx-01-03',
      track: 'NX CAM 2412',
      title: 'Moduł 1 (Zajęcia 01–03): Setup CAM, Cavity Mill, Rest Milling z 3D IPW i Narzędzie odniesienia',
      goal: 'Opanowanie pełnego przygotowania pliku setup, definicji WORKPIECE i MCS_MILL, obróbki zgrubnej Cavity Mill oraz fundamentalnej różnicy między 3D IPW a Narzędziem odniesienia.',
      steps: [
        'Otwórz złożenie modelu z opcją „Zakres wczytywania = Wczytaj wszystkie komponenty” (Fully Load), a następnie utwórz nowy plik Wytwarzanie -> Ustawienia ogólne.',
        'W Widoku geometrii ustaw MCS_MILL centralnie na górnym licu przygotówki (oś +ZM ku górze!) z Płaszczyzną automatyczną = 2–10 mm.',
        'W WORKPIECE wskaż całą bryłę jako „Określ część” oraz Blok graniczny jako „Określ przygotówkę” (zatwierdź wymiary klawiszem Enter!).',
        'Pobierz frez D20 z biblioteki do POCKET_01 (po pobraniu kliknij Anuluj w pustym oknie kreatora!) i utwórz ręcznie frez D10 R1 w POCKET_02.',
        'Utwórz operację mill_contour -> Frezowanie matrycowe (Cavity Mill) w metodzie MILL_ROUGH, przelicz Vc i fz w Posuwy i obroty, a w Strategii włącz „Wygładzanie = Wszystkie przejścia” oraz „Przejścia otwarte = Naprzemienny kierunek”.',
        'Utwórz drugą operację Frezowanie resztek (Rest Milling) dla D10 R1: ustaw Bazowy -> Zakres -> Obiekt IPW = Użyj 3D i przenieś wszystkie zbędne operacje testowe do folderu „Nieużywane elementy”!',
        'Sprawdź mapę kolorów naddatku przez „Widok 3D IPW -> Analizuj IPW” oraz przetestuj wyciąganie ukrytego parametru „Narzędzie odniesienia” przez Opcje -> Inne -> Dostosuj okno dialogowe.'
      ]
    },
    {
      id: 'lab-nx-04-07-09',
      track: 'NX CAM 2412',
      title: 'Moduł 2 (Zajęcia 04, 07, 09): Wykańczanie 3D — Z-Level, Konturowanie obszaru (Krótki/Długi frez) i Naroża',
      goal: 'Kompletna metodyka obróbki złożonych gniazd formowych: podział wg kąta stromości, menedżer Regionów obróbki i domiar promieni wewnętrznych.',
      steps: [
        'Ukryj przygotówkę w Nawigatorze części (Ctrl+B), aby nie blokowała wyboru ścianek modelu przy wykańczaniu!',
        'W operacji „Obróbka warstwicowa profilu – strome” (Z-Level) wybierz wewnętrzne ścianki gniazda regułą „Ścianki styczne”. Przetestuj tryb dzielony (Tylko strome > 30°) oraz tryb pełny (Zakres stromości = Brak + Poziomy = Optymalnie + Obróbka między poziomami = Tak).',
        'W operacji „Konturowanie obszaru” (Area Mill) z krótkim sztywnym frezem wejdź w Geometria -> Regiony obróbki -> Utwórz listę regionów i odznacz regiony z czerwoną ikoną kolizji oprawki.',
        'Skopiuj operację, przypisz długi frez i w oknie Regiony obróbki ustaw „Źródło regionu -> Utwórz z = Importuj”, aby obrobić wyłącznie odrzucone wcześniej głębokie strefy!',
        'Dodaj operację „Frezowanie naroży – Narzędzie odniesienia” mniejszym frezem (np. R2.5 po R6), wskazując poprzedni frez wykańczający jako Narzędzie odniesienia.'
      ]
    },
    {
      id: 'lab-nx-05-06-08',
      track: 'NX CAM 2412',
      title: 'Moduł 3 (Zajęcia 05, 06, 08): Planowanie, Dno i ścianka, Ochrona łap, Fazowanie i Otwory FBM',
      goal: 'Pewne programowanie części pryzmatycznych 2.5D zamocowanych łapami na stole oraz automatyczne rozpoznawanie i optymalizacja kolejności otworów.',
      steps: [
        'W WORKPIECE zdefiniuj wszystkie śruby i łapy mocujące jako „Geometria obiektów chronionych”, a w operacjach ustaw Naddatek od obiektów chronionych = 3–5 mm.',
        'W operacji Planowania (Frezowanie ścianek – Zig Zag) ODZNACZ dziedziczenie naddatku dna z metody MILL_ROUGH i wpisz Naddatek od dna = 0 mm!',
        'Rozdziel obróbkę wykańczającą kieszeni: w „Dno i ścianka boczna” zostaw 1 mm na ściance, a w „Ścianka boczna profilu 2D z dnem” zostaw 0.1 mm nad dnem, aby nie porysować gotowej płaszczyzny.',
        'W operacji fazowania (Poprzednie fazy modelowane 3D) podziel dużą fazę na warstwy (Głębokość = 2 mm, Dodatkowe przejścia = 1) i zweryfikuj brak kolizji czubka fazownika z dnem.',
        'W Nawigatorze cech CAM uruchom Wyszukaj cechy (HOLES, STEPS) -> Cechy grupy, a w operacji Wiercenia zoptymalizuj sekwencję przejazdów (Najkrótsza ścieżka / Kierunek główny XM + Zygzak).'
      ]
    },
    {
      id: 'lab-sinu-mill',
      track: 'Sinumerik & ShopMill',
      title: 'Moduł 4 (Instrukcje 1–4): Frezowanie ISO G-code (CR=, G41/G42, D1/D2), Cykle MCALL i ShopMill',
      goal: 'Swobodne programowanie frezarek Sinumerik zarówno w czystym kodzie ISO z cyklami, jak i w dialogowym środowisku ShopMill.',
      steps: [
        'Zbuduj bezpieczny nagłówek programu frezarskiego `G40 G90 G17 G54 G71` i przetestuj łuki z promieniem `CR=+20` (≤180°) oraz `CR=-20` (>180°).',
        'Zaprogramuj obrys zewnętrzny z kompensacją lewostronną `G41`: pamiętaj o włączeniu i wyłączeniu `G40` w prostoliniowym ruchu G0/G1 oraz stycznym dojściu i odejściu od zarysu!',
        'Wykorzystaj dwa rejestry korekcji `D1` (naddatek +0.2 mm) i `D2` (0.0 mm) w tabeli zużycia do wykonania obróbki zgrubnej i wykańczającej tym samym podprogramem konturu.',
        'Zastosuj wywołanie modalne `MCALL CYCLE83(...)` w połączeniu z szykiem otworów na okręgu `HOLES2(...)` oraz sztywnym gwintowaniem `CYCLE84(...)` (zakończ zawsze pustym `MCALL`!).',
        'W ShopMill skonfiguruj Nagłówek [P], gniazdo prostokątne z helikalnym zagłębianiem oraz wyspę o dowolnym zarysie (pamiętaj o obowiązkowej kolejności: 1. kontur półfabrykatu -> 2. kontur wyspy -> 3. Mill spigot!).'
      ]
    },
    {
      id: 'lab-sinu-turn',
      track: 'Sinumerik & ShopTurn',
      title: 'Moduł 5 (Instrukcje 5–6): Toczenie wałka wielostopniowego w G-code oraz kompletny proces ShopTurn',
      goal: 'Opanowanie stałej prędkości skrawania G96 z limitem obrotów, doboru noży 80°/35° oraz obróbki konturu, resztek i gwintu w ShopTurn.',
      steps: [
        'W kodzie tokarskim ustaw płaszczyznę `G18`, posuw `G95 [mm/obr]` oraz stałą prędkość skrawania `G96 S220` wraz z obowiązkowym ograniczeniem `LIMS=3000` (lub `G26 S3000`)!',
        'Splanuj czoło wałka przejeżdżając za oś obrotu do `X = -1.6 mm` (co najmniej 2× promień naroża płytki), aby usunąć wypustkę w osi.',
        'W ShopTurn wypełnij Nagłówek programu (średnica `XA`, czoło `ZA=+1`, szczęki `ZB`, bezpieczny punkt wymiany `XT/ZT` i limit `S1`).',
        'Narysuj kontur `K1` z podcięciem w edytorze konturu i zepnij go klamrą z 3 blokami: 1) `Stock removal ∇` nożem 80° (`Relief cuts = No`), 2) `Cut resid. stock ∇` nożem 35° (`Relief cuts = Yes`), 3) `Stock removal ∇∇∇` wykańczającym.',
        'Dodaj gwint zewnętrzny `Thread long.` (PAMIĘTAJ: przełącz `Alternat.` na stałe obroty `S [rpm]`, wybierz `DEGRESSIVE` i kąt wcinania `29°`!) oraz otwór osiowy `Drilling centric`.'
      ]
    }
  ];

  const QUIZ_QUESTIONS = [
    {
      id: 'q1',
      category: 'NX CAM',
      q: 'Czym różni się opcja „Narzędzie odniesienia” (Reference Tool) od „Obiekt IPW = Użyj 3D” podczas obróbki resztek w NX CAM?',
      options: [
        'Narzędzie odniesienia analizuje tylko teoretyczne naroża geometryczne, do których nie zmieściła się średnica większego frezu, natomiast 3D IPW śledzi rzeczywisty stan materiału pozostały po poprzednich operacjach w Widoku programu.',
        'Obie opcje działają identycznie, różnią się tylko nazwą w nowym i starym interfejsie NX.',
        'Narzędzie odniesienia wymaga wcześniejszego wygenerowania operacji zgrubnej, a 3D IPW działa bez żadnych wcześniejszych operacji.',
        'Użyj 3D działa wyłącznie dla wiercenia otworów.'
      ],
      correct: 0,
      explanation: 'Dokładnie tak (Zajęcia 02 i 03)! Narzędzie odniesienia nie wie, czy poprzedni frez był np. za krótki i w ogóle nie wszedł do głębokiej kieszeni — od śledzenia realnej bryły półfabrykatu jest 3D IPW!'
    },
    {
      id: 'q2',
      category: 'NX CAM',
      q: 'Dlaczego po utworzeniu operacji Planowania w metodzie MILL_ROUGH w NX CAM często pozostaje niesplanowany 1 mm materiału na górze detalu?',
      options: [
        'Bo wybrano szyk ZigZag zamiast Wzdłuż części.',
        'Ponieważ metoda MILL_ROUGH narzuca domyślny naddatek zgrubny na całej części — należy odznaczyć „Zastosuj taki sam naddatek końcowy od dna jak dla części” i wpisać Naddatek od dna = 0 mm.',
        'Ponieważ oś +ZM jest skierowana w górę.',
        'Bo nie włączono korekcji promienia G41.'
      ],
      correct: 1,
      explanation: 'Klasyczna pułapka z Zajęć 05! Metoda MILL_ROUGH przekazuje operacji niezerowy naddatek części — przy planowaniu na wymiar gotowy trzeba wyzerować naddatek dna.'
    },
    {
      id: 'q3',
      category: 'NX CAM',
      q: 'Gdzie w nowym interfejsie Siemens NX 2412 odkryjesz parametry ukryte domyślnie w szablonie okna operacji (np. „Narzędzie odniesienia” w Cavity Mill)?',
      options: [
        'Nie da się ich odkryć — trzeba pisać własny postprocesor.',
        'W Nawigatorze części -> Właściwości bryły.',
        'W drzewku okna operacji: Opcje -> Inne -> Dostosuj okno dialogowe (lub wpisując nazwę w polu Wyszukaj na górze drzewka).',
        'W oknie MCS_MILL -> Płaszczyzna bezpieczna.'
      ],
      correct: 2,
      explanation: 'W NX 2412 służy do tego funkcja Dostosuj okno dialogowe (Customize Dialog) w węźle Opcje oraz wyszukiwarka parametrów na samej górze Eksploratora!'
    },
    {
      id: 'q4',
      category: 'Sinumerik',
      q: 'Która zasada dotycząca kompensacji promienia narzędzia G41/G42 w sterowaniu Sinumerik jest BEZWZGLĘDNIE prawdziwa?',
      options: [
        'Kompensację G41 najlepiej włączać bezpośrednio w bloku interpolacji kołowej G02 lub G03.',
        'Włączanie (G41/G42) oraz wyłączanie (G40) kompensacji wolno programować WYŁĄCZNIE w bloku ruchu prostoliniowego G00 lub G01 na odcinku pomocniczym ze stycznym wejściem w zarys.',
        'Funkcja G40 włącza kompensację lewostronną.',
        'Przy G41 nie trzeba podawać numeru korektora D.'
      ],
      correct: 1,
      explanation: 'Próba włączenia lub wyłączenia G41/G42 w łuku G2/G3 wywołuje natychmiastowy Alarm 10750 w Sinumeriku, a brak stycznego dojścia powoduje podcięcie naroża detalu!'
    },
    {
      id: 'q5',
      category: 'Sinumerik',
      q: 'Jak w kodzie Sinumerika zapisać łuk kołowy zgodny z ruchem wskazówek zegara (G2) o promieniu 25 mm, którego kąt rozwarcia jest WIĘKSZY niż 180°?',
      options: [
        'G2 X... Y... CR=25',
        'G2 X... Y... CR=-25',
        'G2 X... Y... R+25',
        'Nie można zapisać żadnego łuku powyżej 90° w jednym bloku.'
      ],
      correct: 1,
      explanation: 'Dla łuków o kącie wewnętrznym > 180° (aż do niepełnych 360°) w Sinumeriku przed wartością promienia CR= należy postawić znak MINUS (CR=-25)! Pełny okrąg 360° zapisujemy przez I, J.'
    },
    {
      id: 'q6',
      category: 'Sinumerik & Toczenie',
      q: 'Którego zestawu komend należy OBOWIĄZKOWO użyć podczas toczenia gwintu (CYCLE97 / Thread long.) oraz wiercenia osiowego (X=0) na tokarce CNC?',
      options: [
        'Stała prędkość skrawania G96 bez limitu obrotów.',
        'Stała prędkość obrotowa wrzeciona G97 [obr/min] (zakaz używania G96!).',
        'Posuw szybki G00 z wyłączonym wrzecionem M05.',
        'Płaszczyzna G19.'
      ],
      correct: 1,
      explanation: 'Przy wierceniu w X=0 funkcja G96 rozkręciłaby wrzeciono do maksymalnych obrotów maszyny, a podczas gwintowania zmiana obrotów zniszczyłaby synchronizację skoku gwintu!'
    },
    {
      id: 'q7',
      category: 'ShopMill / ShopTurn',
      q: 'Do czego służy klawisz boczny „Alternat.” (↻) podczas edycji zabiegów w systemach ShopMill i ShopTurn?',
      options: [
        'Kasuje cały program z pamięci NC.',
        'Przełącza dostępne warianty i jednostki w aktywnym polu (np. abs ↔ inc, mm/ostrze ↔ mm/min, V [m/min] ↔ S [rpm], ∇ ↔ ∇∇∇, R ↔ FS).',
        'Uruchamia fizyczny ruch wrzeciona.',
        'Zmienia język całego systemu Windows.'
      ],
      correct: 1,
      explanation: 'Klawisz Alternat. (lub klawisz SELECT na klawiaturze SinuTrain) przełącza wszystkie alternatywne tryby wymiarowania i jednostek w bieżącym polu maski!'
    },
    {
      id: 'q8',
      category: 'Obróbka Skrawaniem',
      q: 'Jaka powinna być średnica wiertła pod gwint NACINANY gwintownikiem M12×1.75 oraz pod gwint WYGNIATANY M12×1.75?',
      options: [
        '12.0 mm dla obu metod.',
        'Około Ø10.2 mm pod gwintownik skrawający (D - P) oraz około Ø11.2 mm pod gwintowygniatak (D - 0.45·P).',
        'Ø11.2 mm pod skrawający i Ø10.2 mm pod wygniatak.',
        'Ø8.5 mm dla obu metod.'
      ],
      correct: 1,
      explanation: 'Gwintownik skrawający wycina wiór (otwór = średnica wewnętrzna gwintu ≈ D - P = 10.25 mm), natomiast wygniatak plastycznie wypiętrza materiał wierzchołków z boków, więc wymaga znacznie większego otworu (~11.2 mm)!'
    },
    {
      id: 'q9',
      category: 'Obróbka Skrawaniem',
      q: 'Co oznacza kod płytki tokarskiej „CCGT 09T304-AM” (np. z Przewodnika NT do obróbki stopu aluminium PA6)?',
      options: [
        'Płytka kwadratowa ujemna dwustronna z promieniem 0.8 mm do żeliwa.',
        'Płytka rombowa 80° (C), dodatnia z kątem przyłożenia 7° (C), precyzyjnie szlifowana w klasie G, mocowana śrubą stożkową (T), krawędź ~9 mm, grubość 3.97 mm, promień naroża 0.4 mm, ostra geometria do aluminium.',
        'Wiertło składane o średnicy 9 mm.',
        'Frez walcowy monolityczny VHM.'
      ],
      correct: 1,
      explanation: 'C = romb 80°, C = kąt przyłożenia 7°, G = szlifowana tolerancja (bardzo ostra krawędź), T = otwór pod śrubę + jednostronny łamacz, 09 = wielkość, T3 = 3.97 mm, 04 = promień 0.4 mm!'
    },
    {
      id: 'q10',
      category: 'Obróbka Skrawaniem',
      q: 'Dlaczego pod wiertło monolityczne VHM o kącie wierzchołkowym 140° NIE zaleca się wcześniejszego nawiercania nawiertakiem 90°?',
      options: [
        'Ponieważ kąt 90° jest mniejszy niż 140°, przez co kruche naroża zewnętrzne wiertła VHM uderzają w pochyłą ściankę stożka jako pierwsze (zanim ścin zdąży się wycentrować) i ulegają wykruszeniu!',
        'Ponieważ nawiertak 90° nie mieści się w magazynie narzędzi.',
        'Ponieważ wiertła VHM wymagają lewych obrotów M04.',
        'Nawiertak 90° jest zawsze obowiązkowy przed każdym wiertłem VHM.'
      ],
      correct: 0,
      explanation: 'Pod wiertła VHM 140° albo wiercimy od razu w pełny splanowany materiał (krótkie sztywne wiertło VHM centruje się samo!) i fazujemy otwór PO wierceniu, albo używamy nawiertaka centrującego o kącie ≥ 142°!'
    },
    {
      id: 'q11',
      category: 'Oprawki i Badania (PP / Schunk)',
      q: 'Dlaczego w badaniach Politechniki Poznańskiej i Schunk frez VHM Ø10 zamocowany w oprawce HYDRAULICZNEJ osiągnął prawie 4-krotnie większą trwałość (314 min) niż w oprawce Weldon (80 min) oraz o ~47% większą niż w oprawce termoskurczowej (213 min)?',
      options: [
        'Ponieważ oprawka hydrauliczna zmniejsza obroty wrzeciona o połowę.',
        'Dzięki idealnej osiowości (< 3 µm bicia — wszystkie ostrza zbierają równą warstwę) ORAZ wysokiemu tłumieniu mikro-drgań przez zamkniętą komorę olejową (ξ ≈ 0.071 vs 0.017 w termicznej), co chroni kruche krawędzie VHM przed mikro-wykruszeniami.',
        'Ponieważ śruba boczna w Weldonie podaje chłodziwo przez środek frezu.',
        'Oprawka hydrauliczna ma największe bicie promieniowe, co łamie wiór.'
      ],
      correct: 1,
      explanation: 'Weldon wypycha chwyt frezu śrubą boczną (bicie ~20 µm → pracuje głównie 1 ostrze!), a monolityczna stal oprawki termicznej ma bardzo słabe tłumienie własne. Komora olejowa oprawki hydraulicznej tłumi drgania i zwraca swój zakup już po ~2.8 h skrawania!'
    },
    {
      id: 'q12',
      category: 'Stożki Wrzecionowe HSM',
      q: 'Co dzieje się ze standardowym jednopowierzchniowym stożkiem SK40 / BT40 (7:24) powyżej 14 000–18 000 obr/min i jak rozwiązuje to złącze HSK-A63 / HSK-E (DIN 69893)?',
      options: [
        'SK40 wysuwa się z wrzeciona w dół o 2 mm.',
        'Siła odśrodkowa rozszerza gniazdo wrzeciona i sprężyny wciągają pełny stożek SK40 głębiej w oś +Z (błąd głębokości i zakleszczanie), natomiast cienkościenny drążony stożek HSK rozszerza się razem z wrzecionem i opiera sztywno kołnierzem o czoło wrzeciona (styk dwupłaszczyznowy!).',
        'HSK nie posiada kontaktu czołowego z wrzecionem.',
        'SK40 jest o połowę lżejszy od HSK-A63.'
      ],
      correct: 1,
      explanation: 'Styk dwupłaszczyznowy w HSK (oraz w systemach Big-Plus i Coromant Capto) eliminuje poosiowe wciąganie oprawki w +Z, zapewnia powtarzalność < 2 µm i zwiększa siłę zacisku wraz ze wzrostem obrotów!'
    },
    {
      id: 'q13',
      category: 'Dekodery ISO Narzędzi',
      q: 'Co oznaczają kody wytaczaków tokarskich „A25T-PCLNR 12” oraz „E16R-SCLCR 09”?',
      options: [
        'A = wytaczak aluminiowy, E = wytaczak plastikowy.',
        'A25T = trzonek stalowy Ø25 mm z wewnętrznym kanałem chłodziwa (do ~4×D) pod płytkę ujemną CNMG 12 (κr=95°); E16R = trzonek pełnowęglikowy VHM Ø16 mm (do ~6×D) pod dodatnią płytkę CCMT 09 na śrubę Torx.',
        'Oba to oprawki zewnętrzne kwadratowe 25×25 mm.',
        'Są to oznaczenia gwintowników maszynowych.'
      ],
      correct: 1,
      explanation: 'Pierwsza litera wytaczaka określa materiał i sztywność trzonka: S = stalowy pełny, A = stalowy z chłodziwem (do 4×D), E/C = węglik spiekany VHM (3× wyższy moduł Younga, praca do 6×D), F = wytaczak antywibracyjny z tłumikiem (do 10–14×D)!'
    },
    {
      id: 'q14',
      category: 'Obróbka Ścierna (PN-ISO 525)',
      q: 'Która zasada doboru stopnia TWARDOŚCI ściernicy (np. J/K vs M/P w kodzie 99A 60 K 7 V) jest prawidłowa w warsztacie szlifierskim?',
      options: [
        'Im twardsza stal hartowana (>60 HRC), tym TWARDSZĄ ściernicę (R/T) należy założyć.',
        'Do szlifowania TWARDYCH stali hartowanych i dużych powierzchni styku dobieramy ściernicę MIĘKKĄ / średnio-miękką (np. H, J, K z białego elektrokorundu 99A lub CBN), aby stępione ziarna mogły się samoczynnie wykruszać i nie przypaliły detalu!',
        'Litera K oznacza wielkość ziarna w milimetrach.',
        'Ściernice diamentowe PKD są pierwszym wyborem do szlifowania miękkiej stali S235.'
      ],
      correct: 1,
      explanation: 'Twardość ściernicy to siła trzymania ziarna przez spoiwo (a nie twardość samego ziarna!). W bardzo twardej stali ziarno szybko tępi się na czubku — zbyt twarde spoiwo nie wypuści tępego ziarna, co wywoła tarcie i przypalenie szlifierskie!'
    },
    {
      id: 'q15',
      category: 'Geometria Ostrza (PN-ISO 3002-1)',
      q: 'Co dzieje się z roboczymi kątami ostrza podczas toczenia zewnętrznego, gdy wierzchołek noża zostanie zamocowany POWYŻEJ osi obrotu wałka (+Δh)?',
      options: [
        'Kąty robocze nie zależą od wysokości ustawienia noża.',
        'Roboczy kąt natarcia γ_oe rośnie, natomiast roboczy kąt przyłożenia α_oe MALEJE o kąt τ (sin τ = 2·Δh / D) — przy małej średnicy wałka grozi to zejściem α_oe do zera i silnym tarciem powierzchni przyłożenia o wałek!',
        'Roboczy kąt przyłożenia rośnie dwukrotnie.',
        'Wałek przestaje się obracać.'
      ],
      correct: 1,
      explanation: 'Na małych średnicach (np. Ø10 mm) podniesienie ostrza zaledwie o +0.6 mm powyżej osi odchyla płaszczyznę roboczą aż o ~6.9° — w płytce o αo = 7° kąt przyłożenia znika niemal całkowicie!'
    },
    {
      id: 'q16',
      category: 'Metrologia Warstwy Wierzchniej (SGP)',
      q: 'Jaką strukturę profilu chropowatości powinna mieć dobrze wyhonowana gładź tulei cylindrowej lub powierzchnia ślizgowa pod panewkę wg krzywej Abbotta-Firestone’a (ISO 13565-2)?',
      options: [
        'Dodatnią skośność Rsk > 0 (wysokie ostre szczyty Rpk) i zerowe Rvk.',
        'Ujemną skośność Rsk < 0 (profil płaskowyżowy plateau): bardzo małe Rpk (brak ostrych szczytów do starcia), niski stabilny rdzeń Rk oraz wyraźne Rvk (głębokie wąskie rysy stanowiące zasobniki oleju smarowego!).',
        'Wystarczy zmierzyć samo Ra — profil nie ma znaczenia.',
        'Kierunkowość promieniową R.'
      ],
      correct: 1,
      explanation: 'Dwa profile o identycznym Ra = 0.8 µm mogą zachowywać się skrajnie różnie! Profil plateau (Rsk < 0, małe Rpk, duże Rvk) zapewnia natychmiastową nośność bez zacierania i trwały film olejowy.'
    },
    {
      id: 'q17',
      category: 'Pomiary Warsztatowe (ISO 4288)',
      q: 'Jaki odcinek elementarny lr (filtr odcięcia λc) oraz odcinek pomiarowy ln należy ustawić na profilografometrze warsztatowym przy pomiarze typowej powierzchni po toczeniu/frezowaniu wykańczającym o wymaganym Ra = 0.8 µm lub Ra = 1.6 µm?',
      options: [
        'λc = 0.08 mm, ln = 0.4 mm.',
        'λc = 0.80 mm oraz odcinek pomiarowy ln = 4.00 mm (5 × 0.8 mm; droga przesuwu igły lt ≈ 4.8 mm).',
        'λc = 8.0 mm, ln = 40 mm.',
        'Dowolny odcinek — wynik Ra nie zależy od filtru λc.'
      ],
      correct: 1,
      explanation: 'Wg normy PN-EN ISO 4288 dla całego przedziału 0.1 < Ra ≤ 2.0 µm (oraz 0.5 < Rz ≤ 10 µm) obowiązuje filtr λc = 0.8 mm i długość oceny ln = 4.0 mm! Dla Ra > 2.0 do 10 µm przełączamy na λc = 2.5 mm (ln = 12.5 mm).'
    },
    {
      id: 'q18',
      category: 'Obróbka Otworów H7',
      q: 'Jaka powinna być średnica wiertła przed rozwiertakiem maszynowym w stali pod dokładny otwór pasowany Ø10 H7 (+0.015 / 0)?',
      options: [
        'Ø9.98 mm (zostawiamy tylko 0.02 mm na średnicy, żeby rozwiertak miał lekko).',
        'Ø9.80 mm (naddatek 0.20 mm na średnicy, czyli 0.10 mm na stronę) — zbyt mały naddatek (< 0.05 mm) powoduje sprężyste wygniatanie i tarcie zamiast skrawania, niszcząc tolerancję H7!',
        'Ø8.50 mm (1.5 mm naddatku).',
        'Ø10.00 mm.'
      ],
      correct: 1,
      explanation: 'Dla zakresu Ø5–10 mm w stali prawidłowy naddatek na rozwiercanie wynosi 0.15–0.20 mm na średnicy (wiertło Ø9.8 mm), prędkość skrawania ~50% prędkości wiercenia, a posuw 2× większy!'
    },
    {
      id: 'q19',
      category: 'Głębokie Wiercenie (Gundrilling)',
      q: 'Które działanie podczas głębokiego wiercenia jednoostrzowym wiertłem lufowym ( np. Ø8 na głębokość 200 mm, L = 25×D ) spowoduje NATYCHMIASTOWE złamanie narzędzia?',
      options: [
        'Włączenie maksymalnych obrotów roboczych (np. 4500 obr/min) PRZED wprowadzeniem końcówki wiertła lufowego do wcześniej wywierconego otworu pilotowego (1.5–2×D) lub użycie cyklu z pełnym wycofywaniem łamiącym wiór!',
        'Wjazd do otworu pilotowego na bardzo niskich obrotach / M05 i włączenie chłodziwa 70 bar przed rozpędzeniem wrzeciona.',
        'Wiercenie jednym ciągłym ruchem posuwowym G01 do pełnej głębokości.',
        'Zatrzymanie wrzeciona przed wyjazdem z głębokiego otworu.'
      ],
      correct: 0,
      explanation: 'Smukłe jednoostrzowe wiertło lufowe ma łysinki prowadzące, które stabilizują je dopiero wewnątrz otworu pilotowego! Rozkręcenie długiego wiertła na pełne obroty w powietrzu powoduje natychmiastowe wyboczenie („efekt bicza”).'
    },
    {
      id: 'q20',
      category: 'Trwałość Ostrza i Ekonomika (Taylor)',
      q: 'Który parametr skrawania wg uogólnionego wzoru Taylora (reguła wykładników ok. 4 : 2 : 1) NAJSILNIEJ skraca okres trwałości ostrza T i w jakiej kolejności należy podnosić parametry, aby zwiększyć wydajność objętościową Q przy minimalnym zużyciu narzędzia?',
      options: [
        'Najsilniej zużywa głębokość ap; należy zawsze maksymalizować obroty Vc.',
        'Najsilniej skraca trwałość prędkość skrawania Vc (2× wyższe Vc skraca życie węglika ok. 16-krotnie!); dlatego dla wzrostu wydajności Q najpierw zwiększamy ap, w drugiej kolejności posuw f, a na końcu dobieramy Vc w przedziale ekonomicznym [Vc_EK .. Vc_w].',
        'Wszystkie trzy parametry (Vc, f, ap) wpływają na trwałość identycznie.',
        'Wzrost posuwu zawsze obniża temperaturę i wydłuża trwałość 10-krotnie.'
      ],
      correct: 1,
      explanation: 'We wzorze Taylora T = C / (Vc^s · f^n · ap^l) dla węglików wykładniki wynoszą orientacyjnie s ≈ 4, n ≈ 2, l ≈ 1 — prędkość skrawania Vc generuje najwięcej ciepła na ostrzu!'
    },
    {
      id: 'q21',
      category: 'Wyważanie HSM (ISO 1940-1)',
      q: 'Jak zmienia się niszcząca łożyska wrzeciona siła odśrodkowa od niewyważenia oprawki, gdy zwiększymy obroty wrzeciona 3-krotnie (np. z 6 000 do 18 000 obr/min)?',
      options: [
        'Rośnie 3-krotnie.',
        'Rośnie aż 9-KROTNIE (proporcjonalnie do kwadratu prędkości obrotowej n²!), dlatego powyżej 15 000 obr/min wymagane jest wyważenie całego zespołu narzędziowego co najmniej w klasie G2.5.',
        'Nie zmienia się.',
        'Maleje o połowę dzięki efektowi żyroskopowemu.'
      ],
      correct: 1,
      explanation: 'Siła odśrodkowa F = U · ω² rośnie z kwadratem obrotów! Niewyważony Weldon (70 g·mm), który przy 6 000 rpm generuje ~28 N, przy 18 000 rpm uderza w łożyska wrzeciona siłą ponad 250 N (25 kg) 300 razy na sekundę!'
    },
    {
      id: 'q22',
      category: 'Warstwa Wierzchnia i Naprężenia',
      q: 'Jaki rodzaj naprężeń własnych w warstwie wierzchniej po obróbce PODNOSI wytrzymałość zmęczeniową wałów i jaki zabieg technologiczny je wprowadza?',
      options: [
        'Naprężenia rozciągające (+σ) po intensywnym szlifowaniu na sucho z przypaleniem.',
        'Naprężenia ŚCISKAJĄCE (-σ) wprowadzane na zimno przez nagniatanie toczne/ślizgowe lub kulowanie (shot-peening), które zamykają mikro-karby i opóźniają inicjację pęknięć zmęczeniowych (wzrost trwałości o 30–60%!).',
        'Biała warstwa przetopiona po elektrodrążeniu zgrubnym EDM.',
        'Naprężenia własne nie mają wpływu na pękanie zmęczeniowe.'
      ],
      correct: 1,
      explanation: 'Model cieplny (przegrzanie szlifierskie / tarcie tępego ostrza) zostawia niebezpieczne naprężenia rozciągające (+σ) i mikropęknięcia, natomiast model mechaniczny na zimno (nagniatanie, kulowanie) tworzy ochronny płaszcz naprężeń ściskających (-σ)!'
    }
  ];

  window.CNCData = window.CNCData || {};
  window.CNCData.training = {
    labs: TRAINING_LABS,
    quiz: QUIZ_QUESTIONS
  };
})();
