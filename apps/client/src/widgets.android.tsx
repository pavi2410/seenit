import { Column as Stack, Text } from "@expo/ui/jetpack-compose";
import { createWidget } from "expo-widgets";
function Card({ heading, line }: { heading: string; line: string }) {
  "widget";
  return (
    <Stack>
      <Text>{heading}</Text>
      <Text>{line}</Text>
    </Stack>
  );
}
const next = createWidget("UpNext", Card, { heading: "Up Next", line: "Start watching in SeenIt" });
const week = createWidget("ThisWeek", Card, { heading: "This Week", line: "Plan a movie night" });
export function snapshots(line: string, plans: string) {
  next.updateSnapshot({ heading: "Up Next", line });
  week.updateSnapshot({ heading: "This Week", line: plans });
}
