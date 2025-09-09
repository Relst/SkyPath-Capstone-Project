import React from "react";
import {
  Modal,
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableWithoutFeedback
} from "react-native";
import { ModalButton } from "@/components/ModalButton";

export type ResultModalType = "boot" | "refresh" | "query" | "info" | "success" | "error";

type ResultModalProps = {
  visible: boolean;
  title?: string;
  message: string;
  type?: ResultModalType;
  onClose: () => void;
  dismissable?: boolean; // Can user dismiss by tapping outside?
};

export default function ResultModal({
  visible,
  title,
  message,
  type = "info",
  onClose,
  dismissable = true
}: ResultModalProps) {

  // Generate appropriate title and styling based on type
  const getModalConfig = () => {
    switch (type) {
      case "boot":
        return {
          title: title || "Welcome Back!",
          icon: "🚀",
          titleColor: "#4CAF50",
          borderColor: "#4CAF50"
        };
      case "refresh":
        return {
          title: title || "Data Refreshed",
          icon: "🔄",
          titleColor: "#2196F3",
          borderColor: "#2196F3"
        };
      case "query":
        return {
          title: title || "Query Complete",
          icon: "📡",
          titleColor: "#4CAF50",
          borderColor: "#4CAF50"
        };
      case "success":
        return {
          title: title || "Success",
          icon: "✅",
          titleColor: "#4CAF50",
          borderColor: "#4CAF50"
        };
      case "error":
        return {
          title: title || "Error",
          icon: "❌",
          titleColor: "#F44336",
          borderColor: "#F44336"
        };
      default:
        return {
          title: title || "Information",
          icon: "ℹ️",
          titleColor: "#FFC107",
          borderColor: "#FFC107"
        };
    }
  };

  const config = getModalConfig();

  const handleOverlayPress = () => {
    if (dismissable) {
      onClose();
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <TouchableWithoutFeedback onPress={handleOverlayPress}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={[styles.modal, { borderTopColor: config.borderColor }]}>

              {/* Header */}
              <View style={styles.header}>
                <Text style={styles.icon}>{config.icon}</Text>
                <Text style={[styles.title, { color: config.titleColor }]}>
                  {config.title}
                </Text>
              </View>

              {/* Message Content */}
              <ScrollView style={styles.messageScroll} showsVerticalScrollIndicator={false}>
                <Text style={styles.message}>{message}</Text>
              </ScrollView>

              {/* Actions */}
              <View style={styles.actions}>
                <ModalButton
                  label="Close"
                  onPress={onClose}
                  style={[styles.closeButton, { backgroundColor: config.borderColor }]}
                />
              </View>

            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#00000088"
  },
  modal: {
    backgroundColor: "#1A2139",
    borderRadius: 16,
    width: "88%",
    maxHeight: "75%",
    borderTopWidth: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 10
  },
  header: {
    alignItems: "center",
    paddingTop: 24,
    paddingHorizontal: 24,
    paddingBottom: 16
  },
  icon: {
    fontSize: 32,
    marginBottom: 8
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 4
  },
  messageScroll: {
    maxHeight: 300,
    paddingHorizontal: 24
  },
  message: {
    fontSize: 16,
    color: "#E0E0E0",
    textAlign: "center",
    lineHeight: 24,
    fontFamily: "monospace"
  },
  actions: {
    padding: 24,
    paddingTop: 20
  },
  closeButton: {
    marginTop: 8
  }
});