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
const REFRESH_MS = 750;
const BACKGROUND_MS = 3500;

export function syncRoomPresence(readPose: () => PresencePose, show: (peers: Peer[]) => void, visitorKey?: string, visitorNickname?:()=>string) {
  let stopped = false;
  let busy = false;
  let delay = REFRESH_MS;
  let timer: ReturnType<typeof setTimeout>;
  let expiry: ReturnType<typeof setTimeout>;
  const leave=()=>{if(visitorKey)void remoteRpc('visitor.presence.leave',{visitorKey},true).catch(()=>{})};

  async function refresh() {
    if (busy || stopped) return;
    clearTimeout(timer);
    busy = true;
    try {
      const peers = await remoteRpc<Peer[]>(visitorKey?'visitor.presence':'presence.sync', {...readPose(),visitorKey,nickname:visitorKey?visitorNickname?.():undefined}, !!visitorKey);
      if (stopped) return;
      show(peers);
      delay = REFRESH_MS;
      clearTimeout(expiry);
      expiry = setTimeout(() => show([]), 15000);
    } catch {
      delay = Math.min(delay * 2, 30000);
    } finally {
      busy = false;
      if(stopped)leave();
      else timer = setTimeout(refresh, document.hidden ? Math.max(BACKGROUND_MS,delay) : delay);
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
    if(!busy)leave();
    show([]);
  };
}
