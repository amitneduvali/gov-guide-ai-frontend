import os
import sys

# Add the backend directory to sys.path so we can import from config and database
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from database.db import get_db, init_db

# Mock app to initialize DB connection
class MockApp:
    pass

init_db(MockApp())

dummy_schemes = [
    {
        "scheme_name": "PM Kisan Samman Nidhi",
        "description": "An initiative by the government of India in which all farmers will get up to ₹6,000 per year as minimum income support.",
        "eligibility": "Small and marginal farmers having cultivable land up to 2 hectares.",
        "benefits": "₹6000 per year in three equal installments.",
        "required_documents": ["Aadhaar Card", "Bank Account Details", "Land Holding Papers"],
        "application_process": "Apply through PM Kisan portal or local Common Service Centres (CSCs).",
        "state": "All India",
        "category": "Agriculture",
        "official_link": "https://pmkisan.gov.in/",
        "requirements": {
            "state": "All India",
            "occupation": "Farmer",
            "max_land_hectares": 2
        }
    },
    {
        "scheme_name": "Pradhan Mantri Awas Yojana (PMAY)",
        "description": "Aimed at providing affordable housing to the urban poor with a target of building 20 million affordable houses.",
        "eligibility": "Economically Weaker Section (EWS), Low Income Group (LIG), and Middle Income Group (MIG).",
        "benefits": "Credit linked subsidy on home loans.",
        "required_documents": ["Aadhaar Card", "Income Proof", "Property Documents"],
        "application_process": "Apply online at PMAY portal or through affiliated banks.",
        "state": "All India",
        "category": "Housing",
        "official_link": "https://pmaymis.gov.in/",
        "requirements": {
            "state": "All India",
            "max_income": 1800000
        }
    },
    {
        "scheme_name": "Sukanya Samriddhi Yojana",
        "description": "A small deposit scheme for the girl child launched as a part of the 'Beti Bachao Beti Padhao' campaign.",
        "eligibility": "Parents or legal guardians of a girl child up to 10 years of age.",
        "benefits": "High interest rate and tax benefits under section 80C.",
        "required_documents": ["Birth Certificate of Girl Child", "Identity & Address proof of parent"],
        "application_process": "Open an account in any post office or authorized commercial bank.",
        "state": "All India",
        "category": "Women and Child",
        "official_link": "https://www.nsiindia.gov.in/",
        "requirements": {
            "state": "All India",
            "gender": "Female",
            "max_age": 10
        }
    },
    {
        "scheme_name": "Ayushman Bharat",
        "description": "National Public Health Insurance Fund of the Government of India that aims to provide free access to health insurance coverage for low income earners in the country.",
        "eligibility": "Families identified by the Socio-Economic Caste Census (SECC).",
        "benefits": "Health cover of ₹5 lakhs per family per year for secondary and tertiary care hospitalization.",
        "required_documents": ["Ration Card", "Aadhaar Card", "SECC verification"],
        "application_process": "Visit an empaneled hospital or Ayushman Bharat portal to check eligibility.",
        "state": "All India",
        "category": "Health",
        "official_link": "https://pmjay.gov.in/",
        "requirements": {
            "state": "All India",
            "category": ["EWS", "BPL"]
        }
    },
    {
        "scheme_name": "Pradhan Mantri Mudra Yojana",
        "description": "A scheme to provide loans up to ₹10 Lakh to the non-corporate, non-farm small/micro enterprises.",
        "eligibility": "Any Indian Citizen who has a business plan for a non-farm sector income generating activity such as manufacturing, processing, trading or service sector.",
        "benefits": "Collateral-free loans up to ₹10 lakhs under Shishu, Kishore, and Tarun categories.",
        "required_documents": ["Identity Proof", "Business Plan", "Address Proof"],
        "application_process": "Apply at banks, NBFCs, or MFIs.",
        "state": "All India",
        "category": "Business",
        "official_link": "https://www.mudra.org.in/",
        "requirements": {
            "state": "All India",
            "min_age": 18
        }
    },
    {
        "scheme_name": "Startup India",
        "description": "An initiative to build a strong eco-system for nurturing innovation and Startups in the country.",
        "eligibility": "Private limited company, registered partnership firm or limited liability partnership incorporated in India, not older than 10 years, with annual turnover not exceeding ₹100 crore.",
        "benefits": "Tax exemptions, self-certification compliance, fast-track patent processing.",
        "required_documents": ["Certificate of Incorporation", "Details of Directors", "Pitch Deck/Business Plan"],
        "application_process": "Register on the Startup India portal.",
        "state": "All India",
        "category": "Business",
        "official_link": "https://www.startupindia.gov.in/",
        "requirements": {
            "state": "All India",
            "occupation": "Entrepreneur"
        }
    }
]

def seed_db():
    db = get_db()
    schemes_col = db.schemes
    
    print("Clearing existing schemes...")
    schemes_col.delete_many({})
    
    print(f"Inserting {len(dummy_schemes)} dummy schemes...")
    schemes_col.insert_many(dummy_schemes)
    
    print("Database seeding completed successfully!")

if __name__ == "__main__":
    seed_db()
