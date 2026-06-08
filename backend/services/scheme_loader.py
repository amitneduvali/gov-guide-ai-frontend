import os
import json

# Get backend directory path
BASE_DIR = os.path.dirname(
    os.path.dirname(
        os.path.abspath(__file__)
    )
)

# Absolute path to backend/data/schemes
SCHEMES_FOLDER = os.path.join(
    BASE_DIR,
    "data",
    "schemes"
)


def load_all_schemes():
    schemes = []

    if not os.path.exists(SCHEMES_FOLDER):
        raise FileNotFoundError(
            f"Schemes folder not found: {SCHEMES_FOLDER}"
        )

    for file_name in os.listdir(SCHEMES_FOLDER):

        if file_name.endswith(".json"):

            file_path = os.path.join(
                SCHEMES_FOLDER,
                file_name
            )

            with open(
                file_path,
                "r",
                encoding="utf-8"
            ) as file:

                scheme_data = json.load(file)

                schemes.append(scheme_data)

    return schemes