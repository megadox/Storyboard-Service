"use client";
import { useState } from "react";
import { browserClient } from "@/lib/supabase-browser";
import { SITE_NAME } from "@/lib/env";

export function LoginForm({ error }: { error: string | null }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [err, setErr] = useState(error);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    setErr(null);
    const { error } = await browserClient().auth.signInWithOtp({
      email,
      // 회원가입 차단: 이미 있는 계정에만 링크를 보낸다
      options: { shouldCreateUser: false, emailRedirectTo: `${location.origin}/admin/auth/callback` },
    });
    if (error) { setErr(error.message); setState("idle"); } else setState("sent");
  }

  return (
    <main className="login">
      <form onSubmit={submit}>
        <h1>{SITE_NAME} 관리자</h1>
        {state === "sent" ? (
          <p>{email} 으로 로그인 링크를 보냈습니다. 메일의 링크를 이 브라우저에서 여세요.</p>
        ) : (
          <>
            <p>등록된 관리자 이메일로 로그인 링크를 받습니다.</p>
            <input type="email" required placeholder="admin@example.com" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
            <button className="b pri" disabled={state === "sending"}>{state === "sending" ? "보내는 중…" : "로그인 링크 받기"}</button>
          </>
        )}
        {err && <p style={{ color: "var(--red)" }}>{err}</p>}
      </form>
    </main>
  );
}
