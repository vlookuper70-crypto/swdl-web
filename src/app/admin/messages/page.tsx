"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  addDoc,
  collection,
  doc,
  getDocs,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";

type ChannelItem = {
  id: string;
  name: string;
  county?: string;
  active?: boolean;
  order?: number;
};

type AdminMessage = {
  id: string;
  title?: string;
  body?: string;
  active?: boolean;
  targetAll?: boolean;
  targetChannels?: string[];
  priority?: "normal" | "important" | "urgent";
  createdAt?: any;
};

export default function AdminMessagesPage() {
  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [messages, setMessages] = useState<AdminMessage[]>([]);

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [priority, setPriority] = useState<"normal" | "important" | "urgent">("normal");
  const [targetAll, setTargetAll] = useState(true);
  const [targetChannels, setTargetChannels] = useState<string[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const activeChannels = useMemo(() => {
    return channels
      .filter((channel) => channel.active !== false)
      .sort((a, b) => {
        const orderA = typeof a.order === "number" ? a.order : 999;
        const orderB = typeof b.order === "number" ? b.order : 999;

        if (orderA !== orderB) return orderA - orderB;
        return (a.name || "").localeCompare(b.name || "", "pl");
      });
  }, [channels]);

  const sortedMessages = useMemo(() => {
    return [...messages].sort((a, b) => {
      const aTime = a.createdAt?.seconds || 0;
      const bTime = b.createdAt?.seconds || 0;
      return bTime - aTime;
    });
  }, [messages]);

  const loadData = async () => {
    try {
      setLoading(true);
      setMessage("");

      const [channelsSnapshot, messagesSnapshot] = await Promise.all([
        getDocs(collection(db, "channels")),
        getDocs(collection(db, "adminTextMessages")),
      ]);

      setChannels(
        channelsSnapshot.docs.map((item) => ({
          id: item.id,
          ...(item.data() as Omit<ChannelItem, "id">),
        }))
      );

      setMessages(
        messagesSnapshot.docs.map((item) => ({
          id: item.id,
          ...(item.data() as Omit<AdminMessage, "id">),
        }))
      );
    } catch (error) {
      console.log("ADMIN_MESSAGES_LOAD_ERROR", error);
      setMessage("Nie udało się pobrać wiadomości. Sprawdź reguły Firestore.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const toggleTargetChannel = (channelName: string) => {
    setTargetChannels((previous) => {
      if (previous.includes(channelName)) {
        return previous.filter((item) => item !== channelName);
      }

      return [...previous, channelName];
    });
  };

  const handleCreateMessage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");

    if (!title.trim() || !body.trim()) {
      setMessage("Podaj tytuł i treść wiadomości.");
      return;
    }

    if (!targetAll && targetChannels.length === 0) {
      setMessage("Wybierz przynajmniej jeden kanał albo zaznacz wysyłkę do wszystkich.");
      return;
    }

    try {
      setSaving(true);

      await addDoc(collection(db, "adminTextMessages"), {
        title: title.trim(),
        body: body.trim(),
        active: true,
        targetAll,
        targetChannels: targetAll ? [] : targetChannels,
        priority,
        source: "swdl-web-admin",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setTitle("");
      setBody("");
      setPriority("normal");
      setTargetAll(true);
      setTargetChannels([]);

      setMessage("Wiadomość została zapisana.");
      await loadData();
    } catch (error) {
      console.log("ADMIN_MESSAGE_CREATE_ERROR", error);
      setMessage("Nie udało się zapisać wiadomości.");
    } finally {
      setSaving(false);
    }
  };

  const toggleMessageActive = async (item: AdminMessage) => {
    try {
      const nextActive = item.active === false;

      await updateDoc(doc(db, "adminTextMessages", item.id), {
        active: nextActive,
        updatedAt: serverTimestamp(),
      });

      setMessages((previous) =>
        previous.map((row) =>
          row.id === item.id ? { ...row, active: nextActive } : row
        )
      );

      setMessage(nextActive ? "Wiadomość została aktywowana." : "Wiadomość została wyłączona.");
    } catch (error) {
      console.log("ADMIN_MESSAGE_TOGGLE_ERROR", error);
      setMessage("Nie udało się zmienić statusu wiadomości.");
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 px-5 py-8 text-white">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <Link href="/admin" className="text-sm font-bold text-emerald-400 hover:text-emerald-300">
              ← Panel administratora
            </Link>

            <h1 className="mt-4 text-3xl font-black md:text-5xl">
              Wiadomości administratora
            </h1>

            <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-300">
              Twórz komunikaty widoczne w panelu użytkownika. Wiadomości są zapisywane w kolekcji
              Firestore <strong>adminTextMessages</strong>.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/admin/orders"
              className="rounded-2xl border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-black text-white transition hover:border-emerald-400"
            >
              Zamówienia
            </Link>

            <button
              type="button"
              onClick={loadData}
              className="rounded-2xl border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-black text-white transition hover:border-emerald-400"
            >
              Odśwież
            </button>
          </div>
        </div>

        <div className="mt-7 grid gap-6 lg:grid-cols-[420px_1fr]">
          <form
            onSubmit={handleCreateMessage}
            className="rounded-[28px] border border-slate-800 bg-slate-900 p-6 shadow-2xl"
          >
            <h2 className="text-2xl font-black">Nowa wiadomość</h2>

            <label className="mt-5 grid gap-2 text-sm font-bold">
              Tytuł
              <input
                className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-emerald-400"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="np. Komunikat organizacyjny"
              />
            </label>

            <label className="mt-5 grid gap-2 text-sm font-bold">
              Treść
              <textarea
                className="min-h-[160px] rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-emerald-400"
                value={body}
                onChange={(event) => setBody(event.target.value)}
                placeholder="Treść komunikatu dla użytkowników..."
              />
            </label>

            <label className="mt-5 grid gap-2 text-sm font-bold">
              Priorytet
              <select
                className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-emerald-400"
                value={priority}
                onChange={(event) => setPriority(event.target.value as "normal" | "important" | "urgent")}
              >
                <option value="normal">Normalny</option>
                <option value="important">Ważny</option>
                <option value="urgent">Pilny</option>
              </select>
            </label>

            <label className="mt-5 flex items-start gap-3 rounded-2xl border border-slate-800 bg-slate-950 p-4 text-sm font-bold">
              <input
                type="checkbox"
                checked={targetAll}
                onChange={(event) => setTargetAll(event.target.checked)}
              />
              Wyślij do wszystkich użytkowników
            </label>

            {!targetAll ? (
              <div className="mt-5 grid gap-2">
                <p className="text-sm font-black">Kanały docelowe</p>

                {activeChannels.length === 0 ? (
                  <p className="text-sm text-slate-400">Brak aktywnych kanałów.</p>
                ) : (
                  <div className="grid gap-2">
                    {activeChannels.map((channel) => (
                      <button
                        type="button"
                        key={channel.id}
                        onClick={() => toggleTargetChannel(channel.name)}
                        className={`rounded-2xl border px-4 py-3 text-left text-sm font-black transition ${
                          targetChannels.includes(channel.name)
                            ? "border-emerald-400 bg-emerald-500 text-slate-950"
                            : "border-slate-700 bg-slate-950 text-white hover:border-emerald-400"
                        }`}
                      >
                        {channel.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : null}

            {message ? (
              <div className="mt-5 rounded-2xl border border-slate-700 bg-slate-950 p-4 text-sm font-bold text-slate-200">
                {message}
              </div>
            ) : null}

            <button
              disabled={saving}
              className="mt-5 w-full rounded-2xl bg-emerald-500 px-5 py-4 text-sm font-black text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Zapisywanie..." : "Zapisz wiadomość"}
            </button>
          </form>

          <div className="rounded-[28px] border border-slate-800 bg-slate-900 p-6 shadow-2xl">
            <h2 className="text-2xl font-black">Lista wiadomości</h2>

            {loading ? (
              <div className="mt-5 rounded-2xl border border-slate-800 bg-slate-950 p-5 text-sm font-black text-slate-300">
                Ładowanie wiadomości...
              </div>
            ) : sortedMessages.length === 0 ? (
              <div className="mt-5 rounded-2xl border border-slate-800 bg-slate-950 p-5">
                <h3 className="text-xl font-black">Brak wiadomości</h3>
                <p className="mt-2 text-sm text-slate-400">
                  Dodaj pierwszy komunikat administratora.
                </p>
              </div>
            ) : (
              <div className="mt-5 grid gap-4">
                {sortedMessages.map((item) => (
                  <article key={item.id} className="rounded-2xl border border-slate-800 bg-slate-950 p-5">
                    <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-3">
                          <h3 className="text-xl font-black">{item.title}</h3>

                          <span className="rounded-full border border-slate-700 px-3 py-1 text-xs font-black text-slate-300">
                            {item.priority || "normal"}
                          </span>

                          <span
                            className={`rounded-full border px-3 py-1 text-xs font-black ${
                              item.active === false
                                ? "border-red-500 bg-red-500/10 text-red-200"
                                : "border-emerald-500 bg-emerald-500/10 text-emerald-300"
                            }`}
                          >
                            {item.active === false ? "Wyłączona" : "Aktywna"}
                          </span>
                        </div>

                        <p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-300">
                          {item.body}
                        </p>

                        <p className="mt-3 text-xs text-slate-500">
                          Odbiorcy: {item.targetAll ? "wszyscy" : item.targetChannels?.join(", ") || "-"}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleMessageActive(item)}
                        className={`rounded-2xl px-5 py-3 text-sm font-black transition ${
                          item.active === false
                            ? "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                            : "border border-red-500 bg-red-500/10 text-red-200 hover:bg-red-500/20"
                        }`}
                      >
                        {item.active === false ? "Aktywuj" : "Wyłącz"}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
