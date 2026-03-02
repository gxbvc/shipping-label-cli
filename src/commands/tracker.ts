import { Command } from "commander";
import { getClient } from "../client.js";
import { ok, fail } from "../config.js";

export function registerTrackerCommands(program: Command) {
  const tracker = program
    .command("track")
    .description("Track a package");

  tracker
    .command("create")
    .description("Create a tracker for a tracking number")
    .argument("<tracking_code>", "Tracking number")
    .option("--carrier <carrier>", "Carrier name (auto-detected if omitted)")
    .action(async (trackingCode, opts) => {
      try {
        const client = getClient();
        const params: any = { tracking_code: trackingCode };
        if (opts.carrier) params.carrier = opts.carrier;
        const t = await client.Tracker.create(params);
        ok(formatTracker(t));
      } catch (e: any) {
        fail(e.message || String(e), "TRACKER_ERROR");
      }
    });

  tracker
    .command("get")
    .description("Get tracker details")
    .argument("<tracker_id>", "Tracker ID (trk_...)")
    .action(async (trackerId) => {
      try {
        const client = getClient();
        const t = await client.Tracker.retrieve(trackerId);
        ok(formatTracker(t));
      } catch (e: any) {
        fail(e.message || String(e), "TRACKER_ERROR");
      }
    });
}

function formatTracker(t: any): object {
  return {
    id: t.id,
    tracking_code: t.tracking_code,
    carrier: t.carrier,
    status: t.status,
    status_detail: t.status_detail,
    public_url: t.public_url,
    est_delivery_date: t.est_delivery_date,
    tracking_details: (t.tracking_details || []).map((d: any) => ({
      message: d.message,
      status: d.status,
      datetime: d.datetime,
      source: d.source,
      city: d.tracking_location?.city,
      state: d.tracking_location?.state,
      zip: d.tracking_location?.zip,
      country: d.tracking_location?.country,
    })),
    created_at: t.created_at,
    updated_at: t.updated_at,
  };
}
