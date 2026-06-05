"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";

type UserItem = {
  id: string;
  uid?: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  email?: string;
  role?: string;
  verified?: boolean;
  blocked?: boolean;
  accessStatus?: string;
  accountStatus?: string;
  status?: string;
  createdAt?: any;
};

type RegistrationItem = {
  id: string;
  uid?: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  email?: string;
  status?: string;
  verificationStatus?: string;
  accessStatus?: string;
  accountStatus?: string;
  createdAt?: any;
};

type ChannelItem = {
  id: string;
  name?: string;
  county?: string;
  active?: boolean;
  order?: number;
};

function formatDate(value: any) {
  if (!value) return "-";

  try {
    if (typeof value?.toDate === "function") {
      return value.toDate().toLocaleString("pl-PL");
    }

    if (typeof value?.seconds === "number") {
      return new Date(value.seconds * 1000).toLocaleString("pl-PL");
    }

    if (typeof value === "string") {
      return value;
    }

    return "-";
  } catch {
    return "-";
  }
}

function getFullName(item: UserItem | RegistrationItem) {
  return (
    item.name ||
    `${item.firstName || ""} ${item.lastName || ""}`.trim() ||
    item.email ||
    "Użytkownik"
  );
}

function getStatusLabel(status?: string) {
  const labels: Record<string, string> = {
    approved: "Zaakceptowany",
    active: "Aktywny",
    pending_verification: "Oczekuje",
    waiting_admin_verification: "Do weryfikacji",
    documents_uploaded: "Dokumenty przesłane",
    profile_created: "Profil utworzony",
    rejected: "Odrzucony",
    blocked: "Zablokowany",
  };

  return labels[status || ""] || status || "-";
}

export default function AdminPage() {
  const [users, setUsers] = useState<UserItem[]>([]);
  const [registrations, setRegistrations] = useState<RegistrationItem[]>([]);
  const [channels, setChannels] = useState<ChannelItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const loadAdminData = async () => {
    try {
      setLoading(true);
      setMessage("");

      const [usersSnapshot, registrationsSnapshot, channelsSnapshot] = await Promise.all([
        getDocs(collection(db, "users")),
        getDocs(collection(db, "webRegistrations")),
        getDocs(collection(db, "channels")),
      ]);

      const userRows = usersSnapshot.docs.map((item) => ({
        id: item.id,
        ...(item.data() as Omit<UserItem, "id">),
      }));

      const registrationRows = registrationsSnapshot.docs.map((item) => ({
        id: item.id,
        ...(item.data() as Omit<RegistrationItem, "id">),
      }));

      const channelRows = channelsSnapshot.docs.map((item) => ({
        id: item.id,
        ...(item.data() as Omit<ChannelItem, "id">),
      }));

      setUsers(userRows);
      setRegistrations(registrationRows);
      setChannels(channelRows);
    } catch (error) {
      console.log("LOAD_ADMIN_DASHBOARD_ERROR", error);
      setMessage("Nie udało się pobrać danych panelu admina. Sprawdź reguły Firestore.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const activeUsers = useMemo(() => {
    return users.filter((user) => {
      return (
        user.blocked !== true &&
        (
          user.accessStatus === "active" ||
          user.status === "approved" ||
          user.verified === true
        )
      );
    });
  }, [users]);

  const activeChannels = useMemo(() => {
    return channels.filter((channel) => channel.active !== false);
  }, [channels]);

  const waitingRegistrations = useMemo(() => {
    return registrations.filter((item) => {
      return (
        item.status === "profile_created" ||
        item.status === "waiting_admin_verification" ||
        item.status === "pending_verification" ||
        item.verificationStatus === "documents_uploaded" ||
        item.verificationStatus === "pending_documents" ||
        item.accountStatus === "pending_verification" ||
        item.accessStatus === "pending_verification"
      );
    });
  }, [registrations]);

  const latestRegistrations = useMemo(() => {
    return [...registrations]
      .sort((a, b) => {
        const aTime = a.createdAt?.seconds || 0;
        const bTime = b.createdAt?.seconds || 0;
        return bTime - aTime;
      })
      .slice(0, 5);
  }, [registrations]);

  const sortedChannels = useMemo(() => {
    return [...channels]
      .sort((a, b) => {
        const orderA = typeof a.order === "number" ? a.order : 999;
        const orderB = typeof b.order === "number" ? b.order : 999;

        if (orderA !== orderB) return orderA - orderB;
        return (a.name || "").localeCompare(b.name || "", "pl");
      })
      .slice(0, 6);
  }, [channels]);

  return (
    <main className="swdl-admin-page">
      <aside className="swdl-sidebar">
        <Link href="/" className="swdl-sidebar-logo">
          <span>▥</span>
          <strong>SWD-Ł</strong>
          <small>Panel administratora</small>
        </Link>

        <nav>
          <Link className="active" href="/admin">Panel główny</Link>
          <Link href="/admin/channels">Stwórz nowy kanał</Link>
          <Link href="/admin/registrations">Zweryfikuj użytkowników</Link>
          <Link href="/admin/messages">Napisz wiadomość</Link>
          <Link href="/admin/registrations">Lista użytkowników</Link>
          <Link href="/admin/channels">Edytuj kanał</Link>
          <Link href="/">Edytuj stronę WWW</Link>
          <Link href="/channels">Kanały</Link>
        </nav>

        <div className="swdl-sidebar-note">
          <strong>Bezpieczeństwo</strong>
          <p>Dane w panelu są pobierane z Firestore. Nie są to dane demonstracyjne.</p>
        </div>
      </aside>

      <section className="swdl-panel-content">
        <header className="swdl-panel-topbar">
          <div>
            <h1>Panel Administratora</h1>
            <span>Zarządzaj kanałami, użytkownikami, rejestracjami oraz treścią systemu.</span>
          </div>

          <button
            type="button"
            onClick={loadAdminData}
            className="rounded-2xl border border-slate-300 bg-white px-5 py-3 text-sm font-black text-slate-950 transition hover:border-red-500"
          >
            Odśwież dane
          </button>
        </header>

        {message ? (
          <div className="mb-6 rounded-2xl border border-red-300 bg-red-50 p-4 text-sm font-bold text-red-700">
            {message}
          </div>
        ) : null}

        {loading ? (
          <div className="rounded-[28px] border border-slate-200 bg-white p-8 text-center text-sm font-black text-slate-600 shadow">
            Ładowanie realnych danych z Firestore...
          </div>
        ) : (
          <>
            <div className="swdl-admin-stats">
              <article>
                <span>👥</span>
                <strong>{activeUsers.length}</strong>
                <small>Aktywni użytkownicy</small>
              </article>

              <article>
                <span>👤</span>
                <strong>{users.length}</strong>
                <small>Wszyscy użytkownicy</small>
              </article>

              <article>
                <span>📡</span>
                <strong>{activeChannels.length}</strong>
                <small>Aktywne kanały</small>
              </article>

              <article>
                <span>🟡</span>
                <strong>{waitingRegistrations.length}</strong>
                <small>Zgłoszenia do weryfikacji</small>
              </article>
            </div>

            <div className="swdl-admin-grid">
              <article className="swdl-table-card">
                <div className="swdl-card-header-row">
                  <h2>Ostatnio zarejestrowani użytkownicy</h2>
                  <Link href="/admin/registrations">Zobacz wszystkich</Link>
                </div>

                <table>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Imię i nazwisko</th>
                      <th>E-mail</th>
                      <th>Data rejestracji</th>
                      <th>Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {latestRegistrations.length === 0 ? (
                      <tr>
                        <td colSpan={5}>Brak rejestracji w Firestore.</td>
                      </tr>
                    ) : (
                      latestRegistrations.map((item) => {
                        const status =
                          item.status ||
                          item.accessStatus ||
                          item.accountStatus ||
                          item.verificationStatus;

                        return (
                          <tr key={item.id}>
                            <td>{item.id.slice(0, 8)}</td>
                            <td>{getFullName(item)}</td>
                            <td>{item.email || "-"}</td>
                            <td>{formatDate(item.createdAt)}</td>
                            <td>
                              <span
                                className={`status ${
                                  status === "rejected" || status === "blocked"
                                    ? "bad"
                                    : status === "approved" || status === "active"
                                      ? ""
                                      : "wait"
                                }`}
                              >
                                {getStatusLabel(status)}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </article>

              <article className="swdl-activity-card">
                <h2>Aktywność systemu</h2>
                <ul>
                  <li>
                    <span>👥</span>
                    <div>
                      <strong>Użytkownicy w bazie</strong>
                      <small>{users.length} dokumentów w kolekcji users</small>
                    </div>
                  </li>

                  <li>
                    <span>🟡</span>
                    <div>
                      <strong>Zgłoszenia oczekujące</strong>
                      <small>{waitingRegistrations.length} do weryfikacji</small>
                    </div>
                  </li>

                  <li>
                    <span>📡</span>
                    <div>
                      <strong>Kanały aktywne</strong>
                      <small>{activeChannels.length} aktywnych z {channels.length} wszystkich</small>
                    </div>
                  </li>

                  <li>
                    <span>✅</span>
                    <div>
                      <strong>Aktywni użytkownicy</strong>
                      <small>{activeUsers.length} zatwierdzonych kont</small>
                    </div>
                  </li>
                </ul>
              </article>

              <article className="swdl-table-card">
                <h2>Statystyki kanałów</h2>

                <table>
                  <thead>
                    <tr>
                      <th>Kanał</th>
                      <th>Powiat</th>
                      <th>Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {sortedChannels.length === 0 ? (
                      <tr>
                        <td colSpan={3}>Brak kanałów w Firestore.</td>
                      </tr>
                    ) : (
                      sortedChannels.map((channel) => (
                        <tr key={channel.id}>
                          <td>{channel.name || "-"}</td>
                          <td>{channel.county || "-"}</td>
                          <td>
                            <span className={`status ${channel.active === false ? "bad" : ""}`}>
                              {channel.active === false ? "Wyłączony" : "Aktywny"}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </article>

              <article className="swdl-quick-card">
                <h2>Szybkie akcje</h2>
                <Link href="/admin/channels">Stwórz nowy kanał</Link>
                <Link href="/admin/registrations">Zweryfikuj użytkowników</Link>
                <Link href="/admin/messages">Napisz wiadomość</Link>
                <Link href="/channels">Kanały publiczne</Link>
              </article>

              <article className="swdl-data-card">
                <h2>Informacje systemowe</h2>

                <dl>
                  <div>
                    <dt>Źródło danych</dt>
                    <dd>Firestore</dd>
                  </div>

                  <div>
                    <dt>Kolekcja users</dt>
                    <dd>{users.length}</dd>
                  </div>

                  <div>
                    <dt>Kolekcja webRegistrations</dt>
                    <dd>{registrations.length}</dd>
                  </div>

                  <div>
                    <dt>Kolekcja channels</dt>
                    <dd>{channels.length}</dd>
                  </div>

                  <div>
                    <dt>Status panelu</dt>
                    <dd className="positive">Online</dd>
                  </div>
                </dl>
              </article>
            </div>
          </>
        )}
      </section>
    </main>
  );
}

