import { Redirect } from "expo-router";

// Installed shortcuts and shared links still use the old address.
export default function Library() {
  return <Redirect href={{ pathname: "/mine", params: { view: "library" } }} />;
}
