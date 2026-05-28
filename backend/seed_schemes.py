import os
from database.db import get_db, init_db
from models.scheme_model import SchemeModel

# List of 12 highly detailed structured schemes
schemes_data = [
    {
        "scheme_name": "PM YASASVI Scholarship",
        "description": "Pre-matric and Post-matric scholarship for OBC, EBC, and DNT students to pursue higher education.",
        "eligibility": "OBC/EBC/DNT students; Family income <= ₹2.5 lakh; Class 9 or Class 11 students.",
        "benefits": "₹4,000 to ₹20,000 per year depending on class and course.",
        "category": ["Student", "Education"],
        "gender": ["All"],
        "state": ["All"],
        "income_limit": 250000,
        "social_categories": ["OBC", "EBC", "DNT"],
        "education_levels": ["Secondary", "Intermediate"],
        "required_documents": "Income Certificate, Caste Certificate, Aadhar, Bank Passbook, Previous Year Marksheet.",
        "official_link": "https://yet.nta.ac.in/",
        "keywords": ["yasasvi", "scholarship", "obc", "ebc", "dnt", "student", "education"],
        "priority_score": 9
    },
    {
        "scheme_name": "National Scholarship Portal (NSP) schemes",
        "description": "A centralized portal offering various Central and State Government scholarships for minorities, SC/ST, and OBCs.",
        "eligibility": "Minority communities, SC/ST/OBC students; family income limit typically <= ₹2.5 lakh.",
        "benefits": "Financial assistance covering tuition fees, maintenance allowance, and hostel fees.",
        "category": ["Student", "Education"],
        "gender": ["All"],
        "state": ["All"],
        "income_limit": 250000,
        "social_categories": ["SC", "ST", "OBC", "Minority"],
        "education_levels": ["Secondary", "Intermediate", "Graduation", "Post Graduation"],
        "required_documents": "Aadhar, Domicile, Income Certificate, Caste Certificate, Fee Receipt, Bank Details.",
        "official_link": "https://scholarships.gov.in/",
        "keywords": ["scholarship", "student", "nsp", "minority", "sc", "st", "obc", "education"],
        "priority_score": 8
    },
    {
        "scheme_name": "EWS Scholarship",
        "description": "Financial assistance for Economically Weaker Section (EWS) general category students.",
        "eligibility": "General category; Family income <= ₹8 lakh per annum; not covered under SC/ST/OBC quotas.",
        "benefits": "Fee waiver, stipends, and educational grants depending on the state and course.",
        "category": ["Student", "Education"],
        "gender": ["All"],
        "state": ["All"],
        "income_limit": 800000,
        "social_categories": ["EWS", "General"],
        "education_levels": ["Secondary", "Intermediate", "Graduation", "Post Graduation"],
        "required_documents": "EWS Certificate, Income Certificate, Aadhar, Marksheets.",
        "official_link": "https://scholarships.gov.in/",
        "keywords": ["scholarship", "student", "ews", "general", "education"],
        "priority_score": 7
    },
    {
        "scheme_name": "PMEGP (Prime Minister's Employment Generation Programme)",
        "description": "Credit-linked subsidy program to generate employment through micro-enterprises.",
        "eligibility": "Individuals > 18 years; at least 8th standard pass for projects costing > ₹10 lakh (manufacturing) or > ₹5 lakh (service).",
        "benefits": "Subsidy of 15% to 35% on project cost. Maximum project cost ₹50 lakh (manufacturing) and ₹20 lakh (service).",
        "category": ["Business", "Loan"],
        "gender": ["All"],
        "state": ["All"],
        "income_limit": 99999999,
        "social_categories": ["All"],
        "education_levels": ["All"],
        "required_documents": "Project Report, Aadhar, PAN, Caste Certificate (if applicable), Education Certificate.",
        "official_link": "https://www.kviconline.gov.in/pmegpeportal/",
        "keywords": ["loan", "business", "entrepreneur", "subsidy", "employment", "pmegp"],
        "priority_score": 8
    },
    {
        "scheme_name": "Sukanya Samriddhi Yojana",
        "description": "A small savings scheme designed to meet the education and marriage expenses of a girl child.",
        "eligibility": "Parents/guardians of a girl child aged below 10 years. Maximum two accounts per family.",
        "benefits": "High interest rate (approx 8.2%); Tax benefits under Section 80C; matures after 21 years or marriage after 18.",
        "category": ["Finance", "Savings"],
        "gender": ["Female"],
        "state": ["All"],
        "income_limit": 99999999,
        "social_categories": ["All"],
        "education_levels": ["All"],
        "required_documents": "Girl Child Birth Certificate, Parent's Aadhar, PAN, Address Proof.",
        "official_link": "https://www.indiapost.gov.in/",
        "keywords": ["savings", "girl", "child", "sukanya", "marriage", "savings account"],
        "priority_score": 9
    },
    {
        "scheme_name": "Startup India",
        "description": "Initiative to nurture innovation and startups, driving economic growth and job creation.",
        "eligibility": "Private Limited Company, LLP, or Registered Partnership; < 10 years old; annual turnover < ₹100 crore.",
        "benefits": "Tax exemptions for 3 years, self-certification, patent fast-tracking, funding opportunities.",
        "category": ["Business", "Startup"],
        "gender": ["All"],
        "state": ["All"],
        "income_limit": 99999999,
        "social_categories": ["All"],
        "education_levels": ["All"],
        "required_documents": "Certificate of Incorporation, Startup Pitch Deck, PAN, Director Details.",
        "official_link": "https://www.startupindia.gov.in/",
        "keywords": ["startup", "business", "tax exemption", "funding", "innovation"],
        "priority_score": 8
    },
    {
        "scheme_name": "Stand-Up India",
        "description": "Facilitates bank loans for setting up greenfield enterprises by SC/ST and women entrepreneurs.",
        "eligibility": "SC/ST or Women entrepreneurs > 18 years; first-time venture (greenfield project).",
        "benefits": "Bank loans between ₹10 lakh and ₹1 Crore.",
        "category": ["Business", "Loan"],
        "gender": ["Female", "All"],
        "state": ["All"],
        "income_limit": 99999999,
        "social_categories": ["SC", "ST", "All"],
        "education_levels": ["All"],
        "required_documents": "Identity Proof, Project Report, Lease Agreement, Caste/Gender Proof.",
        "official_link": "https://www.standupmitra.in/",
        "keywords": ["loan", "business", "sc", "st", "women", "entrepreneur", "startup"],
        "priority_score": 8
    },
    {
        "scheme_name": "Skill India (PMKVY)",
        "description": "Aims to train Indian youth in industry-relevant skills to secure a better livelihood.",
        "eligibility": "Unemployed youth, school/college dropouts; Indian nationality.",
        "benefits": "Free skill training, certification, and placement assistance.",
        "category": ["Skill Development", "Unemployed"],
        "gender": ["All"],
        "state": ["All"],
        "income_limit": 99999999,
        "social_categories": ["All"],
        "education_levels": ["All"],
        "required_documents": "Aadhar, Bank Account, Academic Records (if any).",
        "official_link": "https://www.pmkvyofficial.org/",
        "keywords": ["training", "skill", "unemployed", "placement", "pmkvy", "jobless"],
        "priority_score": 7
    },
    {
        "scheme_name": "Digital India",
        "description": "Flagship program to transform India into a digitally empowered society and knowledge economy.",
        "eligibility": "All citizens can access services; specific schemes within have separate criteria.",
        "benefits": "Access to broadband, e-Governance services, digital literacy, and e-Kranti.",
        "category": ["Technology", "Infrastructure"],
        "gender": ["All"],
        "state": ["All"],
        "income_limit": 99999999,
        "social_categories": ["All"],
        "education_levels": ["All"],
        "required_documents": "Aadhar (for specific portal access).",
        "official_link": "https://digitalindia.gov.in/",
        "keywords": ["digital", "internet", "services", "e-governance"],
        "priority_score": 6
    },
    {
        "scheme_name": "Ayushman Bharat (PM-JAY)",
        "description": "World's largest health insurance scheme fully financed by the government.",
        "eligibility": "Families listed in the SECC 2011 database; low-income criteria.",
        "benefits": "Health cover of ₹5 lakhs per family per year for secondary and tertiary care hospitalization.",
        "category": ["Health", "Insurance"],
        "gender": ["All"],
        "state": ["All"],
        "income_limit": 120000,
        "social_categories": ["All"],
        "education_levels": ["All"],
        "required_documents": "Ration Card, Aadhar, PMJAY Golden Card/SECC ID.",
        "official_link": "https://pmjay.gov.in/",
        "keywords": ["health", "insurance", "hospital", "medical", "treatment", "pmjay"],
        "priority_score": 10
    },
    {
        "scheme_name": "PM Kisan Samman Nidhi",
        "description": "Income support scheme for all landholding farmer families.",
        "eligibility": "Farmer families owning cultivable land; not institutional landholders or income tax payers.",
        "benefits": "₹6,000 per year transferred in three equal installments of ₹2,000 directly to bank accounts.",
        "category": ["Agriculture", "Farmer"],
        "gender": ["All"],
        "state": ["All"],
        "income_limit": 99999999,
        "social_categories": ["All"],
        "education_levels": ["All"],
        "required_documents": "Land Ownership Records, Aadhar, Bank Account linked to Aadhar.",
        "official_link": "https://pmkisan.gov.in/",
        "keywords": ["farmer", "kisan", "land", "agriculture", "income support"],
        "priority_score": 9
    },
    {
        "scheme_name": "Pradhan Mantri Mudra Yojana (Mudra Loan)",
        "description": "Loans to micro and small enterprises for income-generating activities.",
        "eligibility": "Any Indian citizen with a business plan for non-farm income generating activity (trading, manufacturing, services).",
        "benefits": "Collateral-free loans up to ₹10 lakh (Shishu: up to ₹50K, Kishore: ₹50K-₹5L, Tarun: ₹5L-₹10L).",
        "category": ["Business", "Loan"],
        "gender": ["All"],
        "state": ["All"],
        "income_limit": 99999999,
        "social_categories": ["All"],
        "education_levels": ["All"],
        "required_documents": "Aadhar, PAN, Business Proof, Bank Statement.",
        "official_link": "https://www.mudra.org.in/",
        "keywords": ["loan", "mudra", "business", "small business", "micro finance"],
        "priority_score": 8
    }
]

def run_seed():
    print("Connecting to database...")
    init_db()
    db = get_db()
    
    from database.db import MockDB
    is_mock = isinstance(db, MockDB)
    
    collection = SchemeModel.get_collection()
    
    print("Clearing old schemes...")
    if is_mock:
        print("Running in Mock Mode. Skipping physical DB deletion.")
    else:
        try:
            docs = collection.stream()
            deleted_count = 0
            for doc in docs:
                doc.reference.delete()
                deleted_count += 1
            print(f"Deleted {deleted_count} old schemes.")
        except Exception as e:
            print(f"Error deleting Firestore schemes: {e}")
    
    print(f"Inserting {len(schemes_data)} schemes...")
    if is_mock:
        print("Running in Mock Mode. Skipping physical DB insertion.")
        inserted_ids = [f"mock_id_{i}" for i in range(len(schemes_data))]
    else:
        inserted_ids = []
        try:
            for scheme in schemes_data:
                ref = collection.document()
                ref.set(scheme)
                inserted_ids.append(ref.id)
            print(f"Successfully inserted {len(inserted_ids)} schemes into Firestore!")
        except Exception as e:
            print(f"Error inserting Firestore schemes: {e}")

if __name__ == "__main__":
    run_seed()
