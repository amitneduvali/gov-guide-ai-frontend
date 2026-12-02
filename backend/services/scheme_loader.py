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

            try:
                with open(
                    file_path,
                    "r",
                    encoding="utf-8"
                ) as file:

                    scheme_data = json.load(file)
                    if not scheme_data.get("id"):
                        scheme_data["id"] = scheme_data.get("slug") or scheme_data.get("scheme_id")
                    if not scheme_data.get("slug"):
                        scheme_data["slug"] = scheme_data.get("id") or scheme_data.get("scheme_id")
                    schemes.append(scheme_data)

            except Exception as e:
                print("\n" + "=" * 60)
                print(f"ERROR LOADING FILE: {file_name}")
                print(f"FULL PATH: {file_path}")
                print(f"ERROR: {e}")
                print("=" * 60)
                raise

    print(f"\nSuccessfully loaded {len(schemes)} schemes.")
    return schemes