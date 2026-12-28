import {remoteRpc} from './remote';

export type PresencePose = {
  x: number;
  z: number;
  yaw: number;
  color: string;
  seatId: string | null;
  reading: boolean;
  bookTitle: string;
  waveId?: string;
};
export type Peer = PresencePose & {id: string; nickname: string; waving?:boolean};
const REFRESH_MS = 750;
const EMPTY_ROOM_MS = 2200;
const BACKGROUND_MS = 3500;
const MAX_PEER_AGE_MS = 10000;

export function syncRoomPresence(readPose: () => PresencePose, show: (peers: Peer[]) => void, visitorKey?: string, visitorNickname?:()=>string) {
  let stopped = false;
  let busy = false;
  let delay = REFRESH_MS;
  let leaseId: string | undefined = crypto.randomUUID();
  let timer: ReturnType<typeof setTimeout>;
  let expiry: ReturnType<typeof setTimeout>;

  function showUntilExpiry(peers: (Peer & {remainingMs?: number})[], requestedAt: number) {
    clearTimeout(expiry);
    let entries = peers.map(peer => ({
      peer,
      deadline: requestedAt + Math.min(MAX_PEER_AGE_MS, peer.remainingMs ?? MAX_PEER_AGE_MS),
    }));
    function prune() {
      const now = performance.now();
      entries = entries.filter(entry => entry.deadline > now);
      show(entries.map(entry => entry.peer));
      if (entries.length) expiry = setTimeout(prune, Math.min(...entries.map(entry => entry.deadline)) - now);
    }
    prune();
  }

  function leave(unloading: boolean) {
    const closingLease = leaseId;
    if (!closingLease) return;
    leaseId = undefined;
    clearTimeout(timer);
    clearTimeout(expiry);
    const url = window.__BOOKMATE_WEB_APP_URL__;
    if (unloading && url) {
      try { if (navigator.sendBeacon(url, closingLease)) return; } catch {/* Fall back to the bridge. */}
    }
    void remoteRpc('presence.leave', {leaseId: closingLease}, true).catch(() => {});
  }

  async function refresh() {
    const activeLease = leaseId;
    if (busy || stopped || !activeLease) return;
    clearTimeout(timer);
    busy = true;
    const requestedAt = performance.now();
    try {
      const peers = await remoteRpc<(Peer & {remainingMs?: number})[]>(visitorKey?'visitor.presence':'presence.sync', {...readPose(),visitorKey,leaseId:activeLease,nickname:visitorKey?visitorNickname?.():undefined}, !!visitorKey);
      if (leaseId !== activeLease) return;
      showUntilExpiry(peers, requestedAt);
      delay = peers.length ? REFRESH_MS : EMPTY_ROOM_MS;
    } catch {
      if (leaseId === activeLease) delay = Math.min(delay * 2, 30000);
    } finally {
      busy = false;
      if (leaseId) timer = setTimeout(refresh, leaseId !== activeLease ? 0 : document.hidden ? Math.max(BACKGROUND_MS, delay) : delay);
    }
  }
  const resume = () => { if (!document.hidden) void refresh(); };
  const pageHide = () => leave(true);
  const pageShow = () => {
    if (stopped || leaseId) return;
    leaseId = crypto.randomUUID();
    delay = REFRESH_MS;
    show([]);
    void refresh();
  };
  document.addEventListener('visibilitychange', resume);
  window.addEventListener('pagehide', pageHide);
  window.addEventListener('pageshow', pageShow);
  void refresh();
  return () => {
    stopped = true;
    document.removeEventListener('visibilitychange', resume);
    window.removeEventListener('pagehide', pageHide);
    window.removeEventListener('pageshow', pageShow);
    leave(false);
    show([]);
  };
}
