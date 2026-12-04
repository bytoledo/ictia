export type WorkerInboundMessage =
  | { type: 'start'; intervalMs?: number }
  | { type: 'stop' };

export type WorkerOutboundMessage = { type: 'tick' };

let timerId: number | null = null;

self.onmessage = (event: MessageEvent<WorkerInboundMessage>) => {
  const data = event.data;

  if (data.type === 'start') {
    if (timerId !== null) {
      self.clearInterval(timerId);
    }
    const intervalMs = data.intervalMs ?? 25;
    timerId = self.setInterval(() => {
      self.postMessage({ type: 'tick' } satisfies WorkerOutboundMessage);
    }, intervalMs);
  } else if (data.type === 'stop') {
    if (timerId !== null) {
      self.clearInterval(timerId);
      timerId = null;
    }
  }
};
