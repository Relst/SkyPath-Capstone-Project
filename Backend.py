import requests

def save_txt(data : list[str], filename : str ="output.txt") -> None:
    with open(filename, "w") as file:
        for line in data:
            file.write(line + "\n")

def query_satellite(satellite_id: int = 42831) -> None:
    url = "https://celestrak.org/NORAD/elements/gp.php"
    params = {
        "CATNR": satellite_id,
        "FORMAT": "TLE"
    }

    response = requests.get(url, params=params)

    if response.ok:
        data = response.text
        # Decide if we do periodic data dumps or single data dump
    else:
        raise Exception(f"Failed to fetch data: {response.status_code}")

def query_all_satellites(satellite_list: list[int] = [42831]) -> None:
    for satellite_id in satellite_list:
        query_satellite(satellite_id)
    print('All satellites queried')

SATELLITE_IDS = [
    42831,
    25544,
    60476,
    47448,
    16908
]

# query_all_satellites(SATELLITE_IDS)