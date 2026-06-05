import Link from "next/link";

export default function TermsPage() {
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
          <Link href="/privacy">Polityka Prywatności</Link>
        </nav>
      </header>

      <section className="swdl-simple-hero">
        <p>Regulamin</p>
        <h1>Regulamin korzystania z systemu SWD-Ł</h1>
        <span>Dokument roboczy do uzupełnienia przez właściciela systemu przed publikacją.</span>
      </section>

      <section className="mx-auto grid max-w-5xl gap-5 px-5 pb-16 text-slate-900">
        <article className="rounded-[28px] border border-slate-200 bg-white p-6 shadow">
          <h2 className="text-2xl font-black">1. Informacje ogólne</h2>
          <p className="mt-3 text-sm leading-7 text-slate-600">
            System SWD-Ł umożliwia użytkownikom rejestrację, wybór kanałów komunikatów, przesłanie
            dokumentów weryfikacyjnych oraz korzystanie z dostępu po zatwierdzeniu przez administratora.
          </p>
        </article>

        <article className="rounded-[28px] border border-slate-200 bg-white p-6 shadow">
          <h2 className="text-2xl font-black">2. Rejestracja i weryfikacja</h2>
          <p className="mt-3 text-sm leading-7 text-slate-600">
            Dostęp do kanałów może wymagać ręcznej weryfikacji przez administratora. Administrator
            może zaakceptować, odrzucić lub zablokować zgłoszenie użytkownika.
          </p>
        </article>

        <article className="rounded-[28px] border border-slate-200 bg-white p-6 shadow">
          <h2 className="text-2xl font-black">3. Kanały i subskrypcje</h2>
          <p className="mt-3 text-sm leading-7 text-slate-600">
            Dostęp do kanałów zależy od wybranego planu, statusu płatności oraz decyzji administratora.
            Szczegóły planów mogą być zmieniane przez właściciela systemu.
          </p>
        </article>

        <article className="rounded-[28px] border border-slate-200 bg-white p-6 shadow">
          <h2 className="text-2xl font-black">4. Dane i bezpieczeństwo</h2>
          <p className="mt-3 text-sm leading-7 text-slate-600">
            Użytkownik powinien przesyłać wyłącznie dane wymagane do weryfikacji. Dane wrażliwe,
            które nie są potrzebne do potwierdzenia uprawnień, powinny zostać zakryte przed wysłaniem.
          </p>
        </article>

        <article className="rounded-[28px] border border-amber-300 bg-amber-50 p-6">
          <h2 className="text-2xl font-black text-amber-900">Uwaga</h2>
          <p className="mt-3 text-sm leading-7 text-amber-800">
            To jest techniczna wersja regulaminu do testów. Przed oddaniem strony klientowi treść
            powinna zostać zatwierdzona przez właściciela systemu lub prawnika.
          </p>
        </article>
      </section>
    </main>
  );
}
