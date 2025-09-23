import React, { useEffect, useRef, useState } from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  ScrollView,
} from "react-native";
import { Colors } from "@/constants/Colors";
import { fetchAndStoreAllSatellites } from "@/services/dbService";

interface RefreshApplicationModalProps {
  visible: boolean;
  onClose: () => void;
  colorScheme?: "light" | "dark";
  router: any;
}

const RefreshApplicationModal: React.FC<RefreshApplicationModalProps> = ({
  visible,
  onClose,
  colorScheme = "light",
  router,
}) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [fetchProgress, setFetchProgress] = useState(0);
  const [batchText, setBatchText] = useState("");
  const [resultMessage, setResultMessage] = useState("");

  const opacity = useRef(new Animated.Value(0)).current;

  // Fade animation on open/close
  useEffect(() => {
    if (visible) {
      Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }).start();
    } else {
      opacity.setValue(0);
      setCurrentStep(0);
      setFetchProgress(0);
      setBatchText("");
      setResultMessage("");
    }
  }, [visible]);

  // Handle Fetch All Satellites
  const handleFetchAll = async () => {
    setCurrentStep(1); // show progress
    try {
      const totalBatches = 5;
      for (let batch = 1; batch <= totalBatches; batch++) {
        setBatchText(`Processing batch ${batch} / ${totalBatches}`);
        setFetchProgress((batch / totalBatches) * 100);
        await new Promise((r) => setTimeout(r, 1000)); // simulate batch fetch
      }

      const result = await fetchAndStoreAllSatellites();
      setResultMessage(`Inserted ${result} satellites successfully!`);
      setCurrentStep(2); // show final result
    } catch (err) {
      console.error(err);
      setResultMessage("Failed to fetch all satellites.");
      setCurrentStep(2);
    }
  };

  const steps = [
    {
      title: "Refresh Application",
      content: <Text>Choose how you want to refresh your application:</Text>,
      options: [
        {
          label: "Fetch All",
          onPress: handleFetchAll,
          style: { backgroundColor: Colors[colorScheme].tint },
        },
        {
          label: "Query Specific",
          onPress: () => {
            onClose();
            router.push("/SatelliteSearch/SatelliteSearchPage");
          },
          style: { backgroundColor: Colors[colorScheme].tint },
        },
        { label: "Close", onPress: onClose, style: { backgroundColor: "#ccc" } },
      ],
    },
    {
      title: "Fetching All Satellites",
      content: (
        <View>
          <Text>{batchText}</Text>
          <View
            style={{
              height: 10,
              width: "100%",
              backgroundColor: "#eee",
              borderRadius: 5,
              marginTop: 5,
            }}
          >
            <View
              style={{
                width: `${fetchProgress}%`,
                height: "100%",
                backgroundColor: Colors[colorScheme].tint,
              }}
            />
          </View>
        </View>
      ),
      options: [],
    },
    {
      title: "Result",
      content: <Text>{resultMessage}</Text>,
      options: [
        { label: "Close", onPress: onClose, style: { backgroundColor: Colors[colorScheme].tint } },
      ],
    },
  ];

  const step = steps[currentStep];

  if (!visible) return null;

  return (
    <Modal transparent visible={visible} animationType="fade">
      <Animated.View style={[styles.overlay, { opacity }]}>
        <View style={styles.modal}>
          <ScrollView>
            <Text style={styles.title}>{step.title}</Text>
            {step.content}
          </ScrollView>
          <View style={styles.buttonsContainer}>
            {step.options.map((opt, i) => (
              <TouchableOpacity key={i} style={[styles.button, opt.style]} onPress={opt.onPress}>
                <Text style={styles.buttonText}>{opt.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Animated.View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modal: {
    backgroundColor: "white",
    borderRadius: 12,
    padding: 20,
    width: "80%",
    maxHeight: "80%",
  },
  title: { fontSize: 18, fontWeight: "600", marginBottom: 15 },
  buttonsContainer: { marginTop: 15 },
  button: { paddingVertical: 10, marginVertical: 5, borderRadius: 8 },
  buttonText: { color: "white", textAlign: "center", fontWeight: "600" },
});

export default RefreshApplicationModal;
