import dns from "node:dns/promises";
import net from "node:net";

const DOMAIN_REGEX =
  /^(?=.{1,253}$)(?!-)[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,63}$/;

const BLOCKED_SUFFIXES = [
  ".local",
  ".localhost",
  ".internal",
  ".home.arpa",
  ".lan",
];

function ipv4ToInt(ip) {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return null;
  }
  return ((parts[0] << 24) >>> 0) + ((parts[1] << 16) >>> 0) + ((parts[2] << 8) >>> 0) + parts[3];
}

function isPrivateOrReservedIPv4(ip) {
  const num = ipv4ToInt(ip);
  if (num === null) return true;

  const ranges = [
    ["0.0.0.0", "0.255.255.255"],       // Current network
    ["10.0.0.0", "10.255.255.255"],     // Private RFC1918
    ["100.64.0.0", "100.127.255.255"],  // CGNAT
    ["127.0.0.0", "127.255.255.255"],   // Loopback
    ["169.254.0.0", "169.254.255.255"], // Link-local & cloud metadata
    ["172.16.0.0", "172.31.255.255"],   // Private RFC1918
    ["192.0.0.0", "192.0.0.255"],       // IETF protocol assignments
    ["192.0.2.0", "192.0.2.255"],       // TEST-NET-1
    ["192.168.0.0", "192.168.255.255"], // Private RFC1918
    ["198.18.0.0", "198.19.255.255"],   // Benchmarking
    ["198.51.100.0", "198.51.100.255"], // TEST-NET-2
    ["203.0.113.0", "203.0.113.255"],   // TEST-NET-3
    ["224.0.0.0", "255.255.255.255"],   // Multicast & reserved
  ];

  return ranges.some(([start, end]) => {
    const startInt = ipv4ToInt(start);
    const endInt = ipv4ToInt(end);
    return num >= startInt && num <= endInt;
  });
}

function isPrivateOrReservedIPv6(ip) {
  const normalized = ip.toLowerCase();

  // Loopback & unspecified
  if (normalized === "::" || normalized === "::1") return true;

  // IPv4-mapped IPv6 (e.g. ::ffff:127.0.0.1)
  if (normalized.startsWith("::ffff:")) {
    const embedded = normalized.slice(7);
    if (net.isIPv4(embedded)) {
      return isPrivateOrReservedIPv4(embedded);
    }
    return true;
  }

  // Unique local addresses (fc00::/7)
  if (normalized.startsWith("fc") || normalized.startsWith("fd")) return true;

  // Link-local (fe80::/10)
  if (
    normalized.startsWith("fe8") ||
    normalized.startsWith("fe9") ||
    normalized.startsWith("fea") ||
    normalized.startsWith("feb")
  ) {
    return true;
  }

  // Multicast (ff00::/8)
  if (normalized.startsWith("ff")) return true;

  return false;
}

export function isPrivateOrReservedIP(ip) {
  const version = net.isIP(ip);
  if (version === 4) return isPrivateOrReservedIPv4(ip);
  if (version === 6) return isPrivateOrReservedIPv6(ip);
  return true;
}

/**
 * Cleans user input into a bare lowercase hostname (no protocol, path, or port).
 * Rejects URLs containing embedded credentials (user:pass@host).
 */
export function cleanDomainInput(rawInput) {
  if (typeof rawInput !== "string") {
    return { valid: false, error: "Please enter a domain name." };
  }

  let value = rawInput.trim();
  if (!value) {
    return { valid: false, error: "Please enter a domain name." };
  }

  if (value.length > 255) {
    return { valid: false, error: "Domain name is too long." };
  }

  if (value.includes("@")) {
    return { valid: false, error: "URLs with embedded credentials are not allowed." };
  }

  // Allow users to paste https://example.com or example.com/path
  if (/^https?:\/\//i.test(value)) {
    try {
      const parsed = new URL(value);
      value = parsed.hostname;
    } catch {
      return { valid: false, error: "Please enter a valid domain name (e.g., example.com)." };
    }
  } else {
    // Strip any path, query, fragment, or port
    value = value.split(/[/?#]/)[0];
    if (value.includes(":")) {
      return { valid: false, error: "Custom ports are not allowed. Enter a domain like example.com." };
    }
  }

  const domain = value.trim().toLowerCase().replace(/\.$/, "");

  if (
    !domain ||
    domain === "localhost" ||
    BLOCKED_SUFFIXES.some((suffix) => domain.endsWith(suffix))
  ) {
    return { valid: false, error: "Local and internal hostnames cannot be scanned." };
  }

  if (net.isIP(domain) !== 0) {
    return {
      valid: false,
      error: "Direct IP addresses are blocked. Please enter a public domain name.",
    };
  }

  if (!DOMAIN_REGEX.test(domain)) {
    return { valid: false, error: "Please enter a valid public domain name (e.g., example.com)." };
  }

  return { valid: true, domain };
}

/**
 * Full SSRF-safe validation:
 * 1. Cleans and validates domain syntax.
 * 2. Resolves all DNS A/AAAA records.
 * 3. Blocks the scan if ANY resolved IP is private, loopback, link-local, or reserved.
 */
export async function validatePublicDomain(rawInput) {
  const cleaned = cleanDomainInput(rawInput);
  if (!cleaned.valid) {
    return cleaned;
  }

  const { domain } = cleaned;

  let records;
  try {
    records = await dns.lookup(domain, { all: true, verbatim: true });
  } catch {
    return {
      valid: false,
      error: `Could not resolve DNS for "${domain}". Please check the spelling.`,
    };
  }

  if (!Array.isArray(records) || records.length === 0) {
    return {
      valid: false,
      error: `No public IP address found for "${domain}".`,
    };
  }

  for (const record of records) {
    if (isPrivateOrReservedIP(record.address)) {
      return {
        valid: false,
        error: "Scanning private, local, or reserved IP addresses is blocked for security.",
      };
    }
  }

  const ipv4 = records.find((r) => r.family === 4);
  const resolvedIp = ipv4 ? ipv4.address : records[0].address;

  return {
    valid: true,
    domain,
    resolvedIp,
    addresses: records.map((r) => r.address),
  };
}
