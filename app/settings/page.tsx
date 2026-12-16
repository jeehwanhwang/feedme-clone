import { redirect } from "next/navigation";

import { ProfileForm } from "@/components/profile-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "설정 · feedme" };

export default async function SettingsPage() {
  const supabase = await createClient();

  // proxy.ts에서도 막지만, 페이지에서도 서버가 검증한 claims로 다시 확인한다.
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) redirect("/auth/login?next=/settings");

  // RLS가 본인 행만 돌려준다.
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("email, display_name")
    .eq("id", claims.claims.sub)
    .maybeSingle();

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 py-10 sm:px-6">
      <h1 className="font-heading text-2xl font-semibold tracking-tight">설정</h1>
      {error || !profile ? (
        <Alert variant="destructive">
          <AlertTitle>프로필을 불러오지 못했습니다</AlertTitle>
          <AlertDescription>잠시 후 다시 시도해 주세요.</AlertDescription>
        </Alert>
      ) : (
        <ProfileForm email={profile.email} displayName={profile.display_name ?? ""} userId={claims.claims.sub} />
      )}
    </main>
  );
}
