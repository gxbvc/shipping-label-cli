# shipping-label-cli

Generate shipping labels via [EasyPost](https://www.easypost.com/). Rate-shop across USPS, UPS, FedEx, DHL, and dozens of other carriers, then buy and print the cheapest label.

## Prerequisites

- Node.js 18+
- [EasyPost account](https://www.easypost.com/signup) and API key

## Setup

```bash
cd ~/tools/shipping-label-cli
npm install
npm run build
npm link

cp .env.example .env
# Fill in EASYPOST_API_KEY and your default from address
```

Get your API key from the [EasyPost dashboard](https://www.easypost.com/account/api-keys). Use the **test** key for development and the **production** key for real labels.

## Quick Start

```bash
# Get rates for a 1lb package
shipping-label-cli rate \
  --to "John Doe, 123 Main St, Austin, TX 78701" \
  --weight 16

# Buy the cheapest label in one step
shipping-label-cli ship \
  --to "John Doe, 123 Main St, Austin, TX 78701" \
  --weight 16 \
  --carrier USPS
```

## Command Reference

### `rate` — Get shipping rates

```bash
shipping-label-cli rate --to <address> --weight <oz> [options]
```

Options:
- `--to <address>` — Destination: `"Name, Street, City, ST Zip"`
- `--weight <oz>` — Weight in ounces (required)
- `--length <in>`, `--width <in>`, `--height <in>` — Dimensions
- `--predefined-package <type>` — e.g. `FlatRateEnvelope`, `SmallFlatRateBox`
- `--carrier <name>` — Filter by carrier (USPS, UPS, FedEx)
- `--from <address>` — Override default from address

Returns a `shipment_id` and sorted list of rates.

### `buy` — Buy a label for an existing shipment

```bash
shipping-label-cli buy --shipment <shp_id> [--rate <rate_id>] [--carrier <name>]
```

If `--rate` is omitted, buys the lowest rate (optionally filtered by `--carrier`/`--service`).

### `ship` — Rate + buy in one step

```bash
shipping-label-cli ship --to <address> --weight <oz> [options]
```

Same options as `rate`, plus:
- `--carrier <name>` — Prefer this carrier's lowest rate
- `--service <name>` — Prefer this service level
- `--label-format <fmt>` — PDF (default), PNG, or ZPL

### `get` / `list` / `refund` — Manage shipments

```bash
shipping-label-cli get <shp_id>
shipping-label-cli list [--page-size 20]
shipping-label-cli refund <shp_id>
```

### `track` — Package tracking

```bash
shipping-label-cli track create <tracking_number> [--carrier <name>]
shipping-label-cli track get <trk_id>
```

### `address verify` — Address validation

```bash
shipping-label-cli address verify "Name, 123 Main St, Austin, TX 78701"
```

## Address Formats

Single string: `"Name, Street, City, ST Zip"` or `"Street, City, ST Zip"`

Or use individual flags: `--to-name`, `--to-street1`, `--to-city`, `--to-state`, `--to-zip`, etc.

## Predefined Package Types (USPS)

| Type | Description |
|------|-------------|
| `FlatRateEnvelope` | USPS Flat Rate Envelope |
| `FlatRateLegalEnvelope` | USPS Legal Flat Rate Envelope |
| `FlatRatePaddedEnvelope` | USPS Padded Flat Rate Envelope |
| `SmallFlatRateBox` | USPS Small Flat Rate Box |
| `MediumFlatRateBox` | USPS Medium Flat Rate Box(es) |
| `LargeFlatRateBox` | USPS Large Flat Rate Box |

## How It Works

1. **Create a Shipment** with from/to addresses and parcel details → EasyPost returns rates from all enabled carriers
2. **Buy a Rate** → EasyPost purchases the label and returns a PDF/PNG URL
3. **Print the label** from the URL

All output is JSON: `{"ok": true, "data": {...}}` on success, `{"ok": false, "error": "..."}` on failure.

## EasyPost Pricing

- USPS labels: free (no markup, you pay postage only)
- UPS/FedEx/DHL: small per-label fee
- See [easypost.com/pricing](https://www.easypost.com/pricing) for details
