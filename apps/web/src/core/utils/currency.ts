export interface CurrencyOption {
  code: string;
  symbol: string;
  name: string;
  country: string;
  locale: string;
}

export const WORLD_CURRENCIES: CurrencyOption[] = [
  { code: 'INR', symbol: '₹', name: 'Rupees', country: 'India', locale: 'en-IN' },
  { code: 'USD', symbol: '$', name: 'Dollars', country: 'United States', locale: 'en-US' },
  { code: 'EUR', symbol: '€', name: 'Euro', country: 'Eurozone', locale: 'de-DE' },
  { code: 'GBP', symbol: '£', name: 'Pound Sterling', country: 'United Kingdom', locale: 'en-GB' },
  { code: 'JPY', symbol: '¥', name: 'Yen', country: 'Japan', locale: 'ja-JP' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', country: 'Australia', locale: 'en-AU' },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar', country: 'Canada', locale: 'en-CA' },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar', country: 'Singapore', locale: 'en-SG' },
  { code: 'CHF', symbol: 'CHF', name: 'Swiss Franc', country: 'Switzerland', locale: 'de-CH' },
  { code: 'CNY', symbol: '¥', name: 'Yuan Renminbi', country: 'China', locale: 'zh-CN' },
  { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham', country: 'United Arab Emirates', locale: 'ar-AE' },
  { code: 'SAR', symbol: '﷼', name: 'Saudi Riyal', country: 'Saudi Arabia', locale: 'ar-SA' },
  { code: 'HKD', symbol: 'HK$', name: 'Hong Kong Dollar', country: 'Hong Kong', locale: 'zh-HK' },
  { code: 'NZD', symbol: 'NZ$', name: 'New Zealand Dollar', country: 'New Zealand', locale: 'en-NZ' },
  { code: 'KRW', symbol: '₩', name: 'Won', country: 'South Korea', locale: 'ko-KR' },
  { code: 'BRL', symbol: 'R$', name: 'Real', country: 'Brazil', locale: 'pt-BR' },
  { code: 'MXN', symbol: 'MX$', name: 'Mexican Peso', country: 'Mexico', locale: 'es-MX' },
  { code: 'ZAR', symbol: 'R', name: 'Rand', country: 'South Africa', locale: 'en-ZA' },
  { code: 'SEK', symbol: 'kr', name: 'Swedish Krona', country: 'Sweden', locale: 'sv-SE' },
  { code: 'NOK', symbol: 'kr', name: 'Norwegian Krone', country: 'Norway', locale: 'nb-NO' },
];

const CURRENCY_MAP = new Map<string, CurrencyOption>(
  WORLD_CURRENCIES.map((c) => [c.code, c])
);

export function getCurrencyOption(code?: string): CurrencyOption {
  const normalized = (code || 'INR').toUpperCase();
  return CURRENCY_MAP.get(normalized) || WORLD_CURRENCIES[0];
}

export function getCurrencySymbol(code?: string): string {
  return getCurrencyOption(code).symbol;
}

export function formatCurrencyLabel(option: CurrencyOption): string {
  return `${option.symbol} — ${option.name} (${option.code}) · ${option.country}`;
}

export function formatCurrency(value?: number, currencyCode?: string): string {
  const option = getCurrencyOption(currencyCode);
  return `${option.symbol} ${Number(value || 0).toLocaleString(option.locale)}`;
}
