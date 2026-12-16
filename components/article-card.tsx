import type { ReactNode } from "react";

import { ExportToolbar, type PromptState } from "@/components/export-toolbar";
import { MarkdownView } from "@/components/markdown-view";
import { Card } from "@/components/ui/card";
import { formatPublished } from "@/lib/export";

type Props = {
  title: string;
  /** 제목 아래 한 줄에 점으로 구분해 보여 줄 항목. 빈 값은 건너뛴다. */
  meta: ReactNode[];
  markdown: string;
  prompt: PromptState;
  onPromptChange: (next: PromptState) => void;
  /** 도구 줄의 .md 다운로드 옆에 놓을 버튼. */
  toolbarExtra?: ReactNode;
  /** 메타 줄 아래에 놓을 보조 영역. */
  headerExtra?: ReactNode;
};

/** 변환 결과와 저장한 글 상세가 함께 쓰는 글 카드: 제목·메타, 내보내기 도구 줄, 본문. */
export function ArticleCard({ title, meta, markdown, prompt, onPromptChange, toolbarExtra, headerExtra }: Props) {
  const parts = meta.filter(Boolean);
  return (
    <Card className="gap-0 overflow-visible p-0">
      <header className="flex flex-col gap-2 rounded-t-xl border-b px-5 pt-5 pb-4">
        <h2 className="font-heading text-[1.375rem] leading-snug font-semibold tracking-tight text-balance">{title}</h2>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.8125rem] text-muted-foreground">
          {parts.map((part, i) => (
            <span key={i} className="flex items-center gap-2">
              {i > 0 && <span aria-hidden className="size-[3px] rounded-full bg-current opacity-60" />}
              {part}
            </span>
          ))}
        </p>
        {headerExtra}
      </header>
      <ExportToolbar
        title={title}
        markdown={markdown}
        prompt={prompt}
        onPromptChange={onPromptChange}
        extra={toolbarExtra}
      />
      <MarkdownView markdown={markdown} />
    </Card>
  );
}

/** 변환 결과 메타 줄: 작성자, 도메인, 발행일. */
export function articleMeta(a: { author: string; domain: string; published: string }): ReactNode[] {
  return [a.author, a.domain, formatPublished(a.published)];
}
