"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";

type ProfileFormProps = { userId: string; email: string; displayName: string };

export function ProfileForm({ userId, email, displayName }: ProfileFormProps) {
  const router = useRouter();
  const [name, setName] = useState(displayName);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);

    // 권한은 display_name 컬럼에만 열려 있고, RLS가 본인 행만 허용한다.
    const { error } = await createClient()
      .from("profiles")
      .update({ display_name: name.trim() || null })
      .eq("id", userId);

    setPending(false);
    if (error) {
      toast.error("저장하지 못했습니다. 잠시 후 다시 시도해 주세요.");
      return;
    }
    toast.success("저장했습니다.");
    router.refresh();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>프로필</CardTitle>
        <CardDescription>표시 이름만 바꿀 수 있습니다.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="profile-email">이메일</FieldLabel>
              <Input id="profile-email" type="email" value={email} readOnly />
              <FieldDescription>가입한 이메일은 바꿀 수 없습니다.</FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="display-name">표시 이름</FieldLabel>
              <Input
                id="display-name"
                value={name}
                maxLength={50}
                autoComplete="nickname"
                onChange={(e) => setName(e.target.value)}
              />
            </Field>
          </FieldGroup>
          <Button type="submit" disabled={pending}>
            {pending ? "저장 중..." : "저장"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
