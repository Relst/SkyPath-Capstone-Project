import { Stack } from "expo-router";
import React from "react";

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
          headerStyle: { backgroundColor: 'transparent' },
          headerTransparent: true,
          headerTintColor: "#fff", // MATT KEANE - change as needed
        }}
      />
      <Stack.Screen
        name="databaseSettings"
        options={{
          title: "Database Management",
          headerStyle: { backgroundColor: 'transparent' },
          headerTransparent: true,
          headerTintColor: "#fff", // MATT KEANE - change as needed
        }}
      />
      <Stack.Screen
        name="additionalResourcesView"
        options={{
          title: "Additional Resources",
          headerStyle: { backgroundColor: 'transparent'},
          headerTransparent: true,
          headerTintColor: "#fff", // MATT KEANE - change as needed
        }}
      />
      <Stack.Screen
        name="helpCentreView"
        options={{
          title: "Help Centre",
          headerStyle: { backgroundColor: 'transparent'},
          headerTransparent: true,
          headerTintColor: "#fff", // MATT KEANE - change as needed
        }}
      />
    <Stack.Screen
        name="applicationManagementView"
        options={{
          title: "Application Management",
          headerStyle: { backgroundColor: 'transparent'},
          headerTransparent: true,
          headerTintColor: "#fff", // MATT KEANE - change as needed
        }}
      />
    </Stack>
  );
}