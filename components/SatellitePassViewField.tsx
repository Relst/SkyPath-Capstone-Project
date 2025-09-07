import React, { useEffect, useState } from "react";
import { View, Text } from "react-native";
import Svg, { Circle, Line, Path, Text as SvgText } from "react-native-svg";
import { getPathAzmElev } from "@/services/satellitePassService";
import { AzmElevPoint } from "@/types/satellite";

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

  useEffect(() => {
    if (ViewingPassId === 0) return;

    (async () => {
      const data = await getPathAzmElev(start, end, tle1, tle2, resolution);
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
        }}
      >
        <Text>No Available Paths</Text>
      </View>
    );
  }

  const size = 300;
  const center = size / 2;
  const radius = center - 20;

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

  // Draw degree markers around the edge (every 30°)
  const degreeMarkers = [];
  for (let deg = 0; deg < 360; deg += 30) {
    const rad = (deg - 90) * (Math.PI / 180);
    const outerX = center + radius * Math.cos(rad);
    const outerY = center + radius * Math.sin(rad);
    const innerX = center + (radius - 10) * Math.cos(rad);
    const innerY = center + (radius - 10) * Math.sin(rad);

    degreeMarkers.push(
      <Line
        key={`deg-${deg}`}
        x1={innerX}
        y1={innerY}
        x2={outerX}
        y2={outerY}
        stroke="black"
        strokeWidth={1}
      />,
      <SvgText
        key={`text-${deg}`}
        x={center + (radius + 12) * Math.cos(rad)}
        y={center + (radius + 12) * Math.sin(rad) + 4} // small vertical offset
        fontSize={10}
        fill="black"
        textAnchor="middle"
      >
        {deg}°
      </SvgText>
    );
  }


  return (
    <View style={{ alignItems: "center", justifyContent: "center" }}>
      <Svg height={size} width={size}>
        {/* Compass circle */}
        <Circle cx={center} cy={center} r={radius} stroke="black" strokeWidth="1" fill="none" />

        {/* Cardinal directions */}
        <SvgText x={center} y={center - radius + 15} fontSize={12} textAnchor="middle">
          N
        </SvgText>
        <SvgText x={center + radius - 10} y={center + 4} fontSize={12} textAnchor="middle">
          E
        </SvgText>
        <SvgText x={center} y={center + radius - 2} fontSize={12} textAnchor="middle">
          S
        </SvgText>
        <SvgText x={center - radius + 10} y={center + 4} fontSize={12} textAnchor="middle">
          W
        </SvgText>

        {/* Degree markers */}
        {degreeMarkers}

        {/* Path */}
        <Path d={pathData} stroke="red" strokeWidth="2" fill="none" />
      </Svg>
    </View>
  );
}
