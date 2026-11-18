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
}

export default nextConfig
