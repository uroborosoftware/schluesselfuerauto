import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";
import { withRegionalCache } from "@opennextjs/cloudflare/overrides/incremental-cache/regional-cache";
import doQueue from "@opennextjs/cloudflare/overrides/queue/do-queue";

if (process.platform === "win32" && process.argv[2] === "build") {
  // OpenNext copies Turbopack's traced package directories with an untyped symlink call.
  // Use Windows directory junctions for those copies so the build needs no symlink privilege.
  const fs = process.getBuiltinModule("node:fs");
  const { syncBuiltinESMExports } = process.getBuiltinModule("node:module");
  const symlinkSync = fs.symlinkSync;
  fs.symlinkSync = (target, link, type) => {
    const isTracedPackageLink = /[\\/]\.open-next[\\/]server-functions[\\/]/.test(String(link));
    if (type === undefined && isTracedPackageLink && fs.statSync(target, { throwIfNoEntry: false })?.isDirectory()) {
      return symlinkSync(target, link, "junction");
    }
    return symlinkSync(target, link, type);
  };
  syncBuiltinESMExports();
}

export default defineCloudflareConfig({
  // Every page took 1–2 s even on a cache HIT: R2 is read on each request and the whole Next server booted first.
  // The regional cache keeps hits in Cloudflare's local Cache API; interception serves cached pages without booting Next.
  incrementalCache: withRegionalCache(r2IncrementalCache, { mode: "long-lived" }),
  queue: doQueue,
  enableCacheInterception: true,
});
