import { ArtworkTransitions } from "../artwork-motion";
import { Clapperboard } from "lucide-react-native";
import { View } from "react-native";
import { useLibraryReady } from "../data";
import { ink, lime } from "../ui";
import { allo } from "../font";
import { Stack } from "expo-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import { StatusBar } from "expo-status-bar";
const client = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 300000 } } });
export default function Layout() {
  const [loaded, error] = useFonts({
    AlloVariable: allo,
    ManropeVariable: require("../../assets/fonts/ManropeVariable.ttf"),
  });
  const ready = useLibraryReady();
  if (!ready || (!loaded && !error))
    return (
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel="Opening SeenIt"
        style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: ink }}
      >
        <View style={{ backgroundColor: lime, borderRadius: 17, padding: 12 }}>
          <Clapperboard size={36} color={ink} strokeWidth={2.5} />
        </View>
      </View>
    );
  return (
    <QueryClientProvider client={client}>
      <StatusBar style="light" />
      <ArtworkTransitions>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: "#0c0d11" },
            animation: "fade_from_bottom",
          }}
        >
          <Stack.Screen name="actor/[name]" options={{ animation: "none" }} />
          <Stack.Screen name="title/[id]" options={{ animation: "none" }} />
        </Stack>
      </ArtworkTransitions>
    </QueryClientProvider>
  );
}
