export interface NoticeDefaults {
  matter: string;
  amount: string;
  facts: string;
  demands: string;
}

const SCENARIO_NOTICE_DEFAULTS: Record<string, NoticeDefaults> = {
  consumer_defective_goods: {
    matter: "Deficiency in Service & Defective Product Replacement / Refund",
    amount: "₹45,000",
    facts:
      "Purchased electronic item via Order ID #88492. Item was defective on delivery and service center failed to repair. Seller and e-commerce platform rejected return request.",
    demands:
      "1. Full refund of ₹45,000 invoice value.\n2. Replacement of defective unit.\n3. Compensation of ₹15,000 for unfair trade practice.",
  },
  cheque_bounce: {
    matter:
      "Statutory Demand Notice under Section 138 of Negotiable Instruments Act",
    amount: "₹1,50,000",
    facts:
      "Cheque No. 492019 dated 10th Oct drawn on HDFC Bank was returned dishonoured with bank memo 'Funds Insufficient' on 15th Oct.",
    demands:
      "1. Immediate payment of cheque amount ₹1,50,000 within 15 days.\n2. Notice that failure to pay will result in criminal prosecution under Section 138 NI Act.",
  },
  builder_rera_delay: {
    matter: "Delay in Possession & Interest Claim under Section 18 RERA 2016",
    amount: "₹40,00,000",
    facts:
      "Booked flat under Agreement for Sale with promised handover date 31st Dec 2024. Possession has been delayed by over 18 months without RERA delay interest.",
    demands:
      "1. Immediate handover of flat with Occupation Certificate or full refund with statutory RERA interest.\n2. Compensation for mental agony and rental expenses.",
  },
  cyber_financial_fraud: {
    matter: "Unauthorized Electronic Debit & RBI Zero-Liability Dispute",
    amount: "₹50,000",
    facts:
      "Unauthorized UPI/net-banking debit occurred due to third-party phishing. Reported immediately to National Cyber Helpline 1930 and Home Bank Branch within 3 working days.",
    demands:
      "1. Reversal/shadow credit of ₹50,000 under RBI Zero Liability Circular.\n2. Preservation of recipient bank trail and CCTV/IP logs.",
  },
};

const DEFAULT_TENANCY_NOTICE: NoticeDefaults = {
  matter: "Refund of Withheld Security Deposit & Breach of Lease",
  amount: "₹64,000",
  facts:
    "Tenant vacated Flat 304, Palm Grove Residences peacefully on 30th Sept after giving due notice. Premises was handed over in good condition. Landlord unlawfully withheld the security deposit citing normal wear-and-tear.",
  demands:
    "1. Immediate refund of ₹64,000 security deposit.\n2. Interest at 18% p.a. from date of vacating.\n3. ₹10,000 towards mental harassment and legal costs.",
};

/**
 * Returns tailored pre-fill defaults for the Legal Notice generator based on scenario ID.
 */
export function getNoticeDefaults(scenarioId: string): NoticeDefaults {
  return SCENARIO_NOTICE_DEFAULTS[scenarioId] ?? DEFAULT_TENANCY_NOTICE;
}
