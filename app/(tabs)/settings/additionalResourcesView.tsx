import React, { Image, SafeAreaView, StyleSheet, Text, View } from "react-native";

export default function AdditionalResources() {
  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Description/Header */}
      <View style={styles.headerContainer}>
        <Text style={styles.headerDesc}>
          Check out other places for helpful information to learn more about Skypath.
        </Text>
      </View>

      {/* Version & Build */}
      <View style={styles.infoBlock}>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Version</Text>
          <Text style={styles.infoValue}>1.0.0</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Build</Text>
          <Text style={styles.infoValue}>1</Text>
        </View>
      </View>
      <View style={styles.divider} />

      {/* Spacer to push logo to bottom */}
      <View style={{ flex: 1 }} />

      {/* Concept by & Logo */}
      <View style={styles.conceptContainer}>
        <Text style={styles.conceptText}>Concept by</Text>
        <Image
          source={require("../../../assets/images/rattenbury-research-group-high-resolution-logo_crop.png")}
          style={styles.logo}
          resizeMode="contain"
        />
        <Text style={styles.researchText}>Rattenbury Research Group</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#18213B",
  },
  headerContainer: {
    paddingTop: 16,
    paddingHorizontal: 16,
    paddingBottom: 8,
    backgroundColor: 'transparent',
  },
  headerDesc: {
    fontSize: 14,
    color: '#bfc8e6',
    textAlign: 'left',
    marginBottom: 18,
    marginTop: 0,
  },
  infoBlock: {
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  infoLabel: {
    color: "#FFF",
    fontSize: 15,
  },
  infoValue: {
    color: "#FFF",
    fontSize: 15,
  },
  divider: {
    height: 1,
    backgroundColor: "#56596029",
    borderRadius: 2,
    marginVertical: 14,
    marginHorizontal: 16,
  },
  conceptContainer: {
    alignItems: "center",
    marginBottom: 24,
    marginTop: 16,
  },
  conceptText: {
    color: "#bfc8e6",
    fontSize: 13,
    marginBottom: 8,
  },
  logo: {
    width: 100,
    height: 56,
    marginBottom: 50,
  },
  researchText: {
    color: "#FFF",
    fontSize: 12,
    marginTop: 2,
  },
});