from sqlalchemy.orm import Session

from .models import HCP


SEED_HCPS = [
    {"name": "Dr. Meera Shah", "specialty": "Cardiologist", "territory": "Mumbai Central", "potential": "High"},
    {"name": "Dr. Arjun Menon", "specialty": "Diabetologist", "territory": "Bengaluru East", "potential": "Medium"},
    {"name": "Dr. Kavya Rao", "specialty": "Dermatologist", "territory": "Hyderabad North", "potential": "High"},
    {"name": "Dr. Nikhil Iyer", "specialty": "Pulmonologist", "territory": "Chennai South", "potential": "Medium"},
]


def seed_hcps(db: Session) -> None:
    for item in SEED_HCPS:
        exists = db.query(HCP).filter(HCP.name == item["name"]).first()
        if not exists:
            db.add(HCP(**item))
    db.commit()

