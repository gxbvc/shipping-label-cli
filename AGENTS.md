# shipping-label-cli

Generate shipping labels via EasyPost API. Rate-shop across USPS, UPS, FedEx, and buy the cheapest label.

## Commands

```bash
# Get rates for a package
shipping-label-cli rate --to "Name, Street, City, ST Zip" --weight 16 [--length 10 --width 8 --height 4]
shipping-label-cli rate --to "Name, Street, City, ST Zip" --weight 16 --predefined-package FlatRateEnvelope

# Buy a label (from a previous rate command)
shipping-label-cli buy --shipment shp_xxx                    # Buys lowest rate
shipping-label-cli buy --shipment shp_xxx --rate rate_xxx    # Buys specific rate
shipping-label-cli buy --shipment shp_xxx --carrier USPS     # Lowest USPS rate

# Rate + buy in one step
shipping-label-cli ship --to "Name, Street, City, ST Zip" --weight 16 --carrier USPS
shipping-label-cli ship --to "Name, Street, City, ST Zip" --weight 16 --label-format PNG

# Manage shipments
shipping-label-cli get shp_xxx                               # Get shipment details + label URL
shipping-label-cli list --page-size 20                       # List recent shipments
shipping-label-cli refund shp_xxx                            # Request label refund

# Track packages
shipping-label-cli track create TRACKING_NUMBER              # Create tracker
shipping-label-cli track get trk_xxx                         # Get tracking details

# Verify addresses
shipping-label-cli address verify "Name, 123 Main St, Austin, TX 78701"
```

## Examples

```bash
# Get USPS rates for a 1lb package
shipping-label-cli rate --to "John Doe, 123 Main St, Austin, TX 78701" --weight 16 --carrier USPS

# Ship a flat rate envelope via USPS (one step)
shipping-label-cli ship --to "Jane Smith, 456 Oak Ave, Portland, OR 97201" --weight 8 --predefined-package FlatRateEnvelope --carrier USPS

# Ship with explicit dimensions
shipping-label-cli ship --to "Bob, 789 Pine Rd, Denver, CO 80202" --weight 32 --length 12 --width 8 --height 6

# Override from address
shipping-label-cli rate --from "Warehouse, 100 Industrial Blvd, Dallas, TX 75201" --to "Customer, 555 Elm St, Chicago, IL 60601" --weight 16

# Use individual address flags
shipping-label-cli rate --to-name "John" --to-street1 "123 Main" --to-city Austin --to-state TX --to-zip 78701 --weight 16
```

## Address Format

Addresses can be passed as a single string: `"Name, Street, City, ST Zip"` or `"Street, City, ST Zip"`.

Default from address is configured in `.env` (SHIP_FROM_* vars).

## Predefined Package Types

USPS: `FlatRateEnvelope`, `FlatRateLegalEnvelope`, `FlatRatePaddedEnvelope`, `SmallFlatRateBox`, `MediumFlatRateBox`, `LargeFlatRateBox`, `RegionalRateBoxA`, `RegionalRateBoxB`

## Output

JSON envelope: `{"ok": true, "data": {...}}` or `{"ok": false, "error": "..."}`.

The `ship` and `buy` commands return a `postage_label.label_url` with the printable label.

Requires `.env` with `EASYPOST_API_KEY` and `SHIP_FROM_*`. See `.env.example`.
