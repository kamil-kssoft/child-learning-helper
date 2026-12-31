# ADR 0001: Wspólne zasady projektowania ćwiczeń

**Status:** zaakceptowany

**Powiązane:** [ADR 0002](0002-exercise-session-flow.md) opisuje wspólny przebieg sesji. [ADR 0003](0003-menu-learn-quiz-settings.md) opisuje ustawienia nauki i quizu z menu.

## Kontekst

Dodatkowe kliknięcia i różne komunikaty wyniku utrudniały dzieciom przechodzenie między ćwiczeniami. Potrzebny jest wspólny wzorzec, który nie narzuca jednej mechaniki wszystkim kategoriom.

## Decyzja

- **UX:** używaj krótkich poleceń, dużych przycisków z widocznym fokusem i dostępnych nazw dla elementów nietekstowych. Odpowiedź i odsłuch to osobne przyciski. Błąd pozwala ponowić próbę w tej samej rundzie. Po poprawnej odpowiedzi przejdź dalej automatycznie. Sesja ma koniec i przycisk „Zagraj jeszcze raz”. Na każdym ekranie ćwiczenia zostaw „Menu”; gdy istnieje lista nadrzędna (zabawy, poziomy słówek), pokaż też powrót do niej.
- **Audio:** gdy dźwięk jest włączony i odblokowany, odczytaj pełne polecenie automatycznie na początku sesji i wtedy, gdy zmienia się jego treść. W pozostałych rundach odczytaj samą treść rundy, a jeśli jej nie ma, nie czytaj nic. Przycisk odsłuchu zawsze powtarza pełne polecenie z treścią rundy; przy wyłączonym dźwięku ukryj przyciski odsłuchu. Domyślnie audio jest dodatkiem, a nie warunkiem odpowiedzi. Jeśli dźwięk jest niezbędny (`needsSound`), odblokuj odpowiedzi dopiero po udanym odczycie i zapewnij ponowny odsłuch w razie blokady lub błędu TTS. Nie wymagaj odsłuchania wariantów. Respektuj ustawienia dźwięku i nie odblokowuj kolejnej rundy wynikiem wcześniejszego odczytu.
- **Feedback:** stosuj `Feedback` z `useFeedback`: 1200 ms sukces, 800 ms błąd. Komunikat nie przechwytuje kliknięć i znika przy zmianie rundy. Po sukcesie przejdź dalej po czasie komunikatu. Gdy dźwięk jest włączony, tylko `Feedback` czyta etykietę wyniku przez TTS; ćwiczenie nie wywołuje dla niej własnego `speak`, bo dziecko usłyszy ją dwa razy. Ćwiczenia mogą dodatkowo odtwarzać dźwięki (np. `BaseItem` zachowuje `playSuccess` / `playWrong`).
- **Postęp:** zapisuj potwierdzone ukończenie pozycji tylko w kursach, które wznawiają naukę lub pokazują postęp w menu. Matematyka obrazkowa, zegary i zabawy nie zapisują wyników. Zegary i matematyka mają sesję 10 rund.
- **i18n:** dodawaj teksty i dostępne nazwy w PL/EN/IT oraz używaj głosu zgodnego z językiem odsłuchiwanej treści. Godziny podawaj dosłownie, np. „trzecia czterdzieści pięć”, a nie „za kwadrans czwarta”.
- **Testy:** dodawaj testy razem ze zmianą, najlepiej najpierw przypadek odtwarzający problem. Pokrywaj poprawną odpowiedź, ponowienie po błędzie, przejście dalej, odpowiednie zachowanie bez audio lub po błędzie TTS oraz zapis albo brak zapisu postępu. Kontroluj losowość i czas w testach.

## Konsekwencje

Ćwiczenia współdzielą prezentację komunikatów i zasady odtwarzania, lecz zachowują własne reguły rund i postępu. Blokada audio pozostaje wyjątkiem dla zabaw, które bez niego tracą sens. Przebieg sesji i ustawienia menu dla kolejnych gier opisują ADR 0002 i ADR 0003.
