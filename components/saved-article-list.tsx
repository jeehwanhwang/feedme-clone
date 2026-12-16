import { BookmarkIcon } from "lucide-react";
import Link from "next/link";

import { DeleteArticleButton } from "@/components/delete-article-button";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { formatSavedAt, type SavedArticle } from "@/lib/saved-articles";

type Item = Pick<SavedArticle, "id" | "title" | "author" | "domain" | "saved_at">;

export function SavedArticleList({ articles }: { articles: Item[] }) {
  if (articles.length === 0) {
    return (
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <BookmarkIcon />
          </EmptyMedia>
          <EmptyTitle>저장한 글이 없습니다</EmptyTitle>
          <EmptyDescription>페이지를 변환한 뒤 저장을 누르면 여기에 모입니다.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Link href="/" className={buttonVariants({ variant: "outline", size: "sm" })}>
            페이지 변환하러 가기
          </Link>
        </EmptyContent>
      </Empty>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {articles.map((a) => (
        <li key={a.id}>
          <Card className="flex-row items-center gap-3 p-4">
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <Link
                href={`/saved/${a.id}`}
                className="font-heading text-base leading-snug font-semibold tracking-tight text-balance hover:underline"
              >
                {a.title}
              </Link>
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.8125rem] text-muted-foreground">
                {[a.author, a.domain, formatSavedAt(a.saved_at)].filter(Boolean).map((part, i) => (
                  <span key={i} className="flex items-center gap-2">
                    {i > 0 && <span aria-hidden className="size-[3px] rounded-full bg-current opacity-60" />}
                    {part}
                  </span>
                ))}
              </p>
            </div>
            <DeleteArticleButton id={a.id} title={a.title} />
          </Card>
        </li>
      ))}
    </ul>
  );
}
