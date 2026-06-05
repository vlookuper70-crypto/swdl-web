const counties = ["Konin", "Koło", "Turek"];

const requirements = [
  "ukończyły 18 lat",
  "posiadają kurs podstawowy lub szkolenie UKF",
  "mają legitymację członkowską ze zdjęciem",
];

const appScreens = [
  {
    title: "Odbiornik komunikatów",
    text: "Historia komunikatów, odsłuch po kanałach oraz automatyczne odtwarzanie kolejnych zgłoszeń.",
  },
  {
    title: "Panel użytkownika",
    text: "Subskrypcje, dostępne powiaty, status konta i szybkie zarządzanie danymi użytkownika.",
  },
  {
    title: "Panel administratora",
    text: "Zarządzanie kanałami, użytkownikami, rejestracjami, płatnościami i treścią strony.",
  },
];

export default function HomePage() {
  return (
    <main className="swdl-page">
      <header className="swdl-header">
        <a className="swdl-logo" href="/">
          <span className="swdl-logo-mark">▥</span>
          <span>
            <strong>SWD-Ł</strong>
            <small>System Wspomagania Działań Łączności</small>
          </span>
        </a>

        <nav className="swdl-nav">
          <a href="/register">Zaloguj</a>
          <a href="/status">Pomoc</a>
          <a href="/privacy">Polityka Prywatności</a>
        </nav>
      </header>

      <section className="swdl-hero">
        <div className="swdl-hero-overlay" />

        <div className="swdl-hero-content">
          <p className="swdl-kicker">Aplikacja dla jednostek ochrony przeciwpożarowej</p>

          <h1>
            System Wspomagania Działań Łączności <span>(SWD-Ł)</span>
          </h1>

          <p className="swdl-hero-lead">
            Aplikacja SWD-Ł jest odbiornikiem komunikatów głosowych z wybranych
            dostępnych powiatów. Umożliwia bieżący odsłuch komunikatów,
            dostęp do historii oraz pracę bez konieczności posiadania przy sobie
            radiostacji lub skanera.
          </p>

          <p className="swdl-hero-description">
            Od tej pory nie potrzebujesz mieć przy sobie radiostacji czy skanera,
            aby być na bieżąco. Wystarczy aplikacja. System działa również poza
            rejonem powiatu — także w oddalonych aglomeracjach, gdzie łączność
            radiowa potrafi zanikać.
          </p>

          <div className="swdl-hero-grid">
            <article className="swdl-info-card">
              <div className="swdl-card-icon">📍</div>
              <h2>Dostępne powiaty</h2>
              <ul>
                {counties.map((county) => (
                  <li key={county}>
                    <span>✓</span>
                    {county}
                  </li>
                ))}
              </ul>
            </article>

            <article className="swdl-info-card swdl-info-card-wide">
              <div className="swdl-card-icon">🛡️</div>
              <h2>Aplikacja jest przeznaczona dla podmiotów, które:</h2>
              <ul>
                {requirements.map((item) => (
                  <li key={item}>
                    <span>✓</span>
                    {item}
                  </li>
                ))}
              </ul>
            </article>

            <article className="swdl-info-card">
              <div className="swdl-card-icon">📋</div>
              <h2>Rejestracja i weryfikacja</h2>
              <p>
                Zarejestruj konto, podaj dane, zweryfikuj tożsamość, wybierz plan
                i dokonaj subskrypcji.
              </p>
            </article>
          </div>

          <div className="swdl-actions">
            <a className="swdl-primary-btn" href="/register">
              Zarejestruj się
            </a>
            <a className="swdl-secondary-btn" href="/channels">
              Zobacz dostępne plany
            </a>
          </div>
        </div>
      </section>

      <section className="swdl-screens-section">
        <div className="swdl-section-heading">
          <p>Podgląd systemu</p>
          <h2>Nowoczesny panel WWW i aplikacja mobilna</h2>
          <span>
            Sekcja przygotowana pod screeny aplikacji, panelu użytkownika oraz panelu administratora.
          </span>
        </div>

        <div className="swdl-screen-grid">
          {appScreens.map((screen, index) => (
            <article className="swdl-screen-card" key={screen.title}>
              <div className="swdl-screen-placeholder">
                <div className="swdl-browser-bar">
                  <span />
                  <span />
                  <span />
                </div>
                <div className="swdl-placeholder-icon">▧</div>
                <strong>Miejsce na screen aplikacji {index + 1}</strong>
              </div>
              <h3>{screen.title}</h3>
              <p>{screen.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="swdl-process-section">
        <div className="swdl-section-heading">
          <p>Proces rejestracji</p>
          <h2>Trzy proste etapy aktywacji konta</h2>
        </div>

        <div className="swdl-process-grid">
          <article>
            <span>1</span>
            <h3>Dane</h3>
            <p>Uzupełnienie danych osobowych oraz kontaktowych użytkownika.</p>
          </article>

          <article>
            <span>2</span>
            <h3>Weryfikacja</h3>
            <p>Dodanie zdjęcia legitymacji oraz zdjęcia twarzy do weryfikacji.</p>
          </article>

          <article>
            <span>3</span>
            <h3>Plan i subskrypcja</h3>
            <p>Wybór powiatu, planu subskrypcji oraz metody płatności.</p>
          </article>
        </div>
      </section>

      <footer className="swdl-footer">
        <strong>SWD-Ł</strong>
        <span>© 2026 System Wspomagania Działań Łączności. Wszelkie prawa zastrzeżone.</span>
      </footer>
    </main>
  );
}
