from app import create_app
from database.db import get_db

app = create_app()
with app.app_context():
    db = get_db()
    collections = [col.id for col in db.collections()]
    print("Collections:", collections)
    
    users = db.collection("users").get()
    print("Users count:", len(users))
    for u in users:
        print(f"User ID/Email: {u.id}, Data: {u.to_dict()}")
