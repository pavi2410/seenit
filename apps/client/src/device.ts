import { get, set } from "idb-keyval";
export const storage = {
  getItem: async (k: string) => (await get<string>(k)) ?? null,
  setItem: (k: string, v: string) => set(k, v),
  removeItem: (k: string) => set(k, null),
};
const alarms = new Map<string, ReturnType<typeof setTimeout>>();
export async function remind(id: string, name: string, when: number) {
  cancel(id);
  if (!("Notification" in globalThis) || (await Notification.requestPermission()) !== "granted")
    return false;
  const arm = () => {
    const delay = when - Date.now();
    if (delay > 0) alarms.set(id, setTimeout(arm, Math.min(delay, 2147483647)));
    else new Notification("SeenIt", { body: name, tag: id });
  };
  arm();
  return true;
}
export function cancel(id: string) {
  clearTimeout(alarms.get(id));
  alarms.delete(id);
}
export function snapshots(_next: string, _week: string) {}
export async function deviceToken(_enable: boolean): Promise<string | null> {
  return null;
}
