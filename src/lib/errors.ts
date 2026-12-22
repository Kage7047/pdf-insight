import type { ErrorCode } from './schema.ts'

const MESSAGES = {
  file_too_large: 'Plik jest za duży. Maksymalny rozmiar to 10 MB.',
  not_a_pdf: 'To nie jest plik PDF. Wybierz dokument w formacie PDF.',
  no_text: 'Ten PDF nie ma warstwy tekstowej (wygląda na skan). Aplikacja nie obsługuje OCR.',
  password: 'Ten PDF jest zabezpieczony hasłem. Usuń hasło i spróbuj ponownie.',
  broken_pdf: 'Nie udało się odczytać pliku. Może być uszkodzony.',
  network: 'Brak połączenia z serwerem. Sprawdź internet i spróbuj ponownie.',
  bad_request: 'Serwer odrzucił dane dokumentu.',
  forbidden_origin: 'Serwer nie przyjmuje zapytań z tego adresu.',
  too_large: 'Dokument ma za dużo tekstu (limit to 200 000 znaków).',
  rate_limited: 'Za dużo zapytań. Odczekaj minutę i spróbuj ponownie.',
  quota_exceeded: 'Dzienny darmowy limit AI został wykorzystany. Spróbuj jutro.',
  invalid_ai_response: 'Model AI dwa razy zwrócił niepoprawne dane. Spróbuj ponownie.',
  ai_unavailable: 'Usługa AI jest chwilowo niedostępna. Spróbuj ponownie za chwilę.',
} satisfies Record<ErrorCode, string> & Record<string, string>

export type AppErrorCode = keyof typeof MESSAGES

export class AppError extends Error {
  constructor(code: AppErrorCode) {
    super(MESSAGES[code])
    this.name = 'AppError'
  }
}

export function toMessage(error: unknown): string {
  return error instanceof AppError ? error.message : 'Wystąpił nieoczekiwany błąd.'
}
