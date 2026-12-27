# Projektowanie ćwiczeń

- Kontekst projektu: [docs/context.md](docs/context.md).
- Wspólne decyzje o UX, audio, feedbacku, postępie, i18n i testach: [ADR 0001](docs/adr/0001-exercise-design.md).
- Wspólny przebieg sesji dla kolejnych gier: [ADR 0002](docs/adr/0002-exercise-session-flow.md).
- Ustawienia menu nauki, quizu i losowania: [ADR 0003](docs/adr/0003-menu-learn-quiz-settings.md).
- Nowe ćwiczenie zaczyna się od rundy, ma krótkie polecenie, czytelne odpowiedzi i nie dodaje zbędnych kliknięć. Stosuje auto-odczyt z przyciskiem powtórzenia, samo przejście po sukcesie, koniec sesji z „Zagraj jeszcze raz” oraz Menu. Jeśli jest listą pozycji, czyta `count` i `randomize` z menu. Dodaj testy zachowania razem ze zmianą.
