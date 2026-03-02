import EasyPostClient from "@easypost/api";
import { getApiKey } from "./config.js";

let _client: InstanceType<typeof EasyPostClient> | null = null;

export function getClient(): InstanceType<typeof EasyPostClient> {
  if (!_client) {
    _client = new EasyPostClient(getApiKey());
  }
  return _client;
}
