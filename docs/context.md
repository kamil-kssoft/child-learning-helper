# Kontekst projektu

Zabawa w naukę to aplikacja React dla dzieci. Menu prowadzi do kategorii nauki, quizów i zabaw. Interfejs wspiera polski, angielski i włoski.

Kolejne gry stosują wspólny przebieg sesji z [ADR 0002](adr/0002-exercise-session-flow.md) oraz, gdy są listą pozycji do nauki, ustawienia menu z [ADR 0003](adr/0003-menu-learn-quiz-settings.md). Ogólne zasady UX, audio, feedbacku, postępu, i18n i testów są w [ADR 0001](adr/0001-exercise-design.md).

- Trasy są rejestrowane w `src/App.js`, kategorie w `src/components/Menu.js`, a treści i generatory rund w `src/config/`.
- Menu zapisuje `testMode`, `quizCount` i `randomize`. Kategorie katalogu dostają `count` i `randomize`. W nauce `count=1` pokazuje jedną kartę i przechodzi dalej po tapnięciu. W quizie `count` to liczba odpowiedzi z pola „Liczba elementów”.
- Stolice (`/capitals`) i kontury krajów (`/country-outlines`) są kategoriami katalogu w „Świat i zabawa”, obok flag. Lista to 58 krajów z flag, bez Unii Europejskiej. Stolice pokazują nazwę kraju i wybór stolicy; kontury pokazują sylwetkę i wybór nazwy. Obie czytają `count` i `randomize`, zapisują postęp i wznawiają pierwszą nieukończoną pozycję.
- Kurs pierwszego czytania jest celowo polski. Czyta `count` z menu: w nauce pokazuje kartę litery, sylaby albo wyrazu, w quizie bierze liczbę odpowiedzi z menu. Kolejność kursu zostaje stała, bez `randomize`.
- Podstawowe słówka czytają tylko `randomize`. Codzienne scenki, matematyka, zegary i zabawy nie przełączają się między nauką a quizem z menu.
- Teksty interfejsu znajdują się w `src/i18n/ui/`. `LocaleProvider` udostępnia język i tłumaczenia; `useAudio` uwzględnia język głosu i ustawienia odsłuchu.
- `Feedback` i `useFeedback` odpowiadają za wspólny komunikat wyniku. Stan rundy, automatyczne przejście dalej i ewentualny zapis postępu należą do ćwiczenia. Wspólny koniec sesji to `SessionComplete` z „Zagraj jeszcze raz”; odsłuch polecenia to `ListenButton`. Nawigacja zawsze pokazuje Menu, a przy liście nadrzędnej także powrót do niej.
- Niektóre kursy zapisują ukończone pozycje przez `useLearningProgress`. Zabawy, matematyka obrazkowa i zegary nie zapisują postępu. W menu „Rozpoznawanie godzin” ma cztery wejścia: analogowy/cyfrowy × odczyt ze zegara (`clock-to-text`) lub wybór zegara (`text-to-clock`), pod trasami `/clocks/{analog|digital}/{clock-to-text|text-to-clock}`; kierunek jest stały w sesji. Poziomy zegara obejmują minuty w odstępach 60, 30, 15 i 5 minut; zegar jest 12-godzinny. Matematyka i zegary mają sesję 10 rund (`SESSION_ROUNDS`).
- Przy włączonym dźwięku `Feedback` odczytuje etykietę sukcesu lub błędu (`feedback.success` / `feedback.wrongSpeech`); błąd TTS nie blokuje odpowiedzi ani przejścia dalej.
- Memory ma dwie plansze: 6 par (12 kart) i 8 par (16 kart). Overlay Brawo pojawia się dopiero po odkryciu całej planszy; po pojedynczej parze nie ma etykiety Brawo ani Spróbuj jeszcze raz. Nietrafiona para zakrywa się sama.
