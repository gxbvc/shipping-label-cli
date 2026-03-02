import { Command } from "commander";
import { getClient } from "../client.js";
import { ok, fail } from "../config.js";
import { parseAddressString } from "../helpers.js";

export function registerAddressCommands(program: Command) {
  const address = program
    .command("address")
    .description("Verify and manage addresses");

  address
    .command("verify")
    .description("Verify an address with USPS/carrier validation")
    .argument("<address>", '"Name, Street, City, ST Zip"')
    .action(async (addrStr) => {
      try {
        const client = getClient();
        const parsed = parseAddressString(addrStr);
        const addr = await client.Address.create({ ...parsed, verify: ["delivery"] });
        const verifications = addr.verifications;
        ok({
          id: addr.id,
          name: addr.name,
          street1: addr.street1,
          street2: addr.street2,
          city: addr.city,
          state: addr.state,
          zip: addr.zip,
          country: addr.country,
          residential: addr.residential,
          verified: verifications?.delivery?.success || false,
          errors: verifications?.delivery?.errors || [],
        });
      } catch (e: any) {
        fail(e.message || String(e), "VERIFY_ERROR");
      }
    });
}
