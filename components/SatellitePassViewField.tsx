import { useDrizzleDB } from "@/DB/Drizzle-Provider";
import { getPathAzmElev } from "@/services/satellitePassService";
import { AzmElevPoint } from "@/types/satellite";
import React, { useEffect, useState } from "react";
import { Text, View } from "react-native";
import Svg, { Circle, Line, Path, Text as SvgText } from "react-native-svg";

interface Props {
  ViewingPassId: number;
  start: Date;
  end: Date;
  tle1: string;
  tle2: string;
  resolution?: number;
}

export function SatellitePassViewField({
  ViewingPassId,
  start,
  end,
  tle1,
  tle2,
  resolution = 20,
}: Props) {
  const [points, setPoints] = useState<AzmElevPoint[]>([]);
  const db = useDrizzleDB();

  useEffect(() => {
    if (ViewingPassId === 0) return;

    (async () => {
      const data = await getPathAzmElev(db, start, end, tle1, tle2, resolution);
      setPoints(data);
    })();
  }, [ViewingPassId, start, end, tle1, tle2, resolution]);

  if (ViewingPassId === 0) {
    return (
      <View
        style={{
          height: 300,
          justifyContent: "center",
          alignItems: "center",
          borderWidth: 1,
          borderRadius: 8,
          borderColor: "#26334d",
          backgroundColor: "#202a3c",
          marginVertical: 12,
        }}
      >
        <Text style={{ color: "#bfc8e6", fontSize: 16, fontWeight: "600" }}>
          No Available Paths
        </Text>
      </View>
    );
  }

  // Increase SVG size and adjust radius so labels fit inside
  const size = 340; // was 300
  const center = size / 2;
  const radius = center - 32; // was 20, now more padding for labels

  // Convert azimuth/elevation -> x,y coords
  const toXY = (azm: number, elev: number) => {
    const r = radius * (1 - elev / 90); // 90° elevation = center, 0° = edge
    const rad = (azm - 90) * (Math.PI / 180); // rotate so 0°=North
    return {
      x: center + r * Math.cos(rad),
      y: center + r * Math.sin(rad),
    };
  };

  // Build path string
  const pathData = points
    .map((p, i) => {
      const { x, y } = toXY(p.azimuth, p.elevation);
      return `${i === 0 ? "M" : "L"} ${x} ${y}`;
    })
    .join(" ");

  // Draw degree markers around the edge (every 30°), lines go to the 80° circle
  const degreeMarkers = [];
  const markerRadius = radius * (1 - 80 / 90); // 80° circle radius
  for (let deg = 0; deg < 360; deg += 30) {
    const rad = (deg - 90) * (Math.PI / 180);
    const outerX = center + radius * Math.cos(rad);
    const outerY = center + radius * Math.sin(rad);
    const innerX = center + markerRadius * Math.cos(rad);
    const innerY = center + markerRadius * Math.sin(rad);

    // Lines now go from 80° circle to edge
    degreeMarkers.push(
      <Line
        key={`deg-line-${deg}`}
        x1={innerX}
        y1={innerY}
        x2={outerX}
        y2={outerY}
        stroke="#31405eff"
        strokeWidth={1}
      />
    );

    // Only draw the text if not a cardinal direction
    if (deg !== 0 && deg !== 90 && deg !== 180 && deg !== 270) {
      degreeMarkers.push(
        <SvgText
          key={`text-${deg}`}
          x={center + (radius + 20) * Math.cos(rad)} // moved further out from edge (was radius + 12)
          y={center + (radius + 20) * Math.sin(rad) + 4}
          fontSize={10}
          fill="#bfc8e6"
          textAnchor="middle"
          fontWeight="600"
        >
          {`${deg}°`}
        </SvgText>
      );
    }
  }

  // Cardinal directions at 0, 90, 180, 270 degrees
  const cardinalLabels = [
    { label: "N", deg: 0 },
    { label: "E", deg: 90 },
    { label: "S", deg: 180 },
    { label: "W", deg: 270 },
  ];

  const cardinalTexts = cardinalLabels.map(({ label, deg }) => {
    const rad = (deg - 90) * (Math.PI / 180);
    const x = center + (radius + 18) * Math.cos(rad);
    const y = center + (radius + 18) * Math.sin(rad) + 4;
    return (
      <SvgText
        key={`cardinal-${label}`}
        x={x}
        y={y}
        fontSize={16}
        textAnchor="middle"
        fill="#fff"
        fontWeight="bold"
      >
        {label}
      </SvgText>
    );
  });

  // Arrowhead for path direction
  let arrowHead = null;
  if (points.length > 1) {
    // Get last two points for direction
    const last = points[points.length - 1];
    const prev = points[points.length - 2];
    const { x: x2, y: y2 } = toXY(last.azimuth, last.elevation);
    const { x: x1, y: y1 } = toXY(prev.azimuth, prev.elevation);

    // Calculate angle of the last segment
    const angle = Math.atan2(y2 - y1, x2 - x1);

    // Arrowhead size
    const arrowLength = 8;
    const arrowWidth = 5;

    // Points for arrowhead triangle
    const tipX = x2;
    const tipY = y2;
    const leftX = tipX - arrowLength * Math.cos(angle) + arrowWidth * Math.sin(angle);
    const leftY = tipY - arrowLength * Math.sin(angle) - arrowWidth * Math.cos(angle);
    const rightX = tipX - arrowLength * Math.cos(angle) - arrowWidth * Math.sin(angle);
    const rightY = tipY - arrowLength * Math.sin(angle) + arrowWidth * Math.cos(angle);

    arrowHead = (
      <Path
        d={`M${tipX},${tipY} L${leftX},${leftY} L${rightX},${rightY} Z`}
        fill="#ff6f61"
        stroke="#ff6f61"
        strokeWidth={1}
      />
    );
  }

  // Draw concentric circles for elevation intervals (80° to 10°, every 10°)
  const elevationCircles = [];
  for (let elev = 80; elev >= 10; elev -= 10) {
    const r = radius * (1 - elev / 90); // 90° = center, 0° = edge
    elevationCircles.push(
      <Circle
        key={`elev-circle-${elev}`}
        cx={center}
        cy={center}
        r={r}
        stroke="#31405e"
        strokeWidth={1}
        fill="none"
      />
    );
    // Only show label for odd elevations
    if (elev % 20 !== 0) {
      elevationCircles.push(
        <SvgText
          key={`elev-label-${elev}`}
          x={center}
          y={center - r + 4}
          fontSize={10}
          fill="#bfc8e6"
          textAnchor="middle"
          fontWeight="600"
        >
          {`${elev}°`}
        </SvgText>
      );
    }
  }

  // Small notches every 10 degrees along the outside edge of the circle
  const notches = [];
  const notchLengthLabel = 7; // longer for labeled notches (every 30°)
  const notchLengthUnlabel = 4; // shorter for unlabeled notches (every 10°, except multiples of 30°)
  for (let deg = 0; deg < 360; deg += 10) {
    const rad = (deg - 90) * (Math.PI / 180);
    // Notches start at the outer edge and go outward
    const isLabeled = deg % 30 === 0;
    const notchLength = isLabeled ? notchLengthLabel : notchLengthUnlabel;
    const outerX = center + (radius + notchLength) * Math.cos(rad);
    const outerY = center + (radius + notchLength) * Math.sin(rad);
    const innerX = center + radius * Math.cos(rad);
    const innerY = center + radius * Math.sin(rad);

    notches.push(
      <Line
        key={`notch-${deg}`}
        x1={innerX}
        y1={innerY}
        x2={outerX}
        y2={outerY}
        stroke="#bfc8e6"
        strokeWidth={isLabeled ? 1.4 : 1}
      />
    );
  }

  return (
    <View
      style={{
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#202a3c",
        borderRadius: 18,
        borderWidth: 1,
        borderColor: "#26334d",
        marginVertical: 12,
        padding: 8,
        shadowColor: "#000",
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 3,
      }}
    >
      <Svg height={size} width={size}>
        {/* Draw elevation circles and degree markers first (background) */}
        {elevationCircles}
        {degreeMarkers}
        {/* Small notches every 10 degrees */}
        {notches}

        {/* Compass circle */}
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke="#bfc8e6"
          strokeWidth="2"
          fill="none"
        />

        {/* Path */}
        <Path d={pathData} stroke="#ff6f61" strokeWidth="2.5" fill="none" />

        {/* Arrowhead */}
        {arrowHead}

        {/* 90° label at center */}
        <SvgText
          x={center}
          y={center + 4}
          fontSize={10}
          fill="#bfc8e6"
          textAnchor="middle"
          fontWeight="bold"
        >
          90°
        </SvgText>

        {/* Cardinal directions and elevation labels (SVG text at top layer) */}
        {cardinalTexts}
        {/* Only elevation labels, not circles */}
        {elevationCircles.filter(e => e.type === SvgText)}
        {/* Only degree marker labels, not lines */}
        {degreeMarkers.filter(e => e.type === SvgText)}
      </Svg>
    </View>
  );
}
