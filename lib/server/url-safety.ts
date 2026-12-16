import { isIP } from "node:net";

function ipv4Parts(address: string): number[] | null {
  const parts = address.split(".").map(Number);
  if (parts.length !== 4 || parts.some((p) => !Number.isInteger(p) || p < 0 || p > 255)) {
    return null;
  }
  return parts;
}

/** 로컬·내부망·예약 대역이면 true. IPv4, IPv6 문자열 모두 받는다. */
export function isPrivateAddress(address: string): boolean {
  const addr = address.replace(/^\[|\]$/g, "").toLowerCase();
  const family = isIP(addr);
  if (family === 4) {
    const p = ipv4Parts(addr);
    if (!p) return true;
    const [a, b] = p;
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 0) ||
      (a === 192 && b === 168) ||
      (a === 198 && (b === 18 || b === 19)) ||
      a >= 224
    );
  }
  if (family === 6) {
    if (addr === "::" || addr === "::1") return true;
    // IPv4-mapped (::ffff:a.b.c.d 또는 ::ffff:xxxx:xxxx)
    const mapped = addr.match(/^::ffff:(.+)$/);
    if (mapped) {
      const rest = mapped[1];
      if (rest.includes(".")) return isPrivateAddress(rest);
      const hex = rest.split(":").map((h) => parseInt(h, 16));
      if (hex.length === 2 && hex.every((n) => Number.isFinite(n))) {
        return isPrivateAddress(
          `${hex[0] >> 8}.${hex[0] & 255}.${hex[1] >> 8}.${hex[1] & 255}`,
        );
      }
      return true;
    }
    const first = parseInt(addr.split(":")[0] || "0", 16);
    return (
      first === 0x2002 || // 6to4: IPv4를 품는다
      addr.startsWith("64:ff9b:") || // NAT64: IPv4를 품는다
      (first & 0xfe00) === 0xfc00 || // fc00::/7 고유 로컬
      (first & 0xffc0) === 0xfe80 || // fe80::/10 링크 로컬
      (first & 0xff00) === 0xff00 // 멀티캐스트
    );
  }
  return false;
}

/** 이름이 로컬 전용이면 true (DNS 조회 전 빠른 거부). */
export function isBlockedHostname(hostname: string): boolean {
  const host = hostname.replace(/^\[|\]$/g, "").toLowerCase().replace(/\.$/, "");
  if (host === "localhost" || host.endsWith(".localhost")) return true;
  if (host.endsWith(".local") || host.endsWith(".internal")) return true;
  return isIP(host) !== 0 && isPrivateAddress(host);
}
