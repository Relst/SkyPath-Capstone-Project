import { useRouter } from "expo-router";
import React from "react";
import { SafeAreaView, StyleSheet, Text, TouchableOpacity } from "react-native";

const BG_COLOUR = "#18213B";
const TEXT_COLOR = "#fff";
const SUBTEXT_COLOR = "#BFC5D6";

export default function ApplicationManagementView() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.subtitle}>
        Adjust core app options or reset Skypath to its original setup.
      </Text>
      <TouchableOpacity style={styles.resetButton} activeOpacity={0.8} onPress={() => {}}>
        <Text style={styles.resetButtonText}>Reset Application</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG_COLOUR,
    paddingHorizontal: 0,
    paddingTop: 0,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 34,
    marginBottom: 8,
    width: "100%",
    paddingLeft: 12,
  },
  backButton: {
    marginRight: 8,
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  title: {
    fontSize: 16,
    fontWeight: "bold",
    color: TEXT_COLOR,
    textAlign: "left",
    flex: 1,
    marginLeft: 4,
  },
  subtitle: {
    color: SUBTEXT_COLOR,
    fontSize: 14,
    marginLeft: 16,
    marginBottom: 18,
    marginTop: 10,
    textAlign: "left",
  },
  resetButton: {
    width: "92%",
    alignSelf: "center",
    backgroundColor: "#BFC5D6",
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 14,
    marginTop: 0,
    marginBottom: 0,
    justifyContent: "center",
    alignItems: "flex-start",
  },
  resetButtonText: {
    color: "#232C48",
    fontWeight: "bold",
    fontSize: 15,
    paddingLeft: 2,
    paddingVertical: 2,
    textAlign: "left",
  },
});