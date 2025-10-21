import { NextPass } from "@/hooks/useNextPass";
import React, { useRef } from "react";
import {
  Animated,
  Dimensions,
  Pressable,
  StyleSheet,
  Text,
  View
} from "react-native";
import { CountdownTimer } from "./CountdownTimer";
import { SatellitePassViewField } from "./SatellitePassViewField";

type PassType = NextPass;

interface PassViewerProps {
  nextPasses: PassType[];
  navigateToDetailsToSpecificPass: (pass: PassType) => void;
}

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const CARD_WIDTH = SCREEN_WIDTH * 0.95;
const SPACING = SCREEN_WIDTH * 0.05; // margin between cards

const PassViewer: React.FC<PassViewerProps> = ({
  nextPasses,
  navigateToDetailsToSpecificPass,
}) => {
  const scrollX = useRef(new Animated.Value(0)).current;

  const formatPassTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleString(undefined, {
        hour: "2-digit",
        minute: "2-digit",
        day: "numeric",
        month: "short",
      });
    } catch {
      return iso;
    }
  };

  if (!nextPasses || nextPasses.length === 0) {
    return (
      <Text style={styles.noPassesText}>
        No favourite satellites to show passes for.
      </Text>
    );
  }

  return (
    <View style={styles.container}>
      <Animated.FlatList
        data={nextPasses}
        keyExtractor={(item) => item.id.toString() + item.aos0}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={CARD_WIDTH + SPACING}
        decelerationRate="fast"
        initialNumToRender={nextPasses.length}
        maxToRenderPerBatch={nextPasses.length}
        windowSize={nextPasses.length}
        removeClippedSubviews={false}
        contentContainerStyle={{
        }}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: scrollX } } }],
          { useNativeDriver: true }
        )}
        scrollEventThrottle={32}
        renderItem={({ item, index }) => {
          const inputRange = [
            (index - 1) * (CARD_WIDTH + SPACING),
            index * (CARD_WIDTH + SPACING),
            (index + 1) * (CARD_WIDTH + SPACING),
          ];

          const scale = scrollX.interpolate({
            inputRange,
            outputRange: [0.88, 1, 0.88],
            extrapolate: "clamp",
          });

          const opacity = scrollX.interpolate({
            inputRange,
            outputRange: [0.6, 1, 0.6],
            extrapolate: "clamp",
          });

          return (
            <Animated.View
              style={[
                styles.cardWrapper,
                {
                  transform: [{ scale }],
                  opacity,
                },
              ]}
            >
              <Pressable
                onPress={() => navigateToDetailsToSpecificPass(item)}
                style={styles.cardContainer}
              >
                {/* Header */}
                <View style={styles.cardHeader}>
                  <View style={styles.avatarCircle}>
                    <Text style={styles.avatarText}>
                      {item.satelliteName.charAt(0)}
                    </Text>
                  </View>
                  <View style={styles.cardHeaderText}>
                    <Text style={styles.satTitle}>{item.satelliteName}</Text>
                    <Text style={styles.noradText}>NORAD ID: {item.id}</Text>
                  </View>
                  <Text style={styles.timeText}>
                    <CountdownTimer aos={item.aos0} los={item.los0} />
                  </Text>
                </View>

                {/* Image-like visualization */}
                <View style={styles.radarContainer}>
                  <SatellitePassViewField
                    ViewingPassId={item.id}
                    start={new Date(item.aos0)}
                    end={new Date(item.los0)}
                    tle1={item.tle1}
                    tle2={item.tle2}
                    resolution={40}
                  />
                </View>

                {/* Footer */}
                <View style={styles.passDetails}>
                  <Text style={styles.passDetailText}>
                    AOS: {formatPassTime(item.aos0)}
                  </Text>
                  <Text style={styles.passDetailText}>
                    LOS: {formatPassTime(item.los0)}
                  </Text>
                </View>
              </Pressable>
            </Animated.View>
          );
        }}
      />
    </View>
  );
};

export default PassViewer;

const styles = StyleSheet.create({
  container: {
  marginTop: 20,
  alignSelf: "stretch", // let it fill parent width
},
  cardWrapper: {
    width: CARD_WIDTH,
    marginHorizontal: SPACING / 2,
  },
  cardContainer: {
    backgroundColor: "#1C2237",
    borderRadius: 20,
    padding: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 6,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  avatarCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#3E4C7D",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  avatarText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
  cardHeaderText: {
    flex: 1,
  },
  satTitle: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 17,
  },
  noradText: {
    color: "#A9B5D2",
    fontSize: 12,
  },
  timeText: {
    color: "#bfc8e6",
    fontSize: 13,
  },
  radarContainer: {
    height: 340,
    marginVertical: 10,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#2A3455",
    justifyContent: "center",
    alignItems: "center",
  },
  passDetails: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  passDetailText: {
    color: "#bfc8e6",
    fontSize: 12,
  },
  noPassesText: {
    color: "#fff",
    textAlign: "center",
    marginVertical: 30,
    fontSize: 16,
  },
});
