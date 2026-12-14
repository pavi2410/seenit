import { Stack } from "expo-router";
import { ink } from "../../ui";

export default function TabLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: ink } }} />;
}
