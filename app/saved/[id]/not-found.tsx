import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";

export default function SavedArticleNotFound() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 px-4 py-10 text-center sm:px-6">
      <h1 className="font-heading text-2xl font-semibold tracking-tight">찾을 수 없는 글입니다</h1>
      <p className="text-[0.9375rem] text-muted-foreground">삭제되었거나 주소가 잘못된 글입니다.</p>
      <Link href="/saved" className={buttonVariants({ variant: "outline", size: "sm" })}>
        저장한 글로 돌아가기
      </Link>
    </main>
  );
}
