const POINT_WEIGHTS = {
  // SSL / TLS (30 pts)
  https_enabled: 10,
  ssl_valid: 10,
  ssl_expiry: 10,
  // HTTP Security Headers (35 pts)
  hsts: 8,
  csp: 8,
  x_frame_options: 5,
  x_content_type_options: 5,
  referrer_policy: 5,
  permissions_policy: 4,
  // DNS Configuration (20 pts)
  dns_a_record: 5,
  dns_ns_record: 5,
  spf_record: 5,
  dmarc_record: 5,
  // Reliability & Speed (15 pts)
  http_reachable: 5,
  http_to_https_redirect: 5,
  response_time: 5,
};

export function getGradeFromScore(score) {
  if (score >= 90) return "A+";
  if (score >= 80) return "A";
  if (score >= 70) return "B";
  if (score >= 55) return "C";
  if (score >= 40) return "D";
  return "F";
}

/**
 * Calculates overall 0–100 score and letter grade from individual checks.
 */
export function calculateScore(checks) {
  let total = 0;

  for (const check of checks) {
    const maxPts = POINT_WEIGHTS[check.check_key] || 0;
    if (check.status === "pass") {
      total += maxPts;
    } else if (check.status === "warn") {
      total += Math.round(maxPts * 0.5);
    }
  }

  const score = Math.max(0, Math.min(100, Math.round(total)));
  return {
    overallScore: score,
    grade: getGradeFromScore(score),
  };
}
