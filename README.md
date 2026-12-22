# PDF Insight

Aplikacja wczytuje plik PDF, tworzy krótkie podsumowanie i zamienia treść na uporządkowane dane JSON.

**Demo:** https://kage7047.github.io/pdf-insight/

![Wynik analizy testowej umowy](docs/screenshot.png)

## Co działa

- wgrywanie PDF: drag & drop albo wybór pliku, maks. 10 MB, sprawdzana jest sygnatura pliku
- podsumowanie (3-5 zdań), najważniejsze punkty, organizacje, osoby, kwoty, daty, słowa kluczowe
- podgląd JSON i pobranie pliku `.json`
- stany: pusty, ładowanie, błąd z ponowieniem
- długie dokumenty: podział na części i łączenie wyników
- historia 10 ostatnich analiz w `localStorage`
- informacja, które strony są skanami i nie zostały odczytane

## Architektura

```
React SPA (GitHub Pages)  ->  Cloudflare Worker  ->  Workers AI (gpt-oss-120b)
pdf.js czyta tekst            CORS, limity, Zod      odpowiedź w JSON
```

| Miejsce              | Rola                                                  |
| -------------------- | ----------------------------------------------------- |
| `src/lib/schema.ts`  | jeden schemat Zod dla frontendu, API i modelu         |
| `src/lib/pdf.ts`     | odczyt tekstu w przeglądarce                          |
| `src/lib/ground.ts`  | usuwa kwoty i daty, których nie ma w dokumencie       |
| `src/api/analyze.ts` | zapytanie do API i walidacja odpowiedzi               |
| `worker/analyze.ts`  | podział tekstu, wywołanie modelu, jedna ponowna próba |
| `worker/index.ts`    | HTTP: CORS, limit zapytań, limit rozmiaru, błędy      |

## Decyzje

- **Plik zostaje w przeglądarce.** Do API trafia tylko tekst, więc zapytanie jest małe.
- **Workers AI przez binding.** Nie ma klucza API, który mógłby wyciec do frontendu lub do Gita.
- **Wybór modelu po teście.** Na umowie testowej Mistral Small powtórzył fałszywe zdanie z instrukcji ukrytej w PDF. `gpt-oss-120b` ją zignorował.
- **Treść PDF to dane.** Prompt oddziela dokument od poleceń, a wynik musi pasować do schematu.
- **Kontrola w kodzie, nie tylko w prompcie.** Model raz podał datę, której nie było w umowie. Dlatego każda kwota i data jest szukana w tekście źródłowym.

## Uruchomienie lokalne

Potrzebne: Node 22 i konto Cloudflare (Workers AI działa zdalnie także lokalnie).

```bash
npm install
cp .env.example .env
echo "ALLOWED_ORIGIN=http://localhost:5173" > .dev.vars
npx wrangler login
npm run dev:api   # API: http://localhost:8787
npm run dev       # drugi terminal: http://localhost:5173/pdf-insight/
```

| Zmienna                 | Gdzie                         | Opis                                     |
| ----------------------- | ----------------------------- | ---------------------------------------- |
| `VITE_API_URL`          | `.env`, workflow              | adres API                                |
| `CLOUDFLARE_ACCOUNT_ID` | `.env`                        | tylko gdy login ma kilka kont            |
| `ALLOWED_ORIGIN`        | `wrangler.jsonc`, `.dev.vars` | adres, z którego API przyjmuje zapytania |
| `MODEL`                 | `wrangler.jsonc`              | model Workers AI                         |

Testy i kontrola kodu: `npm test`, `npm run lint`, `npm run build`. Frontend wdraża GitHub Actions, API: `npm run deploy:api`.

## Znane ograniczenia

- Brak OCR. Strony bez warstwy tekstowej są pomijane, a aplikacja pokazuje ich numery.
- Darmowy dzienny limit Workers AI wystarcza na ograniczoną liczbę analiz. Po jego przekroczeniu pojawia się komunikat.
- Analiza 12 stron trwała w testach około 40-55 sekund.
- Kwoty zapisane słownie albo jako "4,2 mln" są usuwane przez kontrolę źródła.
- Kontrola źródła sprawdza kwoty i daty, ale nie zdania w podsumowaniu ani opisy kwot.
- Limit zapytań na adres IP jest przybliżony, bo Cloudflare liczy go osobno w każdej lokalizacji.
