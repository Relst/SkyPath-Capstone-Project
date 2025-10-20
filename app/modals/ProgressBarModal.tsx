import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Modal,
  StyleSheet,
  Text,
  TouchableWithoutFeedback,
  View
} from "react-native";

interface ProgressState {
  current: number;
  total: number;
  message?: string;
  phase?: string;
}

interface StateShowcaseModalProps {
  visible: boolean;
  title: string;
  onClose?: () => void;
  dismissable?: boolean;
  executeFunction: (progressCallback: (state: ProgressState) => void) => Promise<any>;
  onComplete: (result: any) => void;
  onError: (error: Error) => void;
}

export default function StateShowcaseModal({
  visible,
  title,
  onClose,
  dismissable = false,
  executeFunction,
  onComplete,
  onError
}: StateShowcaseModalProps) {
  const [progressState, setProgressState] = useState<ProgressState>({
    current: 0,
    total: 100,
    message: "Initializing...",
    phase: "Starting"
  });
  const [isExecuting, setIsExecuting] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [hasError, setHasError] = useState(false);

  const progressAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Progress interpolation - supports linear and quadratic curves
  const getInterpolatedProgress = (current: number, total: number) => {
    if (total === 0) return 0;

    const linearProgress = current / total;

    // Use quadratic interpolation for more realistic batch progress
    // This creates a slower start, faster middle, slower end curve
    const quadraticProgress = 1 - Math.pow(1 - linearProgress, 2);

    // Blend linear and quadratic based on progress stage
    const blendFactor = linearProgress < 0.1 ? 0 : linearProgress > 0.9 ? 0 : 0.7;
    return linearProgress * (1 - blendFactor) + quadraticProgress * blendFactor;
  };

  // Animate progress bar
  useEffect(() => {
    const interpolatedProgress = getInterpolatedProgress(progressState.current, progressState.total);
    const targetValue = Math.min(interpolatedProgress * 100, 100);

    Animated.timing(progressAnim, {
      toValue: targetValue,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [progressState.current, progressState.total]);

  // Pulse animation for activity indicator
  useEffect(() => {
    if (isExecuting && !isComplete) {
      const pulse = Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.2,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ]);

      Animated.loop(pulse).start();
    } else {
      pulseAnim.setValue(1);
    }
  }, [isExecuting, isComplete]);

  // Execute function when modal becomes visible
  useEffect(() => {
    if (visible && !isExecuting && !isComplete) {
      executeTask();
    }
  }, [visible]);

  // Reset state when modal visibility changes
  useEffect(() => {
    if (!visible) {
      resetState();
    }
  }, [visible]);

  const resetState = () => {
    setProgressState({
      current: 0,
      total: 100,
      message: "Initializing...",
      phase: "Starting"
    });
    setIsExecuting(false);
    setIsComplete(false);
    setHasError(false);
    progressAnim.setValue(0);
  };

  const executeTask = async () => {
    setIsExecuting(true);
    setHasError(false);

    try {
      const progressCallback = (state: ProgressState) => {
        setProgressState(prevState => ({
          ...prevState,
          ...state
        }));
      };

      const result = await executeFunction(progressCallback);

      setIsComplete(true);
      setIsExecuting(false);

      // Brief delay to show completion state
      setTimeout(() => {
        onComplete(result);
      }, 1000);

    } catch (error) {
      setHasError(true);
      setIsExecuting(false);
      onError(error as Error);
    }
  };

  const handleOverlayPress = () => {
    if (dismissable && !isExecuting) {
      onClose?.();
    }
  };

  const getProgressPercentage = () => {
    const interpolated = getInterpolatedProgress(progressState.current, progressState.total);
    return Math.min(interpolated * 100, 100);
  };

  const getStatusColor = () => {
    if (hasError) return "#F44336";
    if (isComplete) return "#4CAF50";
    return "#2196F3";
  };

  const getStatusIcon = () => {
    if (hasError) return "❌";
    if (isComplete) return "✅";
    return "⏳";
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <TouchableWithoutFeedback onPress={handleOverlayPress}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={[styles.modal, { borderTopColor: getStatusColor() }]}>

              {/* Header */}
              <View style={styles.header}>
                <Text style={styles.icon}>{getStatusIcon()}</Text>
                <Text style={[styles.title, { color: getStatusColor() }]}>
                  {title}
                </Text>
                {progressState.phase && (
                  <Text style={styles.phase}>{progressState.phase}</Text>
                )}
              </View>

              {/* Progress Section */}
              <View style={styles.progressSection}>
                <View style={styles.progressContainer}>
                  <View style={styles.progressTrack}>
                    <Animated.View
                      style={[
                        styles.progressFill,
                        {
                          width: progressAnim.interpolate({
                            inputRange: [0, 100],
                            outputRange: ['0%', '100%'],
                            extrapolate: 'clamp',
                          }),
                          backgroundColor: getStatusColor()
                        }
                      ]}
                    />
                  </View>
                  <Text style={styles.progressText}>
                    {getProgressPercentage().toFixed(1)}%
                  </Text>
                </View>

                <Text style={styles.progressDetails}>
                  {progressState.current} of {progressState.total}
                </Text>
              </View>

              {/* Status Message */}
              <View style={styles.messageSection}>
                {isExecuting && (
                  <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
                    <ActivityIndicator
                      size="large"
                      color={getStatusColor()}
                      style={styles.activityIndicator}
                    />
                  </Animated.View>
                )}

                <Text style={styles.message}>
                  {progressState.message}
                </Text>
              </View>

              {/* Dismissal hint */}
              {dismissable && !isExecuting && (
                <Text style={styles.dismissHint}>
                  Tap outside to close
                </Text>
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
    backgroundColor: "rgba(0, 0, 0, 0.7)"
  },
  modal: {
    backgroundColor: "#1A2139",
    borderRadius: 16,
    width: "85%",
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
  phase: {
    fontSize: 14,
    color: "#B0B0B0",
    textAlign: "center"
  },
  progressSection: {
    paddingHorizontal: 24,
    paddingBottom: 16
  },
  progressContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8
  },
  progressTrack: {
    flex: 1,
    height: 8,
    backgroundColor: "#333",
    borderRadius: 4,
    overflow: "hidden"
  },
  progressFill: {
    height: "100%",
    borderRadius: 4
  },
  progressText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 12,
    minWidth: 50,
    textAlign: "right"
  },
  progressDetails: {
    color: "#B0B0B0",
    fontSize: 12,
    textAlign: "center"
  },
  messageSection: {
    alignItems: "center",
    paddingHorizontal: 24,
    paddingBottom: 24
  },
  activityIndicator: {
    marginBottom: 12
  },
  message: {
    fontSize: 16,
    color: "#E0E0E0",
    textAlign: "center",
    lineHeight: 22
  },
  dismissHint: {
    fontSize: 12,
    color: "#888",
    textAlign: "center",
    paddingBottom: 16,
    fontStyle: "italic"
  }
});