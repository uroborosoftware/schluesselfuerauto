/**
 * What the cron triggers in wrangler.jsonc call. The keys must be the same
 * strings as there; scripts/check-marketing.mts compares the two. Times are UTC.
 */
export const JOBS = {
  '15 8 * * *': '/api/marketing/run',
  '30 3 * * *': '/api/privacy/retention',
};

/**
 * One cron call: the route is fetched inside this worker, with the secret it
 * asks for. Without CRON_SECRET nothing happens. Never throws: a failed job is
 * a line in the log, not a broken worker.
 */
export async function runJob(cron, env, fetchRoute) {
  const path = JOBS[cron];
  if (!path) return console.error('Cron: no job for', cron);
  if (!env.CRON_SECRET) return console.log(`Cron: ${path} skipped, CRON_SECRET is not set`);
  try {
    // The production host: every other one is a preview to the app.
    const res = await fetchRoute(new Request(`https://schluesselfuerauto.de${path}`, { headers: { Authorization: `Bearer ${env.CRON_SECRET}` } }));
    const body = (await res.text()).slice(0, 2000);
    if (res.ok) console.log(`Cron: ${path} ${res.status}`);
    else console.error(`Cron: ${path} failed`, res.status, body);
  } catch (err) {
    console.error(`Cron: ${path} failed`, err);
  }
}
