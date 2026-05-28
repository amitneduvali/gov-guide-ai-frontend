import os
import json

SCHEMES_FOLDER = "data/schemes"


def load_all_schemes():
    schemes = []

    for file_name in os.listdir(SCHEMES_FOLDER):

        if file_name.endswith(".json"):

            file_path = os.path.join(
                SCHEMES_FOLDER,
                file_name
            )

            with open(file_path, "r", encoding="utf-8") as file:

                scheme_data = json.load(file)

                schemes.append(scheme_data)

    return schemes