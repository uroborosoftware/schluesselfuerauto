import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";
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
  incrementalCache: r2IncrementalCache,
  queue: doQueue,
});
