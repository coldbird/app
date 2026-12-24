import { LoginForm } from "@/components/auth/login-form";

interface LoginPageProps {
  readonly searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { callbackUrl, error } = await searchParams;
  return <LoginForm callbackUrl={callbackUrl} error={error} />;
}
