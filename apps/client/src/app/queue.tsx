import { Redirect } from "expo-router";

// Installed shortcuts and shared links still use the old address.
export default function Plan() {
  return <Redirect href={{ pathname: "/mine", params: { view: "plan" } }} />;
}
