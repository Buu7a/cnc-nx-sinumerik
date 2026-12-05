# CNC · Siemens NX CAM · Sinumerik — Centrum Wiedzy, Szkolenia & Symulator 3D

Kompleksowa aplikacja webowa (PWA, zero-build, gotowa do publikacji na **GitHub Pages**), pełniąca funkcję osobistej encyklopedii technicznej (Wiki), platformy szkoleniowej oraz zestawu narzędzi inżynierskich dla:

1. **Siemens NX CAM (NX 2412 Explorer UI + Klasyczny Interfejs)**
   - Pełny opis **32 dedykowanych kart operacji (ponad 45 podtypów NX CAM)** (`mill_planar`, `mill_contour`, `hole_making`, `turning`, `mill_multi-axis`, fazowanie/gratowanie oraz `probing` — sondy pomiarowe i Generic Motion), w tym `Zlevel Undercut`, `Multi-Axis Deburring`, `Rotary Floor 4X`, `Tube / Multi-Blade 5X`, frezy baryłkowe i symulację maszynową CSE.
   - **Interaktywne Okno Eksploratora Operacji NX CAM** z przełącznikiem języka **PL / EN / PL+EN**: dokładny opis każdego węzła (`Bazowy`, `Geometria`, `Oś narzędzia i korekcja promienia`, `Poziomy obróbki`, `Strategia`, `Ruchy pomocnicze`, `Posuwy i obroty`, `Tolerancja i odległość bezpieczna`, `Sprawdzanie kolizji`, `Kontrola narzędzia`, `Opcje`) oraz każdego parametru w środku.
2. **Siemens Sinumerik & SinuTrain (Sinumerik Operate + Klasyczny HMI)**
   - Interaktywna, klikalna makieta ekranu SinuTrain i pulpitu maszynowego MCP (`Machine`, `Parameters`, `Program`, `Program Manager`, `Diagnostics`, `Setup`, `T,S,M`, `Lista narzędzi`, `Zużycie D1/D2`, `Punkty zerowe G54`).
   - Encyklopedia **20 grup cykli** (`CYCLE81–86`, `HOLES1/2`, `CYCLE60` grawerowanie, `CYCLE71/72/76/77`, `POCKET3/4`, `SLOT1/2`, `CYCLE899` rowek trochoidalny, `CYCLE800/832`, `CYCLE94/95/97/951/952` oraz **cykle pomiarowe sondą 3D `CYCLE977/978/998/971`**) z **interaktywnym generatorem kodu NC**, a także język wysokiego poziomu (`DEF`, `FOR/WHILE`, `$P_UIFR`, `STOPRE`, `TRAORI/TRANSMIT/TRACYL`).
   - Szczegółowy przewodnik po okienkach i parametrach **ShopMill** (w tym wiele wysp i uchylna płaszczyzna `Swivel plane`) oraz **ShopTurn** (w tym narzędzia napędzane osi C/Y `Face C / Peripheral` i przechwyt przeciwwrzecionem `Counterspindle`).
3. **Bryłowy Symulator 3D G-Code (WebGL / Three.js)**
   - Usuwanie materiału 3D w czasie rzeczywistym dla **frezarki 3-osiowej** oraz **tokarki CNC** (z opcją przekroju 270° dla wiercenia/wytaczania).
   - Obsługa rozszerzeń i cykli Sinumerik (`CR=`, `ANG=`, `RND=`, `CHR=`, `G111/AP=/RP=`, `DIAMON`, `LIMS=/G26`, `MCALL`, parametry `R`) oraz wykrywanie alarmów składni i kolizji szybkiego ruchu `G0`.
4. **Obróbka Skrawaniem, Kalkulatory i Tabele**
   - Interaktywny dekoder płytek tokarskich ISO 1832 (`CNMG 120408-PM`, `CCGT 09T308-AM` itd.) oraz oprawek.
   - Kalkulatory frezowania (z korekcją rozrzedzenia wióra HSM, mocą $P_c$ i momentem $M_c$), toczenia (chropowatość teoretyczna $R_a/R_z$), wiercenia/gwintowania oraz wymiarów na środek pola tolerancji ISO pod CAM.
5. **Synchronizacja stanu między urządzeniami (GitHub Gist Sync)**
   - Zakładki, własne notatki przy operacjach i cyklach, własne artykuły Wiki, zapisane programy G-code, magazyn narzędzi, historia wyszukiwań, postęp szkoleń/quizów oraz pełna personalizacja ciemnego motywu i kolorów akcentu synchronizują się automatycznie między komputerem, tabletem i telefonem.

## Szybka publikacja na GitHub Pages

1. Utwórz nowe repozytorium na GitHubie i wgraj pliki projektu (`.gitignore` automatycznie pomija ciężki folder źródłowy `materialy/`).
2. Wejdź w **Settings → Pages**, ustaw **Source: Deploy from a branch → `main` / `(root)`** i zapisz.
3. Otwórz wygenerowany link na dowolnym urządzeniu po Wi-Fi, a w zakładce **Wygląd & Synchronizacja** połącz token GitHub (`gist`), aby zsynchronizować stan między urządzeniami.
