import { Converter } from "@/components/converter";
import { ThemeToggle } from "@/components/theme-toggle";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-4 sm:px-6">
      <header className="flex items-center justify-between gap-3 pt-2">
        <div className="flex items-center gap-2 text-[0.9375rem] font-semibold">
          <span className="grid size-7 place-items-center rounded-md bg-primary font-mono text-xs text-primary-foreground">
            M↓
          </span>
          feedme
        </div>
        <ThemeToggle />
      </header>
      <section className="flex flex-col gap-1.5">
        <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance sm:text-[1.75rem]">
          웹 페이지를 Markdown으로 바꿔 AI에게 바로 넘기세요
        </h1>
        <p className="text-[0.9375rem] text-muted-foreground">광고와 메뉴는 걷어내고 본문만 남깁니다.</p>
      </section>
      <Converter />
    </main>
  );
}
