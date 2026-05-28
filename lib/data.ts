import { Scheme } from "@/types/scheme"

export const schemes: Scheme[] = [
  {
    id: "1",
    slug: "pm-kisan-samman-nidhi",
    name: "PM Kisan Samman Nidhi",
    shortDescription: "Financial assistance to farmers for agricultural needs and to supplement farm income.",
    overview: "Pradhan Mantri Kisan Samman Nidhi (PM-KISAN) is a Central Sector Scheme to provide income support to all landholding farmers' families in the country to enable them to take care of expenses related to agriculture and allied activities as well as domestic needs. Under the scheme, direct income support of ₹6,000 per annum is transferred directly into the bank accounts of small and marginal farmers.",
    eligibility: [
      "Small and marginal farmers",
      "Land ownership required",
      "Indian citizen"
    ],
    benefits: [
      "Rs. 6,000 per year in 3 installments",
      "Direct bank transfer",
      "No collateral required"
    ],
    category: "Agriculture",
    ministry: "Ministry of Agriculture",
    targetGroup: ["Farmers"],
    maxIncome: 200000,
    states: ["All India"],
    documents: [
      "Aadhaar Card",
      "Bank Account details linked to Aadhaar",
      "Land Ownership documents",
      "Income Certificate"
    ],
    faq: [
      {
        question: "How is the benefit amount disbursed?",
        answer: "The amount of Rs. 6000 is transferred directly into the bank accounts of the beneficiaries in three equal installments of Rs. 2000 each."
      },
      {
        question: "Do tenant farmers qualify?",
        answer: "No, currently the scheme is only for landholding farmer families."
      }
    ],
    officialUrl: "https://pmkisan.gov.in/",
    lastVerified: "May 2026",
    schemeType: "Central Government",
    launchYear: "2019",
    applicationMode: "Online",
    applyProcess: [
      { step: 1, title: "Prepare Documents", description: "Collect your Aadhaar card, land ownership records, and bank account details." },
      { step: 2, title: "Self Registration", description: "Visit the PM-Kisan official portal and click on 'New Farmer Registration'." },
      { step: 3, title: "Fill Details", description: "Enter your Aadhaar number, state, land details, and active bank account credentials." },
      { step: 4, title: "Submit and Verify", description: "Submit the application. State authorities will verify your land records and approve." }
    ]
  },
  {
    id: "2",
    slug: "ayushman-bharat-yojana",
    name: "Ayushman Bharat Yojana",
    shortDescription: "Health insurance coverage for economically vulnerable families for hospitalization.",
    overview: "Ayushman Bharat - Pradhan Mantri Jan Arogya Yojana (PM-JAY) is the largest health assurance scheme in the world which aims to provide a health cover of ₹5 lakhs per family per year for secondary and tertiary care hospitalization to over 12 crore poor and vulnerable families. PM-JAY is fully funded by the Government and cost of treatment is shared between Central and State Governments.",
    eligibility: [
      "BPL families",
      "No existing health insurance",
      "Annual income below Rs. 5 lakhs"
    ],
    benefits: [
      "Health coverage up to Rs. 5 lakhs per family",
      "Cashless treatment at empaneled hospitals",
      "Pre and post hospitalization expenses covered"
    ],
    category: "Healthcare",
    ministry: "Ministry of Health",
    targetGroup: ["BPL Families", "Senior Citizens"],
    maxIncome: 500000,
    states: ["All India"],
    documents: [
      "Aadhaar Card",
      "Ration Card",
      "SECC 2011 Name slip (if applicable)"
    ],
    faq: [
      {
        question: "Is there any age limit?",
        answer: "No, there is no cap on family size or age of family members."
      },
      {
        question: "Can I use it in private hospitals?",
        answer: "Yes, you can avail cashless treatment at any public or empaneled private hospital."
      }
    ],
    officialUrl: "https://pmjay.gov.in/",
    lastVerified: "May 2026",
    schemeType: "Central Government",
    launchYear: "2018",
    applicationMode: "Hybrid",
    applyProcess: [
      { step: 1, title: "Check Name in List", description: "Verify your family's eligibility on the PM-JAY portal or via SECC 2011 data." },
      { step: 2, title: "Visit Empaneled Hospital", description: "Go to any public or empaneled private hospital with your identity documents." },
      { step: 3, title: "Identify Ayushman Mitra", description: "Contact the Ayushman Mitra desk at the hospital to initiate the process." },
      { step: 4, title: "Get Cashless Treatment", description: "Upon successful verification, avail cashless treatment for covered medical procedures." }
    ]
  },
  {
    id: "3",
    slug: "pm-awas-yojana",
    name: "PM Awas Yojana",
    shortDescription: "Affordable housing for urban and rural poor with financial assistance for construction.",
    overview: "Pradhan Mantri Awas Yojana (PMAY) is an initiative by the Government of India in which affordable housing will be provided to the urban and rural poor. The scheme aims to achieve 'Housing for All' by providing financial assistance and interest subsidies on home loans to EWS, LIG, and MIG families.",
    eligibility: [
      "EWS/LIG category",
      "No pucca house in family",
      "First-time home buyers"
    ],
    benefits: [
      "Subsidy up to Rs. 2.67 lakhs",
      "Interest subsidy on home loans",
      "Support for house construction"
    ],
    category: "Housing",
    ministry: "Ministry of Housing",
    targetGroup: ["EWS", "LIG", "MIG"],
    maxIncome: 1800000,
    states: ["All India"],
    documents: [
      "Aadhaar Card",
      "Income Proof",
      "Property Documents",
      "Bank Account details"
    ],
    faq: [
      {
        question: "What is the maximum subsidy amount?",
        answer: "The maximum subsidy amount is up to Rs. 2.67 lakhs depending on your income category."
      }
    ],
    officialUrl: "https://pmaymis.gov.in/",
    lastVerified: "April 2026",
    schemeType: "Central Government",
    launchYear: "2015",
    applicationMode: "Online",
    applyProcess: [
      { step: 1, title: "Select Category", description: "Determine if you belong to EWS, LIG, or MIG category based on annual income." },
      { step: 2, title: "Online Registration", description: "Visit PMAY portal, select the application type, and enter Aadhaar details." },
      { step: 3, title: "Fill Application Form", description: "Provide detailed info regarding income, family members, address, and bank details." },
      { step: 4, title: "Submit & Track Status", description: "Submit your application and note the Application ID to track processing online." }
    ]
  },
  {
    id: "4",
    slug: "sukanya-samriddhi-yojana",
    name: "Sukanya Samriddhi Yojana",
    shortDescription: "Savings scheme for girl child education and marriage expenses with high interest rates.",
    overview: "Sukanya Samriddhi Yojana (SSY) is a small deposit scheme for the girl child launched as a part of the 'Beti Bachao Beti Padhao' campaign. It offers a highly attractive interest rate, tax exemptions under Section 80C, and guarantees financial security for a girl child's education and marriage.",
    eligibility: [
      "Girl child below 10 years",
      "Indian resident",
      "Only 2 accounts per family"
    ],
    benefits: [
      "High interest rate (currently 8.2%)",
      "Tax benefits under 80C",
      "Partial withdrawal allowed for education"
    ],
    category: "Education",
    ministry: "Ministry of Finance",
    targetGroup: ["Girl Child"],
    minAge: 0,
    maxAge: 10,
    states: ["All India"],
    documents: [
      "Birth Certificate of Girl Child",
      "Aadhaar Card of Parent/Guardian",
      "Address Proof"
    ],
    faq: [
      {
        question: "When does the account mature?",
        answer: "The account matures after 21 years from the date of opening or at the time of marriage of the girl after attaining 18 years of age."
      }
    ],
    officialUrl: "https://www.indiapost.gov.in/",
    lastVerified: "May 2026",
    schemeType: "Central Government",
    launchYear: "2015",
    applicationMode: "Offline",
    applyProcess: [
      { step: 1, title: "Obtain Form", description: "Get the SSY account opening form from a post office or participating commercial bank." },
      { step: 2, title: "Assemble Documents", description: "Gather the girl child's birth certificate and guardian's KYC documents." },
      { step: 3, title: "Deposit Initial Amount", description: "Fill out the form and submit it along with an initial minimum deposit of Rs. 250." },
      { step: 4, title: "Collect Passbook", description: "Receive the account passbook which will record all future deposits and interest earned." }
    ]
  },
  {
    id: "5",
    slug: "pm-ujjwala-yojana",
    name: "PM Ujjwala Yojana",
    shortDescription: "Free LPG connections to women from BPL households for clean cooking fuel.",
    overview: "Pradhan Mantri Ujjwala Yojana (PMUY) was launched by the Ministry of Petroleum and Natural Gas to provide clean cooking fuel like LPG to women from below poverty line (BPL) households, replacing unhealthy conventional cooking methods and ensuring smoke-free kitchens.",
    eligibility: [
      "Women from BPL households",
      "No existing LPG connection",
      "Above 18 years of age"
    ],
    benefits: [
      "Free LPG connection",
      "First refill and stove provided",
      "EMI facility for refills"
    ],
    category: "Energy",
    ministry: "Ministry of Petroleum",
    targetGroup: ["BPL Women"],
    minAge: 18,
    states: ["All India"],
    documents: [
      "BPL Ration Card",
      "Aadhaar Card",
      "Recent Passport Size Photograph",
      "Bank Account details"
    ],
    faq: [
      {
        question: "Who can apply?",
        answer: "Any adult woman belonging to a BPL household who does not have an LPG connection in her household."
      }
    ],
    officialUrl: "https://www.pmuy.gov.in/",
    lastVerified: "March 2026",
    schemeType: "Central Government",
    launchYear: "2016",
    applicationMode: "Hybrid",
    applyProcess: [
      { step: 1, title: "Visit Distributor", description: "Visit the nearest LPG distributor (Indane, HP, or Bharat Gas) or apply online." },
      { step: 2, title: "Fill Form", description: "Provide the application form detailing Aadhaar, BPL Ration Card, and bank details." },
      { step: 3, title: "Submit KYC", description: "Distributor performs KYC verification and deduplication check across oil companies." },
      { step: 4, title: "Receive Connection", description: "Once approved, receive a free LPG cylinder, regulator, and stove (with EMI options)." }
    ]
  },
  {
    id: "6",
    slug: "national-scholarship-portal",
    name: "National Scholarship Portal",
    shortDescription: "Centralized portal for various scholarships for students from different categories.",
    overview: "The National Scholarship Portal (NSP) is a digital platform that brings together a wide range of scholarships offered by the Central Government, State Governments, and Union Territories, providing a single simplified application process for students across various education levels.",
    eligibility: [
      "Students enrolled in recognized institutions",
      "Category-specific income criteria",
      "Minimum attendance requirements"
    ],
    benefits: [
      "Scholarship amounts vary by scheme",
      "Direct benefit transfer",
      "Support for tuition and maintenance"
    ],
    category: "Education",
    ministry: "Ministry of Education",
    targetGroup: ["Students", "SC/ST/OBC"],
    states: ["All India"],
    documents: [
      "Aadhaar Card",
      "Educational Certificates",
      "Income Certificate",
      "Caste Certificate (if applicable)"
    ],
    faq: [
      {
        question: "Can I apply for multiple scholarships?",
        answer: "No, a student can typically only receive benefits from one government scholarship scheme at a time."
      }
    ],
    officialUrl: "https://scholarships.gov.in/",
    lastVerified: "May 2026",
    schemeType: "Central Government",
    launchYear: "2015",
    applicationMode: "Online",
    applyProcess: [
      { step: 1, title: "Register as New User", description: "Visit NSP portal and register with your school/college enrollment data and Aadhaar." },
      { step: 2, title: "Log In and Apply", description: "Use the generated Application ID to log in and select the relevant scholarship scheme." },
      { step: 3, title: "Upload Certificates", description: "Upload your income certificate, caste certificate, and academic marks sheets." },
      { step: 4, title: "Institute Verification", description: "Submit application; it will be verified online by your school/college first, then district officer." }
    ]
  },
  {
    id: "7",
    slug: "atal-pension-yojana",
    name: "Atal Pension Yojana",
    shortDescription: "Pension scheme for unorganized sector workers with guaranteed pension after 60.",
    overview: "Atal Pension Yojana (APY) is a government-backed pension scheme in India targeted at the unorganized sector. It provides a guaranteed minimum pension of Rs. 1,000 to Rs. 5,000 per month after attaining 60 years of age, depending on the contributions, which vary by age at registration.",
    eligibility: [
      "Age between 18-40 years",
      "Bank account with Aadhaar",
      "Not an income tax payer"
    ],
    benefits: [
      "Guaranteed pension Rs. 1000-5000 per month",
      "Government co-contribution",
      "Spouse continuation benefit"
    ],
    category: "Pension",
    ministry: "Ministry of Finance",
    targetGroup: ["Unorganized Workers"],
    minAge: 18,
    maxAge: 40,
    states: ["All India"],
    documents: [
      "Aadhaar Card",
      "Savings Bank Account",
      "Mobile Number"
    ],
    faq: [
      {
        question: "What happens if I delay my contribution?",
        answer: "A nominal penalty is charged for delayed contributions depending on the contribution amount."
      }
    ],
    officialUrl: "https://npscra.nsdl.co.in/",
    lastVerified: "April 2026",
    schemeType: "Central Government",
    launchYear: "2015",
    applicationMode: "Hybrid",
    applyProcess: [
      { step: 1, title: "Visit Branch Bank", description: "Visit the bank where you hold a savings account (or apply via NetBanking)." },
      { step: 2, title: "Fill APY Form", description: "Complete the APY application form, providing your Aadhaar and mobile number." },
      { step: 3, title: "Choose Pension Slab", description: "Select the desired monthly pension amount (Rs. 1,000 to Rs. 5,000) and contribution frequency." },
      { step: 4, title: "Enable Auto-Debit", description: "Ensure sufficient balance in your bank account for automatic monthly pension contribution debit." }
    ]
  },
  {
    id: "8",
    slug: "stand-up-india",
    name: "Stand Up India",
    shortDescription: "Bank loans for SC/ST and women entrepreneurs for greenfield enterprises.",
    overview: "Stand Up India Scheme facilitates bank loans between Rs. 10 lakh and Rs. 1 crore to at least one Scheduled Caste (SC) or Scheduled Tribe (ST) borrower and at least one woman borrower per bank branch for setting up a greenfield enterprise in manufacturing, services, or trading sectors.",
    eligibility: [
      "SC/ST or women entrepreneurs",
      "Above 18 years",
      "For greenfield projects only"
    ],
    benefits: [
      "Loans from Rs. 10 lakhs to Rs. 1 crore",
      "Composite loan for trading/services",
      "Margin money support"
    ],
    category: "Business",
    ministry: "Ministry of Finance",
    targetGroup: ["Women", "SC/ST"],
    minAge: 18,
    states: ["All India"],
    documents: [
      "Aadhaar Card",
      "Caste Certificate (for SC/ST)",
      "Project Report",
      "Identity Proof"
    ],
    faq: [
      {
        question: "Is this loan available for existing businesses?",
        answer: "No, this is strictly for greenfield (new) enterprises in manufacturing, services, or trading sectors."
      }
    ],
    officialUrl: "https://www.standupmitra.in/",
    lastVerified: "May 2026",
    schemeType: "Central Government",
    launchYear: "2016",
    applicationMode: "Online",
    applyProcess: [
      { step: 1, title: "Access Stand Up Portal", description: "Register on the Stand-Up Mitra portal and complete the initial eligibility check." },
      { step: 2, title: "Draft Project Report", description: "Develop a detailed business project report including cost estimates and market details." },
      { step: 3, title: "Submit Bank Application", description: "Apply online or visit a partner bank branch with the project report and required KYC." },
      { step: 4, title: "Loan Disbursement", description: "The bank assesses the project, approves the loan, and disburses the credit with margin money support." }
    ]
  }
]

export const states = [
  "All India",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh"
]

export const categories = [
  "General",
  "OBC",
  "SC",
  "ST",
  "EWS",
  "Minority"
]

export const occupations = [
  "Student",
  "Employed",
  "Self-Employed",
  "Farmer",
  "Business Owner",
  "Homemaker",
  "Retired",
  "Unemployed"
]

export const educationLevels = [
  "No Formal Education",
  "Primary School",
  "Middle School",
  "High School",
  "Higher Secondary",
  "Graduate",
  "Post Graduate",
  "Doctorate"
]

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

export interface ChatSession {
  id: string
  title: string
  messages: ChatMessage[]
  createdAt: Date
  updatedAt: Date
}

export const sampleChatHistory: ChatSession[] = [
  {
    id: "1",
    title: "Farmer Scheme Inquiry",
    messages: [],
    createdAt: new Date("2024-01-15"),
    updatedAt: new Date("2024-01-15")
  },
  {
    id: "2",
    title: "Education Scholarships",
    messages: [],
    createdAt: new Date("2024-01-14"),
    updatedAt: new Date("2024-01-14")
  },
  {
    id: "3",
    title: "Housing Benefits Query",
    messages: [],
    createdAt: new Date("2024-01-12"),
    updatedAt: new Date("2024-01-12")
  }
]
