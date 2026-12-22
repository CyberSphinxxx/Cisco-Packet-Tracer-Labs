import { sendPings, type EchoSource } from '../../lib/sandbox/networks/echo';
import type { PingMode } from '../../lib/sandbox/networks/ping-timing';
import { checkActivity } from '../../lib/sandbox/activities';
import type { Activity, Project } from '../../lib/sandbox/model';

export type Request = { project: Project } & (
  { action: 'ping'; sources: EchoSource[]; mode: PingMode } | { action: 'check'; activity: Activity }
);
export type Response =
  | { action: 'ping'; probes: ReturnType<typeof sendPings>; project: Project }
  | { action: 'check'; checks: ReturnType<typeof checkActivity> }
  | { action: 'error'; message: string };

self.onmessage = ({ data: { id, req: data } }: MessageEvent<{ id: number; req: Request }>) => {
  try {
    const project = data.project;
    const result: Response =
      data.action === 'ping'
        ? {
            action: 'ping',
            probes: sendPings(project, data.sources, data.mode),
            project,
          }
        : { action: 'check', checks: checkActivity(project, data.activity) };
    self.postMessage({ id, response: result });
  } catch (error) {
    self.postMessage({
      id,
      response: { action: 'error', message: error instanceof Error ? error.message : 'Simulation failed.' },
    });
  }
};
