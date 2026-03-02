import type { Address } from "./config.js";

/**
 * Parse an address string in the format:
 *   "Name, Street1, City, State Zip" or
 *   "Street1, City, State Zip"
 *
 * Examples:
 *   "John Doe, 123 Main St, Austin, TX 78701"
 *   "123 Main St, Austin, TX 78701"
 */
export function parseAddressString(addr: string): Address {
  const parts = addr.split(",").map((s) => s.trim());

  if (parts.length < 3) {
    throw new Error(
      `Invalid address format. Expected "Name, Street, City, State Zip" or "Street, City, State Zip". Got: "${addr}"`
    );
  }

  // Last part should be "State Zip" or "State Zip Country"
  const lastPart = parts[parts.length - 1];
  const stateZipMatch = lastPart.match(
    /^([A-Z]{2})\s+(\d{5}(?:-\d{4})?)(?:\s+([A-Z]{2}))?$/i
  );
  if (!stateZipMatch) {
    throw new Error(
      `Could not parse state/zip from "${lastPart}". Expected format: "TX 78701"`
    );
  }

  const state = stateZipMatch[1].toUpperCase();
  const zip = stateZipMatch[2];
  const country = stateZipMatch[3]?.toUpperCase() || "US";
  const city = parts[parts.length - 2];

  if (parts.length >= 4) {
    // Has name
    const name = parts[0];
    const street1 = parts.slice(1, parts.length - 2).join(", ");
    return { name, street1, city, state, zip, country };
  } else {
    // No name
    const street1 = parts.slice(0, parts.length - 2).join(", ");
    return { street1, city, state, zip, country };
  }
}

/**
 * Format a rate for display
 */
export function formatRate(rate: any): object {
  return {
    id: rate.id,
    carrier: rate.carrier,
    service: rate.service,
    rate: rate.rate,
    currency: rate.currency,
    delivery_days: rate.delivery_days,
    delivery_date: rate.delivery_date,
    est_delivery_days: rate.est_delivery_days,
  };
}

/**
 * Format a shipment for display
 */
export function formatShipment(shipment: any): object {
  return {
    id: shipment.id,
    status: shipment.status,
    tracking_code: shipment.tracking_code,
    postage_label: shipment.postage_label
      ? {
          id: shipment.postage_label.id,
          label_url: shipment.postage_label.label_url,
          label_pdf_url: shipment.postage_label.label_pdf_url,
          label_zpl_url: shipment.postage_label.label_zpl_url,
          label_file_type: shipment.postage_label.label_file_type,
        }
      : null,
    from_address: formatAddress(shipment.from_address),
    to_address: formatAddress(shipment.to_address),
    parcel: shipment.parcel
      ? {
          length: shipment.parcel.length,
          width: shipment.parcel.width,
          height: shipment.parcel.height,
          weight: shipment.parcel.weight,
        }
      : null,
    rates: shipment.rates?.map(formatRate) || [],
    selected_rate: shipment.selected_rate
      ? formatRate(shipment.selected_rate)
      : null,
    tracker: shipment.tracker
      ? {
          id: shipment.tracker.id,
          tracking_code: shipment.tracker.tracking_code,
          status: shipment.tracker.status,
          public_url: shipment.tracker.public_url,
        }
      : null,
    created_at: shipment.created_at,
  };
}

function formatAddress(addr: any): object | null {
  if (!addr) return null;
  return {
    name: addr.name,
    company: addr.company,
    street1: addr.street1,
    street2: addr.street2,
    city: addr.city,
    state: addr.state,
    zip: addr.zip,
    country: addr.country,
    phone: addr.phone,
  };
}
