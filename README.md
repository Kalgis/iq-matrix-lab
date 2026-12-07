# IQ Matrix Lab v3.2

Interaktywny, w 100% czarno-biały symulator i trener testów matrycowych oraz logiki przestrzennej, przygotowany z myślą o płynnej pracy zarówno na telefonie (przeglądarka / PWA), jak i na komputerze.

**Wersja online (GitHub Pages):** https://kalgis.github.io/iq-matrix-lab/
**Animowany Atlas Wzorców (21 reguł krok po kroku):** https://kalgis.github.io/iq-matrix-lab/atlas.html

## Tryby treningowe

1. **Tryb Nauki (Practice)** — podpowiedzi (`H`), natychmiastowe wyjaśnienie reguły po polsku, stoper na zadanie oraz wybór poziomu trudności (Poziom 1–3 lub Poziom 4 EXTREME).
2. **Sprint Dzienny**:
   - *Mensa Hard* (12 zad. / 08:00 min — 2× L2 + 6× L3 + 4× EXTREME),
   - *Turbo CFIT Mix* (16 zad. / 06:00 min — po 4 trudne zadania z 4 podtestów CFIT),
   - *Klasyczny* (12 zad. / 08:00 min — progresja L1→L3).
3. **Symulacja Egzaminu**:
   - **Bateria Cattell CFIT** (4 podtesty bez powrotu między częściami: Serie 13/3m, Klasyfikacja 14/4m, Matryce 13/3m, Warunki Topologiczne 10/2:30m),
   - **Trening Celowany: Obroty + Łączenie / XOR** (10 zad. / 12 min, 8 opcji A–H),
   - **Wyzwanie TOP 25% — EXTREME HARD** (12 zad. Q28–Q36 / 15 min, 8 opcji A–H),
   - **Raven APM Set II** (36 matryc / 40 min, 8 opcji A–H),
   - **Mensa Nordic Style** (35 matryc / 25 min, 6 opcji A–F).

## Skróty klawiszowe (desktop)

- `A–H` lub `1–8` — wybór odpowiedzi
- `H` — podpowiedź (w Trybie Nauki)
- `F` — flaga do powrotu
- `←` / `→` lub `Enter` — nawigacja i przejście dalej

## Prywatność i architektura

- 100% po stronie klienta (HTML/CSS/JS, zero backendu, zero śledzenia i ciasteczek serwerowych).
- Historia sesji oraz motyw zapisywane są wyłącznie lokalnie w `localStorage` Twojej przeglądarki.
- Eksport wyników do Markdown i JSON działa offline.

## Weryfikacja i budowa pliku 1-plikowego (opcjonalnie, Node.js)

```bash
node verify_engine.js
node build_standalone.js
```
