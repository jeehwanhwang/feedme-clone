"use client";

import { Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

type Props = {
  id: string;
  title: string;
  /** 지운 뒤 이동할 경로. 없으면 현재 화면의 서버 데이터를 새로 받아 온다. */
  redirectTo?: string;
};

export function DeleteArticleButton({ id, title, redirectTo }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  async function remove() {
    setPending(true);
    // RLS가 본인 행만 지우게 한다. 남의 행이면 0건이 지워질 뿐 오류는 아니다.
    const { error } = await createClient().from("saved_articles").delete().eq("id", id);
    setPending(false);
    setOpen(false);
    if (error) {
      toast.error("삭제하지 못했습니다", { description: "잠시 후 다시 시도해 주세요." });
      return;
    }
    toast.success("삭제했습니다");
    if (redirectTo) router.replace(redirectTo);
    else router.refresh();
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger
        render={
          <Button variant="ghost" size="icon-sm" aria-label={`삭제: ${title}`}>
            <Trash2Icon />
          </Button>
        }
      />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>이 글을 삭제할까요?</AlertDialogTitle>
          <AlertDialogDescription>
            “{title}”을(를) 저장한 글에서 지웁니다. 삭제하면 복구할 수 없습니다.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>취소</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={remove} disabled={pending}>
            삭제
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
