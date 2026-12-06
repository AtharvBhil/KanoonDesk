/**
 * Legal Knowledge Base & Presets for AIML-05: AI Legal Assistant
 * Contains curated legal acts, citizen scenarios, jargon dictionary,
 * and pre-computed fallback intelligence for instant demonstration.
 */

export const LEGAL_DISCLAIMER_TEXT =
  "This tool is for informational and educational awareness only and does not " +
  "constitute formal legal advice. Neither the AI nor the platform creates an " +
  "attorney-client relationship. Please consult a licensed advocate for actionable legal matters.";

export interface CitizenScenario {
  id: string;
  title: string;
  category: string;
  icon: string;
  description: string;
  relevant_acts: string[];
  key_sections: string[];
  step_by_step_procedure: string[];
  required_documents: string[];
  authorities_portals: string[];
  limitation_period: string;
}

export const CITIZEN_SCENARIOS: CitizenScenario[] = [
  {
    id: "deposit_refund",
    title: "Landlord Refusing to Return Rental Security Deposit",
    category: "Rental & Property Law",
    icon: "🏠",
    description:
      "Tenant vacated premises peacefully after giving due 1-month notice, but landlord is making unreasonable deductions for repainting and refusing to refund ₹60,000 security deposit.",
    relevant_acts: [
      "Model Tenancy Act / State Rent Control Act",
      "Indian Contract Act, 1872 (Section 73 - Breach of Contract)",
      "Specific Relief Act, 1963",
    ],
    key_sections: [
      "Model Tenancy Act - Section on Security Deposit Refund within stipulated period",
      "Indian Contract Act 1872 - Section 73 (Compensation for loss or damage caused by breach of contract)",
    ],
    step_by_step_procedure: [
      "Step 1: Document Evidence — Gather the signed Tenancy Agreement, rent payment receipts, handover message/email, move-out photos/videos showing condition of premises.",
      "Step 2: Written Demand Notice — Send an email or formal registered letter demanding refund within 7-15 days as stipulated in the agreement, referencing that normal wear and tear cannot be deducted.",
      "Step 3: Formal Legal Notice — If unresponsive after 15 days, have an advocate issue a formal Legal Notice giving a final 15 days window with notice of civil lawsuit and interest claims.",
      "Step 4: File Complaint Before Rent Authority / Small Causes Court — Approach the local Rent Authority / Rent Tribunal under the State Tenancy Act or file a Summary Civil Suit (Order 37 CPC) for recovery of money with interest.",
    ],
    required_documents: [
      "Original or signed copy of the Lease/Rental Agreement",
      "Bank transaction statements showing transfer of initial security deposit",
      "Proof of vacating notice (Email/WhatsApp/Letter) sent 1 month prior",
      "Key handover confirmation & photographic proof of property condition",
      "Written correspondence/chats requesting refund",
    ],
    authorities_portals: [
      "Local District Rent Court / Rent Authority",
      "District Consumer Disputes Redressal Commission (if landlord is a commercial co-living/service provider)",
      "District Civil Court (Summary Suit under Order XXXVII CPC)",
    ],
    limitation_period:
      "3 years from the date the refund became due (Article 113, Limitation Act 1963).",
  },
  {
    id: "consumer_defective_goods",
    title: "Defective Product Received from E-commerce Seller / Brand",
    category: "Consumer Protection",
    icon: "📱",
    description:
      "Purchased an electronic laptop/smartphone for ₹45,000 online. Item arrived dead-on-arrival or malfunctioning within warranty, and seller/brand rejects replacement or refund.",
    relevant_acts: [
      "Consumer Protection Act, 2019",
      "Consumer Protection (E-Commerce) Rules, 2020",
      "Sale of Goods Act, 1930",
    ],
    key_sections: [
      "CPA 2019 Section 2(7) - Consumer definition including e-commerce transactions",
      "CPA 2019 Section 2(10) & 2(11) - Defect in goods & Deficiency in services",
      "CPA 2019 Section 2(47) - Unfair Trade Practice (refusal to refund/replace)",
      "CPA 2019 Section 35 - Filing complaint in District Commission where consumer resides",
      "CPA 2019 Section 86 - Strict liability of e-commerce product seller",
    ],
    step_by_step_procedure: [
      "Step 1: Preserve Digital Evidence — Keep order invoice, delivery box packaging, serial numbers, photographs/videos of defects, and customer support ticket IDs.",
      "Step 2: Escalation to Grievance Officer — Submit a formal complaint to the Grievance Officer of the e-commerce company as mandated under E-Commerce Rules 2020 (must acknowledge within 48 hrs and resolve in 1 month).",
      "Step 3: Register Grievance on National Consumer Helpline (NCH) — Call toll-free 1915 or lodge complaint on consumerhelpline.gov.in (NCH acts as pre-litigation ombudsman).",
      "Step 4: Issue Formal Legal Notice — Send a 15-day notice demanding full refund + compensation for mental harassment.",
      "Step 5: File Online Consumer Complaint via e-Daakhil — If unresolved, file an e-complaint on edaakhil.nic.in in the District Consumer Commission having jurisdiction over your residential area.",
    ],
    required_documents: [
      "Tax Invoice / Order receipt with Order ID and date",
      "Photographs and unboxing video showing the defect",
      "Service Center job sheet or denial certificate (if inspected)",
      "Complete email correspondence & grievance ticket transcripts",
      "Copy of legal notice and postal/email proof of delivery",
    ],
    authorities_portals: [
      "National Consumer Helpline (NCH) Portal: https://consumerhelpline.gov.in (Call: 1915)",
      "e-Daakhil Online Consumer Filing: https://edaakhil.nic.in",
      "District Consumer Disputes Redressal Commission (DCDRC)",
    ],
    limitation_period:
      "2 years from the date on which the cause of action arose (Section 69, CPA 2019).",
  },
  {
    id: "delayed_rti",
    title: "Government Department Not Responding to RTI Application",
    category: "Right to Information",
    icon: "🏛️",
    description:
      "Citizen filed an RTI application seeking municipal expenditure details or examination answer key. Over 35 days have passed with no response from the Public Information Officer (PIO).",
    relevant_acts: ["Right to Information Act, 2005"],
    key_sections: [
      "RTI Act Section 7(1) - 30 days mandatory time limit for information disposal",
      "RTI Act Section 7(2) - Deemed refusal of request upon expiry of 30 days",
      "RTI Act Section 7(6) - Obligation to provide information FREE OF CHARGE if delayed",
      "RTI Act Section 19(1) - First Appeal within 30 days to First Appellate Authority (FAA)",
      "RTI Act Section 20(1) - Penalty of ₹250/day up to ₹25,000 on delinquent PIO",
    ],
    step_by_step_procedure: [
      "Step 1: Check Timeline — Count 30 days from the date the PIO received the application (or 35 days if submitted to an Assistant PIO). Note that 48-hour limit applies for life/liberty.",
      "Step 2: File First Appeal under Section 19(1) — Submit the First Appeal to the designated First Appellate Authority (FAA) of the department citing Section 7(2) 'Deemed Refusal'. Must be filed within 30 days from expiry of the deadline. No appeal fee is charged in central ministries.",
      "Step 3: First Appeal Hearing — The FAA must dispose of the appeal within 30 days (extendable up to 45 days with written reasons).",
      "Step 4: File Second Appeal / Penalty Complaint under Section 19(3) & 20 — If FAA fails to decide within 45 days or upholds unreasonable denial, file a Second Appeal to the Central Information Commission (CIC) or State Information Commission (SIC) within 90 days, explicitly requesting imposition of daily penalty on the PIO.",
    ],
    required_documents: [
      "Copy of original RTI Application (Form A) with date",
      "Proof of payment of ₹10 application fee (IPO, Demand Draft, or online receipt)",
      "Postal tracking acknowledgment or online RTI registration slip",
      "Copy of any interim communication received, if any",
      "First Appeal memorandum setting out facts and grounds",
    ],
    authorities_portals: [
      "RTI Online Portal (Central Government): https://rtionline.gov.in",
      "State RTI Portals (e.g., Maharti, RTI Karnataka, Delhi RTI)",
      "Central Information Commission (CIC): https://cic.gov.in",
      "Respective State Information Commission (SIC)",
    ],
    limitation_period:
      "First Appeal: 30 days from date reply was due. Second Appeal: 90 days from First Appeal order.",
  },
  {
    id: "cyber_financial_fraud",
    title: "Victim of Online UPI / Bank Phishing / OTP Cyber Fraud",
    category: "Cyber Crime & Financial Fraud",
    icon: "💳",
    description:
      "Citizen was tricked by a fraudulent caller impersonating a bank official or utility company, resulting in unauthorized debit of ₹50,000 via UPI / net banking.",
    relevant_acts: [
      "Information Technology Act, 2000 (Sections 43, 66, 66C, 66D)",
      "Reserve Bank of India (RBI) Circular on Customer Protection (Zero/Limited Liability in Unauthorized Electronic Transactions)",
      "Bharatiya Nyaya Sanhita, 2023 / Indian Penal Code (Cheating & Fraud)",
    ],
    key_sections: [
      "IT Act 2000 Section 66D - Cheating by personation by using computer resource",
      "IT Act 2000 Section 66C - Identity theft & unauthorized password/credential use",
      "RBI Circular DBR.No.Leg.BC.78/09.07.005/2017-18 - Zero liability if notified within 3 working days where fraud is due to third-party breach",
    ],
    step_by_step_procedure: [
      "Step 1: ACT IMMEDIATELY (Golden Hour) — Call National Cyber Crime Helpline '1930' immediately. The Citizen Financial Cyber Fraud Reporting System alerts banks to freeze recipient intermediary wallets/accounts.",
      "Step 2: Block Accounts & Cards — Contact your bank's 24x7 fraud hotline immediately to block your debit/credit card, freeze netbanking, and register a formal bank fraud complaint number.",
      "Step 3: Lodge Online Complaint on National Cyber Crime Portal — Visit www.cybercrime.gov.in and file a Financial Fraud complaint under 'Report Cyber Crime'. Note down the Acknowledgement Number.",
      "Step 4: File Zero Liability Claim with Bank — Submit a written dispute letter to the Home Branch Manager along with the Cyber Cell FIR/acknowledgment copy within 3 working days under the RBI Zero Liability framework.",
      "Step 5: Escalate to Banking Ombudsman (RBI CMS) — If the bank does not resolve or credit the disputed amount within 30 days, file an online complaint with the RBI Banking Ombudsman on cms.rbi.org.in.",
    ],
    required_documents: [
      "Bank account statement highlighting the fraudulent debit transactions",
      "UPI Transaction Reference ID (UTR Number) / SMS alerts",
      "Phone screenshots of call logs, SMS, WhatsApp chats, or phishing links",
      "Cyber Helpline 1930 ticket acknowledgment slip",
      "Bank written complaint acknowledgment",
    ],
    authorities_portals: [
      "National Cyber Crime Reporting Helpline: 1930",
      "National Cyber Crime Portal: https://cybercrime.gov.in",
      "RBI Complaint Management System (CMS): https://cms.rbi.org.in",
      "Local District Cyber Crime Police Station",
    ],
    limitation_period:
      "Critical: Report within 2 hours for transaction freezing; notify bank within 3 days for RBI protection.",
  },
  {
    id: "cheque_bounce",
    title: "Bounced Cheque / Dishonour of Cheque for Debt Repayment",
    category: "Commercial & Banking Law",
    icon: "📑",
    description:
      "Received a cheque of ₹1,50,000 towards settlement of debt/services rendered, but the bank returned it dishonoured with the remark 'Funds Insufficient'.",
    relevant_acts: [
      "Negotiable Instruments Act, 1881 (NI Act) - Sections 138 to 142",
    ],
    key_sections: [
      "NI Act Section 138 - Dishonour of cheque for insufficiency of funds (punishable with imprisonment up to 2 years or fine up to twice the cheque amount)",
      "NI Act Section 142 - Cognizance of offences (mandatory timelines)",
      "NI Act Section 143A - Power of court to direct accused to pay interim compensation (up to 20% of cheque amount)",
    ],
    step_by_step_procedure: [
      "Step 1: Obtain Cheque Return Memo — Collect original cheque and formal Bank Return Memo specifying 'Funds Insufficient' or 'Account Closed'.",
      "Step 2: Issue Statutory Demand Notice within 30 Days — Send a formal Legal Notice in writing to the drawer within exactly 30 days of receiving the return memo, demanding payment of the cheque amount within 15 days of notice receipt.",
      "Step 3: Wait for 15 Days Grace Period — The drawer is granted 15 days from delivery of notice to pay. The cause of action arises only on the 16th day if payment is not made.",
      "Step 4: File Criminal Complaint in Court within 1 Month — File a criminal complaint under Section 138 before the Judicial Magistrate / Metropolitan Magistrate having jurisdiction over the branch where payee maintains their bank account, within 30 days from the expiry of the 15-day notice period.",
    ],
    required_documents: [
      "Original Dishonoured Cheque",
      "Original Bank Return Memo with return reason and date stamp",
      "Copy of the Statutory 15-Day Legal Demand Notice",
      "Postal Registered Post Receipt & Speed Post Delivery Tracking Consignment Report",
      "Invoice / Contract / Promissory note proving legally enforceable debt or liability",
    ],
    authorities_portals: [
      "Judicial Magistrate First Class (JMFC) / Metropolitan Magistrate (MM) Court",
      "National Judicial Data Grid / e-Courts Portal: https://ecourts.gov.in",
    ],
    limitation_period:
      "Strict timelines: Legal Notice within 30 days of memo; Court complaint within 30 days after 15-day notice expires.",
  },
];

export interface JargonEntry {
  term: string;
  category: string;
  definition: string;
  plain_english: string;
  example: string;
}

export const LEGAL_JARGON_DICT: JargonEntry[] = [
  {
    term: "Indemnity / Indemnify",
    category: "Contract Law",
    definition:
      "A contractual obligation where one party promises to compensate another party for any loss, damage, or legal liability incurred.",
    plain_english:
      "A 'financial shield' promise: 'If something goes wrong and you lose money or get sued, I will pay the bill and cover your losses.'",
    example:
      "Tenant agrees to indemnify landlord for any municipal penalties caused by tenant's illegal commercial use of residential premises.",
  },
  {
    term: "Force Majeure",
    category: "General Commercial",
    definition:
      "An unforeseen, extraordinary event or circumstance beyond the control of parties (such as war, natural disasters, epidemics) that excuses contractual performance.",
    plain_english:
      "'Act of God' clause: If an impossible emergency like an earthquake or flood happens, neither party can be penalized for being unable to perform obligations.",
    example:
      "During a city-wide flood, a shipping company invokes force majeure for delayed package deliveries.",
  },
  {
    term: "Caveat Emptor",
    category: "Commercial & Property",
    definition:
      "Latin maxim meaning 'let the buyer beware'. The buyer assumes the risk regarding quality, title, or suitability unless covered by express warranty.",
    plain_english:
      "'Inspect before you buy': It is your responsibility as the buyer to check for flaws before finalizing the transaction.",
    example:
      "When buying second-hand furniture without written warranty, caveat emptor places inspection burden on buyer.",
  },
  {
    term: "Locus Standi",
    category: "Constitutional & Civil",
    definition:
      "The right or legal standing of a person or party to bring an action or be heard before a court of law.",
    plain_english:
      "'Do you have a personal stake in the case?': A court asks if you have sufficient connection to or harm suffered from the matter.",
    example:
      "In Public Interest Litigation (PIL), the strict requirement of locus standi is relaxed so any citizen can advocate for public welfare.",
  },
  {
    term: "Non-Obstante Clause",
    category: "Statutory Interpretation",
    definition:
      "A statutory clause beginning with 'Notwithstanding anything contained in...', giving the provision overriding effect over other conflicting provisions.",
    plain_english:
      "'Trump card clause': Regardless of what other laws or sections say, this specific section takes priority and must be obeyed first.",
    example:
      "Section 8(1) of RTI Act begins with 'Notwithstanding anything contained in this Act...' meaning exemptions override right to access.",
  },
  {
    term: "Liquidated Damages",
    category: "Contract Law",
    definition:
      "A predetermined, agreed-upon sum stated in a contract that a breaching party agrees to pay upon default.",
    plain_english:
      "'Pre-fixed penalty': An amount already agreed upon in the contract that you pay if you break a specific clause, avoiding endless court debates on damages.",
    example:
      "A software contractor agrees to pay ₹5,000 per day of delay beyond the agreed deadline as liquidated damages.",
  },
  {
    term: "De Facto vs De Jure",
    category: "General Law",
    definition:
      "'De facto' denotes what occurs in practice or reality, while 'De jure' denotes what is recognized by legal title or formal law.",
    plain_english: "'In practice' vs 'By official law'.",
    example:
      "A person living in a house without proper registration has de facto possession, while the deed holder holds de jure title.",
  },
  {
    term: "Injunction (Interim / Permanent)",
    category: "Civil Procedure",
    definition:
      "A judicial order restraining a party from doing or continuing to do a specific wrongful act, or compelling them to perform an affirmative duty.",
    plain_english:
      "'Court stay order': A judge's emergency order commanding someone to 'stop doing this immediately' while the dispute is heard.",
    example:
      "A homeowner obtains an interim injunction stopping their neighbor from demolishing a shared compound wall.",
  },
  {
    term: "Subrogation",
    category: "Insurance & Tort",
    definition:
      "The substitution of one person or entity in place of another with respect to a lawful claim, demand, or right against a third party.",
    plain_english:
      "'Stepping into your shoes': Once an insurance company pays for your damaged car, they acquire your legal right to sue the reckless driver to recover the money.",
    example:
      "Car insurer settles your claim and exercises subrogation rights to recover funds from the at-fault vehicle owner.",
  },
  {
    term: "Pecuniary Jurisdiction",
    category: "Court Procedure",
    definition:
      "The financial or monetary ceiling within which a specific court or commission has legal authority to entertain and decide a lawsuit.",
    plain_english:
      "'Money limit of a court': Determines which court you go to based strictly on how much money your claim or purchase is worth.",
    example:
      "District Consumer Commission hears complaints up to ₹50 Lakhs; claims above that go to State Commission.",
  },
  {
    term: "Suo Motu",
    category: "Judicial Powers",
    definition:
      "Latin term meaning 'on its own motion'. Describes an official act taken by a judge, commission, or authority without a formal request from an outside party.",
    plain_english:
      "'Taking action on its own': When a court takes up a case purely based on a newspaper report or viral video without waiting for a citizen's petition.",
    example:
      "The High Court took suo motu cognizance of toxic lake pollution and ordered municipal authorities to submit action reports.",
  },
  {
    term: "Prima Facie",
    category: "Evidence & Litigation",
    definition:
      "Latin for 'at first face' or 'at first sight'. Evidence that is sufficient to establish a fact or raise a presumption of fact unless rebutted.",
    plain_english:
      "'Apparent on the surface': Looking at initial documents, it appears clear that a violation has taken place.",
    example:
      "A dishonoured cheque accompanied by a bank memo constitutes prima facie evidence of non-payment under Section 138 NI Act.",
  },
];

export const SUPPORTED_LANGUAGES: Record<string, string> = {
  en: "English",
  hi: "Hindi (हिंदी)",
  mr: "Marathi (मराठी)",
  gu: "Gujarati (ગુજરાતી)",
  bn: "Bengali (বাংলা)",
  ta: "Tamil (தமிழ்)",
  te: "Telugu (తెలుగు)",
  kn: "Kannada (ಕನ್ನಡ)",
  ml: "Malayalam (മലയാളം)",
  pa: "Punjabi (ਪੰਜਾਬੀ)",
  or: "Odia (ଓଡ଼ିଆ)",
  ur: "Urdu (اردو)",
};

export const LANGUAGE_SPEECH_LOCALES: Record<string, string> = {
  en: "en-IN",
  hi: "hi-IN",
  mr: "mr-IN",
  gu: "gu-IN",
  bn: "bn-IN",
  ta: "ta-IN",
  te: "te-IN",
  kn: "kn-IN",
  ml: "ml-IN",
  pa: "pa-IN",
  or: "or-IN",
  ur: "ur-IN",
};
