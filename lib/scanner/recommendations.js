export const RECOMMENDATIONS = {
  https_enabled:
    "Enable HTTPS on your web server or hosting platform using a free TLS certificate (such as Let's Encrypt) so visitor traffic is encrypted.",
  ssl_valid:
    "Install a trusted, valid SSL/TLS certificate matching your domain name. Avoid self-signed certificates on public websites.",
  ssl_expiry:
    "Renew your SSL/TLS certificate before it expires and turn on automatic renewal (e.g., Certbot or your host's managed SSL).",
  hsts:
    "Add the header `Strict-Transport-Security: max-age=31536000; includeSubDomains` so browsers always connect over HTTPS.",
  csp:
    "Add a `Content-Security-Policy` header (start with `default-src 'self'`) to limit where scripts, styles, and images can load from and reduce XSS risk.",
  x_frame_options:
    "Add `X-Frame-Options: DENY` (or `SAMEORIGIN`) to prevent attackers from embedding your site inside hidden iframes (clickjacking).",
  x_content_type_options:
    "Add `X-Content-Type-Options: nosniff` so browsers do not guess file types and execute disguised scripts.",
  referrer_policy:
    "Add `Referrer-Policy: strict-origin-when-cross-origin` to avoid leaking sensitive URL paths to third-party sites.",
  permissions_policy:
    "Add a `Permissions-Policy` header (for example, `camera=(), microphone=(), geolocation=()`) to disable browser features your site does not need.",
  dns_a_record:
    "Verify that your domain has an A (IPv4) or AAAA (IPv6) record pointing to your web server's public IP address.",
  dns_ns_record:
    "Configure at least two nameserver (NS) records from your DNS provider for better reliability and uptime.",
  spf_record:
    "Add a TXT record starting with `v=spf1` to list which mail servers are allowed to send email for your domain.",
  dmarc_record:
    "Add a TXT record at `_dmarc.yourdomain.com` (e.g., `v=DMARC1; p=quarantine;`) to protect visitors against spoofed emails.",
  http_reachable:
    "Check that your web server is online, returning a 2xx or 3xx status code, and not blocking standard browser requests.",
  http_to_https_redirect:
    "Configure a permanent 301 redirect from `http://` to `https://` so users who type the bare domain are automatically protected.",
  response_time:
    "Optimize server response time using caching, a CDN, compressed assets, or faster hosting to keep latency under 500 ms.",
};

export function getRecommendation(checkKey, status) {
  if (status === "pass") return null;
  return RECOMMENDATIONS[checkKey] || null;
}
