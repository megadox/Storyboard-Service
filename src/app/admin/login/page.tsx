import { LoginForm } from "./LoginForm";

const ERRORS: Record<string, string> = {
  forbidden: "관리자로 등록되지 않은 계정입니다.",
  config: "Supabase 환경변수가 설정되지 않았습니다. README의 설정 절차를 확인하세요.",
  auth: "로그인 링크가 만료되었거나 올바르지 않습니다. 다시 요청하세요.",
};

export default async function Login({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  return <LoginForm error={e ? ERRORS[e] ?? null : null} />;
}
