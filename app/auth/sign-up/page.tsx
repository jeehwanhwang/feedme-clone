import { SignUpForm } from "@/components/auth/sign-up-form";
import { safeNextPath } from "@/lib/safe-next-path";

export const metadata = { title: "회원가입 · feedme" };

export default async function SignUpPage({ searchParams }: PageProps<"/auth/sign-up">) {
  const { next } = await searchParams;

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10 sm:px-6">
      <SignUpForm next={safeNextPath(Array.isArray(next) ? next[0] : next)} />
    </main>
  );
}
