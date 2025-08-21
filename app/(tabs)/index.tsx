import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native"; //core UI

//List of satellites
const satellites = [
  { name: "CUBEL", link: "/aLink/" }, //Links will be replaced with actual navigation links
  { name: "FOX-1A(A0-85)", link: "/aLink/" },
  { name: "ISS (ZARYA)", link: "/aLink/" },
  { name: "QUBE", link: "/aLink/" },
  { name: "SL-16 DEB", link: "/aLink/" },
];

//creates a new page
export default function HomeScreen() {
  //creates a React component 'HomeScreen'
  const navigation = useNavigation(); //gets navigation object for changing screens

  return (
    <View style={styles.container}>
      {/*UI Structure*/}
      <View style={styles.header}>
        {/* Change to SkyPath logo */}
        <Ionicons name="rocket" size={32} color="#fff" />
        <Text style={styles.title}>SkyPath</Text>
      </View>
      {/* Search Bar */}
      <View style={styles.searchRow}>
        <Ionicons
          name="search"
          size={20}
          color="#AAA"
          style={{ marginRight: 8 }}
        />
        <TextInput
          style={styles.searchInput}
          placeholder="Search a Satellite"
          placeholderTextColor="#AAA"
        />
        <Ionicons name="mic" size={20} color="#AAA" style={{ marginLeft: 8 }} />
      </View>
      {/* Satellites section - Horizontal scrolling*/}
      <View style={styles.satellitesList}>
        <Text style={styles.sectionTitle}>Satellites</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.satelliteRow}
          // contentContainerStyle: set styles inside scrollview component
          // might be useful for padding stuff later on
          // contentContainerStyle={styles.satelliteRowContent}
        >
          {/* Makes each satellite a clickable link*/}
          {satellites.map((sat, idx) => (
            <TouchableOpacity
              key={idx} //unique key for each item
              style={styles.satelliteBox}
              onPress={() => navigation.navigate(sat.link)} //Replace with actual link
            >
              <View style={styles.satelliteIcon} />
              {/* Placeholder for satellite clickable box*/}
              <Text style={styles.satelliteName}>{sat.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <View>
        <Text style={{ color: "white" }}>
          Lorem ipsum dolor sit amet, consectetur adipiscing elit. In in justo
          metus. Vestibulum id purus non nibh feugiat accumsan et vel lorem.
          Integer ipsum metus, pulvinar in varius quis, lobortis eu augue.
          Nullam facilisis commodo justo, suscipit fermentum ante lobortis
          efficitur. Integer lacinia vestibulum erat sed lobortis. Suspendisse
          in ornare tortor. Donec nisi lorem, molestie finibus finibus vel,
          commodo vel magna.
        </Text>
      </View>
    </View>
  );
}

//Stles for the HomeScreen
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#18213B",
    paddingHorizontal: 20,
    paddingTop: 70,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 18,
  },

  title: {
    color: "#fff",
    fontSize: 28,
    fontWeight: "bold",
    marginLeft: 12,
  },

  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#232C48",
    borderRadius: 16,
    paddingHorizontal: 14,
    marginBottom: 20,
    height: 40,
  },

  searchInput: {
    flex: 1,
    color: "#fff",
  },

  sectionTitle: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "bold",
    marginTop: 10,
    marginBottom: 8,
  },

  // subject to change
  satellitesList: {
    marginBottom: 10,
  },

  satelliteRow: {
    flexDirection: "row",
    marginBottom: 10,
  },

  // satelliteRowContent: {
  //   alignItems: "flex-start",
  // },

  satelliteBox: {
    alignItems: "center",
    marginRight: 16,
  },

  satelliteIcon: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: "#8791a8ff",
    marginBottom: 8,
  },

  satelliteName: {
    color: "#fff",
    fontSize: 14,
  },
});
