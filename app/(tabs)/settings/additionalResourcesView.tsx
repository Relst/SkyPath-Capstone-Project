import { Ionicons } from "@expo/vector-icons";
import React, { Image, Linking, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const ABOUT_TAIAHO_URL= "https://taiaho.nz/#";
const Dashboard_URL= "https://dashboard.taiaho.nz/";
const HOW_WE_OPERATE_URL= "https://taiaho.nz/news/how-we-operate/";

//Defining the handler
  const handleContactPress = () => {
    Linking.openURL(ABOUT_TAIAHO_URL);
  };

const handleLinkPress = (url: string) => {
  Linking.openURL(url);
};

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

      <View style={styles.contactSection}>
        <TouchableOpacity style = {styles.contactRow} activeOpacity={0.7} onPress={() => handleLinkPress(ABOUT_TAIAHO_URL)}>
          <Text style = {styles.conceptText}>About Taiaho Observatory</Text>
          <Ionicons name="arrow-redo-outline" size={18} color="#fff" style={styles.contactIcon} />
        </TouchableOpacity>
        <TouchableOpacity style = {styles.contactRow} activeOpacity={0.7} onPress={() => handleLinkPress(Dashboard_URL)}>
          <Text style = {styles.conceptText}>Dashboard</Text>
          <Ionicons name="arrow-redo-outline" size={18} color="#fff" style={styles.contactIcon} />
        </TouchableOpacity>
        <TouchableOpacity style = {styles.contactRow} activeOpacity={0.7} onPress={() => handleLinkPress(HOW_WE_OPERATE_URL)}>
          <Text style = {styles.conceptText}>How we operate</Text>
          <Ionicons name="arrow-redo-outline" size={18} color="#fff" style={styles.contactIcon} />
        </TouchableOpacity>
      </View>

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
        {/*<Text style={styles.researchText}>Rattenbury Research Group</Text>*/}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#18213B",
    paddingTop: 50,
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
  contactSection: {
    paddingHorizontal: 10,
  },
  contactRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 0,
    paddingVertical: 5,
    marginTop: 0,
    marginBottom: 0,
    justifyContent: "space-between",
  },
  contactText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "500",
    letterSpacing: 0.2,
  },
  contactIcon: {
    marginLeft: 8,
  },
});