import { NativeTabs } from "expo-router/native-tabs";
import { lime } from "../../ui";

const tabs = [
  ["index", "Home", "house", "house.fill"],
  ["discover", "Discover", "safari", "safari.fill"],
  ["queue", "Queue", "play.square.stack", "play.square.stack.fill"],
  ["calendar", "Calendar", "calendar", "calendar"],
  ["library", "Library", "books.vertical", "books.vertical.fill"],
] as const;

export default function TabLayout() {
  return (
    <NativeTabs tintColor={lime}>
      {tabs.map(([name, label, icon, selected]) => (
        <NativeTabs.Trigger key={name} name={name} disableAutomaticContentInsets>
          <NativeTabs.Trigger.Icon sf={{ default: icon, selected }} />
          <NativeTabs.Trigger.Label>{label}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
