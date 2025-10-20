import React, { useEffect, useRef } from "react";
import { ActivityIndicator, Animated, Dimensions, Modal, StyleSheet, Text, View } from "react-native";

interface RefreshApplicationModalProps {
  visible: boolean;
  message?: string;
}

const RefreshApplicationModal: React.FC<RefreshApplicationModalProps> = ({
  visible,
  message = "Loading...",
}) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const { width } = Dimensions.get("window");

  useEffect(() => {
    if (visible) {
      Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }).start();
    } else {
      opacity.setValue(0);
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <Modal transparent visible={visible} animationType="fade">
      <Animated.View style={[styles.overlay, { opacity }]}>
        <View style={[styles.modal, { maxWidth: width * 0.7 }]}>
          <Text style={styles.message}>{message}</Text>
          <ActivityIndicator size="large" color="#fff" style={{ marginTop: 20 }} />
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
    backgroundColor: "#232C48",
    borderRadius: 12,
    padding: 30,
    alignItems: "center",
    minWidth: 200,
  },
  message: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    textAlign: "center",
  },
});

export default RefreshApplicationModal;
