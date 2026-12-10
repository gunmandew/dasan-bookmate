import {remoteRpc} from './remote';

export type PresencePose = {
  x: number;
  z: number;
  yaw: number;
  color: string;
  seatId: string | null;
  reading: boolean;
  bookTitle: string;
};
export type Peer = PresencePose & {id: string; nickname: string};

export function syncRoomPresence(readPose: () => PresencePose, show: (peers: Peer[]) => void) {
  let stopped = false;
  let busy = false;
  let delay = 6000;
  let timer: ReturnType<typeof setTimeout>;
  let expiry: ReturnType<typeof setTimeout>;

  async function refresh() {
    if (busy || stopped) return;
    clearTimeout(timer);
    busy = true;
    try {
      const peers = await remoteRpc<Peer[]>('presence.sync', readPose());
      if (stopped) return;
      show(peers);
      delay = 6000;
      clearTimeout(expiry);
      expiry = setTimeout(() => show([]), 45000);
    } catch {
      delay = Math.min(delay * 2, 30000);
    } finally {
      busy = false;
      if (!stopped) timer = setTimeout(refresh, document.hidden ? 20000 : delay);
    }
  }
  const resume = () => { if (!document.hidden) void refresh(); };
  document.addEventListener('visibilitychange', resume);
  void refresh();
  return () => {
    stopped = true;
    clearTimeout(timer);
    clearTimeout(expiry);
    document.removeEventListener('visibilitychange', resume);
    show([]);
  };
}
