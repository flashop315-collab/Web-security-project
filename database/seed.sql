-- Web Security & Reliability Scanner - Sample Seed Data
-- Fake data only for testing and demos. Never use real passwords or secrets.
-- Insert order: app.users -> app.scans -> app.scan_checks.

-- 1. Sample users (fake placeholder password hashes — NOT usable real logins)
INSERT INTO app.users (name, email, password_hash, role)
VALUES
  ('Demo Student', 'student@example.test', '$2b$10$FAKEHASHFORSEEDINGONLY000000000000000000000000000001', 'user'),
  ('Demo Admin',   'admin@example.test',   '$2b$10$FAKEHASHFORSEEDINGONLY000000000000000000000000000002', 'admin');

-- 2. Sample scans (linked to the inserted users via email lookup)
INSERT INTO app.scans (
  user_id,
  domain,
  resolved_ip,
  overall_score,
  grade,
  http_status,
  response_time_ms,
  ssl_valid,
  ssl_issuer,
  ssl_expires_at,
  summary_json
)
VALUES
  (
    (SELECT id FROM app.users WHERE email = 'student@example.test'),
    'example.com',
    '93.184.216.34',
    88,
    'A',
    200,
    142,
    true,
    'DigiCert Inc',
    now() + interval '120 days',
    '{"dns": {"a": ["93.184.216.34"], "mx": false}, "headers_present": ["strict-transport-security", "x-content-type-options"]}'::jsonb
  ),
  (
    (SELECT id FROM app.users WHERE email = 'student@example.test'),
    'demo-site.test',
    '203.0.113.10',
    52,
    'D',
    200,
    980,
    false,
    NULL,
    NULL,
    '{"dns": {"a": ["203.0.113.10"], "mx": false}, "headers_present": []}'::jsonb
  );

-- 3. Sample scan_checks (linked to the scans above)
INSERT INTO app.scan_checks (scan_id, category, check_key, title, status, details, recommendation)
VALUES
  (
    (SELECT id FROM app.scans WHERE domain = 'example.com' ORDER BY id DESC LIMIT 1),
    'ssl',
    'ssl_valid',
    'SSL/TLS Certificate Valid',
    'pass',
    'Certificate is valid and expires in 120 days.',
    NULL
  ),
  (
    (SELECT id FROM app.scans WHERE domain = 'example.com' ORDER BY id DESC LIMIT 1),
    'headers',
    'csp',
    'Content-Security-Policy Header',
    'warn',
    'CSP header is missing.',
    'Add a Content-Security-Policy header to limit where scripts and styles can load from.'
  ),
  (
    (SELECT id FROM app.scans WHERE domain = 'example.com' ORDER BY id DESC LIMIT 1),
    'reliability',
    'response_time',
    'Server Response Time',
    'pass',
    'Responded in 142 ms with HTTP 200.',
    NULL
  ),
  (
    (SELECT id FROM app.scans WHERE domain = 'demo-site.test' ORDER BY id DESC LIMIT 1),
    'ssl',
    'ssl_valid',
    'SSL/TLS Certificate Valid',
    'fail',
    'No valid HTTPS certificate was found.',
    'Install a free TLS certificate (for example, via Let''s Encrypt) and redirect HTTP to HTTPS.'
  ),
  (
    (SELECT id FROM app.scans WHERE domain = 'demo-site.test' ORDER BY id DESC LIMIT 1),
    'headers',
    'hsts',
    'Strict-Transport-Security Header',
    'fail',
    'HSTS header is missing.',
    'Enable HSTS so browsers always connect using HTTPS.'
  ),
  (
    (SELECT id FROM app.scans WHERE domain = 'demo-site.test' ORDER BY id DESC LIMIT 1),
    'dns',
    'dmarc_record',
    'DMARC DNS Record',
    'warn',
    'No _dmarc TXT record found.',
    'Add a _dmarc TXT record to help protect your domain from email spoofing.'
  );

-- 4. Verification query joining all three tables
SELECT
  u.name AS user_name,
  u.role AS user_role,
  s.domain,
  s.overall_score,
  s.grade,
  s.response_time_ms,
  c.category,
  c.check_key,
  c.status,
  c.details
FROM app.users AS u
JOIN app.scans AS s ON s.user_id = u.id
JOIN app.scan_checks AS c ON c.scan_id = s.id
ORDER BY s.created_at DESC, c.category, c.id;
