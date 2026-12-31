import { validatePublicDomain } from "@/lib/security/validateDomain";
import { runSslCheck } from "./sslCheck";
import { runHeadersAndReliabilityCheck } from "./headersCheck";
import { runDnsCheck } from "./dnsCheck";
import { calculateScore } from "./scorer";

/**
 * Runs the full passive domain security & reliability scan safely.
 * Returns { ok: true, scan, checks } or { ok: false, error }.
 */
export async function runDomainScan(rawDomain) {
  const validation = await validatePublicDomain(rawDomain);
  if (!validation.valid) {
    return { ok: false, error: validation.error };
  }

  const { domain, resolvedIp } = validation;

  const [sslResult, headersResult, dnsResult] = await Promise.all([
    runSslCheck(domain, resolvedIp),
    runHeadersAndReliabilityCheck(domain),
    runDnsCheck(domain),
  ]);

  const checks = [
    ...sslResult.checks,
    ...headersResult.checks,
    ...dnsResult.checks,
  ];

  const { overallScore, grade } = calculateScore(checks);

  return {
    ok: true,
    scan: {
      domain,
      resolved_ip: resolvedIp,
      overall_score: overallScore,
      grade,
      http_status: headersResult.httpStatus,
      response_time_ms: headersResult.responseTimeMs,
      ssl_valid: sslResult.sslValid,
      ssl_issuer: sslResult.sslIssuer,
      ssl_expires_at: sslResult.sslExpiresAt,
      summary_json: {
        dns: dnsResult.dnsSummary,
        headers_present: headersResult.headersPresent,
        ssl_days_remaining: sslResult.daysRemaining,
      },
    },
    checks,
  };
}
