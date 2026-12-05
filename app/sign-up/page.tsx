import AppShell from "@/components/chrome/AppShell";
import AuthForm from "@/components/auth/AuthForm";
import { safeNext } from "@/lib/auth/next";
import { currentPuzzleDate } from "@/lib/games/date";

export const metadata = { title: "Create an account" };

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;
  return (
    <AppShell today={currentPuzzleDate()}>
      <AuthForm mode="sign-up" next={safeNext(next)} />
    </AppShell>
  );
}
