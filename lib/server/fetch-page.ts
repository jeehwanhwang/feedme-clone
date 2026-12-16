import { lookup as dnsLookup } from "node:dns";
import http from "node:http";
import https from "node:https";
import type { LookupFunction } from "node:net";
import { Readable } from "node:stream";
import zlib from "node:zlib";

import { parseHttpUrl } from "../parse-url";
import { isBlockedHostname, isPrivateAddress } from "./url-safety";

export const MAX_BYTES = 5 * 1024 * 1024;
export const TIMEOUT_MS = 10_000;
const MAX_REDIRECTS = 5;

export class FetchPageError extends Error {}

/** DNS 결과를 연결 직전에 검사해, 조회와 연결 사이에 주소가 바뀌어도 내부망에 닿지 않게 한다. */
const safeLookup: LookupFunction = (hostname, options, callback) => {
  dnsLookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err) return callback(err, "", 4);
    const list = Array.isArray(addresses) ? addresses : [];
    if (list.length === 0 || list.some((a) => isPrivateAddress(a.address))) {
      return callback(new FetchPageError("blocked address"), "", 4);
    }
    if (options.all) {
      return (callback as unknown as (e: null, a: typeof list) => void)(null, list);
    }
    callback(null, list[0].address, list[0].family);
  });
};

function requestOnce(url: URL, signal: AbortSignal): Promise<http.IncomingMessage> {
  return new Promise((resolve, reject) => {
    const client = url.protocol === "https:" ? https : http;
    const req = client.request(
      url,
      {
        method: "GET",
        lookup: safeLookup,
        signal,
        headers: {
          "user-agent": "Mozilla/5.0 (compatible; feedme-markdown/1.0)",
          accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5",
          "accept-encoding": "gzip, deflate, br",
          "accept-language": "ko,en;q=0.8",
        },
      },
      resolve,
    );
    req.on("error", reject);
    req.end();
  });
}

async function readLimited(res: http.IncomingMessage): Promise<string> {
  const encoding = String(res.headers["content-encoding"] ?? "").toLowerCase();
  let stream: Readable = res;
  if (encoding === "gzip") stream = res.pipe(zlib.createGunzip());
  else if (encoding === "deflate") stream = res.pipe(zlib.createInflate());
  else if (encoding === "br") stream = res.pipe(zlib.createBrotliDecompress());

  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of stream) {
    total += (chunk as Buffer).length;
    if (total > MAX_BYTES) {
      res.destroy();
      throw new FetchPageError("response too large");
    }
    chunks.push(chunk as Buffer);
  }
  const buffer = Buffer.concat(chunks);
  const headerCharset = /charset=["']?([\w-]+)/i.exec(String(res.headers["content-type"] ?? ""))?.[1];
  // 헤더에 없으면 HTML 앞부분의 <meta charset>을 본다(EUC-KR 등).
  const metaCharset = headerCharset
    ? undefined
    : /<meta[^>]+charset=["']?([\w-]+)/i.exec(buffer.subarray(0, 2048).toString("latin1"))?.[1];
  try {
    return new TextDecoder(headerCharset ?? metaCharset ?? "utf-8").decode(buffer);
  } catch {
    return new TextDecoder("utf-8").decode(buffer);
  }
}

/** 공개 웹 페이지의 HTML을 가져온다. 실패하면 FetchPageError를 던진다. */
export async function fetchPage(input: string): Promise<{ html: string; finalUrl: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    let url = parseHttpUrl(input);
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      if (!url || isBlockedHostname(url.hostname)) throw new FetchPageError("blocked url");
      const res = await requestOnce(url, controller.signal);
      const status = res.statusCode ?? 0;
      if (status >= 300 && status < 400 && res.headers.location) {
        res.resume();
        url = parseHttpUrl(new URL(res.headers.location, url).toString());
        continue;
      }
      if (status < 200 || status >= 300) {
        res.resume();
        throw new FetchPageError(`status ${status}`);
      }
      const type = String(res.headers["content-type"] ?? "");
      if (type && !/html|xml|text\/plain/i.test(type)) {
        res.resume();
        throw new FetchPageError("not html");
      }
      return { html: await readLimited(res), finalUrl: url.toString() };
    }
    throw new FetchPageError("too many redirects");
  } catch (e) {
    if (e instanceof FetchPageError) throw e;
    throw new FetchPageError(e instanceof Error ? e.message : "fetch failed");
  } finally {
    clearTimeout(timer);
  }
}
