import { config } from "dotenv";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

config({ path: join(__dirname, "..", ".env") });

export function getApiKey(): string {
  const key = process.env.EASYPOST_API_KEY;
  if (!key) {
    console.error("Missing EASYPOST_API_KEY in .env");
    process.exit(1);
  }
  return key;
}

export interface Address {
  name?: string;
  company?: string;
  street1: string;
  street2?: string;
  city: string;
  state: string;
  zip: string;
  country?: string;
  phone?: string;
  email?: string;
}

export function getDefaultFromAddress(): Address {
  const street1 = process.env.SHIP_FROM_STREET1;
  const city = process.env.SHIP_FROM_CITY;
  const state = process.env.SHIP_FROM_STATE;
  const zip = process.env.SHIP_FROM_ZIP;

  if (!street1 || !city || !state || !zip) {
    console.error(
      "Default from address not configured. Set SHIP_FROM_* in .env or use --from-* flags."
    );
    process.exit(1);
  }

  return {
    name: process.env.SHIP_FROM_NAME,
    street1,
    city,
    state,
    zip,
    country: process.env.SHIP_FROM_COUNTRY || "US",
    phone: process.env.SHIP_FROM_PHONE,
    email: process.env.SHIP_FROM_EMAIL,
  };
}

export function ok(data: unknown) {
  console.log(JSON.stringify({ ok: true, data }));
}

export function fail(error: string, code?: string) {
  console.log(JSON.stringify({ ok: false, error, ...(code && { code }) }));
  process.exit(1);
}
