"use client";
import { useState } from "react";
import { browserClient } from "@/lib/supabase-browser";
import { SITE_NAME } from "@/lib/env";

/** 이메일 + 비밀번호 로그인. 계정은 Supabase 대시보드에서만 만든다(회원가입 차단), 관리자 여부는 서버가 다시 확인. */
export function LoginForm({ error }: { error: string | null }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(error);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const { error } = await browserClient().auth.signInWithPassword({ email, password });
    if (error) {
      setErr(error.message === "Invalid login credentials" ? "이메일 또는 비밀번호가 올바르지 않습니다." : error.message);
      setBusy(false);
      return;
    }
    // 세션 쿠키가 생겼으니 서버 렌더 화면으로 전체 이동
    location.assign("/admin");
  }

  return (
    <main className="login">
      <form onSubmit={submit}>
        <h1>{SITE_NAME} 관리자</h1>
        <input type="email" required autoComplete="username" placeholder="이메일" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
        <input type="password" required autoComplete="current-password" placeholder="비밀번호" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button className="b pri" disabled={busy}>{busy ? "로그인 중…" : "로그인"}</button>
        {err && <p style={{ color: "var(--red)" }}>{err}</p>}
      </form>
    </main>
  );
}
