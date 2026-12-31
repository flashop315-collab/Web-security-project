import dns from "node:dns/promises";
import { getRecommendation } from "./recommendations";

const DNS_TIMEOUT_MS = 4000;

function withTimeout(promise, fallback = []) {
  return Promise.race([
    promise.catch(() => fallback),
    new Promise((resolve) => setTimeout(() => resolve(fallback), DNS_TIMEOUT_MS)),
  ]);
}

/**
 * Passively inspects public DNS records: A, AAAA, MX, NS, TXT (SPF), and _dmarc TXT.
 */
export async function runDnsCheck(domain) {
  const [aRecords, aaaaRecords, mxRecords, nsRecords, txtRecords, dmarcRecords] =
    await Promise.all([
      withTimeout(dns.resolve4(domain)),
      withTimeout(dns.resolve6(domain)),
      withTimeout(dns.resolveMx(domain)),
      withTimeout(dns.resolveNs(domain)),
      withTimeout(dns.resolveTxt(domain)),
      withTimeout(dns.resolveTxt(`_dmarc.${domain}`)),
    ]);

  const flatTxt = txtRecords.map((chunks) => chunks.join(""));
  const flatDmarc = dmarcRecords.map((chunks) => chunks.join(""));

  const hasIp = aRecords.length > 0 || aaaaRecords.length > 0;
  const hasNs = nsRecords.length > 0;
  const spfRecord = flatTxt.find((t) => t.toLowerCase().startsWith("v=spf1"));
  const dmarcRecord = flatDmarc.find((t) => t.toLowerCase().startsWith("v=dmarc1"));

  const checks = [
    {
      category: "dns",
      check_key: "dns_a_record",
      title: "DNS A / AAAA Records",
      status: hasIp ? "pass" : "fail",
      details: hasIp
        ? `Found ${aRecords.length} IPv4 (A) and ${aaaaRecords.length} IPv6 (AAAA) record(s).`
        : "No A or AAAA records found.",
      recommendation: getRecommendation("dns_a_record", hasIp ? "pass" : "fail"),
    },
    {
      category: "dns",
      check_key: "dns_ns_record",
      title: "Nameserver (NS) Records",
      status: nsRecords.length >= 2 ? "pass" : hasNs ? "warn" : "fail",
      details:
        nsRecords.length >= 2
          ? `Found ${nsRecords.length} nameservers for redundancy.`
          : hasNs
            ? "Only 1 nameserver found; adding a backup NS improves reliability."
            : "No nameserver (NS) records returned.",
      recommendation: getRecommendation(
        "dns_ns_record",
        nsRecords.length >= 2 ? "pass" : hasNs ? "warn" : "fail"
      ),
    },
    {
      category: "dns",
      check_key: "spf_record",
      title: "SPF Email Record",
      status: spfRecord ? "pass" : "warn",
      details: spfRecord
        ? `SPF configured: ${spfRecord.slice(0, 100)}`
        : "No SPF (v=spf1) TXT record found.",
      recommendation: getRecommendation("spf_record", spfRecord ? "pass" : "warn"),
    },
    {
      category: "dns",
      check_key: "dmarc_record",
      title: "DMARC Email Record",
      status: dmarcRecord ? "pass" : "warn",
      details: dmarcRecord
        ? `DMARC configured: ${dmarcRecord.slice(0, 100)}`
        : "No _dmarc TXT record found.",
      recommendation: getRecommendation("dmarc_record", dmarcRecord ? "pass" : "warn"),
    },
  ];

  return {
    dnsSummary: {
      a: aRecords.slice(0, 10),
      aaaa: aaaaRecords.slice(0, 10),
      mx_count: mxRecords.length,
      ns: nsRecords.slice(0, 10),
      has_spf: Boolean(spfRecord),
      has_dmarc: Boolean(dmarcRecord),
    },
    checks,
  };
}
