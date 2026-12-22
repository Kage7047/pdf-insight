# AI_LOG

## Narzędzia

- **Claude Code (Claude Opus)**: napisał kod, testy i pierwszą wersję dokumentacji na podstawie briefu i moich decyzji.
- **Cloudflare Workers AI**: porównanie modeli i analiza dokumentów w gotowej aplikacji (`gpt-oss-120b`).

## Kluczowe prompty i decyzje

Prompty dla agenta są podane w skrócie.

1. **Zakres:** zbuduj aplikację z briefu i opublikuj repozytorium oraz demo.
2. **Backend:** Cloudflare Worker z Workers AI zamiast zewnętrznego API z kluczem.
3. **Prompt systemowy aplikacji** (`worker/prompt.ts`): tylko fakty z dokumentu, `null` albo `[]` przy braku danych, dokument w znacznikach `<document>` jako niezaufane dane.
4. **Prompt łączący** (`MERGE_INSTRUCTION`): opis całego dokumentu na podstawie notatek z jego części.

## Gdzie AI się pomyliło i co się zmieniło

| Problem                                                                               | Poprawka                                                                   |
| ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Mistral Small wykonał instrukcję ukrytą w testowym PDF i podał fałszywą wartość umowy | inny model i ostrzejsza zasada w prompcie                                  |
| `gpt-oss-120b` z niskim poziomem rozumowania zmienił miesiąc jednej daty              | domyślny poziom rozumowania i kontrola dat oraz kwot w `src/lib/ground.ts` |
| Model podał procent jako kwotę w walucie "PCT"                                        | schemat przyjmuje tylko prawdziwe kody ISO 4217                            |
| Model wstawiał wąskie spacje i nietypowe łączniki                                     | zamiana na zwykłe znaki przed walidacją                                    |
| Pierwsza wersja ładowała pdf.js od razu (jeden plik 754 kB)                           | pdf.js ładuje się dopiero po wybraniu pliku                                |

## Jak to sprawdzono

- 18 testów Vitest: schemat, ponowna próba, łączenie części, kontrola źródła
- pełny przebieg w przeglądarce na testowej umowie (12 stron), także układ przy 360 px
- błędne pliki i błędy API: zły format, limit zapytań
