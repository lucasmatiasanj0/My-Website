const isDev = process.env.NODE_ENV !== 'production'

// Content Security Policy: only what the site really loads.
// - 'unsafe-inline' is needed for Next.js and next-themes inline bootstrap scripts and for
//   Motion's inline styles; 'unsafe-eval' and the websocket are for the dev server only.
// - frame-src / object-src 'self' let the CV dialog show /Lucas-Matias-Neto-Anjo-CV.pdf.
// - connect-src formsubmit.co is where the contact form posts from the browser.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self' https://formsubmit.co${isDev ? ' ws://localhost:* http://localhost:*' : ''}`,
  "frame-src 'self'",
  "object-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  ...(isDev ? [] : ['upgrade-insecure-requests']),
].join('; ')

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // SAMEORIGIN (not DENY) so the page can frame its own CV PDF.
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()' },
]

/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  // The chat route reads this file at runtime, so make sure it ships with the function.
  outputFileTracingIncludes: {
    '/api/chat': ['./data/about_me.md'],
  },
  async headers() {
    return [
      { source: '/(.*)', headers: securityHeaders },
      // The fix-the-bug worker runs visitor code, so it may evaluate code but can't
      // load scripts or reach the network. This overrides the site-wide policy for this file only.
      {
        source: '/bug-runner.js',
        headers: [{ key: 'Content-Security-Policy', value: "default-src 'none'; script-src 'unsafe-eval'" }],
      },
    ]
  },
}

export default nextConfig
