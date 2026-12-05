/* ==========================================================================
   SHOPMILL & SHOPTURN — KOMPLETNY PRZEWODNIK PO OKIENKACH I PARAMETRACH WOP
   Na podstawie Instrukcji 4 (ShopMill), Instrukcji 6 (ShopTurn) oraz
   nowoczesnego interfejsu Sinumerik Operate w SinuTrain.
   ========================================================================== */
(function () {
  const COMMON_WOP_CONCEPTS = {
    intro: 'Programowanie warsztatowe WOP (Workshop Oriented Programming) w systemach **ShopMill** (frezarki) i **ShopTurn** (tokarki) łączy prostotę pracy bezpośrednio przy pulpicie maszyny z mocą systemów CAM. Zamiast pisać surowe kody G, budujesz plan obróbki z **graficznych bloków technologicznych** powiązanych klamrami (np. definicja konturu + obróbka zgrubna `∇` + resztki + wykańczająca `∇∇∇`).',
    structure: [
      { step: '1. Nagłówek programu [P]', desc: 'Zawsze pierwszy blok programu! Definiujesz w nim układ współrzędnych (`G54..G57`), jednostki (`mm`/`inch`), kształt i wymiary półfabrykatu (`Blank` — od razu widoczny w symulacji 3D!), płaszczyznę bezpiecznego wycofania (`RP` / `XRA, ZRA`), odstęp bezpieczeństwa (`SC`) oraz kierunek obróbki (współbieżny/przeciwbieżny) lub limit obrotów wrzeciona (`S1` w ShopTurn).' },
      { step: '2. Ciało programu (Bloki zabiegów i Klamry)', desc: 'Sekwencja zabiegów wybieranych z dolnego paska menu. Każdy blok pokazuje z lewej strony ikonę graficzną, klamrę spinającą kontur z jego obróbkami, numer bloku, nazwę zabiegu, symbol rodzaju obróbki (**`∇`** = zgrubna, **`∇∇∇`** = wykańczająca, **`∇∇∇ wall`** = wykańczanie ścianek, **fazka**) oraz podsumowanie narzędzia `T` i posuwu `F`.' },
      { step: '3. Koniec programu [END]', desc: 'Zamyka program i zawiera parametr powtórzeń (np. `N=1`, a na tokarce z podajnikiem pręta możliwość zapętlenia wykonania zadanej serii sztuk).' }
    ],
    softkeys: [
      { key: '✓ Accept (OK)', desc: 'Zatwierdza wpisane dane w okienku. Przycisk staje się aktywny TYLKO wtedy, gdy wszystkie pola zostały wypełnione poprawnie formalnie!' },
      { key: '↻ Alternat. (Wybór)', desc: 'NAJWAŻNIEJSZY KLAWISZ W SHOPMILL / SHOPTURN! Przełącza wariant lub jednostkę w aktualnie podświetlonym polu: np. `abs` ↔ `inc` (absolutnie / przyrostowo), `mm/ostrze` ↔ `mm/min`, prędkość skrawania `V [m/min]` ↔ obroty `S [obr/min]`, `∇` ↔ `∇∇∇`, kierunek łuku CW ↔ CCW, zaokrąglenie `R` ↔ faza `FS`!' },
      { key: '✗ Abort (Anuluj)', desc: 'Odrzuca zmiany w bieżącym okienku i wraca do drzewa kroków programu.' },
      { key: 'i / HELP', desc: 'Zmienia styl dynamicznego schematu graficznego po lewej stronie ekranu lub otwiera pełny opis aktualnego pola.' }
    ]
  };

  // ==================== SHOPMILL (FREZOWANIE WARSZTATOWE) ====================
  const SHOPMILL_WINDOWS = [
    {
      id: 'sm-header',
      tab: 'Nagłówek [P]',
      title: '1. Nagłówek programu ShopMill (Program Header)',
      subtitle: 'Półfabrykat, baza G54, płaszczyzna retrakcji RP, odległość bezpieczeństwa SC i współbieżność',
      whenToUse: 'Otwiera się automatycznie przy tworzeniu nowego programu typu ShopMill (późniejsza edycja: ustaw kursor na pierwszym bloku `P` i wciśnij `Enter` lub strzałkę `→`).',
      fields: [
        { param: 'WO (Work Offset)', unit: 'G54..G59', desc: 'Wybór aktywnego układu współrzędnych przedmiotu (zmiana klawiszem `Alternat.`). Obok wybierasz jednostkę `mm` lub `inch`.' },
        { param: 'Blank (Półfabrykat)', unit: 'Block / Cylinder / Pipe / Centered', desc: 'Kształt przygotówki do symulacji 3D. Dla kostki (`Block`) dwa sposoby wymiarowania: **1) Deviation / Wymiary**: narożnik minimalny `(X0, Y0, Z0)` + wymiary `L` (długość X), `W` (szerokość Y), `H`/`Z1` (wysokość); **2) Corner point 2**: dwa przeciwległe narożniki `(X0,Y0,Z0)` i `(X1,Y1,Z1)`. W Sinumerik Operate dostępny też wygodny wariant **Centered** (środek symetrii XY)!' },
        { param: 'Tool axis', unit: 'Z (G17)', desc: 'Oś narzędzia — dla pionowego centrum frezarskiego zawsze `Z`.' },
        { param: 'RP (Retract Plane)', unit: 'mm (abs)', desc: 'Współrzędna Z płaszczyzny bezpiecznej (np. `20.00 abs` lub `50.00 abs`), powyżej której narzędzie może bezpiecznie przelatywać ruchem szybkim G0 nad detalem i mocowaniem.' },
        { param: 'SC (Safety Clearance)', unit: 'mm (inc)', desc: 'Odległość bezpieczeństwa (bez znaku, np. `2.00 inc`) — na tej odległości przed materiałem ruch szybki G0 przechodzi w ruch roboczy G1.' },
        { param: 'Machining sense', unit: 'Down-cut / Up-cut', desc: 'Globalny kierunek frezowania w całym programie: **`Down-cut`** = **współbieżnie** (zalecane na wszystkich obrabiarkach CNC!), **`Up-cut`** = przeciwbieżnie.' },
        { param: 'Retract pos. patt.', unit: 'to RP / Optimized', desc: 'Zachowanie narzędzia przy przejściach między otworami w szyku: `to RP` podnosi za każdym razem na `RP`; `Optimized` przejeżdża nisko nad powierzchnią na odległości `SC` (szybciej, o ile między otworami nie ma wystających wysp!).' }
      ]
    },
    {
      id: 'sm-face-pocket-spigot',
      tab: 'Milling (Frezowanie standardowe)',
      title: '2. Planowanie, Gniazda prostokątne/okrągłe, Czopy (Spigot) i Rowki',
      subtitle: 'Zakładka Milling -> Face milling / Pocket (Rectang., Circ.) / Spigot / Slot / Engraving',
      whenToUse: 'Szybka obróbka typowych cech geometrycznych 2.5D bez konieczności rysowania konturu: planowanie czoła, kieszenie prostokątne i okrągłe, wyspy zewnętrzne, fasolki oraz grawerowanie napisów.',
      fields: [
        { param: 'T, D, F, V/S', unit: 'Narzędzie i parametry', desc: '`T` = wybór narzędzia z tabeli przyciskiem bocznym `Tools`; `D` = korektor (`D1`); `F` = posuw przełączany `Alternat.` między **[mm/tooth]** (posuw na ostrze — ShopMill sam pomnoży przez z i obroty!) a `[mm/min]`; `V` / `S` = prędkość skrawania **[m/min]** lub obroty `[rpm]`!' },
        { param: 'Machining (Rodzaj obróbki)', unit: '∇ / ∇∇∇ / ∇∇∇ wall / Chamfer', desc: '• **`∇`** = zgrubna (wybiera materiał do naddatków `UXY` i `UZ`), • **`∇∇∇`** = wykańczająca dna i boków, • **`∇∇∇ wall`** = wykańczanie samych ścianek bocznych, • **`Chamfer`** = automatyczne załamanie górnej krawędzi gniazda fazownikiem (`FS` szerokość fazy, `ZFS` zagłębienie stożka)!' },
        { param: 'Single pos. / Position pattern', unit: '1 szt. lub Szyk pozycji', desc: '`Single position` = podajesz `(X0, Y0, Z0)` gniazda tutaj; `Position pattern` = ukrywa X0/Y0 i łączy gniazdo klamrą z kolejnym blokiem szyku pozycji (np. 4 identyczne gniazda w narożnikach płyty!).' },
        { param: 'W, L, R, α0, Z0, Z1 (lub Ø dla okrągłej)', unit: 'Wymiary gniazda', desc: '`W` = szerokość (Y), `L` = długość (X), `R` = promień naroży (musi być ≥ R frezu, zalecane > R frezu!), `α0` = kąt skręcenia gniazda, `Z0` = góra gniazda (`0 abs`), `Z1` = głębokość gniazda (np. `15 inc` bez minusa lub `-15 abs` — patrz na `abs`/`inc`!). Punkt wymiarowania gniazda wybierasz w środku lub jednym z 4 narożników.' },
        { param: 'DXY i DZ', unit: '% średnicy / mm', desc: '`DXY` = maksymalna szerokość skrawania `ae` (klawiszem `Alternat.` wpiszesz wygodnie np. `50%` średnicy frezu albo `8 mm`!). `DZ` = maksymalna głębokość jednego poziomu Z (`ap`, np. `4 mm`).' },
        { param: 'UXY i UZ', unit: 'mm', desc: '`UXY` = naddatek wykańczający na ściankach bocznych (np. `0.3 mm`), `UZ` = naddatek na dnie gniazda (np. `0.15 mm`).' },
        { param: 'Insertion (Zagłębianie w materiał)', unit: 'Helical / Oscilat. / Centric', desc: '• **`Helical` (zalecane!)**: po linii śrubowej — podajesz skok `EP` [mm/obrót] i promień helisy `ER` (< R frezu). • **`Oscilat.`**: rampa skośna wahadłowa o maksymalnym kącie `EW` [°]. • **`Centric`**: pionowo w środek z posuwem `FZ` (najlepsze, gdy wcześniej nawierciłeś otwór startowy w tym samym punkcie!).' },
        { param: 'Solid mach. / Remachining', unit: 'Complete vs Powtórne resztki', desc: '`Complete mach.` wybiera cały materiał od pełnej kostki; `Remachining` zbiera tylko naroża pozostałe po większym frezie lub odlewie (podajesz wymiary wstępnego wybrania `AZ, W1, L1`).' }
      ]
    },
    {
      id: 'sm-contour-milling',
      tab: 'Cont. mill. (Dowolny zarys)',
      title: '3. Obróbka dowolnego konturu: Edytor zarysu + Kieszeń, Wyspa (Spigot) i Ścieżka',
      subtitle: 'Zakładka Cont. mill. -> New contour -> Path milling / Mill pocket / Mill spigot + Residual material',
      whenToUse: 'Gdy kieszeń, występ (wyspa) lub obrys zewnętrzny ma nieregularny kształt złożony z prostych pod kątem, łuków stycznych, faz i zaokrągleń.',
      fields: [
        { param: 'ZASADA KOLEJNOŚCI DLA WYSPY (Mill spigot)!', unit: 'KRYTYCZNE!', desc: 'Aby obrobić wyspę o dowolnym kształcie (Instrukcja 4, rozdz. 4.4.2), MUSISZ zdefiniować pod sobą **DWA kontury w obowiązkowej kolejności**: **1. Kontur półfabrykatu** (granica zewnętrzna — nie może przecinać zarysu wyspy!), **2. Kontur wyspy**! Dopiero pod nimi wstawiasz blok `Mill spigot` (klamra automatycznie zepnie oba zarysy z obróbką!).' },
        { param: 'Edytor konturu (New contour)', unit: 'Punkt startowy + elementy ↓ ↔ ⤡ ↷', desc: 'Podajesz nazwę konturu (np. `K_ZEWN`, `WYSPA_1`) oraz punkt początkowy `(X, Y)`. Następnie dodajesz odcinki pionowe, poziome, ukośne (`α1` kąt do X, `α2` kąt do poprzedniego) i łuki (`Dir`, `R`, `X, Y`, `I, J`). Przycisk **`Tangent prev.elem`** wymusza idealną styczność do poprzedniego elementu! Gdy geometria ma 2 rozwiązania (linia ciągła i przerywana), wybierasz właściwe przyciskami **`Dialog select`** i **`Dialog accept`**!' },
        { param: 'Trans. to next element (R / FS)', unit: 'Zaokrąglenie lub Faza naroża', desc: 'Na końcu KAŻDEGO elementu konturu możesz wpisać promień zaokrąglenia `R` lub szerokość fazy `FS` (przełączane `Alternat.`) bez konieczności rysowania osobnego łuku czy skosu!' },
        { param: 'Path milling (Obróbka po ścieżce)', unit: 'G41 / G42 / Środkiem + Dojście/Odejście', desc: 'Jedzie wzdłuż otwartego lub zamkniętego konturu (z lewej, z prawej lub środkiem narzędzia) z wyborem stycznego dojścia i odejścia po ćwiartce okręgu (`Quadrant`), półokręgu (`Semicircle`) lub stycznej prostej (`Straight`)!' },
        { param: 'Pocket res.mat. / Spigot res.mat.', unit: 'Wybieranie resztek w narożach', desc: 'Automatycznie rozpoznaje materiał pozostawiony w ciasnych narożach konturu przez poprzednie większe narzędzie z bloku `Mill pocket` / `Mill spigot` i wycina wyłącznie niedostępne wcześniej promienie!' }
      ]
    },
    {
      id: 'sm-drilling-various',
      tab: 'Drilling & Strai./Circle & Various',
      title: '4. Wiercenie, Ruchy ręczne (Strai./Circle) i Powtórzenia/Transformacje (Various)',
      subtitle: 'Kompletowanie programu otworami, fazkami oraz transformacjami układu',
      whenToUse: 'Wiercenie, nawiercanie, gwintowanie i rozwiercanie powiązane klamrą z listą pozycji otworów (`Positions`) oraz przesunięcia/obroty wielu sztuk.',
      fields: [
        { param: 'Drilling + Positions (Klamra otworów)', unit: 'Zabieg + Szyk pozycji', desc: 'Najpierw wybierasz zabieg technologiczny (`Centering`, `Drilling / Reaming`, `Deep hole drilling`, `Tapping`, `Thread milling`), a zaraz pod nim blok `Positions` (pojedyncze punkty, rząd, siatka prostokątna, okrąg otworów + możliwość kliknięcia `Skip` dla pominięcia wybranego otworu w siatce!). Jeśli tym samym szykiem chcesz najpierw nawiercić, potem wywiercić i nagwintować: wstaw po kolei 3 bloki narzędziowe, a blok `Positions` umieść dopiero pod ostatnim z nich — klamra zepnie wszystkie 3 operacje na tych samych współrzędnych!' },
        { param: 'Strai. Circle (Ruchy pojedyncze)', unit: 'Tool + Straight / Circle / Polar', desc: 'Pozwala ręcznie zaprogramować dobieg i przejazd liniowy/łukowy wybranym narzędziem z korekcją promienia lub bez.' },
        { param: 'Various (Transformacje i Powtórzenia)', unit: 'Offset / Rotate / Mirror / Repeat', desc: 'Przesunięcie zera, obrót układu współrzędnych (np. powtórzenie kieszeni co 90° wokół środka detalu!) oraz kopiowanie z wykonaniem bloków od etykiety do etykiety.' }
      ]
    },
    {
      id: 'sm-swivel-islands-probe',
      tab: 'Zaawansowane ShopMill (3+2 / Sondy)',
      title: '5. Kieszenie z wieloma wyspami, Uchylna płaszczyzna 3+2 (Swivel plane) i Sondy w ShopMill',
      subtitle: 'Funkcje przemysłowe Sinumerik Operate (SW 4.7+ / ONE): obróbka 5-stronna i pomiary automatyczne',
      whenToUse: 'Obróbka skomplikowanych gniazd z wieloma występami, wiercenie/frezowanie na pochylonych ściankach (5-osiowa maszyna w trybie indeksowanym 3+2) oraz automatyczne bazowanie sondą dotykową.',
      fields: [
        { param: 'Wiele wysp w jednej kieszeni (Multiple Islands)', unit: 'Kontur kieszeni + do 12 konturów wysp!', desc: 'W nowoczesnym ShopMill pod jednym blokiem `New contour` (zarys zewnętrzny kieszeni) możesz dodać kolejno **wiele zamkniętych konturów wysp**, a następnie spiąć je wszystkie jedną klamrą z zabiegiem `Mill pocket` — sterownik sam obliczy ścieżkę omijającą wszystkie wyspy jednocześnie oraz dobierze miejsca zagłębień helikalnych!' },
        { param: 'Various -> Swivel plane (Uchylna płaszczyzna CYCLE800)', unit: 'Kąty obrotu X / Y / Z, Tryb osi po osi lub Rzutowanie', desc: 'Pozwala obrócić układ współrzędnych na pochyloną ściankę detalu (np. `Y = 30°`) i automatycznie pochylić kołyskę/głowicę 5-osiową! Poniżej tego bloku programujesz zwykłe kieszenie i otwory tak, jakby ścianka leżała całkiem płasko w XY! Na końcu odwołujesz pochylenie pustym blokiem `Swivel plane (Initial setting)`.' },
        { param: 'Meas. workpiece / Meas. tool (Pomiary w programie)', unit: 'Edge, Hole, Spigot, Rectangular spigot', desc: 'Pozwala wstawić bezpośrednio pomiędzy operacje ShopMill automatyczny pomiar kontrolny sondą 3D (np. korekcję zużycia frezu przed ostatnim przejściem wykańczającym gniazda pod łożysko!).' }
      ]
    }
  ];

  // ==================== SHOPTURN (TOCZENIE WARSZTATOWE) ====================
  const SHOPTURN_WINDOWS = [
    {
      id: 'st-header',
      tab: 'Nagłówek [P]',
      title: '1. Nagłówek programu ShopTurn (Program Header)',
      subtitle: 'Wałek/Rura, szczęki uchwytu ZB, punkt wymiany narzędzi XT/ZT oraz limit obrotów S1!',
      whenToUse: 'Pierwszy blok każdego programu tokarskiego ShopTurn (patrz wzorcowy program `ZADANIE6` z Instrukcji 6!).',
      fields: [
        { param: 'WO + Jednostki', unit: 'G54..G59, mm/inch', desc: 'Układ współrzędnych (zwykle `G54` w osi obrotu na gotowym czole wałka `Z=0`).' },
        { param: 'Blank (Półfabrykat: Cylinder / Pipe)', unit: 'XA, ZA, ZI, ZB (i XI dla rury)', desc: '• **`XA`**: średnica zewnętrzna surówki (np. `50.000 abs`), • **`ZA`**: czoło surówki (np. `+1.000 abs` = 1 mm naddatku do splanowania!), • **`ZI`**: całkowita długość surówki (np. `-60.000 abs`), • **`ZB`**: współrzędna Z czoła szczęk uchwytu tokarskiego (np. `-50.000 abs` — widoczne w symulacji jako obszar zakazany szczęk!).' },
        { param: 'Retract (XRA, ZRA)', unit: 'mm (inc / abs)', desc: 'Bezpieczne płaszczyzny wycofania dla ruchów szybkich G0 poza materiałem (najwygodniej przyrostowo `XRA = 2.0 inc`, `ZRA = 2.0 inc` od średnicy półfabrykatu!).' },
        { param: 'Tool change pt (XT, ZT)', unit: 'MCS lub WCS [mm]', desc: 'Bezpieczny punkt w przestrzeni maszyny, do którego głowica rewolwerowa odjeżdża przed każdym obrotem/zmianą narzędzia (np. `WCS: XT = 120 abs, ZT = 50 abs` — uwzględnij długość najdłuższego wiertła w głowicy!).' },
        { param: 'SC (Safety distance) i S1 (Speed limits)', unit: 'mm / rpm', desc: '`SC` = odstęp bezpieczeństwa przed materiałem (np. `1.0 inc`). **`S1` (`Speed limits`)** = MAKSYMALNE OBROTY WRZECIONA przy stałej prędkości skrawania (np. `3000` lub `4000 rpm`) — obowiązkowe zabezpieczenie przy planowaniu czoła do osi!' }
      ]
    },
    {
      id: 'st-straight-face',
      tab: 'Strai. Circle (Planowanie czoła)',
      title: '2. Wybór narzędzia i Planowanie czoła ruchem prostym (Strai. Circle)',
      subtitle: 'Jak poprawnie splanować czoło wałka w ShopTurn z przejściem za oś X = -0.5..-1.6 mm!',
      whenToUse: 'Klasyczny pierwszy krok obróbkowy w ShopTurn (np. bloki N10–N30 w `ZADANIE6` z Instrukcji 6): splanowanie naddatku czołowego przed obróbką konturu.',
      fields: [
        { param: 'Blok 1: Tool (Wybór noża)', unit: 'T, D1, V1/S1, TURNING', desc: 'Wybierasz nóż zgrubny (np. `ROUGHING_T80`), ustawiasz prędkość skrawania `V1 = 180 m/min` i płaszczyznę `TURNING`.' },
        { param: 'Blok 2–5: Sekwencja ruchów Straight', unit: 'RAPID -> F roboczy za oś -> Wyjazd', desc: '1) `Straight` z włączonym przyciskiem `RAPID`: dojazd do `X = 52..55 abs, Z = 0 abs` (nad średnicą półfabrykatu). 2) `Straight` z posuwem `F = 0.15 mm/rev`: przejazd czołowy do **`X = -0.8..-1.6 abs`** (MUSISZ przejechać za oś obrotu o co najmniej $2 \\cdot r_\\varepsilon$, inaczej na środku czoła zostanie niewytoczony stożek/cycek!). 3) Odskok w Z na `Z = 1..2 abs`, a potem `RAPID` w górę na `X = 55 abs`.' }
      ]
    },
    {
      id: 'st-contour-stock-removal',
      tab: 'Cont. turn. (Toczenie konturu i resztek)',
      title: '3. Edytor konturu tokarskiego, Wybieranie (Stock removal) i Resztki (Cut resid. stock)',
      subtitle: 'Kompletna obróbka kształtowa wałków i otworów: zdzierak 80° -> wykańczak 35° w podcięciach -> wykańczanie!',
      whenToUse: 'Podstawowy sposób toczenia wielostopniowych wałków z fazami, promieniami, stożkami i podcięciami (bloki N35–N50 w `ZADANIE6`).',
      fields: [
        { param: 'New contour (Edytor konturu X-Z)', unit: 'Start (X,Z) -> Pion ↕ / Poziom ↔ / Skos ⤡ / Łuk ↷', desc: 'Rysujesz przekrój górnej połówki wałka od prawego czoła (`Z=0`) w lewo ku uchwytowi (`-Z`), podając średnice `X` (`abs`), długości `Z`, kąty stożków `α1` oraz przejścia między odcinkami `R` (promień) lub `FS` (faza)!' },
        { param: 'Stock removal (Wybieranie konturu)', unit: '∇ lub ∇∇∇, Long./Face, Outs./Insid.', desc: '• `Machining`: `∇` (zgrubna) lub `∇∇∇` (wykańczająca), • Kierunek: `Long.` (wzdłużnie do osi Z) / `Face` (poprzecznie) / `Contour parallel`, • Strona: `Outs.` (zewnętrznie) / `Insid.` (wytaczanie otworu), • **`D`**: maks. głębokość warstwy **na stronę** (np. `2.0 mm`), • **`UX, UZ`**: naddatki na wykańczanie (np. `0.4 mm` i `0.15 mm`), • **`Relief cuts` (Podcięcia)**: dla zdzieraka CNMG 80° ustaw **`No`** (ominie podcięcie bez psucia konturu!).' },
        { param: 'Cut resid. stock (Wybieranie resztek!)', unit: 'Nóż 35° (VNMG / SVJBL) + FX/FZ', desc: 'Wstawiasz zaraz po zgrubnym `Stock removal`! Zmieniasz narzędzie na smukły nóż 35° (`FINISHING_T35`), włączasz `Relief cuts = Yes` i podajesz zredukowany posuw wcinania skośnego — ShopTurn wytnie WYŁĄCZNIE kieszonkę podcięcia, do której nie zmieścił się zdzierak 80°! Na koniec dodajesz trzeci blok w tej samej klamrze: `Stock removal` w trybie `∇∇∇` wykańczającym cały kontur!' }
      ]
    },
    {
      id: 'st-thread-grooving-drilling',
      tab: 'Turning & Drilling (Gwinty, Rowki, Wiercenie osiowe)',
      title: '4. Toczenie gwintów (Thread long.), Rowków i Wiercenie w osi (Drilling centric)',
      subtitle: 'Wykonywanie gwintów ze stałym przekrojem wióra oraz otworów osiowych na tokarce',
      whenToUse: 'Końcowe zabiegi na wałku tokarskim (bloki N55–N60 w `ZADANIE6`).',
      fields: [
        { param: 'Turning -> Thread long. (Gwint wzdłużny)', unit: 'P, S [rpm!], DEGRESSIVE, ∇+∇∇∇', desc: '• `P` = skok gwintu [mm/rev] (np. `2.0` dla M16×2), • **`S` = STAŁE OBROTY [rpm]** (np. `500–800 rpm` — przełącz `Alternat.` z `V` na `S`!), • Strategia: **`DEGRESSIVE`** (stały przekrój wióra — zalecany!), • `X0, Z0` = początek gwintu (`X0=16, Z0=0`), `Z1` = koniec gwintu z wybiegiem (np. `-20 abs`), • `LW` (`W`) = dobieg przed gwintem (`2–4 mm`), `LR` (`R`) = wybieg (`2 mm`), • `H1` (`K`) = głębokość zarysu gwintu (`0.6134·P`, np. `1.23 mm`), • `αP` = kąt wcinania skośnego (`29°`), `D1` (`AS`) = głębokość 1. przejścia (`0.25–0.35 mm`), `NN` = przejścia zerowe wygładzające (`1–2`).' },
        { param: 'Turning -> Groove (Rowkowanie / Odcinanie)', unit: 'Szerokość B, głębokość T1, fazy/promienie', desc: 'Wycina rowki pod Segery, oringi i podcięcia wyjścia gwintu lub odcina gotowy detal od pręta (`Parting`) ze zmniejszeniem posuwu i obrotów przed samym odcięciem czopa!' },
        { param: 'Drilling -> Drilling centric (Wiercenie osiowe w X=0)', unit: 'Remove chips / Chipbreaking, Tip / Shank', desc: 'Wierci otwór dokładnie w osi wrzeciona `X=0`. Parametr `Tip` liczy głębokość `Z1` do czubka stożka wiertła, a `Shank` do pełnej średnicy części walcowej! `D` = maks. głębokość pojedynczego wióra, `DF` = % degresji (np. `80%` lub `100%`). *Uwaga:* W tabeli narzędzi wiertło osiowe musi mieć przypisany kierunek obrotów zgodny z geometrią wiertła (prawe wiertło nieruchome = prawe obroty wrzeciona patrząc na wiertło!).' }
      ]
    },
    {
      id: 'st-driven-c-y-counterspindle',
      tab: 'Milling (Oś C / Y) & Counterspindle',
      title: '5. Narzędzia napędzane (Face C / Peripheral Y-C) oraz Przeciwwrzeciono (Counterspindle)',
      subtitle: 'Kompletna obróbka tokarsko-frezarska „Done-in-One” w ShopTurn (Sinumerik Operate)',
      whenToUse: 'Frezowanie sześciokątów pod klucz, rowków wpustowych i otworów poobwodowych na tokarce z osią C/Y oraz automatyczne przechwycenie detalu przeciwwrzecionem do obróbki od strony odcięcia.',
      fields: [
        { param: 'Płaszczyzna Face C / Face Y (Obróbka na czole wałka)', unit: 'TRANSMIT automatyczny w tle!', desc: 'Wybierasz w masce frezarskiej/wiertarskiej ShopTurn powierzchnię **`Face C`** (gdy tokarka nie ma osi Y — ruch realizują wspólnie oś X i obrót wrzeciona C!) albo **`Face Y`** (z fizyczną osią Y). Możesz od razu frezować na czole wałka kieszenie, czopy pod klucz (`Multi-edge spigot` SW17, SW24!), fasolki i szyki otworów kołnierzowych!' },
        { param: 'Płaszczyzna Peripheral C / Y (Pobocznica walca)', unit: 'TRACYL automatyczny w tle!', desc: 'Wybierasz **`Peripheral surface`** i podajesz średnicę walca odniesienia (np. `Ø40 mm`). ShopTurn sam rozwija walec — rysujesz płaski rowek pod wpust lub tekst graweru, a maszyna synchronicznie obraca osią C podczas ruchu Z/X, wycinając kształt na obwodzie wałka!' },
        { param: 'Various -> Counterspindle (Przechwyt przeciwwrzecionem)', unit: 'Synchronizacja S1=S3 -> Chwyt -> Odcięcie -> G55', desc: 'Gotowy graficzny blok transferu detalu na tokarkach dwuwrzecionowych: synchronizuje obroty wrzeciona głównego i przechwytującego, najeżdża na zadaną współrzędną `Z`, zamyka szczęki przeciwwrzeciona, wykonuje odcięcie (`Parting`) i odjeżdża do obróbki tylnej strony detalu w bazie `G55`!' }
      ]
    }
  ];

  window.CNCData = window.CNCData || {};
  window.CNCData.shopMillTurn = {
    concepts: COMMON_WOP_CONCEPTS,
    shopMill: SHOPMILL_WINDOWS,
    shopTurn: SHOPTURN_WINDOWS
  };
})();
