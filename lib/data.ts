import { Scheme } from "@/types/scheme"

export const schemes: Scheme[] = [
  {
    id: "pm-kisan",
    slug: "pm-kisan",
    name: "Pradhan Mantri Kisan Samman Nidhi",
    shortDescription: "Income support scheme providing direct financial assistance to eligible landholding farmer families across India.",
    overview: "Pradhan Mantri Kisan Samman Nidhi (PM-KISAN) is a Central Sector Scheme implemented by the Ministry of Agriculture and Farmers Welfare to provide income support to landholding farmer families. Eligible farmers receive ₹6,000 annually through Direct Benefit Transfer (DBT) to support agricultural inputs, crop health, and household needs.",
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
    ministry: "Ministry of Agriculture and Farmers Welfare",
    targetGroup: ["Farmers", "Landholding Farmer Families"],
    states: ["All India"],
    documents: [
      "Aadhaar Card",
      "Landholding Papers",
      "Bank Passbook",
      "Mobile Number"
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
    id: "ayushman-bharat-pmjay",
    slug: "ayushman-bharat-pmjay",
    name: "Ayushman Bharat - Pradhan Mantri Jan Arogya Yojana",
    shortDescription: "Health insurance coverage for economically vulnerable families for hospitalization.",
    overview: "Ayushman Bharat - Pradhan Mantri Jan Arogya Yojana (PM-JAY) provides cashless health insurance coverage of up to ₹5 lakh per family per year for secondary and tertiary hospitalization through empanelled hospitals across India.",
    eligibility: [
      "Families identified under SECC database",
      "No existing health insurance",
      "Annual income below Rs. 5 lakhs"
    ],
    benefits: [
      "Health coverage up to Rs. 5 lakhs per family",
      "Cashless treatment at empaneled hospitals",
      "Pre and post hospitalization expenses covered"
    ],
    category: "Healthcare",
    ministry: "Ministry of Health & Family Welfare",
    targetGroup: ["Poor Families", "Rural Households", "Urban Workers", "Vulnerable Families"],
    maxIncome: 500000,
    states: ["All India"],
    documents: [
      "Aadhaar Card",
      "Ration Card",
      "Identity Proof",
      "Address Proof"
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
    officialUrl: "https://pmjay.gov.in",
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
    id: "pradhan-mantri-mudra-yojana",
    slug: "pradhan-mantri-mudra-yojana",
    name: "Pradhan Mantri Mudra Yojana",
    shortDescription: "Micro-credit scheme providing collateral-free business loans to non-corporate and non-farm micro enterprises across India.",
    overview: "Pradhan Mantri Mudra Yojana (PMMY) is a flagship scheme of the Government of India that facilitates micro-credit up to ₹20 lakh to income-generating micro enterprises engaged in non-farm sectors such as manufacturing, trading, services, and allied agricultural activities including poultry, dairy, beekeeping and similar activities. Financial assistance is provided through eligible Member Lending Institutions (MLIs).",
    eligibility: [
      "Non-corporate micro enterprises",
      "Non-farm small/micro enterprises",
      "Proprietors, partners, small industries"
    ],
    benefits: [
      "Loans up to Rs. 20 lakhs under Tarun Plus",
      "Collateral-free credit",
      "Wide lending network of RRBs, MFIs, Banks"
    ],
    category: "Business",
    ministry: "Ministry of Finance",
    targetGroup: ["Entrepreneurs", "Small Business Owners", "Self Employed"],
    states: ["All India"],
    documents: [
      "Aadhaar Card",
      "PAN Card",
      "Business Registration",
      "Project Report",
      "Bank Statement"
    ],
    faq: [
      {
        question: "Is collateral required for Mudra loans?",
        answer: "Mudra loans are generally collateral-free, subject to lender guidelines."
      }
    ],
    officialUrl: "https://www.mudra.org.in/",
    lastVerified: "May 2026",
    schemeType: "Central Government",
    launchYear: "2015",
    applicationMode: "Hybrid",
    applyProcess: [
      { step: 1, title: "Choose Loan Category", description: "Select Shishu, Kishore, Tarun or Tarun Plus based on your funding requirement." },
      { step: 2, title: "Fill Business Info", description: "Provide business details, activity type, financial requirements and preferred lender." },
      { step: 3, title: "Upload Documents", description: "Upload identity proof, address proof, photographs and business-related documents." },
      { step: 4, title: "Verification & Disbursal", description: "Lender verifies eligibility, business viability and creditworthiness before sanctioning the loan." }
    ]
  },
  {
    id: "sukanya-samriddhi-yojana",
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
    id: "pradhan-mantri-ujjwala-yojana-2-0",
    slug: "pradhan-mantri-ujjwala-yojana-2-0",
    name: "Pradhan Mantri Ujjwala Yojana 2.0",
    shortDescription: "Free LPG connections to women from poor households for clean cooking fuel.",
    overview: "Pradhan Mantri Ujjwala Yojana 2.0 (PMUY) was launched by the Ministry of Petroleum and Natural Gas to provide free LPG connections to women from poor households. The scheme promotes clean cooking fuel and reduces health risks caused by traditional cooking methods using firewood, coal, and cow-dung cakes.",
    eligibility: [
      "Women from poor households",
      "No existing LPG connection",
      "Above 18 years of age"
    ],
    benefits: [
      "Free LPG connection & regulator",
      "First refill and stove provided",
      "EMI facility for refills"
    ],
    category: "Energy",
    ministry: "Ministry Of Petroleum and Natural Gas",
    targetGroup: ["Poor Families", "SC/ST Households", "BPL Women"],
    minAge: 18,
    states: ["All India"],
    documents: [
      "Aadhaar Card",
      "Ration Card",
      "Identity Proof",
      "Address Proof"
    ],
    faq: [
      {
        question: "Who is eligible for PMUY 2.0?",
        answer: "Adult women belonging to poor households with no existing LPG connection in their household."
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
    id: "national-scholarship-portal",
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
    ministry: "Government of India",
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
    id: "kisan-credit-card",
    slug: "kisan-credit-card",
    name: "Kisan Credit Card",
    shortDescription: "Timely and affordable credit support to farmers for agriculture and allied activities.",
    overview: "The Kisan Credit Card (KCC) Scheme was introduced to provide farmers with adequate and timely credit support for crop cultivation, post-harvest expenses, farm maintenance, allied activities, and investment needs through simplified banking procedures.",
    eligibility: [
      "Owner Cultivator Farmers",
      "Tenant Farmers or Share Croppers",
      "Self Help Groups (SHGs) of farmers"
    ],
    benefits: [
      "Effective interest rate of 4% per annum",
      "Prompt repayment incentive of 3%",
      "Interest subvention of 2%"
    ],
    category: "Agriculture",
    ministry: "Ministry Of Agriculture and Farmers Welfare",
    targetGroup: ["Farmers"],
    states: ["All India"],
    documents: [
      "Aadhaar Card",
      "Proof of Landholding",
      "Cropping Pattern Details",
      "Bank Account Details"
    ],
    faq: [
      {
        question: "What is the purpose of KCC?",
        answer: "To provide farmers with adequate and timely credit support under a single window with flexible and simplified procedures."
      }
    ],
    officialUrl: "https://www.myscheme.gov.in/schemes/kcc",
    lastVerified: "May 2026",
    schemeType: "Central Government",
    launchYear: "1998",
    applicationMode: "Hybrid",
    applyProcess: [
      { step: 1, title: "Visit Bank", description: "Visit the participating bank branch or apply online through their portal." },
      { step: 2, title: "Fill Details", description: "Provide personal, landholding, and cropping details on the application form." },
      { step: 3, title: "Submit KYC & Documents", description: "Attach Aadhaar, landholding proof, and cropping pattern certificates." },
      { step: 4, title: "Sanction & Disbursal", description: "The bank verifies details and issues the Kisan Credit Card upon approval." }
    ]
  },
  {
    id: "stand-up-india",
    slug: "stand-up-india",
    name: "Stand Up India",
    shortDescription: "Bank loans for SC/ST and women entrepreneurs for greenfield enterprises.",
    overview: "Stand-Up India Scheme facilitates bank loans between Rs. 10 lakh and Rs. 1 crore to at least one Scheduled Caste (SC) or Scheduled Tribe (ST) borrower and at least one woman borrower per bank branch for setting up a greenfield enterprise in manufacturing, services, or trading sectors.",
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
  isTyping?: boolean
  isStreaming?: boolean
  loadingText?: string
  metadata?: Record<string, unknown>
}

export interface ChatSession {
  id: string
  title: string
  messages: ChatMessage[]
  createdAt: Date
  updatedAt: Date
  isPinned?: boolean
  category?: string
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
