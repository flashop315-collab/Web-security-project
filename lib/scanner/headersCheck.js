import { validatePublicDomain } from "@/lib/security/validateDomain";
import { getRecommendation } from "./recommendations";

const FETCH_TIMEOUT_MS = 5000;
const MAX_REDIRECTS = 4;

const SECURITY_HEADERS = [
  { key: "hsts", header: "strict-transport-security", title: "HSTS (Strict-Transport-Security)" },
  { key: "csp", header: "content-security-policy", title: "Content-Security-Policy (CSP)" },
  { key: "x_frame_options", header: "x-frame-options", title: "X-Frame-Options" },
  { key: "x_content_type_options", header: "x-content-type-options", title: "X-Content-Type-Options" },
  { key: "referrer_policy", header: "referrer-policy", title: "Referrer-Policy" },
  { key: "permissions_policy", header: "permissions-policy", title: "Permissions-Policy" },
];

async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, {
      ...options,
      redirect: "manual",
      signal: controller.signal,
      headers: {
        "User-Agent": "WebSecurityReliabilityScanner/1.0 (+passive-check)",
        ...(options.headers || {}),
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Checks whether http:// redirects safely to https:// (with SSRF protection).
 */
async function checkHttpToHttpsRedirect(domain) {
  try {
    const response = await fetchWithTimeout(`http://${domain}/`, { method: "HEAD" });
    const status = response.status;
    const location = response.headers.get("location") || "";
    if (status >= 300 && status < 400 && /^https:\/\//i.test(location)) {
      return {
        status: "pass",
        details: `HTTP redirects to HTTPS (${status}).`,
      };
    }
    return {
      status: "warn",
      details: `HTTP responded with status ${status} instead of redirecting to HTTPS.`,
    };
  } catch {
    return {
      status: "warn",
      details: "Could not reach port 80 to confirm HTTP-to-HTTPS redirect.",
    };
  }
}

/**
 * Fetches response headers safely (manual redirect re-validation for SSRF safety),
 * measures latency, and checks all 6 HTTP security headers.
 */
export async function runHeadersAndReliabilityCheck(domain) {
  let currentUrl = `https://${domain}/`;
  let response = null;
  let totalLatencyMs = null;
  let finalStatus = null;
  const headersMap = {};
  const headersPresent = [];

  const startTime = Date.now();

  try {
    for (let i = 0; i <= MAX_REDIRECTS; i++) {
      // Re-validate redirect target host before fetching
      if (i > 0) {
        const parsed = new URL(currentUrl);
        if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
          break;
        }
        const check = await validatePublicDomain(parsed.hostname);
        if (!check.valid) {
          break;
        }
      }

      response = await fetchWithTimeout(currentUrl, { method: "GET" });
      finalStatus = response.status;

      const location = response.headers.get("location");
      if (finalStatus >= 300 && finalStatus < 400 && location && i < MAX_REDIRECTS) {
        currentUrl = new URL(location, currentUrl).toString();
        // Cancel unused body stream to stay light on memory
        await response.body?.cancel?.().catch(() => {});
        continue;
      }

      break;
    }

    totalLatencyMs = Date.now() - startTime;

    if (response) {
      for (const spec of SECURITY_HEADERS) {
        const val = response.headers.get(spec.header);
        if (val) {
          headersMap[spec.header] = val.slice(0, 200);
          headersPresent.push(spec.header);
        }
      }
      await response.body?.cancel?.().catch(() => {});
    }
  } catch {
    totalLatencyMs = Date.now() - startTime;
  }

  // Build security header checks
  const headerChecks = SECURITY_HEADERS.map((spec) => {
    const value = headersMap[spec.header];
    const isStrongHeader = spec.key === "hsts" || spec.key === "csp";
    const status = value ? "pass" : isStrongHeader ? "fail" : "warn";
    return {
      category: "headers",
      check_key: spec.key,
      title: spec.title,
      status,
      details: value
        ? `Present: ${value.slice(0, 120)}${value.length > 120 ? "..." : ""}`
        : `${spec.title} header is missing.`,
      recommendation: getRecommendation(spec.key, status),
    };
  });

  // Build reliability checks
  const reachable = finalStatus !== null && finalStatus >= 200 && finalStatus < 400;
  const reachStatus = reachable ? "pass" : finalStatus !== null ? "warn" : "fail";
  const redirectResult = await checkHttpToHttpsRedirect(domain);

  let speedStatus = "fail";
  let speedDetails = "Server did not respond in time.";
  if (finalStatus !== null && totalLatencyMs !== null) {
    if (totalLatencyMs < 500) {
      speedStatus = "pass";
      speedDetails = `Fast response time: ${totalLatencyMs} ms.`;
    } else if (totalLatencyMs <= 1500) {
      speedStatus = "warn";
      speedDetails = `Moderate response time: ${totalLatencyMs} ms.`;
    } else {
      speedStatus = "fail";
      speedDetails = `Slow response time: ${totalLatencyMs} ms.`;
    }
  }

  const reliabilityChecks = [
    {
      category: "reliability",
      check_key: "http_reachable",
      title: "Website Reachable",
      status: reachStatus,
      details:
        finalStatus !== null
          ? `Returned HTTP status ${finalStatus}.`
          : "Could not reach the site over HTTPS within 5 seconds.",
      recommendation: getRecommendation("http_reachable", reachStatus),
    },
    {
      category: "reliability",
      check_key: "http_to_https_redirect",
      title: "HTTP to HTTPS Redirect",
      status: redirectResult.status,
      details: redirectResult.details,
      recommendation: getRecommendation("http_to_https_redirect", redirectResult.status),
    },
    {
      category: "reliability",
      check_key: "response_time",
      title: "Server Response Time",
      status: speedStatus,
      details: speedDetails,
      recommendation: getRecommendation("response_time", speedStatus),
    },
  ];

  return {
    httpStatus: finalStatus,
    responseTimeMs: finalStatus !== null ? totalLatencyMs : null,
    headersPresent,
    headersSnapshot: headersMap,
    checks: [...headerChecks, ...reliabilityChecks],
  };
}
