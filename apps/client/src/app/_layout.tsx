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
  if (!loaded && !error) return null;
  return (
    <QueryClientProvider client={client}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: "#0c0d11" },
          animation: "fade_from_bottom",
        }}
      />
    </QueryClientProvider>
  );
}
