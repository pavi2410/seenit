import { Tabs } from "expo-router/js-tabs";
import { room } from "../../tokens";

// Each screen draws the shared tab bar over its own scrolling content.
export default function TabLayout() {
  return (
    <Tabs
      backBehavior="history"
      tabBar={() => null}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: room } }}
    >
      <Tabs.Screen name="index" options={{ title: "Tonight" }} />
      <Tabs.Screen name="find" options={{ title: "Find" }} />
      <Tabs.Screen name="mine" options={{ title: "Mine" }} />
    </Tabs>
  );
}
