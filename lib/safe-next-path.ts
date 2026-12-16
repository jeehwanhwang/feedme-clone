// 로그인 뒤 이동할 경로를 같은 사이트 안의 경로로 제한한다. (open redirect 방지)
export function safeNextPath(path: unknown, fallback = "/") {
  if (typeof path !== "string" || !path.startsWith("/")) return fallback;

  const origin = "http://safe-next.invalid";
  try {
    const url = new URL(path, origin);
    return url.origin === origin ? `${url.pathname}${url.search}${url.hash}` : fallback;
  } catch {
    return fallback;
  }
}
