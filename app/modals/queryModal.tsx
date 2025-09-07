import { Modal, View, Text, Button, StyleSheet } from "react-native";

interface Props {
  visible: boolean;
  onClose: () => void;
  onConfirm: (setToQuery: boolean) => void;
}

export default function BulkActionModal({ visible, onClose, onConfirm }: Props) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <Text style={styles.title}>Apply Bulk Action</Text>
          <Text style={styles.subtitle}>What do you want to do?</Text>

          <Button title="Set to Query" onPress={() => { onConfirm(true); onClose(); }} />
          <Button title="Set to Not Query" onPress={() => { onConfirm(false); onClose(); }} />

          <View style={{ marginTop: 12 }}>
            <Button title="Cancel" color="red" onPress={onClose} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modal: {
    backgroundColor: "white",
    borderRadius: 8,
    padding: 20,
    width: "80%",
  },
  title: { fontSize: 18, fontWeight: "bold", marginBottom: 8 },
  subtitle: { marginBottom: 16 },
});
