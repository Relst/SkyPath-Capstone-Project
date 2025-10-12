import { Stack } from "expo-router";

export default function SettingsLayout() {
  return (
    <Stack>
      <Stack.Screen
        name="index"
        options={{
          title: "Settings",
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="userSettings"
        options={{
          title: "User Settings",
          presentation: "card",
          tabBarStyle: { display: "none" },
          headerStyle: { backgroundColor: 'transparent', elevation: 0, shadowOpacity: 0 },
          headerTransparent: true,

        }}
      />
      <Stack.Screen
        name="databaseSettings"
        options={{
          title: "Database Settings",
          tabBarStyle: { display: "none" },
          headerStyle: { backgroundColor: 'transparent', elevation: 0, shadowOpacity: 0 },
          headerTransparent: true,
        }}
      />
      <Stack.Screen
        name="additionalResourcesView"
        options={{
          title: "Additional Resources",
          tabBarStyle: { display: "none" },
          headerStyle: { backgroundColor: 'transparent', elevation: 0, shadowOpacity: 0 },
          headerTransparent: true,
        }}
      />
      <Stack.Screen
        name="helpCentreView"
        options={{
          title: "Help Centre",
          tabBarStyle: { display: "none" },
          headerStyle: { backgroundColor: 'transparent', elevation: 0, shadowOpacity: 0 },
          headerTransparent: true,
        }}
      />
    </Stack>
  );
}