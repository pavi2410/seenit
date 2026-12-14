import storage from "expo-sqlite/kv-store";
import * as N from "expo-notifications";
import { Platform } from "react-native";
import { snapshots } from "./widgets";
export { storage, snapshots };
N.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldSetBadge: false,
  }),
});
export async function cancel(id: string) {
  await N.cancelScheduledNotificationAsync(id);
}
export async function remind(id: string, name: string, when: number) {
  if (Platform.OS === "android")
    await N.setNotificationChannelAsync("seenit", {
      name: "SeenIt",
      importance: N.AndroidImportance.HIGH,
    });
  if (!(await N.requestPermissionsAsync()).granted) return false;
  await cancel(id);
  await N.scheduleNotificationAsync({
    identifier: id,
    content: { title: "SeenIt", body: name },
    trigger: {
      type: N.SchedulableTriggerInputTypes.DATE,
      date: new Date(when),
      channelId: "seenit",
    },
  });
  return true;
}
export async function deviceToken(enable: boolean) {
  if (!enable) return storage.getItem("release-device");
  const projectId = process.env.EXPO_PUBLIC_EAS_PROJECT_ID;
  if (!projectId || !(await N.requestPermissionsAsync()).granted) return null;
  const token = (await N.getExpoPushTokenAsync({ projectId })).data;
  await storage.setItem("release-device", token);
  return token;
}
