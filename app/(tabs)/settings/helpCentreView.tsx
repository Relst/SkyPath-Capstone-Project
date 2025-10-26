import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ImageBackground,
  Linking,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const discoverItems = [
  {
    name: "info1",
    text: "Homepage",
    info:
      "The homepage is the main screen of the app. It shows the next passes of the satellites you have favourited, so you can quickly see which ones will appear soon.\n\n" +
      "You will also find a favourites section, which lists all the satellites you have chosen to follow. This helps you check them easily without searching again.\n\n" +
      "Another part of the homepage is the saved passes section. These are passes you have decided to keep for later, so you can look back at them whenever you want. The homepage brings everything together to help you keep track of your satellites in one place.\n\n",
    image: require("../../../assets/images/homepage-modal-bg.png"),
  },
  {
    name: "info2",
    text: "Catalogue",
    info:
      "The catalogue is where you can browse and search for satellites. You can look up satellites by name or use filters to narrow your search and find specific ones faster.\n\n" +
      "When you find a satellite you are interested in, you can add it to your favourites. Once you do, it will appear on your homepage so you can easily follow its passes.\n\n" +
      "The catalogue is the best place to discover new satellites and build your own list of favourites to watch.\n\n",
  },
  {
    name: "info3",
    text: "Favourites",
    info:
      "The favourites page shows all the satellites you have marked as favourites. It works like a watchlist, helping you focus on the satellites that matter most to you.\n\n" +
      "Here, you can view, remove, or manage your favourite satellites whenever you want. This makes it easy to update your list and keep it organised.\n\n" +
      "The favourites section gives you quick access to the satellites you care about and helps you keep track of them in one simple view."
  },
];

const faqs = [
  {
    q: "How to add satellites to your favourites?",
    a: "To add satellites to your favourites, browse the catalogue, tap the star icon next to the satellite you want to save."
  },
  {
    q: "Where do we get our satellite data from?",
    a: () => (
      <Text style={styles.faqA}>
        Satellite data is sourced from publicly available space-tracking databases and APIs, updated regularly. Currently we are sourcing our data from{' '}
        <Text style={styles.link} onPress={() => Linking.openURL('https://celestrak.org')}>
          CelesTrak
        </Text>.
      </Text>
    )
  },
  {
    q: "How do you calculate the trajectory of the satellite?",
    a: () => (
    <Text style={styles.faqA}>
      We make use of TLE information from{' '}
      <Text
        style={styles.link}
        onPress={() => Linking.openURL('https://celestrak.org')}
      >
        CelesTrak
      </Text>
      , in conjunction with{' '}
      <Text
        style={styles.link}
        onPress={() => Linking.openURL('https://github.com/shashwatak/satellite-js')}
      >
        Satellite.js
      </Text>{' '}
      to propagate satellite positions and velocities.
    </Text>
    )
  },
  {
    q: "What does Reset Application do?",
    a: "Reset Application will completely reset the database from scratch, fetch all satellite information, and act similarly to the first launch of the application. \n*Settings will not be reset."
  },
  {
    q: "How do I interpret the Live Satellite Info and Pass Information sections?",
    a: "AOS: Acquisition of Signal, when the satellite appears above the horizon relative to an observer.\n\n" +
    "LOS: Loss of Signal, when the satellite goes below the horizon relative to an observer.\n\n" +
    "Elevation: The angle between the observer and the satellite; 0 degrees is on the horizon, and 90 degrees is directly above the observer.\n\n" +
    "Azimuth: Compass coordinates.\n\n" +
    "Timestamp: Time the data was calculated (your device's timezone).\n\n" +
    "Geosynchronous: \"Yes\" if the satellite's orbit matches Earth's rotation; otherwise \"No\"."
  },
  {
    q: "What does Recalculate Saved & Displayed Passes do?",
    a: "Recomputes all saved upcoming passes and the pass display shown on the Home screen for your current location.\n\n" +
    "When to use: after you've moved a significant distance from your initial location (~150 m or more) while Live Tracking is on. The app avoids continuous recalculations to improve performance; this button updates everything in one go.\n\n" +
    "What changes: pass information is updated for your current location. This only affects your saved passes (favourites) and the upcoming pass displayed on the Home page.\n\n" +
    "What doesn't change: your favourites remain; nothing is deleted.\n\n" +
    "Note: passes for a single satellite in the Satellite Details page will always be updated to the latest pass information relative to your current location, as passes are automatically recalculated upon clicking an individual satellite."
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

  const goToCelestrak = () => {
    Linking.openURL('https://celestrak.org');
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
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
                {item.image ? ( 
                  <ImageBackground
                    source={item.image}
                    style={styles.imageBackground}
                    imageStyle={{ borderRadius: 24 }}
                    resizeMode="cover"
                  >
                     <View style={styles.centeredTextContainer}>
                      <Text style={styles.discoverText}>{item.text}</Text>
                    </View>
                  </ImageBackground>
                ) : (
                  <View style={styles.centeredTextContainer}>
                    {/* Outline layer behind the main text */}
                    <Text style={styles.discoverTextOutline}>{item.text}</Text>
                    <Text style={styles.discoverText}>{item.text}</Text>
                  </View>
                )}  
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
              <View key={f.q + ""}>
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
                typeof f.a === 'function' ? f.a() : <Text style={styles.faqA}>{f.a}</Text>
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
      </ScrollView>

      {/* Modal for Getting Started Info */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            {/*X Button*/}
            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={()=> setModalVisible(false)}
              hitSlop={{ top: 16, bottom: 16, left: 16, right: 16 }}
              >
                <Ionicons name="close" size={26} color="#f0efec" />
              </TouchableOpacity>
            <Text style={styles.modalTitle}>{modalInfo.title}</Text>
            <Text style={styles.modalBody}>{modalInfo.body}</Text>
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
   imageBackground: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    width: "100%",
  },
  centeredTextContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    position: "relative", // needed for absolute-positioned outline text
  },
  discoverText: {
    color: "#f0efec",
    fontSize: 14,
    textAlign: "center",
    fontWeight: "600",
    width: "100%",
    // Optional extra pop via shadow (iOS) - leave if desired
    textShadowColor: 'rgba(0,0,0,0.45)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  // dark outline text placed behind main text
  discoverTextOutline: {
    position: "absolute",
    color: "#000",
    fontSize: 14,
    fontWeight: "700",
    textAlign: "center",
    width: "100%",
    // Slight offsets to create a thicker outline effect
    left: 0,
    top: 0,
    // scale up slightly so outline peeks around
    transform: [{ scale: 1.02 }],
    // fallback shadow for devices that support it
    textShadowColor: 'rgba(0,0,0,0.9)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
    zIndex: 0,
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
    alignItems: 'flex-start',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    position: 'relative',
  },
  modalCloseButton: {
    position: 'absolute',
    top: 24,
    right: 24,
    zIndex: 10,
  },
  modalTitle: {
    color: '#f0efec',
    fontWeight: 'bold',
    fontSize: 26,
    marginBottom: 12,
    textAlign: 'left',
    paddingRight: 40,
  },
  modalBody: {
    color: '#fff',
    fontSize: 16,
    marginBottom: 16,
    marginTop: 10,
    textAlign: 'left',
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
  link: {
    color: '#1e90ff',
    textDecorationLine: 'underline',
    cursor: 'pointer',
  }
});