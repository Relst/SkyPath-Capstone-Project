import { Stack } from "expo-router";

export default function SettingsLayout() {
  return (
    <Stack>
      <Stack.Screen
        name="index"
        options={{
          title: "Settings",
          headerShown: false, // header not shown
        }}
      />
      <Stack.Screen
        name="userSettings"
        options={{
          title: "User Settings",
          // 👇 hide the tab bar on this screen
          presentation: "card",
          tabBarStyle: { display: "none" },
        }}
      />
      <Stack.Screen
        name="databaseSettings"
        options={{
          title: "Database Settings",
          tabBarStyle: { display: "none" },
        }}
      />
    </Stack>
  );
}
