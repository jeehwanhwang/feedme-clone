import { describe, expect, test } from "vitest";

import { parseHttpUrl } from "../parse-url";
import { isBlockedHostname, isPrivateAddress } from "./url-safety";

describe("parseHttpUrl", () => {
  test("http와 https 주소만 받는다", () => {
    expect(parseHttpUrl("https://example.com/a")?.hostname).toBe("example.com");
    expect(parseHttpUrl("http://example.com")).not.toBeNull();
    expect(parseHttpUrl("ftp://example.com")).toBeNull();
    expect(parseHttpUrl("file:///etc/passwd")).toBeNull();
    expect(parseHttpUrl("javascript:alert(1)")).toBeNull();
    expect(parseHttpUrl("tech.minjun.dev 글 링크")).toBeNull();
    expect(parseHttpUrl("")).toBeNull();
  });
  test("계정 정보가 들어간 주소는 거부한다", () => {
    expect(parseHttpUrl("http://user:pw@example.com")).toBeNull();
  });
});

describe("isPrivateAddress", () => {
  test.each([
    "127.0.0.1", "10.0.0.5", "172.16.0.1", "172.31.255.255", "192.168.1.1",
    "169.254.169.254", "0.0.0.0", "100.64.0.1", "::1", "::", "fe80::1",
    "fc00::1", "fd12::1", "::ffff:127.0.0.1", "::ffff:7f00:1", "::ffff:10.0.0.1", "64:ff9b::a9fe:a9fe", "2002:a9fe:a9fe::1",
  ])("%s 는 내부 주소다", (a) => expect(isPrivateAddress(a)).toBe(true));

  test.each(["8.8.8.8", "172.32.0.1", "1.1.1.1", "2606:4700:4700::1111", "::ffff:8.8.8.8"])(
    "%s 는 공개 주소다",
    (a) => expect(isPrivateAddress(a)).toBe(false),
  );
});

describe("isBlockedHostname", () => {
  test("로컬 이름과 내부 IP 리터럴을 막는다", () => {
    expect(isBlockedHostname("localhost")).toBe(true);
    expect(isBlockedHostname("foo.localhost")).toBe(true);
    expect(isBlockedHostname("printer.local")).toBe(true);
    expect(isBlockedHostname("[::1]")).toBe(true);
    expect(isBlockedHostname("192.168.0.1")).toBe(true);
    expect(isBlockedHostname("example.com")).toBe(false);
  });
});
