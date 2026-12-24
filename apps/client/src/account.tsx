import { useState } from "react";
import { Platform, View } from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Profile } from "@seenit/core";
import { api, url, useLibrary } from "./data";
import { Paragraph } from "./loading";
import { Button, T, Section, Input, wrap } from "./ui";
import { cancel, deviceToken } from "./device";
import { dim } from "./tokens";
type Session = { user: { email: string; id: string } } | null;
type Cloud = { revision: number; p?: Profile };
function useSession() {
  return useQuery({
    queryKey: ["account"],
    queryFn: () => api<Session>("/api/auth/get-session"),
    enabled: !!url,
    retry: false,
  });
}
export function Inbox({ empty, restoring }: { empty: boolean; restoring: boolean }) {
  const { data: session, isLoading } = useSession();
  const inbox = useQuery({
    queryKey: ["alerts", session?.user.id],
    enabled: !!session,
    queryFn: () => api<{ message: string; stamp: string }[]>("/me/alerts"),
  });
  if (isLoading || inbox.isLoading || (restoring && empty && !inbox.data?.length)) {
    return <Paragraph label="Loading reminders" />;
  }
  if (inbox.isError && !inbox.data)
    return <Button text="Retry loading alerts" on={() => void inbox.refetch()} />;
  if (empty && !inbox.data?.length)
    return <T color={dim}>Follow a release or plan a watch to see reminders here.</T>;
  return (
    <>
      {inbox.data?.map((item) => (
        <T key={item.stamp + item.message}>{item.message}</T>
      ))}
    </>
  );
}
export function Account() {
  const { p, set } = useLibrary();
  const client = useQueryClient();
  const [email, change] = useState(""),
    [password, edit] = useState(""),
    [message, say] = useState(""),
    [confirm, ask] = useState("");
  const { data: session, refetch, isLoading } = useSession();
  const {
    data: cloud,
    refetch: refresh,
    isLoading: loadingBackup,
  } = useQuery({
    queryKey: ["cloud", session?.user.id],
    enabled: !!session,
    queryFn: () => api<Cloud>("/me/profile"),
  });
  const headers = { "content-type": "application/json" };
  async function register(enable: boolean) {
    const token = await deviceToken(enable);
    if (!token) return false;
    await api("/me/device", { method: "PUT", headers, body: JSON.stringify({ token, enable }) });
    return true;
  }
  async function notify(enable: boolean) {
    try {
      const ok = await register(enable);
      say(
        !ok
          ? "Use a configured development build and allow notifications."
          : enable
            ? "Release alerts enabled for saved follows."
            : "Device alerts turned off.",
      );
    } catch {
      say("Release alerts are currently unavailable.");
    }
  }
  async function account(action: string) {
    try {
      say("Connecting…");
      if (action === "sign-out") await register(false);
      await api("/api/auth/" + action, {
        method: "POST",
        headers,
        body: JSON.stringify(
          action === "sign-out" ? {} : { email: email.trim(), name: email.split("@")[0], password },
        ),
      });
      edit("");
      ask("");
      client.removeQueries({ queryKey: ["cloud"] });
      client.removeQueries({ queryKey: ["alerts"] });
      await refetch();
      say(action === "sign-out" ? "Signed out. Local history stays on this device." : "Signed in.");
    } catch {
      say("Could not complete sign-in or sign-out. Check the server and credentials.");
    }
  }
  async function sync(action: "save" | "restore") {
    if (!cloud) return;
    if (cloud.p && confirm !== action) {
      ask(action);
      say(
        action === "restore"
          ? "Replace local history and cancel local plans?"
          : "Replace the saved cloud copy?",
      );
      return;
    }
    ask("");
    if (action === "restore" && cloud.p) {
      for (const id of Object.keys(p.plans)) await cancel(id);
      set(cloud.p);
      say("Restored. Set any device reminders again from your plan.");
    } else
      try {
        await api("/me/profile", {
          method: "PUT",
          headers,
          body: JSON.stringify({ revision: cloud.revision, p }),
        });
        await refresh();
        say("Saved this profile and followed titles.");
      } catch {
        say("Unable to save. Refresh the cloud copy and check for newer changes.");
      }
  }
  return (
    <Section title="Profile backup">
      {isLoading ? (
        <Paragraph label="Loading account" />
      ) : session ? (
        <>
          <T>{session.user.email}</T>
          {Platform.OS !== "web" && (
            <View style={wrap}>
              <Button small text="Enable release alerts" on={() => notify(true)} />
              <Button small text="Turn off alerts" on={() => notify(false)} />
            </View>
          )}
          <T color={dim}>
            Save to sync your library, preferences and followed titles. Local changes stay on this
            device until you save again.
          </T>
          {loadingBackup && <Paragraph label="Checking backup" />}
          <View style={wrap}>
            {cloud && (
              <Button
                text={confirm === "save" ? "Confirm overwrite" : "Save to account"}
                on={() => sync("save")}
              />
            )}
            {cloud?.p && (
              <Button
                text={confirm === "restore" ? "Confirm restore" : "Restore library"}
                on={() => sync("restore")}
              />
            )}
            <Button
              text="Refresh"
              small
              on={() => {
                ask("");
                void refresh();
              }}
            />
            <Button small text="Sign out" on={() => account("sign-out")} />
          </View>
        </>
      ) : (
        <>
          <T color={dim}>Sign in to back up this device and get release updates in your inbox.</T>
          <Input
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="Email"
            value={email}
            onChangeText={change}
          />
          <Input
            secureTextEntry
            placeholder="Password (8+ characters)"
            value={password}
            onChangeText={edit}
          />
          <View style={wrap}>
            <Button text="Sign in" on={() => account("sign-in/email")} />
            <Button text="Create account" on={() => account("sign-up/email")} />
          </View>
        </>
      )}
      {!!message && <T>{message}</T>}
    </Section>
  );
}
