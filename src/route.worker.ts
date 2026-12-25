import { routeBetween } from "./routeSolver";
self.onmessage = ({
  data: { from, to, id },
}: MessageEvent<{ from: string; to: string; id: number }>) => {
  try {
    self.postMessage({ id, moves: routeBetween(from, to) });
  } catch {
    self.postMessage({ id, moves: null });
  }
};
