# ADR 0001: Wspólne zasady projektowania ćwiczeń

**Status:** zaakceptowany

## Kontekst

Dodatkowe kliknięcia i różne komunikaty wyniku utrudniały dzieciom przechodzenie między ćwiczeniami. Potrzebny jest wspólny wzorzec, który nie narzuca jednej mechaniki wszystkim kategoriom.

## Decyzja

- **UX:** używaj krótkich poleceń, dużych przycisków z widocznym fokusem i dostępnych nazw dla elementów nietekstowych. Odpowiedź i odsłuch to osobne przyciski. Błąd pozwala ponowić próbę w tej samej rundzie.
- **Audio:** domyślnie jest dodatkiem, a nie warunkiem odpowiedzi. Jeśli dźwięk jest niezbędny (`needsSound`), odczytaj polecenie automatycznie na początku rundy, odblokuj odpowiedzi dopiero po udanym odczycie i zapewnij ponowny odsłuch w razie blokady lub błędu TTS. Nie wymagaj odsłuchania wariantów. Respektuj ustawienia dźwięku i nie odblokowuj kolejnej rundy wynikiem wcześniejszego odczytu.
- **Feedback:** stosuj `Feedback` z `useFeedback`: 1200 ms sukces, 800 ms błąd. Komunikat nie przechwytuje kliknięć i znika przy zmianie rundy. Nie uzależniaj przycisku „Dalej” od widoczności komunikatu; zachowaj dotychczasowe przejście automatyczne lub ręczne. Gdy dźwięk jest włączony, `Feedback` czyta etykietę wyniku przez TTS; ćwiczenia mogą dodatkowo odtwarzać dźwięki (np. `BaseItem` zachowuje `playSuccess` / `playWrong`).
- **Postęp:** zapisuj potwierdzone ukończenie pozycji tylko w kursach, które wznawiają naukę lub pokazują postęp w menu. Losowe ćwiczenia bez końca, takie jak zegary, nie zapisują wyników.
- **i18n:** dodawaj teksty i dostępne nazwy w PL/EN/IT oraz używaj głosu zgodnego z językiem odsłuchiwanej treści. Godziny podawaj dosłownie, np. „trzecia czterdzieści pięć”, a nie „za kwadrans czwarta”.
- **Testy:** dodawaj testy razem ze zmianą, najlepiej najpierw przypadek odtwarzający problem. Pokrywaj poprawną odpowiedź, ponowienie po błędzie, przejście dalej, odpowiednie zachowanie bez audio lub po błędzie TTS oraz zapis albo brak zapisu postępu. Kontroluj losowość i czas w testach.

## Konsekwencje

Ćwiczenia współdzielą prezentację komunikatów i zasady odtwarzania, lecz zachowują własne reguły rund i postępu. Blokada audio pozostaje wyjątkiem dla zabaw, które bez niego tracą sens.
