"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { auth, db, storage } from "@/lib/firebase";

type UserProfile = {
  name?: string;
  email?: string;
  verificationStatus?: string;
  membershipCardUrl?: string;
  facePhotoUrl?: string;
};

export default function VerifyPage() {
  const [membershipCardFile, setMembershipCardFile] = useState<File | null>(null);
  const [facePhotoFile, setFacePhotoFile] = useState<File | null>(null);

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  const [checking, setChecking] = useState(true);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      setProfile(null);

      if (!user) {
        setChecking(false);
        return;
      }

      try {
        const snapshot = await getDoc(doc(db, "users", user.uid));

        if (snapshot.exists()) {
          setProfile(snapshot.data() as UserProfile);
        }
      } catch (error) {
        console.log("VERIFY_PROFILE_LOAD_ERROR", error);
        setMessage("Nie udało się pobrać profilu użytkownika.");
      } finally {
        setChecking(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const uploadFile = async (file: File, path: string) => {
    const fileRef = ref(storage, path);
    await uploadBytes(fileRef, file);
    return getDownloadURL(fileRef);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");

    if (!currentUser) {
      setMessage("Nie wykryto zalogowanego użytkownika. Najpierw utwórz profil.");
      return;
    }

    if (!membershipCardFile || !facePhotoFile) {
      setMessage("Dodaj zdjęcie dokumentu przynależności oraz zdjęcie twarzy.");
      return;
    }

    try {
      setLoading(true);

      const membershipPath = `web-verifications/${currentUser.uid}/membership-card-${Date.now()}-${membershipCardFile.name}`;
      const facePath = `web-verifications/${currentUser.uid}/face-photo-${Date.now()}-${facePhotoFile.name}`;

      const membershipCardUrl = await uploadFile(membershipCardFile, membershipPath);
      const facePhotoUrl = await uploadFile(facePhotoFile, facePath);

      const verificationData = {
        membershipCardUrl,
        facePhotoUrl,
        membershipCardStoragePath: membershipPath,
        facePhotoStoragePath: facePath,
        verificationStatus: "documents_uploaded",
        status: "waiting_admin_verification",
        accountStatus: "waiting_admin_verification",
        accessStatus: "waiting_admin_verification",
        updatedAt: serverTimestamp(),
      };

      await Promise.all([
        setDoc(doc(db, "webRegistrations", currentUser.uid), verificationData, { merge: true }),
        setDoc(doc(db, "users", currentUser.uid), verificationData, { merge: true }),
      ]);

      window.location.href = "/checkout";
    } catch (error) {
      console.log("VERIFY_UPLOAD_ERROR", error);
      setMessage("Nie udało się przesłać dokumentów. Sprawdź reguły Storage/Firestore i spróbuj ponownie.");
    } finally {
      setLoading(false);
    }
  };

  if (checking) {
    return (
      <main className="min-h-screen bg-slate-950 px-5 py-8 text-white">
        <div className="mx-auto max-w-3xl rounded-[32px] border border-slate-800 bg-slate-900 p-8 text-center">
          <h1 className="text-2xl font-black">Sprawdzanie konta...</h1>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 px-5 py-8 text-white">
      <div className="mx-auto max-w-3xl">
        <Link href="/register" className="text-sm font-bold text-emerald-400 hover:text-emerald-300">
          ← Wróć do rejestracji
        </Link>

        <div className="mt-6 rounded-[32px] border border-slate-800 bg-slate-900 p-6 shadow-2xl md:p-8">
          <p className="text-sm font-black uppercase tracking-[0.25em] text-amber-400">
            Etap II
          </p>

          <h1 className="mt-3 text-3xl font-black md:text-4xl">
            Weryfikacja użytkownika
          </h1>

          <p className="mt-3 text-sm leading-7 text-slate-300">
            Prześlij zdjęcie legitymacji przynależności oraz zdjęcie twarzy. Administrator sprawdzi
            zgłoszenie w panelu admina.
          </p>

          <div className="mt-5 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm leading-6 text-amber-100">
            <p className="font-black">Ważne:</p>
            <p>
              Na dokumencie powinno być widoczne imię, nazwisko i zdjęcie. PESEL, dokładny adres i
              inne zbędne dane możesz zakryć przed wysłaniem.
            </p>
          </div>

          {!currentUser ? (
            <div className="mt-6 rounded-2xl border border-slate-700 bg-slate-950 p-4 text-sm font-bold text-slate-200">
              Nie jesteś zalogowany. Najpierw utwórz profil.
              <Link href="/register" className="ml-2 text-emerald-400">
                Przejdź do rejestracji
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-7 grid gap-5">
              <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4 text-sm text-slate-300">
                Zalogowany użytkownik:{" "}
                <span className="font-black text-white">{profile?.email || currentUser.email}</span>
                <br />
                Status weryfikacji:{" "}
                <span className="font-black text-amber-300">{profile?.verificationStatus || "pending_documents"}</span>
              </div>

              <label className="grid gap-2 text-sm font-bold">
                Zdjęcie legitymacji przynależności
                <input
                  type="file"
                  accept="image/*"
                  className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-emerald-400"
                  onChange={(event) => setMembershipCardFile(event.target.files?.[0] || null)}
                />
              </label>

              <label className="grid gap-2 text-sm font-bold">
                Zdjęcie twarzy
                <input
                  type="file"
                  accept="image/*"
                  className="rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-emerald-400"
                  onChange={(event) => setFacePhotoFile(event.target.files?.[0] || null)}
                />
              </label>

              {message ? (
                <div className="rounded-2xl border border-slate-700 bg-slate-950 p-4 text-sm font-bold text-slate-200">
                  {message}
                </div>
              ) : null}

              <button
                disabled={loading}
                className="rounded-2xl bg-emerald-500 px-5 py-4 text-sm font-black text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Przesyłanie dokumentów..." : "Prześlij dokumenty i przejdź do płatności"}
              </button>

              <Link
                href="/checkout"
                className="rounded-2xl border border-slate-700 px-5 py-4 text-center text-sm font-black text-white transition hover:border-emerald-400"
              >
                Mam już przesłane dokumenty — przejdź do płatności
              </Link>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
