"use client";

import { CircleAlertIcon, Link2Icon, Loader2Icon, XIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { ArticleCard, articleMeta } from "@/components/article-card";
import type { PromptState } from "@/components/export-toolbar";
import { SaveButton } from "@/components/save-button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { Skeleton } from "@/components/ui/skeleton";
import { parseHttpUrl } from "@/lib/parse-url";

type Result = { title: string; author: string; domain: string; published: string; markdown: string };
type ErrorKind = "invalid_url" | "fetch_failed" | "extract_failed";
type View =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "result"; result: Result; url: string; seq: number }
  | { status: "error"; kind: ErrorKind };

const EXAMPLES = [
  { label: "예시: 기술 블로그 글", url: "https://react.dev/blog/2024/12/05/react-19" },
  { label: "예시: 위키백과 문서", url: "https://ko.wikipedia.org/wiki/마크다운" },
];

const ERROR_COPY: Record<Exclude<ErrorKind, "invalid_url">, { title: string; description: string }> = {
  fetch_failed: {
    title: "페이지를 가져오지 못했습니다",
    description: "주소가 맞는지 확인해 주세요. 로그인이 필요한 페이지나 접근을 막아 둔 사이트는 변환할 수 없습니다.",
  },
  extract_failed: {
    title: "본문을 찾지 못했습니다",
    description: "페이지는 열렸지만 읽을 만한 본문이 없습니다. 자바스크립트로만 내용을 그리는 페이지일 수 있습니다.",
  },
};

function initialView(initialUrl?: string): View {
  if (!initialUrl) return { status: "idle" };
  return parseHttpUrl(initialUrl) ? { status: "loading" } : { status: "error", kind: "invalid_url" };
}

const EMPTY_PROMPT: PromptState = { selected: null, custom: "" };

type ConverterProps = {
  signedIn?: boolean;
  /** 로그인 뒤 복원할 URL. 있으면 입력창에 채우고 마운트 때 한 번 변환한다. */
  initialUrl?: string;
};

export function Converter({ signedIn = false, initialUrl }: ConverterProps) {
  const [url, setUrl] = useState(initialUrl ?? "");
  const [view, setView] = useState<View>(initialView(initialUrl));
  const [prompt, setPrompt] = useState<PromptState>(EMPTY_PROMPT);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const seqRef = useRef(0);

  const loading = view.status === "loading";
  const invalid = view.status === "error" && view.kind === "invalid_url";

  function convert(target: string = url) {
    abortRef.current?.abort();
    if (!parseHttpUrl(target)) {
      setView({ status: "error", kind: "invalid_url" });
      return;
    }
    setView({ status: "loading" });
    void request(target);
  }

  /** 화면 상태를 이미 loading으로 둔 채 변환 요청만 보낸다. */
  async function request(target: string) {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const res = await fetch("/api/convert", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: target.trim() }),
        signal: controller.signal,
      });
      const data = await res.json();
      if (controller.signal.aborted) return;
      if (res.ok) setView({ status: "result", result: data as Result, url: target.trim(), seq: ++seqRef.current });
      else setView({ status: "error", kind: (data?.error as ErrorKind) ?? "fetch_failed" });
    } catch {
      if (controller.signal.aborted) return;
      setView({ status: "error", kind: "fetch_failed" });
    }
  }

  useEffect(() => {
    // 처음 화면 상태가 이미 loading이므로 요청만 보낸다.
    if (initialUrl && parseHttpUrl(initialUrl)) void request(initialUrl);
    // 마운트 때 한 번만 복원한다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function reset() {
    abortRef.current?.abort();
    setUrl("");
    setView({ status: "idle" });
    setPrompt(EMPTY_PROMPT);
    inputRef.current?.focus();
  }

  return (
    <div className="flex flex-col gap-6">
      <Card className="gap-2 p-5">
        <form
          noValidate
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            convert();
          }}
        >
          <label htmlFor="url" className="text-sm font-medium">
            웹 페이지 URL
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <InputGroup className="min-w-0 flex-1">
              <InputGroupInput
                id="url"
                ref={inputRef}
                type="url"
                inputMode="url"
                autoComplete="off"
                placeholder="https://"
                value={url}
                aria-invalid={invalid}
                aria-describedby={invalid ? "url-error" : undefined}
                onChange={(e) => {
                  setUrl(e.target.value);
                  if (invalid) setView({ status: "idle" });
                }}
              />
              {url && (
                <InputGroupAddon align="inline-end">
                  <InputGroupButton size="icon-xs" aria-label="지우기" onClick={reset}>
                    <XIcon />
                  </InputGroupButton>
                </InputGroupAddon>
              )}
            </InputGroup>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2Icon className="animate-spin" />}
              {loading ? "Converting…" : "Convert to Markdown"}
            </Button>
          </div>
          {invalid && (
            <p id="url-error" className="text-[0.8125rem] text-destructive">
              http:// 또는 https://로 시작하는 주소를 입력해 주세요.
            </p>
          )}
        </form>
      </Card>

      {view.status === "idle" && (
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Link2Icon />
            </EmptyMedia>
            <EmptyTitle>변환할 페이지 주소를 붙여넣으세요</EmptyTitle>
            <EmptyDescription>뉴스 기사, 블로그 글, 문서 페이지처럼 본문이 있는 공개 페이지에서 잘 동작합니다.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent className="flex-row flex-wrap justify-center">
            {EXAMPLES.map((ex) => (
              <Button
                key={ex.url}
                variant="outline"
                size="sm"
                className="rounded-full"
                onClick={() => {
                  setUrl(ex.url);
                  convert(ex.url);
                }}
              >
                {ex.label}
              </Button>
            ))}
          </EmptyContent>
        </Empty>
      )}

      {loading && <LoadingCard />}

      {view.status === "error" && view.kind !== "invalid_url" && (
        <Alert variant="destructive">
          <CircleAlertIcon />
          <AlertTitle>{ERROR_COPY[view.kind].title}</AlertTitle>
          <AlertDescription>{ERROR_COPY[view.kind].description}</AlertDescription>
          <div className="col-start-2 mt-2">
            <Button variant="outline" size="sm" onClick={() => convert()}>
              다시 시도
            </Button>
          </div>
        </Alert>
      )}

      {view.status === "result" && (
        <ArticleCard
          title={view.result.title}
          meta={articleMeta(view.result)}
          markdown={view.result.markdown}
          prompt={prompt}
          onPromptChange={setPrompt}
          toolbarExtra={<SaveButton key={view.seq} signedIn={signedIn} article={{ ...view.result, url: view.url }} />}
        />
      )}
    </div>
  );
}

function LoadingCard() {
  return (
    <Card className="gap-0 overflow-visible p-0" aria-busy="true" aria-label="변환 중">
      <div className="flex flex-col gap-2 border-b px-5 pt-5 pb-4">
        <Skeleton className="h-6.5 w-[78%]" />
        <Skeleton className="h-3.5 w-2/5" />
      </div>
      <div className="flex items-center gap-2 border-b px-5 py-3">
        <Skeleton className="h-8 w-24" />
        <Skeleton className="h-8 w-30" />
        <span className="flex-1" />
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-8 w-30" />
      </div>
      <div className="flex flex-col gap-2.5 px-5 pt-5 pb-6">
        <Skeleton className="h-3.5" />
        <Skeleton className="h-3.5 w-[94%]" />
        <Skeleton className="h-3.5 w-[88%]" />
        <Skeleton className="h-3.5 w-3/5" />
        <Skeleton className="mt-3.5 h-5 w-[45%]" />
        <Skeleton className="h-3.5" />
        <Skeleton className="h-3.5 w-[91%]" />
      </div>
    </Card>
  );
}
