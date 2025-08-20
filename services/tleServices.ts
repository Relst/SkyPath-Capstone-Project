import * as satellite from "satellite.js";

export function computeSatellitePosition(tle1: string, tle2: string, timestamp = new Date()) {
  const satrec = satellite.twoline2satrec(tle1, tle2);
  const gmst = satellite.gstime(timestamp);

  const positionAndVelocity = satellite.propagate(satrec, timestamp);
  const positionGd = satellite.eciToGeodetic(positionAndVelocity.position, gmst);

  return {
    lat: satellite.degreesLat(positionGd.latitude),
    lon: satellite.degreesLong(positionGd.longitude),
    alt: positionGd.height,
    velocity: positionAndVelocity.velocity,

  };
}
