# ADR 0003: Ustawienia menu dla nauki i quizu

**Status:** zaakceptowany

**Powiązane:** [ADR 0001](0001-exercise-design.md), [ADR 0002](0002-exercise-session-flow.md)

## Kontekst

Menu ma wspólne ustawienia: **Ucz się / Quiz**, **Liczba elementów** i **Losuj kolejność**. Część kursów czytała te ustawienia, a część otwierała własny, stały tryb. Dziecko i opiekun oczekują, że przełącznik w menu działa tak samo po wejściu w kolejne ćwiczenie.

## Decyzja

Kurs, który jest listą pozycji do nauki, czyta ustawienia z menu:

- **Ucz się** otwiera `count=1`. Widać jedną kartę albo kafelek. Po odczycie tapnięcie przechodzi do następnej pozycji.
- **Quiz** otwiera `count` równe **Liczbie elementów** (2–6). To liczba odpowiedzi w rundzie. Gdy pula rundy jest mniejsza, liczba odpowiedzi spada do dostępnych kandydatów, ale zostają co najmniej 2, jeśli quiz w ogóle jest możliwy.
- **Losuj kolejność** ustawia `randomize=1` albo `randomize=0`. Kurs z ustaloną kolejnością dydaktyczną może pominąć losowanie, ale nadal czyta `count`.

Link z menu przekazuje te parametry. Ćwiczenie czyta je z adresu i nie wprowadza własnego przełącznika nauki/quizu.

Postęp nauki i quizu tej samej kategorii jest wspólny, jeśli kurs zapisuje ukończone pozycje. Wejście wznawia pierwszą nieukończoną pozycję, gdy kurs wznawia naukę.

## Które wejścia stosują ustawienia

| Wejście | `count` | `randomize` |
| --- | --- | --- |
| Kategorie katalogu (`BaseItem`) oraz cyfry i litery | tak | tak |
| Stolice i kontury krajów | tak | tak |
| Polski alfabet i pierwsze czytanie | tak | nie; kolejność liter, sylab i wyrazów zostaje stała |
| Podstawowe słówka | nie; zawsze cykl nauki | tak |
| Codzienne scenki i dni tygodnia | nie; stała seria pytań | nie |
| Matematyka, zegary, zabawy | nie; `sessionOnly` | nie |

Nowa kategoria katalogowa dostaje `count` i `randomize` tak jak pozostałe kategorie. Nowy kurs z własną kolejnością może pominąć tylko `randomize` i musi to zapisać. Gra sesyjna bez listy pozycji nie czyta trybu quizu z menu.

Kurs pierwszego czytania jest dostępny tylko po polsku. W nauce karta pokazuje literę w obu wielkościach, sylabę albo wyraz. W quizie liczba odpowiedzi pochodzi z menu, z limitem puli danej rundy.

## Konsekwencje

Przełącznik w menu zostaje jednym miejscem wyboru nauki albo quizu. Test nowej kategorii katalogowej sprawdza link z `count=1` w nauce, link z liczbą z menu w quizie oraz działanie obu trybów po wejściu.
