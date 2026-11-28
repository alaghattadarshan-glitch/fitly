/**
 * FITLY Product Link Intelligence — URL Security & SSRF Protection
 *
 * Implements strict URL validation, retailer domain allowlists,
 * private/internal IP blocking (SSRF defense), safe redirects,
 * and request size/timeout limits.
 */

import type { RetailerTrustStatus } from "@/types";

export interface ValidationResult {
  valid: boolean;
  normalizedUrl?: string;
  retailerDomain?: string;
  retailerName?: string;
  errorCode?: string;
  errorMessage?: string;
}

/** Supported retailer domain definitions with friendly labels */
export interface SupportedRetailer {
  id: string;
  name: string;
  primaryDomain: string;
  allowedHosts: string[];
  exampleUrl: string;
}

export const SUPPORTED_RETAILERS: SupportedRetailer[] = [
  {
    id: "zara",
    name: "Zara",
    primaryDomain: "zara.com",
    allowedHosts: ["zara.com", "www.zara.com", "m.zara.com"],
    exampleUrl: "https://www.zara.com/sample/heavyweight-cotton-tshirt",
  },
  {
    id: "hm",
    name: "H&M",
    primaryDomain: "hm.com",
    allowedHosts: ["hm.com", "www.hm.com", "www2.hm.com"],
    exampleUrl: "https://www2.hm.com/en_us/productpage.0987654001.html",
  },
  {
    id: "nike",
    name: "Nike",
    primaryDomain: "nike.com",
    allowedHosts: ["nike.com", "www.nike.com"],
    exampleUrl: "https://www.nike.com/t/sportswear-club-fleece-pullover-hoodie-Gw4Nwq",
  },
  {
    id: "adidas",
    name: "Adidas",
    primaryDomain: "adidas.com",
    allowedHosts: ["adidas.com", "www.adidas.com", "adidas.co.in", "www.adidas.co.in"],
    exampleUrl: "https://www.adidas.com/us/essentials-3-stripes-tee/GL0068.html",
  },
  {
    id: "uniqlo",
    name: "Uniqlo",
    primaryDomain: "uniqlo.com",
    allowedHosts: ["uniqlo.com", "www.uniqlo.com"],
    exampleUrl: "https://www.uniqlo.com/sample/oxford-shirt",
  },
  {
    id: "levis",
    name: "Levi's",
    primaryDomain: "levi.com",
    allowedHosts: ["levi.com", "www.levi.com", "levis.com", "www.levis.com", "levi.in", "www.levi.in"],
    exampleUrl: "https://www.levi.com/sample/501-original",
  },
  {
    id: "cos",
    name: "COS",
    primaryDomain: "cos.com",
    allowedHosts: ["cos.com", "www.cos.com"],
    exampleUrl: "https://www.cos.com/en_usd/men/menswear/t-shirts/product.clean-cut-t-shirt.html",
  },
  {
    id: "mango",
    name: "Mango",
    primaryDomain: "mango.com",
    allowedHosts: ["mango.com", "www.mango.com", "shop.mango.com"],
    exampleUrl: "https://shop.mango.com/us/men/shirts/regular-fit-cotton-shirt_47010001.html",
  },
  {
    id: "asos",
    name: "ASOS",
    primaryDomain: "asos.com",
    allowedHosts: ["asos.com", "www.asos.com"],
    exampleUrl: "https://www.asos.com/us/asos-design/regular-fit-shirt/prd/20000000",
  },
  {
    id: "gap",
    name: "Gap",
    primaryDomain: "gap.com",
    allowedHosts: ["gap.com", "www.gap.com"],
    exampleUrl: "https://www.gap.com/browse/product.do?pid=542345",
  },
  {
    id: "puma",
    name: "Puma",
    primaryDomain: "puma.com",
    allowedHosts: ["puma.com", "www.puma.com", "us.puma.com"],
    exampleUrl: "https://us.puma.com/us/en/pd/essentials-logo-tee/586666",
  },
];

// Tracking parameters stripped during URL canonicalization
const TRACKING_PARAMS = new Set([
  "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content",
  "gclid", "fbclid", "msclkid", "yclid", "mc_eid", "_ga", "_gl",
  "ref", "tag", "affiliate", "partner", "cm_mmc", "source",
  "click_id", "zanpid", "dclid", "wbraid", "gbraid",
]);

/**
 * Check if an IP address string is private, loopback, or reserved (SSRF guard).
 */
export function isPrivateOrReservedIp(ip: string): boolean {
  const clean = ip.trim().toLowerCase();

  // IPv6 checks
  if (clean === "::1" || clean === "::") return true;
  if (clean.startsWith("fc00:") || clean.startsWith("fd00:")) return true; // Unique local
  if (clean.startsWith("fe80:")) return true; // Link-local
  if (clean.startsWith("::ffff:")) {
    // IPv4-mapped IPv6
    return isPrivateOrReservedIp(clean.replace("::ffff:", ""));
  }

  // IPv4 checks
  const parts = clean.split(".").map(Number);
  if (parts.length === 4 && parts.every((p) => !isNaN(p) && p >= 0 && p <= 255)) {
    const [p0, p1] = parts;
    if (p0 === 0) return true; // Current network
    if (p0 === 10) return true; // 10.0.0.0/8 (RFC 1918)
    if (p0 === 127) return true; // 127.0.0.0/8 (Loopback)
    if (p0 === 169 && p1 === 254) return true; // 169.254.0.0/16 (Link-local / cloud metadata)
    if (p0 === 172 && p1 >= 16 && p1 <= 31) return true; // 172.16.0.0/12 (RFC 1918)
    if (p0 === 192 && p1 === 168) return true; // 192.168.0.0/16 (RFC 1918)
    if (p0 === 192 && p1 === 0) return true; // 192.0.0.0/24
    if (p0 === 198 && (p1 === 18 || p1 === 19)) return true; // Benchmarking
    if (p0 >= 224) return true; // Multicast & Reserved (224.0.0.0/4 and 240.0.0.0/4)
  }

  return false;
}

/**
 * Validate a candidate product URL against scheme, host, SSRF, and retailer allowlist rules.
 */
export function validateProductUrl(rawUrl: string): ValidationResult {
  if (!rawUrl || typeof rawUrl !== "string") {
    return {
      valid: false,
      errorCode: "EMPTY_URL",
      errorMessage: "Please enter a product URL.",
    };
  }

  const trimmed = rawUrl.trim();
  if (trimmed.length > 2048) {
    return {
      valid: false,
      errorCode: "URL_TOO_LONG",
      errorMessage: "The URL exceeds the maximum allowed length (2048 characters).",
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      errorCode: "INVALID_SYNTAX",
      errorMessage: "The link you entered is not a valid web URL.",
    };
  }

  // 1. Enforce HTTP / HTTPS scheme only
  const scheme = parsed.protocol.toLowerCase();
  if (scheme !== "http:" && scheme !== "https:") {
    return {
      valid: false,
      errorCode: "DANGEROUS_SCHEME",
      errorMessage: `Unsupported URL protocol "${scheme}". Only standard web links (https://) are accepted.`,
    };
  }

  const hostname = parsed.hostname.toLowerCase();

  // 2. Reject localhost & internal hostnames (SSRF defense)
  if (
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal") ||
    hostname.endsWith(".lan") ||
    hostname.endsWith(".corp") ||
    hostname === "metadata.google.internal"
  ) {
    return {
      valid: false,
      errorCode: "INTERNAL_HOST_BLOCKED",
      errorMessage: "Access to internal or local network hosts is strictly prohibited.",
    };
  }

  // 3. Reject direct IP addresses (literal IPv4 or IPv6)
  if (isPrivateOrReservedIp(hostname) || /^(\d{1,3}\.){3}\d{1,3}$/.test(hostname) || hostname.startsWith("[")) {
    return {
      valid: false,
      errorCode: "IP_ADDRESS_BLOCKED",
      errorMessage: "Direct IP address URLs are not permitted. Please paste a standard brand shopping link.",
    };
  }

  // 4. Match against Supported Retailers Allowlist
  const matchedRetailer = SUPPORTED_RETAILERS.find((r) =>
    r.allowedHosts.some((h) => hostname === h || hostname.endsWith(`.${h}`))
  );

  if (!matchedRetailer) {
    return {
      valid: false,
      errorCode: "UNSUPPORTED_RETAILER",
      errorMessage: `"${hostname}" is not currently in FITLY's verified retailer directory. We support Zara, H&M, Nike, Adidas, Uniqlo, Levi's, COS, Mango, ASOS, Gap, and Puma.`,
    };
  }

  // 5. Canonicalize & normalize the URL
  const normalized = normalizeProductUrl(parsed);

  return {
    valid: true,
    normalizedUrl: normalized,
    retailerDomain: matchedRetailer.primaryDomain,
    retailerName: matchedRetailer.name,
  };
}

/**
 * Strictly classify retailer domain trust using exact hostname/subdomain matching
 * against SUPPORTED_RETAILERS. Never trusts a domain merely because it contains a brand keyword.
 */
export function classifyRetailerTrust(hostnameOrUrl: string): {
  trustStatus: RetailerTrustStatus;
  label: string;
  matchedRetailer: SupportedRetailer | null;
} {
  let host = hostnameOrUrl.trim().toLowerCase();
  try {
    if (host.includes("://")) {
      host = new URL(host).hostname.toLowerCase();
    }
  } catch {
    return { trustStatus: "unverified_or_suspicious", label: "Unverified or Suspicious Domain", matchedRetailer: null };
  }
  host = host.replace(/^www\./, "");
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    /^127\.|^10\.|^192\.168\.|^169\.254\.|^172\.(1[6-9]|2\d|3[01])\./.test(host)
  ) {
    return { trustStatus: "unverified_or_suspicious", label: "Unverified or Suspicious Domain", matchedRetailer: null };
  }

  const matched = SUPPORTED_RETAILERS.find((r) =>
    r.allowedHosts.some((h) => {
      const cleanH = h.toLowerCase().replace(/^www\./, "");
      return host === cleanH || host.endsWith(`.${cleanH}`);
    })
  );

  if (matched) {
    return {
      trustStatus: "official_brand_verified",
      label: `Official ${matched.name} Domain Verified`,
      matchedRetailer: matched,
    };
  }

  return {
    trustStatus: "unknown_third_party_retailer",
    label: "Unknown Third-Party Retailer",
    matchedRetailer: null,
  };
}

/**
 * Strip marketing tracking query parameters and trailing slash variations.
 */
export function normalizeProductUrl(url: URL): string {
  const clean = new URL(url.toString());
  clean.protocol = "https:";
  clean.hash = "";

  // Strip tracking query parameters
  const keysToDelete: string[] = [];
  clean.searchParams.forEach((_, key) => {
    if (TRACKING_PARAMS.has(key.toLowerCase()) || key.toLowerCase().startsWith("utm_")) {
      keysToDelete.push(key);
    }
  });
  keysToDelete.forEach((k) => clean.searchParams.delete(k));

  // Sort query params alphabetically for consistent cache key generation
  clean.searchParams.sort();

  // Normalize path trailing slash (trim unnecessary trailing slash for consistency)
  let pathname = clean.pathname;
  if (pathname.length > 1 && pathname.endsWith("/")) {
    pathname = pathname.slice(0, -1);
  }
  clean.pathname = pathname;

  return clean.toString();
}

/**
 * Safely fetch HTML from a validated product URL with:
 * - 6s timeout
 * - Redirect hop re-validation (prevents redirect to internal IP SSRF)
 * - 2.5MB payload limit
 * - Polite User-Agent
 */
export async function safeFetchProductPage(
  url: string,
  maxRedirects: number = 3
): Promise<{ success: boolean; html?: string; finalUrl?: string; error?: string; errorCode?: string }> {
  let currentUrl = url;
  let redirectsRemaining = maxRedirects;

  while (redirectsRemaining >= 0) {
    // Re-validate current URL before every fetch
    const validation = validateProductUrl(currentUrl);
    if (!validation.valid) {
      return {
        success: false,
        errorCode: validation.errorCode ?? "REDIRECT_SECURITY_VIOLATION",
        error: `Redirect to unverified or unsafe destination blocked: ${validation.errorMessage}`,
      };
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);

      const response = await fetch(currentUrl, {
        method: "GET",
        headers: {
          "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36 (FITLY Size Intelligence; +https://fitly.fashion)",
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
          "Accept-Language": "en-US,en;q=0.9",
          "Cache-Control": "no-cache",
        },
        redirect: "manual",
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      // Handle redirect status codes (301, 302, 303, 307, 308)
      if ([301, 302, 303, 307, 308].includes(response.status)) {
        const location = response.headers.get("location");
        if (!location) {
          return { success: false, errorCode: "EMPTY_REDIRECT", error: "Received redirect without Location header." };
        }
        // Resolve relative redirects
        const nextUrl = new URL(location, currentUrl).toString();
        currentUrl = nextUrl;
        redirectsRemaining--;
        continue;
      }

      if (response.status === 403 || response.status === 429) {
        return {
          success: false,
          errorCode: "ACCESS_RESTRICTED",
          error: "The retailer's website restricted automated product access. You can enter the product details manually.",
        };
      }

      if (!response.ok) {
        return {
          success: false,
          errorCode: `HTTP_${response.status}`,
          error: `Product page returned HTTP status ${response.status}.`,
        };
      }

      // Stream read with 2.5MB size safety cutoff
      const MAX_BYTES = 2.5 * 1024 * 1024;
      const reader = response.body?.getReader();
      if (!reader) {
        const text = await response.text();
        return { success: true, html: text.slice(0, MAX_BYTES), finalUrl: currentUrl };
      }

      const chunks: Uint8Array[] = [];
      let totalBytes = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          totalBytes += value.length;
          if (totalBytes > MAX_BYTES) {
            reader.cancel();
            break;
          }
          chunks.push(value);
        }
      }

      const decoder = new TextDecoder("utf-8");
      const html = chunks.map((c) => decoder.decode(c, { stream: true })).join("");

      return { success: true, html, finalUrl: currentUrl };
    } catch (err: unknown) {
      const isAbort = (err as { name?: string })?.name === "AbortError";
      return {
        success: false,
        errorCode: isAbort ? "REQUEST_TIMEOUT" : "FETCH_FAILED",
        error: isAbort
          ? "Request timed out after 6 seconds while reaching retailer product page."
          : "Unable to connect to the retailer's product page.",
      };
    }
  }

  return {
    success: false,
    errorCode: "TOO_MANY_REDIRECTS",
    error: "Product link exceeded the maximum redirect hop limit (3 redirects).",
  };
}

