import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ImageBackground,
  Linking,
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const discoverItems = [
  {
    name: "info1",
    text: "Homepage",
    info:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.",
    image: require("../../../assets/images/homepage-modal-bg.png"),
  },
  {
    name: "info2",
    text: "Catalogue",
    info:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.",
  },
  {
    name: "info3",
    text: "Favourites",
    info:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.",
  },
];

const faqs = [
  {
    q: "How to add satellites to your favourites?",
    a: "To add satellites to your favourites, browse the catalogue, tap the star icon next to the satellite you want to save."
  },
  {
    q: "Where do we get our satellite data from?",
    a: "Satellite data is sourced from publicly available space-tracking databases and APIs, updated regularly."
  },
  {
    q: "How do you calculate the trajectory of the satellite?",
    a: "Placeholder text - to be updated with actual information."
  }

];

//Website URL placeholder
const CONTACT_URL= "https://www.taiaho.nz/contact/";

export default function HelpCentreView() {
  const router = useRouter();
  const [modalVisible, setModalVisible] = useState(false);
  const [modalInfo, setModalInfo] = useState({ title: "", body: "" });
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  //Defining the handler
  const handleContactPress = () => {
    Linking.openURL(CONTACT_URL);
  };

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.headerDesc}>
        Need help? Browse FAQs or contact our support team.
      </Text>

      {/* Getting Started Container */}
      <View style={styles.sectionContainer}>
        <Text style={styles.sectionTitle}>Getting Started</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.discoverRow}
          contentContainerStyle={styles.discoverRowContent}
        >
          {discoverItems.map((item) => (
            <TouchableOpacity
              key={item.name}
              style={styles.discoverBox}
              activeOpacity={0.8}
              onPress={() => {
                setModalInfo({ title: item.text, body: item.info });
                setModalVisible(true);
              }}
            >
              <ImageBackground
                source={item.image}
                style={styles.discoverBox}
                imageStyle={{ borderRadius: 24 }}
              >
                <View style={styles.centeredTextContainer}>
                  <Text style={styles.discoverText}>{item.text}</Text>
                </View>
              </ImageBackground>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Divider Container */}
      <View style={styles.dividerContainer}>
        <View style={styles.divider} />
      </View>

      {/* FAQ Container */}
      <View style={styles.sectionContainer}>
        <Text style={styles.sectionTitle}>Frequently Asked Questions</Text>
        <View style={styles.faqBlock}>
          {faqs.map((f, i) => (
            <View key={f.q}>
              <TouchableOpacity
                style={styles.faqRow}
                activeOpacity={0.7}
                onPress={() => setOpenFaq(openFaq === i ? null : i)}
              >
                <Text style={styles.faqQ}>{f.q}</Text>
                <Ionicons
                  name={openFaq === i ? "chevron-up" : "chevron-down"}
                  size={18}
                  color="#fff"
                  style={{ marginLeft: 8 }}
                />
              </TouchableOpacity>
              {openFaq === i && (
                <Text style={styles.faqA}>{f.a}</Text>
              )}
            </View>
          ))}
        </View>
      </View>

      {/*Contact Us*/}
       <View style={styles.contactSection}>
        <View style={styles.divider} />
        <TouchableOpacity style={styles.contactRow} activeOpacity={0.7} onPress={handleContactPress}>
          <Text style={styles.contactText}>Contact us</Text>
          <Ionicons name="arrow-redo-outline" size={18} color="#fff" style={styles.contactIcon} />
        </TouchableOpacity>
      </View>

      {/* Modal for Getting Started Info */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>{modalInfo.title}</Text>
            <Text style={styles.modalBody}>{modalInfo.body}</Text>
            <TouchableOpacity
              style={styles.modalButton}
              onPress={() => setModalVisible(false)}
            >
              <Text style={styles.modalButtonText}>Exit</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#18213B',
    paddingHorizontal: 10,
    paddingTop: 50,
  },
  headerDesc: {
    fontSize: 14,
    color: '#bfc8e6',
    textAlign: 'left',
    marginBottom: 18,
    marginTop: 10,
    marginLeft: 10,
    marginRight: 10,
  },
  sectionContainer: {
    marginBottom: 0,
  },
  sectionTitle: {
    color: "#f0efec",
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 15,
    marginLeft: 10,
    marginTop: 5,
  },
  discoverRow: {
    marginBottom: 4,
    minHeight: 85,
  },
  discoverRowContent: {
    paddingHorizontal: 10,
    alignItems: "flex-start",
  },
  discoverBox: {
    width: 150,
    height: 80,
    borderRadius: 24,
    backgroundColor: "#8791a8ff",
    marginRight: 16,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
    overflow: "hidden",
  },
  centeredTextContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  discoverText: {
    color: "#f0efec",
    fontSize: 14,
    textAlign: "center",
    fontWeight: "600",
    width: "100%",
  },
  dividerContainer: {
    paddingHorizontal: 10, 
    marginVertical: 10,
  },
  divider: {
    marginTop: 10,
    marginBottom: 10,
    height: 2,
    backgroundColor: "#56596029",
    borderRadius: 2,
    width: "100%",
  },
  faqBlock: {
    paddingHorizontal: 10,
    marginTop: 5,
  },
  faqRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
  },
  faqQ: {
    color: "#fff",
    fontSize: 14,
    flex: 1,
    fontWeight: "500",
  },
  faqA: {
    color: "#bfc8e6",
    fontSize: 14,
    marginBottom: 10,
    marginTop: 2,
    paddingLeft: 7,
    lineHeight: 21,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  modalBox: {
    width: '100%',
    height: '85%',
    padding: 24,
    backgroundColor: '#232C48',
    borderRadius: 18,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalTitle: {
    color: '#f0efec',
    fontWeight: 'bold',
    fontSize: 20,
    marginBottom: 12,
    textAlign: 'center',
  },
  modalBody: {
    color: '#fff',
    fontSize: 16,
    marginBottom: 16,
    textAlign: 'center',
  },
  modalButton: {
    backgroundColor: '#3D4259',
    paddingVertical: 8,
    paddingHorizontal: 24,
    borderRadius: 12,
    marginTop: 10,
  },
  modalButtonText: {
    color: '#f0efec',
    fontWeight: 'bold',
    fontSize: 16,
  },
  contactSection: {
    paddingHorizontal: 10,
  },
  contactRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 0,
    paddingVertical: 14,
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