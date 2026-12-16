import { enabledFlows, planMarketing, type Decision, type FlowId, type Mail, type PlanOptions, type SendRow, type Snapshot } from './flows';
import { unsubscribeHeaders } from './unsubscribeToken';

/**
 * The only code path that can send a flow mail. Everything it needs is passed
 * in, so the checks run it with fakes and can prove the switch.
 *
 * Switched off it does not even read the customers; ?dry=1 plans without sending.
 *
 * Order of work per mail: claim a row in marketing_sends (unique per flow and
 * record), then send. A claim that fails — table missing, row already there
 * from a parallel run — means no send. A send that fails keeps its row marked
 * 'failed': it is reported, not retried, so a broken provider cannot turn into
 * the same customer getting the mail five times.
 */
export interface RunnerDeps {
  env: Record<string, string | undefined>;
  loadSnapshot: () => Promise<Snapshot>;
  planOptions: PlanOptions;
  /** Sends one mail; resolves to the provider's message id, or false. */
  send: (mail: Mail, headers: Record<string, string>) => Promise<string | false>;
  /** Inserts the send-log row; false when it could not (conflict or error). */
  claim: (row: SendRow) => Promise<boolean>;
  markFailed: (flow: FlowId, ref: string) => Promise<void>;
  /** Stores the provider's message id on the send row, so delivery events can be joined back. */
  markSent: (flow: FlowId, ref: string, providerId: string) => Promise<void>;
}

export interface RunResult {
  /** Flows switched on. Empty = the switch is off and nothing was sent. */
  enabled: FlowId[];
  decisions: Decision[];
  sent: number;
  failed: number;
}

export async function runMarketing(deps: RunnerDeps, { dryRun = false } = {}): Promise<RunResult> {
  const enabled = enabledFlows(deps.env);
  const result: RunResult = { enabled, decisions: [], sent: 0, failed: 0 };
  if (!enabled.length && !dryRun) return result;

  // Only the flows that are on: a mail that is never sent must not use up somebody's 14 days. Nothing on: show them all.
  result.decisions = planMarketing(await deps.loadSnapshot(), { ...deps.planOptions, flows: enabled.length ? enabled : undefined });
  if (dryRun) return result;

  for (const d of result.decisions) {
    if (d.status !== 'send' || !d.mail || !enabled.includes(d.flow)) continue;
    if (!(await deps.claim({ flow: d.flow, ref: d.ref, email: d.email, sent_at: new Date().toISOString() }))) continue;
    const id = await deps.send(d.mail, unsubscribeHeaders(d.mail.oneClickUrl));
    if (id) {
      result.sent += 1;
      await deps.markSent(d.flow, d.ref, id);
    } else {
      result.failed += 1;
      await deps.markFailed(d.flow, d.ref);
    }
  }
  return result;
}
