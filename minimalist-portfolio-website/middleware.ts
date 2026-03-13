import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { locales, defaultLocale } from './i18n/config';

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  
  // Check if there is any supported locale in the pathname
  const pathnameIsMissingLocale = locales.every(
    (locale) => !pathname.startsWith(`/${locale}/`) && pathname !== `/${locale}`
  );

  // Redirect if there is no locale
  if (pathnameIsMissingLocale) {
    let locale = defaultLocale;
    
    // Get the locale from Accept-Language header if available
    const acceptLanguage = request.headers.get('accept-language');
    if (acceptLanguage) {
      const preferredLocale = getLocaleFromHeader(acceptLanguage);
      if (preferredLocale) {
        locale = preferredLocale as typeof defaultLocale;
      }
    }

    const newPath = pathname === '/' ? `/${locale}` : `/${locale}${pathname}`;
    return NextResponse.redirect(
      new URL(newPath, request.url)
    );
  }
}

function getLocaleFromHeader(acceptLanguage: string): string | null {
  const languages = acceptLanguage.split(',').map(lang => {
    const [code, q = '1'] = lang.trim().split(';q=');
    return { code: code.split('-')[0], quality: parseFloat(q) };
  });

  // Sort by quality
  languages.sort((a, b) => b.quality - a.quality);

  // Find matching locale
  for (const lang of languages) {
    if (locales.includes(lang.code as any)) {
      return lang.code;
    }
  }

  return null;
}

export const config = {
  matcher: [
    // Skip all internal paths (_next)
    '/((?!_next|api|favicon.ico|.*\\..*).*)',
  ],
};

