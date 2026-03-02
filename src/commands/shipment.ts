import { Command } from "commander";
import { getClient } from "../client.js";
import { getDefaultFromAddress, ok, fail, type Address } from "../config.js";
import {
  parseAddressString,
  formatShipment,
  formatRate,
} from "../helpers.js";

function addAddressOptions(cmd: Command): Command {
  return cmd
    .option("--to <address>", 'To address: "Name, Street, City, ST Zip"')
    .option("--to-name <name>", "To recipient name")
    .option("--to-street1 <street>", "To street address")
    .option("--to-street2 <street>", "To street address line 2")
    .option("--to-city <city>", "To city")
    .option("--to-state <state>", "To state")
    .option("--to-zip <zip>", "To zip code")
    .option("--to-country <country>", "To country (default: US)")
    .option("--to-phone <phone>", "To phone number")
    .option("--to-email <email>", "To email")
    .option("--from <address>", 'From address (overrides .env default): "Name, Street, City, ST Zip"')
    .option("--from-name <name>", "From sender name")
    .option("--from-street1 <street>", "From street address")
    .option("--from-city <city>", "From city")
    .option("--from-state <state>", "From state")
    .option("--from-zip <zip>", "From zip code")
    .option("--from-country <country>", "From country");
}

function resolveToAddress(opts: any): Address {
  if (opts.to) {
    const parsed = parseAddressString(opts.to);
    return {
      ...parsed,
      phone: opts.toPhone || parsed.phone,
      email: opts.toEmail || parsed.email,
    };
  }
  if (opts.toStreet1 && opts.toCity && opts.toState && opts.toZip) {
    return {
      name: opts.toName,
      street1: opts.toStreet1,
      street2: opts.toStreet2,
      city: opts.toCity,
      state: opts.toState,
      zip: opts.toZip,
      country: opts.toCountry || "US",
      phone: opts.toPhone,
      email: opts.toEmail,
    };
  }
  fail(
    'To address required. Use --to "Name, Street, City, ST Zip" or individual --to-* flags.',
    "MISSING_TO_ADDRESS"
  );
  throw new Error("unreachable");
}

function resolveFromAddress(opts: any): Address {
  if (opts.from) {
    return parseAddressString(opts.from);
  }
  if (opts.fromStreet1 && opts.fromCity && opts.fromState && opts.fromZip) {
    return {
      name: opts.fromName,
      street1: opts.fromStreet1,
      city: opts.fromCity,
      state: opts.fromState,
      zip: opts.fromZip,
      country: opts.fromCountry || "US",
    };
  }
  return getDefaultFromAddress();
}

export function registerShipmentCommands(program: Command) {
  // ── rate ──────────────────────────────────────────────────────────
  const rateCmd = program
    .command("rate")
    .description("Get shipping rates for a package")
    .requiredOption("--weight <oz>", "Package weight in ounces", parseFloat)
    .option("--length <in>", "Package length in inches", parseFloat)
    .option("--width <in>", "Package width in inches", parseFloat)
    .option("--height <in>", "Package height in inches", parseFloat)
    .option(
      "--predefined-package <type>",
      "Predefined package type (e.g. FlatRateEnvelope, SmallFlatRateBox, MediumFlatRateBox, LargeFlatRateBox)"
    )
    .option("--carrier <carrier>", "Filter rates by carrier (e.g. USPS, UPS, FedEx)")
    .action(async (opts) => {
      try {
        const client = getClient();
        const toAddress = resolveToAddress(opts);
        const fromAddress = resolveFromAddress(opts);

        const parcel: any = { weight: opts.weight };
        if (opts.predefinedPackage) {
          parcel.predefined_package = opts.predefinedPackage;
        } else {
          if (opts.length) parcel.length = opts.length;
          if (opts.width) parcel.width = opts.width;
          if (opts.height) parcel.height = opts.height;
        }

        const shipment = await client.Shipment.create({
          from_address: fromAddress,
          to_address: toAddress,
          parcel,
        });

        let rates = shipment.rates || [];
        if (opts.carrier) {
          const carrier = opts.carrier.toUpperCase();
          rates = rates.filter(
            (r: any) => r.carrier.toUpperCase() === carrier
          );
        }

        // Sort by price
        rates.sort(
          (a: any, b: any) => parseFloat(a.rate) - parseFloat(b.rate)
        );

        ok({
          shipment_id: shipment.id,
          rates: rates.map(formatRate),
        });
      } catch (e: any) {
        fail(e.message || String(e), "RATE_ERROR");
      }
    });
  addAddressOptions(rateCmd);

  // ── buy ───────────────────────────────────────────────────────────
  const buyCmd = program
    .command("buy")
    .description("Buy a label for an existing shipment")
    .requiredOption("--shipment <id>", "Shipment ID (shp_...)")
    .option("--rate <id>", "Rate ID to buy (if omitted, buys lowest rate)")
    .option("--carrier <carrier>", "Preferred carrier for lowest rate (e.g. USPS)")
    .option("--service <service>", "Preferred service for lowest rate (e.g. Priority)")
    .action(async (opts) => {
      try {
        const client = getClient();

        // Retrieve the shipment to get rates
        const shipment = await client.Shipment.retrieve(opts.shipment);

        let rateId = opts.rate;
        if (!rateId) {
          // Find lowest rate, optionally filtered by carrier/service
          let rate;
          if (opts.carrier || opts.service) {
            rate = shipment.lowestRate(
              opts.carrier ? [opts.carrier] : undefined,
              opts.service ? [opts.service] : undefined
            );
          } else {
            rate = shipment.lowestRate();
          }
          rateId = rate.id;
        }

        const bought = await client.Shipment.buy(shipment.id, rateId);
        ok(formatShipment(bought));
      } catch (e: any) {
        fail(e.message || String(e), "BUY_ERROR");
      }
    });

  // ── ship (rate + buy in one step) ─────────────────────────────────
  const shipCmd = program
    .command("ship")
    .description("Create shipment, pick cheapest rate, and buy label in one step")
    .requiredOption("--weight <oz>", "Package weight in ounces", parseFloat)
    .option("--length <in>", "Package length in inches", parseFloat)
    .option("--width <in>", "Package width in inches", parseFloat)
    .option("--height <in>", "Package height in inches", parseFloat)
    .option(
      "--predefined-package <type>",
      "Predefined package type (e.g. FlatRateEnvelope, SmallFlatRateBox)"
    )
    .option("--carrier <carrier>", "Preferred carrier (e.g. USPS)")
    .option("--service <service>", "Preferred service (e.g. Priority)")
    .option(
      "--label-format <format>",
      "Label format: PDF, PNG, ZPL (default: PDF)"
    )
    .action(async (opts) => {
      try {
        const client = getClient();
        const toAddress = resolveToAddress(opts);
        const fromAddress = resolveFromAddress(opts);

        const parcel: any = { weight: opts.weight };
        if (opts.predefinedPackage) {
          parcel.predefined_package = opts.predefinedPackage;
        } else {
          if (opts.length) parcel.length = opts.length;
          if (opts.width) parcel.width = opts.width;
          if (opts.height) parcel.height = opts.height;
        }

        const createParams: any = {
          from_address: fromAddress,
          to_address: toAddress,
          parcel,
        };
        if (opts.labelFormat) {
          createParams.options = {
            label_format: opts.labelFormat.toUpperCase(),
          };
        }

        const shipment = await client.Shipment.create(createParams);

        // Find the best rate
        let rate;
        if (opts.carrier || opts.service) {
          rate = shipment.lowestRate(
            opts.carrier ? [opts.carrier] : undefined,
            opts.service ? [opts.service] : undefined
          );
        } else {
          rate = shipment.lowestRate();
        }

        const bought = await client.Shipment.buy(shipment.id, rate.id);
        ok(formatShipment(bought));
      } catch (e: any) {
        fail(e.message || String(e), "SHIP_ERROR");
      }
    });
  addAddressOptions(shipCmd);

  // ── get ───────────────────────────────────────────────────────────
  program
    .command("get")
    .description("Get details of an existing shipment")
    .argument("<shipment_id>", "Shipment ID (shp_...)")
    .action(async (shipmentId) => {
      try {
        const client = getClient();
        const shipment = await client.Shipment.retrieve(shipmentId);
        ok(formatShipment(shipment));
      } catch (e: any) {
        fail(e.message || String(e), "GET_ERROR");
      }
    });

  // ── list ──────────────────────────────────────────────────────────
  program
    .command("list")
    .description("List recent shipments")
    .option("--page-size <n>", "Number of shipments to return", "10")
    .action(async (opts) => {
      try {
        const client = getClient();
        const result = await client.Shipment.all({
          page_size: parseInt(opts.pageSize),
        });
        const shipments = (result.shipments || []).map(formatShipment);
        ok({ shipments, has_more: result.has_more });
      } catch (e: any) {
        fail(e.message || String(e), "LIST_ERROR");
      }
    });

  // ── refund ────────────────────────────────────────────────────────
  program
    .command("refund")
    .description("Request a refund for a shipment label")
    .argument("<shipment_id>", "Shipment ID (shp_...)")
    .action(async (shipmentId) => {
      try {
        const client = getClient();
        const shipment = await client.Shipment.refund(shipmentId);
        ok({
          id: shipment.id,
          refund_status: shipment.refund_status,
          status: shipment.status,
        });
      } catch (e: any) {
        fail(e.message || String(e), "REFUND_ERROR");
      }
    });
}
