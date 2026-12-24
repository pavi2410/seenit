import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { ChevronDown, ChevronUp, Download } from "lucide-react-native";
import { Button, T, row } from "./ui";
import { dim, line } from "./tokens";

declare global {
  interface Window {
    seenItPrompt?: Event & { prompt(): Promise<{ outcome: "accepted" | "dismissed" }> };
    seenItInstalled?: boolean;
  }
}

function installState() {
  if (
    typeof window === "undefined" ||
    !window.isSecureContext ||
    window.seenItInstalled ||
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone
  )
    return "hidden";
  if (window.seenItPrompt) return "prompt";
  if (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  )
    return "ios";
  if (/Macintosh/.test(navigator.userAgent) && /Version\/.*Safari/.test(navigator.userAgent))
    return "mac";
  return "menu";
}

export function Install() {
  const [state, update] = useState(installState);
  const [expanded, expand] = useState(false);
  useEffect(() => {
    const sync = () => update(installState());
    window.addEventListener("beforeinstallprompt", sync);
    window.addEventListener("appinstalled", sync);
    sync();
    return () => {
      window.removeEventListener("beforeinstallprompt", sync);
      window.removeEventListener("appinstalled", sync);
    };
  }, []);

  if (state === "hidden") return null;
  if (state === "prompt") {
    return (
      <View style={{ paddingHorizontal: 18, paddingBottom: 16 }}>
        <Button
          text="Install SeenIt"
          icon={Download}
          on={async () => {
            const prompt = window.seenItPrompt;
            window.seenItPrompt = undefined;
            update("hidden");
            try {
              await prompt?.prompt();
            } catch {
              update("menu");
              expand(true);
            }
          }}
        />
      </View>
    );
  }
  const Chevron = expanded ? ChevronUp : ChevronDown;
  return (
    <View style={{ paddingHorizontal: 18, borderTopWidth: 1, borderColor: line }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={() => expand(!expanded)}
        style={({ pressed }) => ({ ...row, gap: 14, minHeight: 58, opacity: pressed ? 0.65 : 1 })}
      >
        <Download size={20} color={dim} />
        <T weight="bold" size={16} style={{ flex: 1 }}>
          How to install SeenIt
        </T>
        <Chevron size={18} color={dim} />
      </Pressable>
      {expanded && (
        <T color={dim} style={{ paddingBottom: 16 }}>
          {state === "ios"
            ? "In Safari, tap Share, then Add to Home Screen. Turn on Open as Web App and tap Add."
            : state === "mac"
              ? "In Safari, choose File → Add to Dock."
              : "Open this page in Chrome or Edge and choose Install SeenIt from the address bar or browser menu. On Android, look for Add to Home screen."}
        </T>
      )}
    </View>
  );
}
