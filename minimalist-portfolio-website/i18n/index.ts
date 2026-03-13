import { Locale } from './config';
import enTranslations from './translations/en.json';
import ptTranslations from './translations/pt.json';
import frTranslations from './translations/fr.json';

type TranslationKey = keyof typeof enTranslations;
type NestedKeyOf<ObjectType extends object> = {
  [Key in keyof ObjectType & (string | number)]: ObjectType[Key] extends object
    ? `${Key}` | `${Key}.${NestedKeyOf<ObjectType[Key]>}`
    : `${Key}`;
}[keyof ObjectType & (string | number)];

type TranslationKeys = NestedKeyOf<typeof enTranslations>;

const translations = {
  en: enTranslations,
  pt: ptTranslations,
  fr: frTranslations,
} as const;

function getNestedValue(obj: any, path: string): string {
  return path.split('.').reduce((current, key) => current?.[key], obj) || path;
}

export function getTranslations(locale: Locale) {
  const t = (key: TranslationKeys, params?: Record<string, string>): string => {
    const translation = getNestedValue(translations[locale], key);
    if (!params) return translation;
    
    return Object.entries(params).reduce(
      (text, [paramKey, paramValue]) => 
        text.replace(new RegExp(`\\{${paramKey}\\}`, 'g'), paramValue),
      translation
    );
  };

  return { t };
}

export type Translations = ReturnType<typeof getTranslations>;

