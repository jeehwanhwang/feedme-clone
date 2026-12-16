"use client";

import { ArrowUpRightIcon, ClipboardPasteIcon, CopyIcon, DownloadIcon } from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  buildPayload,
  type LlmService,
  PROMPT_PRESETS,
  planLlmHandoff,
  toFilename,
} from "@/lib/export";

export const CUSTOM_PROMPT = "custom";

export type PromptState = { selected: string | null; custom: string };

type Props = {
  title: string;
  markdown: string;
  prompt: PromptState;
  onPromptChange: (next: PromptState) => void;
  /** .md 다운로드 옆에 놓을 추가 버튼(예: 저장). */
  extra?: ReactNode;
};

/** 선택한 프롬프트의 실제 문구. 선택하지 않았거나 직접 입력이 비었으면 빈 문자열. */
export function resolvePrompt({ selected, custom }: PromptState): string {
  if (!selected) return "";
  return selected === CUSTOM_PROMPT ? custom.trim() : selected;
}

async function writeClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

const copyFailed = () =>
  toast.error("클립보드에 복사하지 못했습니다", {
    description: "브라우저가 복사를 막았습니다. 아래 본문을 직접 선택해 복사해 주세요.",
  });

export function ExportToolbar({ title, markdown, prompt, onPromptChange, extra }: Props) {
  const promptText = resolvePrompt(prompt);

  async function copy() {
    if (!(await writeClipboard(buildPayload(promptText, markdown)))) return copyFailed();
    toast.success("Markdown을 복사했습니다", {
      description: promptText ? `프롬프트 "${promptText}"를 앞에 붙였습니다.` : undefined,
    });
  }

  function download() {
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const href = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const name = toFilename(title);
    a.href = href;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(href), 0);
    toast.success("파일을 내려받았습니다", { description: name });
  }

  async function openIn(service: LlmService) {
    const target = planLlmHandoff(service, buildPayload(promptText, markdown));
    if (target.mode === "link") {
      window.open(target.url, "_blank", "noopener,noreferrer");
      toast.success(`${service}를 새 탭에서 열었습니다`, {
        description: "본문이 입력창에 채워져 있습니다.",
      });
      return;
    }
    // 새 탭이 포커스를 가져가면 클립보드 쓰기가 거부되므로, 복사를 먼저 끝낸 뒤 연다.
    if (!(await writeClipboard(target.text))) return copyFailed();
    window.open(target.url, "_blank", "noopener,noreferrer");
    toast("본문이 길어 클립보드에 복사했습니다", {
      icon: <ClipboardPasteIcon className="size-4" />,
      description: (
        <>
          {service} 새 채팅이 열리면 <kbd className="rounded border bg-muted px-1 font-mono text-xs">Ctrl</kbd> +{" "}
          <kbd className="rounded border bg-muted px-1 font-mono text-xs">V</kbd>로 붙여넣으세요.
        </>
      ),
      duration: 7000,
    });
  }

  return (
    <div
      aria-label="내보내기"
      role="toolbar"
      className="sticky top-0 z-10 flex flex-col gap-2.5 border-b bg-card/90 px-5 py-3 backdrop-blur"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" onClick={copy}>
          <CopyIcon />
          복사하기
        </Button>
        <Button variant="outline" size="sm" onClick={download}>
          <DownloadIcon />
          .md 다운로드
        </Button>
        {extra}
        <span className="hidden flex-1 sm:block" />
        <div className="flex w-full gap-2 sm:w-auto">
          {(["ChatGPT", "Claude"] as const).map((service) => (
            <Button key={service} size="sm" className="flex-1 sm:flex-none" onClick={() => openIn(service)}>
              {service}로 열기
              <ArrowUpRightIcon data-icon="inline-end" />
            </Button>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <ToggleGroup
          aria-label="프롬프트"
          variant="outline"
          size="sm"
          spacing={1.5}
          className="w-full flex-nowrap overflow-x-auto sm:w-auto sm:flex-wrap"
          value={prompt.selected ? [prompt.selected] : []}
          onValueChange={(v) => onPromptChange({ ...prompt, selected: v[0] ?? null })}
        >
          {[...PROMPT_PRESETS, CUSTOM_PROMPT].map((p) => (
            <ToggleGroupItem
              key={p}
              value={p}
              className="shrink-0 rounded-full aria-pressed:bg-primary aria-pressed:text-primary-foreground"
            >
              {p === CUSTOM_PROMPT ? "직접 입력" : p}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {prompt.selected === CUSTOM_PROMPT && (
          <Input
            autoFocus
            className="w-full sm:max-w-sm"
            placeholder="예: 핵심 주장 3가지와 반론을 정리해줘"
            aria-label="직접 입력한 프롬프트"
            value={prompt.custom}
            onChange={(e) => onPromptChange({ ...prompt, custom: e.target.value })}
          />
        )}
      </div>
    </div>
  );
}
