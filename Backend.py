import requests
import datetime
import os
import json


SAVE_DIR = os.path.join(os.getcwd(), "Data")


def save_txt(data : list[str], filename : str = 'DataSet') -> None:
    """
        Saves a list of strings to a uniquely named .txt file in the 'Data' directory.
    """

    date_stamp = datetime.datetime.now().strftime('%d_%m_%y')

    existing_files = [
        file for file in os.listdir(SAVE_DIR)
        if file.startswith(f"{filename}_{date_stamp}_") and file.endswith(".txt")
    ]
    file_count = len(existing_files) + 1

    filename = f"{filename}_{date_stamp}_{file_count}.txt"

    path = os.path.join(SAVE_DIR, filename)

    with open(path, "w") as file:
        for line in data:
            file.write(line + "\n")
    print("Saved all data to " + filename + " at " + path)


def save_json(data: list[dict[str, str]], filename: str = 'DataSet') -> None:
    """
        Saves a dictionary of string key-value pairs as a JSON file in the 'Data' directory.

        The function also appends the current date and an incrementing index to the filename
        to avoid overwriting previous saves.
    """

    date_stamp = datetime.datetime.now().strftime('%d_%m_%y')

    existing_files = [
        file for file in os.listdir(SAVE_DIR)
        if file.startswith(f"{filename}_{date_stamp}_") and file.endswith(".json")
    ]
    file_count = len(existing_files) + 1

    full_filename = f"{filename}_{date_stamp}_{file_count}.json"
    path = os.path.join(SAVE_DIR, full_filename)

    with open(path, "w") as file:
        json.dump(data, file, indent=2)  # Pretty print
    print("Saved JSON data to " + full_filename + " at " + path)


def save_file(data: list[str] | list[dict[str, str]], file_name : str = "DataSet") -> None:
    """
    Auto saves a list of strings or dictionaries to a unique named .txt file or .json in the 'Data' directory.

    """

    if len(data) == 0:
        raise ValueError("Empty DataSet")

    first_value = data[0]
    match first_value:
        case str():
            save_txt(data, file_name)
        case dict():
            save_json(data, file_name)
        case _:
            raise NotImplementedError("Unsupported data type.")



def query_satellite(satellite_id: int = 42831, format: str = 'TLE') -> any:
    """
    Queries a satellite position using the satellite id and returns a formatted list.
    """

    url = "https://celestrak.org/NORAD/elements/gp.php"
    params = {
        "CATNR": satellite_id,
        "FORMAT": format.upper()
    }

    response = requests.get(url, params=params)

    if not response.ok:
        raise Exception(f"Failed to fetch data: {response.status_code}")

    match format.upper():
        case "JSON" | "JSON-PRETTY":
            return response.json()
        case "TLE" | "2LE" | "TEXT":
            return response.text.strip().splitlines()
        case "CSV" | "KVN" | "XML":
            raise NotImplementedError
        case _:
            raise ValueError(f"Unsupported format: {format}")




def query_all_satellites(satellite_list: list[int] = [42831], format : str = 'TLE') -> list[str] | list[dict[str, str]]:
    """
    Queries a list of satellite Ids and returns data formatted for saving as txt or json
    """

    all_data = [] # Needs extension for different formats returns
    for satellite_id in satellite_list:
        data = query_satellite(satellite_id, format)
        all_data.extend(data)
    print('All satellites queried')
    return all_data



SATELLITE_IDS = [
    42831,
    25544,
    60476,
    47448,
    16908
]

dataset = query_all_satellites(SATELLITE_IDS, 'JSON-PRETTY')
print(dataset)
save_file(dataset, "TLE")
