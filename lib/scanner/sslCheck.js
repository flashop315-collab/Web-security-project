import tls from "node:tls";
import { getRecommendation } from "./recommendations";

const SSL_TIMEOUT_MS = 5000;

/**
 * Passively inspects the HTTPS/TLS certificate on port 443 using Node's tls module.
 */
export function runSslCheck(domain, resolvedIp) {
  return new Promise((resolve) => {
    let settled = false;

    const finish = (result) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    const socket = tls.connect({
      host: resolvedIp,
      servername: domain,
      port: 443,
      rejectUnauthorized: false,
      timeout: SSL_TIMEOUT_MS,
    });

    socket.on("secureConnect", () => {
      const cert = socket.getPeerCertificate();
      const authorized = socket.authorized;
      const authError = socket.authorizationError;
      socket.end();

      if (!cert || Object.keys(cert).length === 0) {
        finish({
          sslValid: false,
          sslIssuer: null,
          sslExpiresAt: null,
          daysRemaining: null,
          checks: [
            {
              category: "ssl",
              check_key: "https_enabled",
              title: "HTTPS Supported",
              status: "fail",
              details: "No TLS certificate was returned on port 443.",
              recommendation: getRecommendation("https_enabled", "fail"),
            },
            {
              category: "ssl",
              check_key: "ssl_valid",
              title: "SSL/TLS Certificate Valid",
              status: "fail",
              details: "Certificate could not be read.",
              recommendation: getRecommendation("ssl_valid", "fail"),
            },
            {
              category: "ssl",
              check_key: "ssl_expiry",
              title: "Certificate Expiry Window",
              status: "fail",
              details: "Expiry date unavailable.",
              recommendation: getRecommendation("ssl_expiry", "fail"),
            },
          ],
        });
        return;
      }

      const issuer =
        cert.issuer?.O || cert.issuer?.CN || "Unknown Certificate Authority";
      const validToDate = cert.valid_to ? new Date(cert.valid_to) : null;
      const daysRemaining =
        validToDate && !Number.isNaN(validToDate.getTime())
          ? Math.floor((validToDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
          : null;

      const expiryStatus =
        daysRemaining === null
          ? "warn"
          : daysRemaining > 30
            ? "pass"
            : daysRemaining > 0
              ? "warn"
              : "fail";

      const expiryDetails =
        daysRemaining === null
          ? "Could not determine expiry date."
          : daysRemaining > 0
            ? `Expires in ${daysRemaining} days (${validToDate.toISOString().slice(0, 10)}).`
            : `Certificate expired ${Math.abs(daysRemaining)} days ago.`;

      finish({
        sslValid: Boolean(authorized && daysRemaining !== null && daysRemaining > 0),
        sslIssuer: String(issuer).slice(0, 255),
        sslExpiresAt:
          validToDate && !Number.isNaN(validToDate.getTime())
            ? validToDate.toISOString()
            : null,
        daysRemaining,
        checks: [
          {
            category: "ssl",
            check_key: "https_enabled",
            title: "HTTPS Supported",
            status: "pass",
            details: "Server accepted a TLS connection on port 443.",
            recommendation: null,
          },
          {
            category: "ssl",
            check_key: "ssl_valid",
            title: "SSL/TLS Certificate Valid",
            status: authorized ? "pass" : "fail",
            details: authorized
              ? `Trusted certificate issued by ${issuer}.`
              : `Certificate trust check failed (${authError || "untrusted"}).`,
            recommendation: getRecommendation("ssl_valid", authorized ? "pass" : "fail"),
          },
          {
            category: "ssl",
            check_key: "ssl_expiry",
            title: "Certificate Expiry Window",
            status: expiryStatus,
            details: expiryDetails,
            recommendation: getRecommendation("ssl_expiry", expiryStatus),
          },
        ],
      });
    });

    const handleFailure = (reason) => {
      socket.destroy();
      finish({
        sslValid: false,
        sslIssuer: null,
        sslExpiresAt: null,
        daysRemaining: null,
        checks: [
          {
            category: "ssl",
            check_key: "https_enabled",
            title: "HTTPS Supported",
            status: "fail",
            details: `Could not connect via HTTPS: ${reason}.`,
            recommendation: getRecommendation("https_enabled", "fail"),
          },
          {
            category: "ssl",
            check_key: "ssl_valid",
            title: "SSL/TLS Certificate Valid",
            status: "fail",
            details: "Skipped because HTTPS connection failed.",
            recommendation: getRecommendation("ssl_valid", "fail"),
          },
          {
            category: "ssl",
            check_key: "ssl_expiry",
            title: "Certificate Expiry Window",
            status: "fail",
            details: "Skipped because HTTPS connection failed.",
            recommendation: getRecommendation("ssl_expiry", "fail"),
          },
        ],
      });
    };

    socket.on("timeout", () => handleFailure("connection timed out"));
    socket.on("error", (err) => handleFailure(err.code || err.message || "TLS error"));
  });
}
