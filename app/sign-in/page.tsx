import AppShell, { PageLayout } from "@/components/chrome/AppShell";
import AuthForm from "@/components/auth/AuthForm";
import { safeNext } from "@/lib/auth/next";
import { currentPuzzleDate } from "@/lib/games/date";

export const metadata = { title: "Sign in" };

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;
  return (
    <AppShell today={currentPuzzleDate()}>
      <PageLayout>
        <AuthForm mode="sign-in" next={safeNext(next)} />
      </PageLayout>
    </AppShell>
  );
}
