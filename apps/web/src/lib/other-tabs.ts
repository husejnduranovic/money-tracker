/**
 * Every open tab says who is logged in, so the others notice another person, or a logout, at once: before anyone looks
 * at them. Only the id is sent, and only between tabs of this app in this browser. In an old browser without
 * BroadcastChannel a tab notices when someone comes back to it.
 */
const LOGGED_OUT = 'logged_out';
let channel: BroadcastChannel | undefined;

/** One channel for the whole tab, because a channel doesn't hear itself. So the tab that logs out isn't told to reload. */
const open = () => (typeof BroadcastChannel === 'undefined' ? undefined : (channel ??= new BroadcastChannel('who-is-logged-in')));

export function tellOtherTabs(who: string = LOGGED_OUT): void {
  open()?.postMessage(who);
}

/** Calls "gone" when another tab says that this person isn't logged in any more. Returns how to stop. */
export function listenToOtherTabs(myId: string, gone: () => void): () => void {
  const opened = open();
  if (!opened) return () => {};
  opened.onmessage = ({ data }) => {
    if (data !== myId) gone();
  };
  return () => (opened.onmessage = null);
}

/** After a logout or after deleting the account. A full page load, and the other tabs too, so nothing private stays in memory. */
export function leave(): void {
  tellOtherTabs();
  window.location.assign('/');
}
