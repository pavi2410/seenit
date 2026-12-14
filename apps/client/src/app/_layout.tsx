import { Slot } from "expo-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  useFonts,
  Manrope_500Medium,
  Manrope_700Bold,
  Manrope_800ExtraBold,
} from "@expo-google-fonts/manrope";
import { StatusBar } from "expo-status-bar";
const client = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 300000 } } });
export default function Layout() {
  const [loaded, error] = useFonts({
    medium: Manrope_500Medium,
    bold: Manrope_700Bold,
    heavy: Manrope_800ExtraBold,
  });
  if (!loaded && !error) return null;
  return (
    <QueryClientProvider client={client}>
      <StatusBar style="light" />
      <Slot />
    </QueryClientProvider>
  );
}
