import { useState } from "react";
import { Platform, View } from "react-native";
import { CalendarDays, Trash2 } from "lucide-react-native";
import { localDay, type Title } from "@seenit/core";
import { stamp, useLibrary, dateLabel } from "./data";
import { cancel, remind } from "./device";
import { Button, T, Input, row } from "./ui";
import { Choices, Item } from "./title-controls";
import { room, dim, alarm, line } from "./tokens";

export function Plan({
  t,
  accent,
  finish,
}: {
  t: Title;
  accent: string;
  finish: (message: string) => void;
}) {
  const { p, set } = useLibrary();
  const prev = p.plans[t.id];
  const start = t.date > localDay() ? new Date(t.date + "T12:00:00") : new Date();
  const slots = ["18:00", "20:00", "22:00"];
  const days = [0, 1, 2].map((i) => {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    const value = localDay(+d);
    const label =
      t.date > localDay()
        ? d.toLocaleDateString("en-US", { month: "short", day: "numeric" })
        : ["Today", "Tomorrow", "In 2 days"][i];
    return { label, value };
  });
  const defaultTime = slots.slice(1).find((c) => Date.parse(days[0].value + "T" + c) > Date.now());
  const [day, setDay] = useState(prev ? localDay(prev) : days[defaultTime ? 0 : 1].value);
  const [clock, setClock] = useState(
    prev ? new Date(prev).toTimeString().slice(0, 5) : defaultTime || "20:00",
  );
  const [custom, customize] = useState(
    !days.some((d) => d.value === day) || !slots.includes(clock),
  );
  const [feedback, tell] = useState("");
  const at = Date.parse(day + "T" + clock + ":00");
  const valid =
    /^\d{4}-\d\d-\d\d$/.test(day) &&
    /^\d\d:\d\d$/.test(clock) &&
    Number.isFinite(at) &&
    localDay(at) === day &&
    new Date(at).toTimeString().slice(0, 5) === clock;
  async function schedule() {
    if (!valid || at <= Date.now()) return tell("Choose a future local date and time.");
    if (day < t.date) return tell("Choose a time on or after " + dateLabel(t.date) + ".");
    if (Object.entries(p.plans).some(([id, when]) => id !== t.id && when === at))
      return tell("You already have a plan at this time.");
    set({ plans: { ...p.plans, [t.id]: at }, queue: Array.from(new Set([...p.queue, t.id])) }, t);
    const ok = await remind(t.id, "Time to watch " + t.name, at).catch(() => false);
    finish(
      ok
        ? Platform.OS === "web"
          ? "Plan saved. Keep this tab open for the reminder."
          : "Plan saved with a device reminder."
        : "Saved to your plan. Device notifications are off.",
    );
  }
  return (
    <View style={{ gap: 17, paddingTop: 10 }}>
      <Choices
        accent={accent}
        options={[
          { label: "Quick picks", value: "quick" },
          { label: "Custom", value: "custom" },
        ]}
        value={custom ? "custom" : "quick"}
        choose={(mode) => {
          customize(mode === "custom");
          tell("");
          if (mode === "quick") {
            if (!days.some((d) => d.value === day)) setDay(days[defaultTime ? 0 : 1].value);
            if (!slots.includes(clock)) setClock(defaultTime || "20:00");
          }
        }}
      />
      {custom ? (
        <View style={row}>
          <View style={{ gap: 7, flex: 1.4 }}>
            <T color={dim}>Date (YYYY-MM-DD)</T>
            <Input
              value={day}
              onChangeText={(v) => {
                setDay(v);
                tell("");
              }}
              accessibilityLabel="Date YYYY-MM-DD"
              placeholder="YYYY-MM-DD"
              style={{
                minWidth: 0,
                backgroundColor: room,
                borderColor: line,
                borderWidth: 1,
              }}
            />
          </View>
          <View style={{ gap: 7, flex: 1 }}>
            <T color={dim}>Time (24-hour)</T>
            <Input
              value={clock}
              onChangeText={(v) => {
                setClock(v);
                tell("");
              }}
              accessibilityLabel="Time HH:mm"
              placeholder="HH:mm"
              style={{
                minWidth: 0,
                backgroundColor: room,
                borderColor: line,
                borderWidth: 1,
              }}
            />
          </View>
        </View>
      ) : (
        <>
          <View style={{ gap: 8 }}>
            <T weight="bold">Day</T>
            <Choices
              accent={accent}
              options={days}
              value={day}
              choose={(v) => {
                setDay(v);
                tell("");
              }}
            />
          </View>
          <View style={{ gap: 8 }}>
            <T weight="bold">Local time</T>
            <Choices
              accent={accent}
              options={slots.map((value) => ({
                value,
                label: Number(value.slice(0, 2)) - 12 + " PM",
              }))}
              value={clock}
              choose={(v) => {
                setClock(v);
                tell("");
              }}
            />
          </View>
        </>
      )}
      <T color={feedback ? alarm : dim} accessibilityLiveRegion="polite">
        {feedback || (valid ? stamp(at) : "Choose your date and time")}
      </T>
      <Button
        primary
        text={prev ? "Reschedule" : "Save plan"}
        icon={CalendarDays}
        on={schedule}
        style={{ minHeight: 50, backgroundColor: accent }}
      />
      {!!prev && (
        <Item
          icon={Trash2}
          title="Remove plan"
          accent={alarm}
          on={() => {
            const plans = { ...p.plans };
            delete plans[t.id];
            set({ plans }, t);
            void cancel(t.id);
            finish("Plan removed.");
          }}
        />
      )}
    </View>
  );
}
