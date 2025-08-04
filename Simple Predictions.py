from sgp4.api import Satrec
from sgp4.api import jday
from datetime import datetime, timezone
import re


def parse_tle_block(file_string: str) -> dict[str, Satrec]:
    lines = file_string.strip().splitlines()
    satellites = {}
    i = 0
    while i < len(lines):
        if re.match(r'^\d', lines[i]):
            i += 1
            continue
        name = lines[i].strip().upper()
        line1 = lines[i+1].strip()
        line2 = lines[i+2].strip()
        satellites[name] = Satrec.twoline2rv(line1, line2)
        i += 3
    return satellites



def get_satellite_position(name: str, tle_data: str, dt: datetime | None = None) -> dict:
    """
    Returns satellite position and velocity for given datetime, satellite name, and dataset.
    If dt is None, uses current UTC time for prediction.
    """
    sat_map = parse_tle_block(tle_data)

    satellite = sat_map.get(name.upper(), None)

    if satellite is None:
        raise ValueError(f"Satellite '{name}' not found.")

    if dt is None:
        dt = datetime.now(timezone.utc)

    jd, fr = jday(dt.year, dt.month, dt.day, dt.hour, dt.minute, dt.second + dt.microsecond * 1e-6)
    e, r, v = satellite.sgp4(jd, fr)

    if e != 0:
        raise RuntimeError(f"SGP4 error code: {e}")

    return {
        "datetime_utc": dt.isoformat(),
        "position_km": {"x": r[0], "y": r[1], "z": r[2]},
        "velocity_km_s": {"x": v[0], "y": v[1], "z": v[2]}
    }



if __name__ == "__main__":
    with open("./Data/TLE_04_08_25_1.txt", "r") as file:
        tle_data = file.read()
    try:
        result = get_satellite_position("ISS (ZARYA)", tle_data)
        print(result)
    except Exception as e:
        print(f"Error: {e}")
