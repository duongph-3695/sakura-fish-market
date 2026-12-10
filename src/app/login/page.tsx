"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

function LoginForm() {
  const next = useSearchParams().get("next") || "/";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await createClient().auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      setError("メールアドレスまたはパスワードが正しくありません");
      setBusy(false);
      return;
    }
    // full reload so the middleware sees the new session cookie
    window.location.href = next.startsWith("/") ? next : "/";
  };

  return (
    <form onSubmit={submit} className="w-full max-w-sm rounded-lg border border-slate-200 bg-white p-8 shadow-sm">
      <p className="text-xs font-semibold tracking-widest text-sky-700">SCR-001</p>
      <h1 className="mb-1 text-xl font-bold text-slate-800">桜水産市場 運営支援システム</h1>
      <p className="mb-6 text-sm text-slate-500">ログイン（プロトタイプ）</p>
      {error && <div className="mb-4 rounded border border-rose-300 bg-rose-50 px-3 py-2 text-sm text-rose-800">{error}</div>}
      <label className="mb-3 block">
        <span className="mb-1 block text-xs font-semibold text-slate-600">メールアドレス</span>
        <input
          type="email"
          required
          autoFocus
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
          placeholder="trade@sakura-demo.example.com"
        />
      </label>
      <label className="mb-6 block">
        <span className="mb-1 block text-xs font-semibold text-slate-600">パスワード</span>
        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
        />
      </label>
      <button disabled={busy} className="w-full rounded bg-sky-700 py-2 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-50">
        {busy ? "ログイン中…" : "ログイン"}
      </button>
      <p className="mt-6 text-xs leading-relaxed text-slate-400">
        デモアカウントは README.md を参照してください。MFA・パスワード再設定は本プロトタイプでは対象外です。
      </p>
    </form>
  );
}

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-b from-sky-900 to-slate-800 p-4">
      <Suspense>
        <LoginForm />
      </Suspense>
    </main>
  );
}
