/**
 * Currency formatter utility
 * Formats prices with the appropriate currency symbol
 * Default currency is ZAR (South African Rand) with symbol "R"
 */

const DEFAULT_CURRENCY = {
  code: 'ZAR',
  symbol: 'R',
  name: 'South African Rand'
};

/**
 * Format a price with currency symbol
 * @param {number} price - The price to format
 * @param {string} symbol - Currency symbol (default: 'R')
 * @returns {string} Formatted price string (e.g., "R500.00")
 */
export const formatPrice = (price, symbol = DEFAULT_CURRENCY.symbol) => {
  return `${symbol}${parseFloat(price).toFixed(2)}`;
};

/**
 * Get the default currency symbol
 * @returns {string} Currency symbol
 */
export const getCurrencySymbol = () => DEFAULT_CURRENCY.symbol;

/**
 * Get the default currency code
 * @returns {string} Currency code (e.g., "ZAR")
 */
export const getCurrencyCode = () => DEFAULT_CURRENCY.code;

/**
 * Format a label with currency information
 * @param {string} label - Base label text
 * @param {string} symbol - Currency symbol
 * @returns {string} Formatted label (e.g., "Price (R)")
 */
export const formatCurrencyLabel = (label, symbol = DEFAULT_CURRENCY.symbol) => {
  return `${label} (${symbol})`;
};

export default {
  formatPrice,
  getCurrencySymbol,
  getCurrencyCode,
  formatCurrencyLabel,
  DEFAULT_CURRENCY
};
