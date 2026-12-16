"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

export function SignOutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function handleSignOut() {
    setPending(true);
    await createClient().auth.signOut();
    // 로그아웃 뒤 홈으로 보내고, 서버에서 렌더링된 헤더도 새로 받아 온다.
    router.replace("/");
    router.refresh();
    setPending(false);
  }

  return (
    <Button variant="ghost" size="sm" onClick={handleSignOut} disabled={pending}>
      로그아웃
    </Button>
  );
}
