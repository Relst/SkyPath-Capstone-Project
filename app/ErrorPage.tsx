// app/error.tsx
import { dalFormatErrorMessage } from "@/Errors/error-handlers";
import { useErrorStore } from "@/Errors/helpers";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import React, { Button, ScrollView, Text, View } from "react-native";

export default function ErrorScreen() {
  const { currentError, setError } = useErrorStore();
  const [countdown, setCountdown] = useState(5);

  useEffect(() => {
    if (!currentError) {
      const interval = setInterval(() => {
        setCountdown((c) => {
          if (c <= 1) {
            clearInterval(interval);
            setError(undefined);
            router.replace("/");
            return 0;
          }
          return c - 1;
        });
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [currentError]);

  // If there is no error, show countdown message
  if (!currentError) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", padding: 16 }}>
        <Text style={{ fontSize: 20, fontWeight: "bold", marginBottom: 12 }}>
          No errors found
        </Text>
        <Text style={{ fontSize: 16, color: "gray", marginBottom: 12 }}>
          Redirecting to main page in {countdown} second{countdown !== 1 ? "s" : ""}...
        </Text>
        <Button
          title="Go Home Now"
          onPress={() => {
            setError(undefined);
            router.replace("/");
          }}
        />
      </View>
    );
  }

  // Otherwise, show error details
  const message = dalFormatErrorMessage(currentError);

  return (
    <ScrollView contentContainerStyle={{ padding: 16, flexGrow: 1 }}>
      <Text style={{ fontSize: 20, fontWeight: "bold", marginBottom: 12 }}>
        Something went wrong
      </Text>

      <Text style={{ marginBottom: 12 }}>{message}</Text>

      {"context" in currentError && currentError.context?.ids && (
        <Text style={{ fontSize: 12, color: "gray", marginBottom: 12 }}>
          IDs: {currentError.context.ids.slice(0, 5).join(", ")}
          {currentError.context.ids.length > 5 && " ..."}
        </Text>
      )}

      <Button
        title="Go Home"
        onPress={() => {
          setError(undefined);
          router.replace("/");
        }}
      />
    </ScrollView>
  );
}
