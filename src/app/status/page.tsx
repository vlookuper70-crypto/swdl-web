import Link from "next/link";

export default function StatusPage() {
  return (
    <main className="swdl-public-page">
      <header className="swdl-header">
        <Link className="swdl-logo" href="/">
          <span className="swdl-logo-mark">▥</span>
          <span>
            <strong>SWD-Ł</strong>
            <small>System Wspomagania Działań Łączności</small>
          </span>
        </Link>

        <nav className="swdl-nav">
          <Link href="/register">Zarejestruj się</Link>
          <Link href="/dashboard">Panel</Link>
          <Link href="/channels">Kanały</Link>
          <Link href="/privacy">Polityka Prywatności</Link>
        </nav>
      </header>

      <section className="swdl-simple-hero">
        <p>Pomoc i status</p>
        <h1>Centrum pomocy SWD-Ł</h1>
        <span>Informacje dla użytkowników i jednostek korzystających z systemu.</span>
      </section>

      <section className="swdl-help-grid">
        <article>
          <h2>Status systemu</h2>
          <p className="positive">Online</p>
          <span>Strona WWW działa. Dane są zapisywane w Firebase/Firestore.</span>
        </article>

        <article>
          <h2>Proces rejestracji</h2>
          <p>
            Użytkownik tworzy konto, wybiera kanały, przesyła dokumenty, potwierdza plan i czeka na decyzję administratora.
          </p>
        </article>

        <article>
          <h2>Weryfikacja</h2>
          <p>
            Administrator zatwierdza albo odrzuca zgłoszenia w panelu admina. Po zatwierdzeniu użytkownik otrzymuje dostęp do kanałów.
          </p>
        </article>

        <article>
          <h2>Kanały</h2>
          <p>
            Kanały są zarządzane z panelu admina i zapisywane w kolekcji Firestore channels.
          </p>
        </article>

        <article>
          <h2>Płatności</h2>
          <p>
            Wersja WWW zapisuje wybraną metodę płatności i status do Firestore. Integracja operatora płatności może zostać podłączona osobno.
          </p>
        </article>

        <article>
          <h2>Kontakt</h2>
          <p>
            W przypadku problemów użytkownik powinien skontaktować się z administratorem systemu SWD-Ł.
          </p>
        </article>
      </section>
    </main>
  );
}
