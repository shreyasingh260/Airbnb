/**
 * True only when DATABASE_URL looks like a real MongoDB connection string.
 * Unset values, the .env.example placeholder, and non-mongodb URLs all return
 * false so the app falls back to the built-in demo data.
 */
export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return false;
  if (!/^mongodb(\+srv)?:\/\//i.test(url)) return false;
  if (/username:password|<username>|<password>|your_/i.test(url)) return false;
  return true;
}

/** Mongo ObjectIds are 24 hex chars; demo hotels use ids like "hotel_goa_01". */
export function isDatabaseId(id: string): boolean {
  return /^[a-f\d]{24}$/i.test(id);
}
