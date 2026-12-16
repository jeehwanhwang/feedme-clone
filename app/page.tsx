import { Converter } from "@/components/converter";
import { createClient } from "@/lib/supabase/server";

export default async function Home({ searchParams }: PageProps<"/">) {
  const { url } = await searchParams;
  // 로그인한 사용자만 저장할 수 있다. 서버가 서명을 검증한 claims로 판단한다.
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-4 sm:px-6">
      <section className="flex flex-col gap-1.5">
        <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance sm:text-[1.75rem]">
          웹 페이지를 Markdown으로 바꿔 AI에게 바로 넘기세요
        </h1>
        <p className="text-[0.9375rem] text-muted-foreground">광고와 메뉴는 걷어내고 본문만 남깁니다.</p>
      </section>
      <Converter signedIn={Boolean(data?.claims)} initialUrl={Array.isArray(url) ? url[0] : url} />
    </main>
  );
}
