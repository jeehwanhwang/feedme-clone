"use client";

import { BookmarkCheckIcon, BookmarkIcon, Loader2Icon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { Button, buttonVariants } from "@/components/ui/button";
import { type ArticleInput, restoreLoginHref, saveArticle } from "@/lib/saved-articles";
import { createClient } from "@/lib/supabase/client";

type Props = { signedIn: boolean; article: ArticleInput };

/** 변환 결과를 저장한다. 비로그인이면 로그인 화면으로 가는 링크가 되고, 로그인 뒤 같은 URL이 복원된다. */
export function SaveButton({ signedIn, article }: Props) {
  const [status, setStatus] = useState<"idle" | "pending" | "saved">("idle");

  if (!signedIn) {
    return (
      <Link href={restoreLoginHref(article.url)} className={buttonVariants({ variant: "outline", size: "sm" })}>
        <BookmarkIcon />
        저장
      </Link>
    );
  }

  async function save() {
    setStatus("pending");
    const outcome = await saveArticle(createClient(), article);
    if (outcome === "failed") {
      setStatus("idle");
      toast.error("저장하지 못했습니다", { description: "잠시 후 다시 시도해 주세요." });
      return;
    }
    setStatus("saved");
    toast.success(outcome === "created" ? "저장했습니다" : "이미 저장된 글을 최신 내용으로 갱신했습니다");
  }

  if (status === "saved") {
    return (
      <Button variant="outline" size="sm" disabled>
        <BookmarkCheckIcon />
        저장됨
      </Button>
    );
  }

  return (
    <Button variant="outline" size="sm" onClick={save} disabled={status === "pending"}>
      {status === "pending" ? <Loader2Icon className="animate-spin" /> : <BookmarkIcon />}
      {status === "pending" ? "저장 중…" : "저장"}
    </Button>
  );
}
