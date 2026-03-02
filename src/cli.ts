import { Command } from "commander";
import { registerShipmentCommands } from "./commands/shipment.js";
import { registerTrackerCommands } from "./commands/tracker.js";
import { registerAddressCommands } from "./commands/address.js";

const program = new Command();

program
  .name("shipping-label-cli")
  .description("Generate shipping labels via EasyPost API")
  .version("1.0.0");

registerShipmentCommands(program);
registerTrackerCommands(program);
registerAddressCommands(program);

program.parse();
