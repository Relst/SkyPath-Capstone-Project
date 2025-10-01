import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

interface Props {
  visible: boolean;
  onClose: () => void;
  // onSubmit: (noradIDs: string[]) => void;
}

export default function NoradIDsInputModal({
  visible,
  onClose,
}: // onSubmit,
Props) {
  const [noradIDs, setNoradIDs] = useState("");

  const handleAddNoradIDs = () => {
    // if (noradIDs.trim()) {
    //   onSubmit(Alert.alert("Submit not yet implemented"));
    //   setNoradIDs("");
    //   onClose();
    // }
    Alert.alert("Submit not yet implemented");
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
      transparent
    >
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={styles.modalView}>
          <View style={styles.titleBar}>
            <Text style={styles.title}>Enter NORAD IDs</Text>
            <TouchableOpacity onPress={onClose}>
              <FontAwesome5 name="window-close" size={24} color="black" />
            </TouchableOpacity>
          </View>
          <TextInput
            style={styles.input}
            placeholder={
              "Enter NORAD IDs. \nUsers can enter multiple NORAD IDs separated by commas for quick text entry."
            }
            placeholderTextColor={"#888"}
            multiline // https://reactnative.dev/docs/textinput#multiline
            value={noradIDs}
            onChangeText={setNoradIDs}
          />
          <TouchableOpacity
            onPress={() =>
              Alert.alert(
                "Validate will check the comma-separated NORAD IDs.",
                "Coming soon!"
              )
            }
            style={[styles.button, styles.validateButton]}
          >
            <Text style={styles.buttonText}>Validate</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={handleAddNoradIDs} style={styles.button}>
            <Text style={styles.buttonText}>Add NORAD IDs</Text>
          </TouchableOpacity>
          {/* <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Text style={styles.closeButtonText}>Close</Text>
          </TouchableOpacity> */}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    padding: 20,
    //height: 50,
    //backgroundColor: "white",
  },
  modalView: {
    backgroundColor: "#E5E5E5",
    borderRadius: 10,
    padding: 20,
  },
  titleBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
    fontSize: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    //marginBottom: 20,
  },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 5,
    backgroundColor: "#ffffff",
    padding: 10,
    marginBottom: 20,
    minHeight: 100,
    maxHeight: 200,
    textAlignVertical: "top",
  },
  button: {
    backgroundColor: "#007AFF",
    borderRadius: 5,
    padding: 10,
    alignItems: "center",
  },
  validateButton: {
    backgroundColor: "#34C759",
    marginBottom: 8,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "bold",
  },
  closeButton: {
    marginTop: 10,
    alignItems: "center",
  },
  closeButtonText: {
    color: "#007AFF",
  },
});
