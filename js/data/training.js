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
    }
  ];

  window.CNCData = window.CNCData || {};
  window.CNCData.training = {
    labs: TRAINING_LABS,
    quiz: QUIZ_QUESTIONS
  };
})();
