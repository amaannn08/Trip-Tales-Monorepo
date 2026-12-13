import { Stack } from "expo-router";
export default function Layout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: "#10695e" },
        headerTintColor: "white",
        title: "Trip Tales",
      }}
    />
  );
}
