# ADR 0002: Wspólny przebieg sesji ćwiczenia

**Status:** zaakceptowany

**Powiązane:** [ADR 0001](0001-exercise-design.md), [ADR 0003](0003-menu-learn-quiz-settings.md)

## Kontekst

Ćwiczenia miały różne starty, przyciski „Dalej” i końce sesji. Dziecko musiało uczyć się osobnego rytmu w każdej grze. Potrzebny jest jeden przebieg sesji, który kolejne gry stosują bez wymyślania własnego flow.

## Decyzja

Nowa gra albo ćwiczenie zaczyna się od razu od pierwszej rundy. Nie dodawaj obowiązkowego ekranu podglądu, przycisku „Zagraj” ani „Dalej”.

Wspólny rytm rundy:

1. **Start rundy.** Gdy dźwięk jest włączony i odblokowany, pierwsza runda sesji odczytuje automatycznie pełne polecenie z treścią rundy, a kolejne samą treść (np. słowo albo godzinę). Gdy polecenie się zmienia, np. w matematyce albo przy przejściu od liter do sylab, odczytaj je ponownie. `ListenButton` („Posłuchaj”) zawsze powtarza pełne polecenie z treścią rundy. Odpowiedź i odsłuch zostają osobnymi przyciskami.
2. **Odpowiedź.** Błąd zostawia dziecko w tej samej rundzie i pozwala spróbować ponownie. W trybie nauki tapnięcie karty zapisuje postęp, jeśli kurs go prowadzi, i od razu przechodzi dalej. W quizie poprawna odpowiedź pokazuje `Feedback` i po czasie komunikatu przechodzi dalej sama.
3. **Koniec sesji.** Po ostatniej rundzie pokaż `SessionComplete` z „Zagraj jeszcze raz”. Powtórka zaczyna nową sesję i nie kasuje zapisanego postępu kursu.
4. **Nawigacja.** Każdy ekran ćwiczenia ma `BackButton` z „Menu”. Gdy istnieje lista nadrzędna (zabawy, poziomy słówek), pokaż też powrót do niej.

Używaj wspólnych elementów: `BackButton`, `ListenButton`, `Feedback` z `useFeedback`, `SessionComplete`, `SoundUnlockBanner` i `SoundPermissionMessage`. Nie buduj osobnego przycisku odsłuchu ani osobnego końca sesji, chyba że mechanika gry tego wymaga i ADR to zapisze.

Domyślnie audio jest dodatkiem. Wyjątek `needsSound` zostaje tylko dla zabaw, które bez odczytu tracą sens: wtedy odpowiedzi czekają na udany odczyt, a przy blokadzie jest ponowny odsłuch.

## Wyjątki już istniejących gier

- Zabawy z listy `/games` mogą mieć własny układ odpowiedzi, ale nadal zaczynają się od rundy, przechodzą dalej same po sukcesie, kończą się powtórką i mają Menu oraz powrót do listy zabaw.
- Memory pokazuje Brawo dopiero po odkryciu całej planszy. Po jednej parze nie ma etykiety Brawo ani Spróbuj jeszcze raz. Nietrafiona para zakrywa się sama po 1,5 s (`MEMORY_PEEK_MS`).
- Podstawowe słówka mają kartę na dwa tapnięcia: pierwsze odsłania i czyta tłumaczenie, drugie przechodzi dalej. Tapnięcie działa także w trakcie odczytu. Lista poziomów jest ekranem nadrzędnym. Nadal kończą poziom przez `SessionComplete`.
- Matematyka obrazkowa i zegary mają sesję 10 rund (`SESSION_ROUNDS`) i własne przełączniki poziomu. Nie zapisują postępu w menu.

Nowy wyjątek dopisz w ADR, zanim gra odejdzie od tego przebiegu.

## Konsekwencje

Kolejne gry mogą mieć inną mechanikę rundy, ale ten sam start, odsłuch, przejście dalej, koniec i nawigację. Test zachowania nowej gry pokrywa start bez dodatkowego kliknięcia, ponowienie po błędzie, automatyczne przejście, koniec sesji z powtórką oraz obecność Menu.
