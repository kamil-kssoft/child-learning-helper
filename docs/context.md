# Kontekst projektu

Zabawa w naukę to aplikacja React dla dzieci. Menu prowadzi do kategorii nauki, quizów i zabaw. Interfejs wspiera polski, angielski i włoski; kurs pierwszego czytania jest celowo polski i korzysta z przełącznika nauki/quizu oraz liczby elementów w menu. W nauce pokazuje kartę litery, sylaby albo wyrazu i przechodzi dalej po tapnięciu. W quizie liczba odpowiedzi pochodzi z menu, a kolejność kursu zostaje stała.

- Trasy są rejestrowane w `src/App.js`, kategorie w `src/components/Menu.js`, a treści i generatory rund w `src/config/`.
- Teksty interfejsu znajdują się w `src/i18n/ui/`. `LocaleProvider` udostępnia język i tłumaczenia; `useAudio` uwzględnia język głosu i ustawienia odsłuchu.
- `Feedback` i `useFeedback` odpowiadają za wspólny komunikat wyniku. Stan rundy, automatyczne przejście dalej i ewentualny zapis postępu należą do ćwiczenia. Wspólny koniec sesji to `SessionComplete` z „Zagraj jeszcze raz”; odsłuch polecenia to `ListenButton`. Nawigacja zawsze pokazuje Menu, a przy liście nadrzędnej także powrót do niej.
- Niektóre kursy zapisują ukończone pozycje przez `useLearningProgress`. Zabawy, matematyka obrazkowa i zegary nie zapisują postępu. W menu „Rozpoznawanie godzin” ma cztery wejścia: analogowy/cyfrowy × odczyt ze zegara (`clock-to-text`) lub wybór zegara (`text-to-clock`), pod trasami `/clocks/{analog|digital}/{clock-to-text|text-to-clock}`; kierunek jest stały w sesji. Poziomy zegara obejmują minuty w odstępach 60, 30, 15 i 5 minut; zegar jest 12-godzinny. Matematyka i zegary mają sesję 10 rund (`SESSION_ROUNDS`).
- Przy włączonym dźwięku `Feedback` odczytuje etykietę sukcesu lub błędu (`feedback.success` / `feedback.wrongSpeech`); błąd TTS nie blokuje odpowiedzi ani przejścia dalej.
- Memory ma dwie plansze: 6 par (12 kart) i 8 par (16 kart). Overlay Brawo pojawia się dopiero po odkryciu całej planszy; po pojedynczej parze nie ma etykiety Brawo ani Spróbuj jeszcze raz.

Zasady projektowania kolejnych ćwiczeń opisuje [ADR 0001](adr/0001-exercise-design.md).
