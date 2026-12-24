import { Redirect, useLocalSearchParams } from "expo-router";

// Installed shortcuts and shared links still use the old address.
export default function Discover() {
  const { person, search } = useLocalSearchParams<{ person?: string; search?: string }>();
  return (
    <Redirect
      href={{ pathname: "/find", params: { ...(person && { person }), ...(search && { search }) } }}
    />
  );
}
