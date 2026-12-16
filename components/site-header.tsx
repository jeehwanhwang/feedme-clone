import Link from "next/link";

import { SignOutButton } from "@/components/auth/sign-out-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

export async function SiteHeader() {
  const supabase = await createClient();
  // 서버에서 서명을 검증한 claims만 믿는다. 쿠키의 세션 값은 위조될 수 있다.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);

  return (
    <header className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-4 pt-6 sm:px-6">
      <Link href="/" className="flex items-center gap-2 text-[0.9375rem] font-semibold">
        <span className="grid size-7 place-items-center rounded-md bg-primary font-mono text-xs text-primary-foreground">
          M↓
        </span>
        feedme
      </Link>
      <nav aria-label="계정" className="flex items-center gap-1">
        {signedIn ? (
          <>
            <Link href="/saved" className={buttonVariants({ variant: "ghost", size: "sm" })}>
              저장한 글
            </Link>
            <Link href="/settings" className={buttonVariants({ variant: "ghost", size: "sm" })}>
              설정
            </Link>
            <SignOutButton />
          </>
        ) : (
          <Link href="/auth/login" className={buttonVariants({ variant: "ghost", size: "sm" })}>
            로그인
          </Link>
        )}
        <ThemeToggle />
      </nav>
    </header>
  );
}
