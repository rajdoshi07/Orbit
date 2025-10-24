// Free currency conversion using Frankfurter API
// https://www.frankfurter.app/

export const SUPPORTED_CURRENCIES = [
  { code: "INR", name: "Indian Rupee", symbol: "₹" },
  { code: "USD", name: "US Dollar", symbol: "$" },
  { code: "EUR", name: "Euro", symbol: "€" },
  { code: "GBP", name: "British Pound", symbol: "£" },
  { code: "JPY", name: "Japanese Yen", symbol: "¥" },
  { code: "AUD", name: "Australian Dollar", symbol: "A$" },
  { code: "CAD", name: "Canadian Dollar", symbol: "C$" },
  { code: "CHF", name: "Swiss Franc", symbol: "CHF" },
  { code: "CNY", name: "Chinese Yuan", symbol: "¥" },
  { code: "SGD", name: "Singapore Dollar", symbol: "S$" },
];

export async function convertToINR(amount: number, fromCurrency: string): Promise<number> {
  // If already INR, return as is
  if (fromCurrency === "INR") {
    return amount;
  }

  try {
    const response = await fetch(
      `https://api.frankfurter.app/latest?from=${fromCurrency}&to=INR`
    );
    
    if (!response.ok) {
      throw new Error("Failed to fetch exchange rate");
    }

    const data = await response.json();
    const rate = data.rates.INR;
    
    return amount * rate;
  } catch (error) {
    console.error("Currency conversion error:", error);
    throw new Error("Failed to convert currency. Please try again.");
  }
}
