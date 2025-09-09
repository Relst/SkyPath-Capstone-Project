import React, { useState, useEffect, useRef } from "react";
import {
  Modal,
  View,
  Text,
  TextInput,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  TouchableWithoutFeedback
} from "react-native";
import { ModalButton } from "@/components/ModalButton";

type QueryModalProps = {
  visible: boolean;
  onQueryAll: () => Promise<number>;
  onQueryByIds: (ids: number[]) => Promise<{ inserted: number; updated: number; total: number }>;
  onClose: () => void;
  // Callback when query completes successfully - allows parent to show ResultModal
  onQueryComplete?: (message: string, type: 'queryAll' | 'queryByIds') => void;
};

type ModalStep = "selection" | "byIdsInput" | "byIdsPreview" | "loading" | "result";

export default function InitialisationModal({
  visible,
  onQueryAll,
  onQueryByIds,
  onClose,
  onQueryComplete
}: QueryModalProps) {
  const [inputIds, setInputIds] = useState("");
  const [step, setStep] = useState<ModalStep>("selection");
  const [parsedIds, setParsedIds] = useState<number[]>([]);
  const [invalidIds, setInvalidIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [resultText, setResultText] = useState("");

  // Ref to track if the modal is currently open
  const isMounted = useRef(visible);

  useEffect(() => {
    isMounted.current = visible;
    if (!visible) {
      resetModal(false);
    }
  }, [visible]);

  const handlePreviewIds = () => {
    const rawIds = inputIds.split(",").map(s => s.trim());
    const validSet = new Set<number>();
    const invalidSet = new Set<string>();

    rawIds.forEach(id => {
      const n = parseInt(id);
      if (!isNaN(n)) validSet.add(n);
      else if (id.length > 0) invalidSet.add(id);
    });

    setParsedIds(Array.from(validSet));
    setInvalidIds(Array.from(invalidSet));
    setStep("byIdsPreview");
  };

  const executeQueryAll = async () => {
    setLoading(true);
    setStep("loading");

    try {
      const result = await onQueryAll();
      if (!isMounted.current) return;

      const message = `Successfully inserted ${result} satellites into the database.`;
      setResultText(message);
      setStep("result");

      // Notify parent of successful completion
      onQueryComplete?.(message, 'queryAll');

    } catch (error) {
      if (!isMounted.current) return;
      setResultText("Failed to fetch all satellites. Please try again.");
      setStep("result");
    } finally {
      if (isMounted.current) setLoading(false);
    }
  };

  const executeQueryByIds = async () => {
    setLoading(true);
    setStep("loading");

    try {
      const result = await onQueryByIds(parsedIds);
      if (!isMounted.current) return;

      const message = `Query Results:\n` +
                     `• Attempted: ${parsedIds.length} satellites\n` +
                     `• Found: ${result.inserted} satellites\n` +
                     `• Inserted: ${result.inserted - result.updated}\n` +
                     `• Updated: ${result.updated}\n` +
                     `• Total in DB: ${result.total}`;

      setResultText(message);
      setStep("result");

      // Notify parent of successful completion
      onQueryComplete?.(message, 'queryByIds');

    } catch (error) {
      if (!isMounted.current) return;
      setResultText("Failed to fetch specific satellites. Please try again.");
      setStep("result");
    } finally {
      if (isMounted.current) setLoading(false);
    }
  };

  const resetModal = (callOnClose = true) => {
    setStep("selection");
    setParsedIds([]);
    setInvalidIds([]);
    setInputIds("");
    setResultText("");
    setLoading(false);
    if (callOnClose) onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <TouchableWithoutFeedback onPress={() => !loading && resetModal()}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={styles.modal}>

              {/* Selection Step */}
              {step === "selection" && (
                <>
                  <Text style={styles.title}>No Satellites Found</Text>
                  <Text style={styles.subtitle}>
                    Your database is empty. Choose an option to load satellite data:
                  </Text>
                  <ModalButton
                    label="Load All Satellites"
                    onPress={executeQueryAll}
                    disabled={loading}
                  />
                  <ModalButton
                    label="Load Specific Satellites"
                    onPress={() => setStep("byIdsInput")}
                    disabled={loading}
                  />
                  <ModalButton
                    label="Skip for Now"
                    onPress={() => resetModal()}
                    disabled={loading}
                  />
                </>
              )}

              {/* Input IDs Step */}
              {step === "byIdsInput" && (
                <>
                  <Text style={styles.title}>Enter Satellite IDs</Text>
                  <Text style={styles.subtitle}>
                    Enter satellite IDs separated by commas:
                  </Text>
                  <TextInput
                    placeholder="e.g. 25544, 20580, 43013"
                    value={inputIds}
                    onChangeText={setInputIds}
                    style={styles.input}
                    multiline
                    numberOfLines={3}
                  />
                  <ModalButton
                    label="Preview Selection"
                    onPress={handlePreviewIds}
                    disabled={!inputIds.trim()}
                  />
                  <ModalButton
                    label="Back"
                    onPress={() => setStep("selection")}
                  />
                </>
              )}

              {/* Preview Selection Step */}
              {step === "byIdsPreview" && (
                <>
                  <Text style={styles.title}>Confirm Selection</Text>
                  <Text style={styles.subtitle}>
                    {parsedIds.length} valid ID{parsedIds.length !== 1 ? 's' : ''} found:
                  </Text>

                  {invalidIds.length > 0 && (
                    <Text style={styles.warning}>
                      ⚠️ {invalidIds.length} invalid item{invalidIds.length > 1 ? 's' : ''} ignored
                    </Text>
                  )}

                  <ScrollView style={styles.scroll}>
                    <Text style={styles.sectionHeader}>Valid IDs:</Text>
                    {parsedIds.map(id => (
                      <Text key={`valid-${id}`} style={styles.idText}>• {id}</Text>
                    ))}

                    {invalidIds.length > 0 && (
                      <>
                        <Text style={styles.sectionHeader}>Invalid entries:</Text>
                        {invalidIds.map((id, idx) => (
                          <Text key={`invalid-${idx}`} style={styles.invalidIdText}>
                            • {id}
                          </Text>
                        ))}
                      </>
                    )}
                  </ScrollView>

                  <ModalButton
                    label={`Load ${parsedIds.length} Satellite${parsedIds.length !== 1 ? 's' : ''}`}
                    onPress={executeQueryByIds}
                    disabled={parsedIds.length === 0}
                  />
                  <ModalButton
                    label="Edit Selection"
                    onPress={() => setStep("byIdsInput")}
                  />
                </>
              )}

              {/* Loading Step */}
              {step === "loading" && (
                <>
                  <Text style={styles.title}>Loading Satellites</Text>
                  <ActivityIndicator size="large" color="#4CAF50" style={{ marginVertical: 30 }} />
                  <Text style={styles.subtitle}>
                    Fetching satellite data from server...
                  </Text>
                </>
              )}

              {/* Result Step */}
              {step === "result" && (
                <>
                  <Text style={styles.title}>
                    {resultText.includes("Failed") ? "Operation Failed" : "Success!"}
                  </Text>
                  <ScrollView style={styles.resultScroll}>
                    <Text style={styles.resultText}>{resultText}</Text>
                  </ScrollView>
                  <ModalButton label="Close" onPress={() => resetModal()} />
                </>
              )}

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
    backgroundColor: "#00000099"
  },
  modal: {
    backgroundColor: "#1A2139",
    padding: 24,
    borderRadius: 16,
    width: "90%",
    maxHeight: "85%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8
  },
  title: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 12,
    textAlign: "center"
  },
  subtitle: {
    fontSize: 16,
    color: "#ccc",
    marginBottom: 16,
    textAlign: "center",
    lineHeight: 22
  },
  warning: {
    fontSize: 14,
    color: "#FF6B6B",
    marginBottom: 12,
    textAlign: "center",
    backgroundColor: "#2A1A1A",
    padding: 8,
    borderRadius: 6
  },
  input: {
    borderWidth: 1,
    borderColor: "#555",
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    color: "#fff",
    backgroundColor: "#252A40",
    fontSize: 16,
    textAlignVertical: 'top'
  },
  scroll: {
    maxHeight: 200,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#444",
    borderRadius: 8,
    padding: 12,
    backgroundColor: "#252A40"
  },
  resultScroll: {
    maxHeight: 250,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#444",
    borderRadius: 8,
    padding: 16,
    backgroundColor: "#252A40"
  },
  sectionHeader: {
    color: "#4CAF50",
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
    marginTop: 8
  },
  idText: {
    color: "#fff",
    fontSize: 14,
    marginBottom: 4,
    fontFamily: "monospace"
  },
  invalidIdText: {
    color: "#FF6B6B",
    fontSize: 14,
    marginBottom: 4,
    fontFamily: "monospace"
  },
  resultText: {
    color: "#fff",
    fontSize: 15,
    lineHeight: 22,
    fontFamily: "monospace"
  }
});