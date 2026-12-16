"use client";

import { ExternalLinkIcon } from "lucide-react";
import { useState } from "react";

import { ArticleCard, articleMeta } from "@/components/article-card";
import { DeleteArticleButton } from "@/components/delete-article-button";
import { type PromptState } from "@/components/export-toolbar";
import { formatSavedAt, type SavedArticle } from "@/lib/saved-articles";

const EMPTY_PROMPT: PromptState = { selected: null, custom: "" };

/** 저장해 둔 본문을 변환 직후와 같은 카드로 다시 보여 준다. 원본 페이지는 가져오지 않는다. */
export function SavedArticleView({ article }: { article: SavedArticle }) {
  const [prompt, setPrompt] = useState<PromptState>(EMPTY_PROMPT);

  return (
    <ArticleCard
      title={article.title}
      meta={[...articleMeta(article), `${formatSavedAt(article.saved_at)}에 저장`]}
      markdown={article.markdown}
      prompt={prompt}
      onPromptChange={setPrompt}
      toolbarExtra={<DeleteArticleButton id={article.id} title={article.title} redirectTo="/saved" />}
      headerExtra={
        <a
          href={article.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex w-fit items-center gap-1 text-[0.8125rem] text-muted-foreground underline underline-offset-4 hover:text-foreground"
        >
          원본 보기
          <ExternalLinkIcon className="size-3.5" />
        </a>
      }
    />
  );
}
