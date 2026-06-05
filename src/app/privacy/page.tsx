import Link from "next/link";

export default function PrivacyPage() {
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
          <Link href="/">Strona główna</Link>
          <Link href="/register">Rejestracja</Link>
          <Link href="/terms">Regulamin</Link>
        </nav>
      </header>

      <section className="swdl-simple-hero">
        <p>Polityka prywatności</p>
        <h1>Ochrona danych użytkowników SWD-Ł</h1>
        <span>Dokument roboczy do finalnego zatwierdzenia przez właściciela systemu.</span>
      </section>

      <section className="mx-auto grid max-w-5xl gap-5 px-5 pb-16 text-slate-900">
        <article className="rounded-[28px] border border-slate-200 bg-white p-6 shadow">
          <h2 className="text-2xl font-black">1. Administrator danych</h2>
          <p className="mt-3 text-sm leading-7 text-slate-600">
            Administratorem danych jest właściciel systemu SWD-Ł. Dane są przetwarzane w celu
            rejestracji, weryfikacji użytkowników, obsługi dostępu do kanałów oraz komunikacji
            administracyjnej.
          </p>
        </article>

        <article className="rounded-[28px] border border-slate-200 bg-white p-6 shadow">
          <h2 className="text-2xl font-black">2. Zakres danych</h2>
          <p className="mt-3 text-sm leading-7 text-slate-600">
            System może przetwarzać imię, nazwisko, e-mail, telefon, miejscowość, datę urodzenia,
            wybrane kanały, status płatności, status weryfikacji oraz pliki przesłane przez użytkownika.
          </p>
        </article>

        <article className="rounded-[28px] border border-slate-200 bg-white p-6 shadow">
          <h2 className="text-2xl font-black">3. Cel przetwarzania</h2>
          <p className="mt-3 text-sm leading-7 text-slate-600">
            Dane są przetwarzane w celu utworzenia konta, potwierdzenia uprawnień użytkownika,
            aktywacji dostępu do kanałów oraz obsługi komunikatów systemowych.
          </p>
        </article>

        <article className="rounded-[28px] border border-slate-200 bg-white p-6 shadow">
          <h2 className="text-2xl font-black">4. Bezpieczeństwo</h2>
          <p className="mt-3 text-sm leading-7 text-slate-600">
            Dane są przechowywane w usługach Firebase. Dostęp administracyjny powinien być ograniczony
            do uprawnionych kont posiadających rolę admin.
          </p>
        </article>

        <article className="rounded-[28px] border border-amber-300 bg-amber-50 p-6">
          <h2 className="text-2xl font-black text-amber-900">Uwaga prawna</h2>
          <p className="mt-3 text-sm leading-7 text-amber-800">
            To jest techniczna wersja dokumentu. Przed publikacją klient powinien zatwierdzić treść
            z osobą odpowiedzialną za RODO lub prawnikiem.
          </p>
        </article>
      </section>
    </main>
  );
}
