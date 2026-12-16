import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { SavedArticleView } from "@/components/saved-article-view";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import type { SavedArticle } from "@/lib/saved-articles";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "저장한 글 · feedme" };

// uuid 형식이 아닌 id를 조회하면 Postgres가 이 코드로 거절한다.
const INVALID_TEXT_REPRESENTATION = "22P02";

export default async function SavedArticlePage({ params }: PageProps<"/saved/[id]">) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) redirect(`/auth/login?next=${encodeURIComponent(`/saved/${id}`)}`);

  // RLS가 본인 행만 돌려주므로, 남의 글과 없는 글은 같은 결과(없음)가 된다.
  const { data, error } = await supabase
    .from("saved_articles")
    .select("id, url, title, author, domain, published, markdown, saved_at")
    .eq("id", id)
    .maybeSingle();

  if (error?.code === INVALID_TEXT_REPRESENTATION || (!error && !data)) notFound();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-4 sm:px-6">
      <nav aria-label="경로">
        <Link href="/saved" className={buttonVariants({ variant: "ghost", size: "sm" })}>
          ← 저장한 글
        </Link>
      </nav>
      {error || !data ? (
        <Alert variant="destructive">
          <AlertTitle>저장한 글을 불러오지 못했습니다</AlertTitle>
          <AlertDescription>잠시 후 다시 시도해 주세요.</AlertDescription>
        </Alert>
      ) : (
        <SavedArticleView article={data as SavedArticle} />
      )}
    </main>
  );
}
