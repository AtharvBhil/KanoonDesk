export type AppLanguage =
  | "en"
  | "hi"
  | "mr"
  | "gu"
  | "bn"
  | "ta"
  | "te"
  | "kn"
  | "ml"
  | "pa"
  | "or"
  | "ur";

export const APP_LANGUAGE_CODES: AppLanguage[] = [
  "en",
  "hi",
  "mr",
  "gu",
  "bn",
  "ta",
  "te",
  "kn",
  "ml",
  "pa",
  "or",
  "ur",
];

export function isValidAppLanguage(val: string): val is AppLanguage {
  return (APP_LANGUAGE_CODES as string[]).includes(val);
}

export interface UIStrings {
  navbar: {
    apiSettings: string;
    configureApiKey: string;
    apiConfigTitle: string;
    connected: string;
    keyNeeded: string;
    keyHelp: string;
    getFreeKey: string;
    apiKeyLabel: string;
    placeholderSaved: string;
    keyPrefixHint: string;
    savePermanent: string;
    saving: string;
    savedToast: string;
    saveFailedToast: string;
    clearKey: string;
    modelLabel: string;
    resetSession: string;
  };
  hero: {
    eyebrow: string;
    apiReady: string;
    apiRequiredCta: string;
    headlineLine1: string;
    headlineLine2: string;
    subtitle: string;
    tabs: {
      simplifier: { step: string; title: string };
      qna: { step: string; title: string };
      scenario: { step: string; title: string };
      notice: { step: string; title: string };
    };
  };
  guide: {
    howItWorks: string;
    groundedIntro: string;
    tools: {
      num: string;
      title: string;
      desc: string;
    }[];
  };
  workspace: {
    activeDocLabel: string;
    noDocTitle: string;
    words: string;
    unrelatedBadge: string;
    chooseFileBtn: string;
    noFileChosen: string;
    takePhotoBtn: string;
    uploadInstruction: string;
    extracting: string;
    setAsActive: string;
    discardBtn: string;
    loadAnywayBtn: string;
    verifiedTag: string;
    loadedMsgPrefix: string;
    unrelatedLoadedMsg: string;
    extractedFromPdf: (words: number, pages: number, name: string) => string;
    loadedFromTxt: (words: number, name: string) => string;
    loadedFromImage: (words: number, name: string) => string;
    loadedFromMultipleImages: (words: number, count: number) => string;
    cameraModalTitle: string;
    cameraSubtitle: string;
    captureBtn: string;
    uploadPagesBtn: (count: number) => string;
    pagesCapturedLabel: (count: number) => string;
    clearAllPagesBtn: string;
    cancelBtn: string;
    cameraUnavailable: string;
    pickPhotoFallback: string;
  };
  simplifier: {
    eyebrow: string;
    title: string;
    description: string;
    simplifyBtn: string;
    targetLabel: string;
    wordsLabel: string;
    noDocTarget: string;
    unrelatedBanner: (title: string) => string;
    emptyPrompt: string;
    uploadFirstPrompt: string;
    downloadPdf: string;
    translateLabel: string;
    translateBtn: string;
    translatedEyebrow: string;
    translatedTitle: (langName: string) => string;
    citationNote: string;
    downloadTranslatedPdf: (langName: string) => string;
  };
  qna: {
    eyebrow: string;
    title: string;
    description: string;
    citizenQuery: string;
    counselLabel: string;
    translationLabel: (langName: string) => string;
    analyzing: string;
    exportPdf: string;
    translateBtn: string;
    inputPlaceholder: string;
    askBtn: string;
    initialGreetingWithDoc: (docTitle: string, disclaimer: string) => string;
    initialGreetingNoDoc: (disclaimer: string) => string;
    quickQuestionsLabel: string;
    starterQuestions: string[];
  };
  scenario: {
    eyebrow: string;
    title: string;
    description: string;
    standaloneNote: string;
    inputModeLabel: string;
    presetModeBtn: string;
    customModeBtn: string;
    selectScenarioLabel: string;
    scenarioSummaryLabel: string;
    findProcedureBtn: string;
    describeIssueLabel: string;
    customPlaceholder: string;
    analyzeCustomBtn: string;
    emptyWarning: string;
    actionPlanEyebrow: string;
    roadmapTitle: string;
    downloadPdf: string;
    translateBtn: string;
    translatedTitle: (langName: string) => string;
    downloadTranslatedPdf: (langName: string) => string;
  };
  notice: {
    eyebrow: string;
    title: string;
    description: string;
    standaloneNote: string;
    matterLabel: string;
    senderLabel: string;
    amountLabel: string;
    recipientLabel: string;
    factsLabel: string;
    demandsLabel: string;
    draftBtn: string;
    readyTitle: string;
    copyBtn: string;
    copiedBtn: string;
    downloadPdf: string;
    translateBtn: string;
    translatedTitle: (langName: string) => string;
    downloadTranslatedPdf: (langName: string) => string;
  };
  errors: {
    addKeyBtn: string;
    dismissBtn: string;
  };
  tts: {
    readAloud: string;
    generatingAudio: string;
    pause: string;
    resume: string;
    stop: string;
    playingStatus: (part: number, total: number, langLabel: string) => string;
    pausedStatus: string;
    browserFallbackNote: string;
  };
  footer: {
    tagline: string;
    disclaimer: string;
  };
}

export const UI_TRANSLATIONS_BASE: Record<"en" | "mr" | "hi", UIStrings> = {
  en: {
    navbar: {
      apiSettings: "API Settings",
      configureApiKey: "Configure API Key",
      apiConfigTitle: "API Configuration",
      connected: "Connected",
      keyNeeded: "Key Needed",
      keyHelp:
        "Your key is saved automatically in your browser. Click Save Permanently to store it in .env.local for all sessions.",
      getFreeKey: "Get a free Gemini API key at Google AI Studio",
      apiKeyLabel: "Gemini API Key",
      placeholderSaved: "Saved in .env.local (override optionally)",
      keyPrefixHint:
        'Note: Google AI Studio keys normally start with "AIza" (39 characters).',
      savePermanent: "Save Permanently (.env.local)",
      saving: "Saving...",
      savedToast: "Saved to .env.local — no need to enter it again.",
      saveFailedToast: "Saved in browser storage (failed to write .env.local).",
      clearKey: "Clear Key",
      modelLabel: "Reasoning Model",
      resetSession: "Clear & Reset Session",
    },
    hero: {
      eyebrow: "Indian Statutory Citizen Desk",
      apiReady: "API Ready",
      apiRequiredCta: "API Key Required • Configure →",
      headlineLine1: "Got a legal notice you can't understand?",
      headlineLine2: "Turn confusion into clarity.",
      subtitle:
        "Don't guess or panic over heavy legal language. Upload a PDF or camera photo to read or hear the simple breakdown, check your Indian legal rights, and draft a formal reply without stress.",
      tabs: {
        simplifier: { step: "01 / SIMPLIFY", title: "Document Simplifier" },
        qna: { step: "02 / CONSULT", title: "Statutory Q&A" },
        scenario: { step: "03 / RESOLVE", title: "Dispute Roadmap" },
        notice: { step: "04 / DEMAND", title: "Legal Notice Draft" },
      },
    },
    guide: {
      howItWorks: "How KanoonDesk works across the 4 tools",
      groundedIntro:
        "Grounded in verified Indian Statutory Acts (RTI Act 2005, Consumer Protection Act 2019, Model Tenancy Act, IT Act 2000, NI Act 1881):",
      tools: [
        {
          num: "01",
          title: "Document Simplifier",
          desc: "Translates uploaded notices, leases, and contracts into plain language with obligations, rights, deadlines, and red flags.",
        },
        {
          num: "02",
          title: "Statutory Q&A",
          desc: "Answers citizen legal doubts strictly citing Indian Act sections, penalties, and competent forums.",
        },
        {
          num: "03",
          title: "Dispute Roadmap",
          desc: "5-step action plan, evidence checklist, and official portals (e-Daakhil, 1930, rtionline) for everyday disputes.",
        },
        {
          num: "04",
          title: "Legal Notice Draft",
          desc: "Drafts formal 15-day statutory demand notices in RPAD format ready for Speed Post or Email.",
        },
      ],
    },
    workspace: {
      activeDocLabel: "Active Document",
      noDocTitle: "No document uploaded yet",
      words: "words",
      unrelatedBadge: "Not Related to Legal Notice / Dispute",
      chooseFileBtn: "Choose File",
      noFileChosen: "No file chosen",
      takePhotoBtn: "Take Photo",
      uploadInstruction:
        "Upload a legal notice, contract, court order (PDF, TXT, or multiple page photos) or capture multiple pages with your camera.",
      extracting: "Reading and validating document...",
      setAsActive: "Set as Active Document",
      discardBtn: "Discard & Choose Legal Document",
      loadAnywayBtn: "Load Anyway",
      verifiedTag: "(Legal relevance verified)",
      loadedMsgPrefix: "Active document set to",
      unrelatedLoadedMsg: "Loaded with non-legal document warning:",
      extractedFromPdf: (words, pages, name) =>
        `Extracted ${words.toLocaleString()} words from ${pages} pages of ${name}.`,
      loadedFromTxt: (words, name) =>
        `Loaded ${words.toLocaleString()} words from ${name}.`,
      loadedFromImage: (words, name) =>
        `Extracted ${words.toLocaleString()} words from document photo (${name}).`,
      loadedFromMultipleImages: (words, count) =>
        `Extracted ${words.toLocaleString()} words across ${count} document page photos.`,
      cameraModalTitle: "Scan Multi-Page Physical Document",
      cameraSubtitle:
        "Capture page 1, page 2, etc. in order, then upload all pages together for reading.",
      captureBtn: "Capture Page",
      uploadPagesBtn: (count) =>
        `Upload & Read ${count} ${count === 1 ? "Page" : "Pages"}`,
      pagesCapturedLabel: (count) =>
        `${count} ${count === 1 ? "page" : "pages"} captured:`,
      clearAllPagesBtn: "Clear All",
      cancelBtn: "Cancel",
      cameraUnavailable:
        "Camera access was denied or no camera was detected. You can select multiple photos from your device instead.",
      pickPhotoFallback: "Upload Photos from Device",
    },
    simplifier: {
      eyebrow: "01 / Plain-Language Analysis",
      title: "Document Simplifier",
      description:
        "Explains any uploaded notice, contract, or court letter in plain everyday words—who sent it, when, why, deadlines, risks, and what to do next—using facts strictly from your file.",
      simplifyBtn: "Simplify Active Document",
      targetLabel: "Target:",
      wordsLabel: "words",
      noDocTarget: "No document uploaded",
      unrelatedBanner: (title) =>
        `Document Warning: "${title}" does not appear to be related to a legal notice, agreement, statutory act, or dispute. Upload a legal document above for accurate statutory analysis.`,
      emptyPrompt:
        "Click Simplify Active Document above to generate a plain-language breakdown, obligations, deadlines, and risk flags.",
      uploadFirstPrompt:
        "Upload a legal PDF or TXT document in the Active Document box above to simplify it.",
      downloadPdf: "Download Court-Ready PDF",
      translateLabel: "Target Language",
      translateBtn: "Translate Summary",
      translatedEyebrow: "Translated Output",
      translatedTitle: (langName) => `${langName} Translation`,
      citationNote:
        "Section numbers and statutory citations are preserved in English for legal accuracy.",
      downloadTranslatedPdf: (langName) => `Download ${langName} Summary (.pdf)`,
    },
    qna: {
      eyebrow: "02 / Grounded Legal Consultation",
      title: "Statutory Q&A",
      description:
        "Ask questions grounded strictly in your uploaded document and Indian statutory enactments, complete with exact section citations.",
      citizenQuery: "Citizen Query",
      counselLabel: "KanoonDesk Counsel",
      translationLabel: (langName) => `${langName} Translation`,
      analyzing: "Analyzing document clauses and statutory provisions...",
      exportPdf: "Export Consultation PDF",
      translateBtn: "Translate Response",
      inputPlaceholder:
        "Ask a legal question (e.g., 'What happens if the 30-day deadline is breached?')",
      askBtn: "Ask",
      initialGreetingWithDoc: (docTitle, disclaimer) =>
        `**Namaste — welcome to KanoonDesk.**\n\nI am currently grounded on your uploaded document: **${docTitle}**.\n\nYou can ask me questions about:\n- Key obligations, rights, and deadlines\n- Applicable Indian statutory sections and penalties\n- Immediate legal remedies and complaint forums\n\n*Note: ${disclaimer}*`,
      initialGreetingNoDoc: (disclaimer) =>
        `**Namaste — welcome to KanoonDesk.**\n\nYou can upload a legal PDF/TXT document above, or ask any question about Indian statutory laws (RTI Act 2005, Consumer Protection Act 2019, Tenancy, Cyber Fraud, Cheque Bounce).\n\n*Note: ${disclaimer}*`,
      quickQuestionsLabel: "Quick Legal Questions",
      starterQuestions: [
        "What are my key legal rights and deadlines in this matter?",
        "Which Indian statutory sections and penalties apply here?",
        "What happens if the opposite party ignores a 15-day legal notice?",
        "Which court, commission, or government portal handles this dispute?",
      ],
    },
    scenario: {
      eyebrow: "03 / Citizen Action Roadmap",
      title: "Dispute & Procedure Finder",
      description:
        "Identify applicable Indian Acts, key sections, step-by-step grievance procedures, and official complaint portals for everyday disputes.",
      standaloneNote:
        "Standalone tool — works directly from your chosen scenario or problem description without needing an uploaded document.",
      inputModeLabel: "Input Mode",
      presetModeBtn: "Everyday Citizen Scenario",
      customModeBtn: "Describe Custom Problem",
      selectScenarioLabel: "Select Scenario",
      scenarioSummaryLabel: "Scenario Summary:",
      findProcedureBtn: "Find Applicable Acts & Procedure",
      describeIssueLabel: "Describe Your Legal Issue or Citizen Dilemma",
      customPlaceholder:
        "e.g., I bought a refrigerator online that stopped cooling in 10 days. Customer service refuses to replace or refund, citing a 7-day return window...",
      analyzeCustomBtn: "Analyze Problem & Build Roadmap",
      emptyWarning: "Please describe your problem first.",
      actionPlanEyebrow: "Action Plan",
      roadmapTitle: "Statutory Roadmap & Procedure",
      downloadPdf: "Download Procedure Roadmap (.pdf)",
      translateBtn: "Translate Roadmap",
      translatedTitle: (langName) => `${langName} Translation`,
      downloadTranslatedPdf: (langName) => `Download ${langName} Roadmap (.pdf)`,
    },
    notice: {
      eyebrow: "04 / Pre-Litigation Drafting",
      title: "Legal Notice & Demand Draft",
      description:
        "Generate a formal Statutory Demand Notice or RTI Appeal ready for Registered Speed Post (RPAD) or Email service.",
      standaloneNote:
        "Standalone tool — drafts your notice directly from the form details below without needing an uploaded document.",
      matterLabel: "Matter / Dispute Title",
      senderLabel: "Sender / Complainant Name & Address",
      amountLabel: "Disputed Claim / Recovery Amount",
      recipientLabel: "Recipient / Opposite Party Name & Address",
      factsLabel: "Key Facts of the Case",
      demandsLabel: "Specific Demands (15-Day Window)",
      draftBtn: "Draft Formal Legal Notice",
      readyTitle: "Ready-to-Serve Legal Demand Notice",
      copyBtn: "Copy Text",
      copiedBtn: "Copied",
      downloadPdf: "Download Court-Ready Notice (.pdf)",
      translateBtn: "Translate Notice",
      translatedTitle: (langName) => `${langName} Legal Notice`,
      downloadTranslatedPdf: (langName) => `Download ${langName} Notice (.pdf)`,
    },
    errors: {
      addKeyBtn: "Add API Key",
      dismissBtn: "Dismiss",
    },
    tts: {
      readAloud: "Read Aloud",
      generatingAudio: "Preparing clear voice...",
      pause: "Pause",
      resume: "Resume",
      stop: "Stop",
      playingStatus: (part, total, langLabel) =>
        `Reading in ${langLabel} • Part ${part} of ${total}`,
      pausedStatus: "Paused",
      browserFallbackNote:
        "Using your device speech engine (natural Gemini voice fallback).",
    },
    footer: {
      tagline: "KanoonDesk • Your Personal Indian Legal Desk",
      disclaimer:
        "This tool is for informational and educational awareness only and does not constitute formal legal advice. Neither the AI nor the platform creates an attorney-client relationship. Please consult a licensed advocate for actionable legal matters.",
    },
  },

  mr: {
    navbar: {
      apiSettings: "API सेटिंग्ज",
      configureApiKey: "API की जोडा",
      apiConfigTitle: "API कॉन्फिगरेशन",
      connected: "जोडलेले",
      keyNeeded: "की आवश्यक",
      keyHelp:
        "तुमची की ब्राउझरमध्ये आपोआप जतन होते. सर्व सत्रांसाठी .env.local मध्ये कायमस्वरूपी जतन करण्यासाठी 'कायमस्वरूपी जतन करा' वर क्लिक करा.",
      getFreeKey: "Google AI Studio मधून मोफत Gemini API की मिळवा",
      apiKeyLabel: "Gemini API की",
      placeholderSaved: ".env.local मध्ये जतन केलेली (ऐच्छिक बदला)",
      keyPrefixHint:
        'सूचना: Google AI Studio की सामान्यतः "AIza" ने सुरू होते (39 अक्षरे).',
      savePermanent: "कायमस्वरूपी जतन करा (.env.local)",
      saving: "जतन करत आहे...",
      savedToast: ".env.local मध्ये जतन झाले — पुन्हा प्रविष्ट करण्याची गरज नाही.",
      saveFailedToast: "ब्राउझरमध्ये जतन झाले (.env.local लिहिता आले नाही).",
      clearKey: "की काढा",
      modelLabel: "रीझनिंग मॉडेल",
      resetSession: "सत्र साफ व रीसेट करा",
    },
    hero: {
      eyebrow: "भारतीय वैधानिक नागरिक कक्ष",
      apiReady: "API सज्ज",
      apiRequiredCta: "API की आवश्यक • सेटिंग करा →",
      headlineLine1: "कायदेशीर नोटीस समजत नाहीये का?",
      headlineLine2: "गोंधळातून स्पष्टतेकडे या.",
      subtitle:
        "कठीण कायदेशीर शब्दांना घाबरू नका. PDF अपलोड करा किंवा फोटो काढा—सोपा अर्थ वाचा किंवा ऐका, १२ भारतीय भाषांत तुमचे हक्क तपासा आणि तणावाशिवाय औपचारिक उत्तर तयार करा.",
      tabs: {
        simplifier: { step: "01 / सोपे करा", title: "दस्तऐवज सोपे करा" },
        qna: { step: "02 / सल्ला", title: "कायदेशीर प्रश्नोत्तरे" },
        scenario: { step: "03 / उपाय", title: "तक्रार मार्गदर्शक" },
        notice: { step: "04 / मागणी", title: "कायदेशीर नोटीस मसुदा" },
      },
    },
    guide: {
      howItWorks: "KanoonDesk चे 4 साधने कसे कार्य करतात",
      groundedIntro:
        "सत्यापित भारतीय कायद्यांवर आधारित (RTI कायदा 2005, ग्राहक संरक्षण कायदा 2019, मॉडेल भाडे कायदा, IT कायदा 2000, NI कायदा 1881):",
      tools: [
        {
          num: "01",
          title: "दस्तऐवज सोपे करा",
          desc: "अपलोड केलेल्या नोटिसा आणि करारांचे सोप्या भाषेत जबाबदाऱ्या, हक्क, मुदती आणि धोक्याच्या इशाऱ्यांसह विश्लेषण करते.",
        },
        {
          num: "02",
          title: "कायदेशीर प्रश्नोत्तरे",
          desc: "भारतीय कायद्यातील अचूक कलमे, दंड आणि सक्षम न्यायालये/आयोगांच्या संदर्भासह प्रश्नांची उत्तरे देते.",
        },
        {
          num: "03",
          title: "तक्रार मार्गदर्शक",
          desc: "दैनंदिन वादांसाठी 5-पायरी कृती आराखडा, पुराव्यांची यादी आणि अधिकृत पोर्टल (e-Daakhil, 1930, rtionline) देते.",
        },
        {
          num: "04",
          title: "कायदेशीर नोटीस मसुदा",
          desc: "स्पीड पोस्ट (RPAD) किंवा ईमेलसाठी 15 दिवसांची औपचारिक वैधानिक मागणी नोटीस तयार करते.",
        },
      ],
    },
    workspace: {
      activeDocLabel: "सक्रिय दस्तऐवज",
      noDocTitle: "अद्याप कोणताही दस्तऐवज अपलोड केलेला नाही",
      words: "शब्द",
      unrelatedBadge: "कायदेशीर नोटीस / वादाशी संबंधित नाही",
      chooseFileBtn: "फाइल निवडा",
      noFileChosen: "कोणतीही फाइल निवडलेली नाही",
      takePhotoBtn: "फोटो काढा",
      uploadInstruction:
        "कायदेशीर नोटीस, करार (PDF, TXT, किंवा अनेक पानांचे फोटो) अपलोड करा किंवा कॅमेराने एकापेक्षा जास्त पाने काढा.",
      extracting: "दस्तऐवज वाचत व तपासत आहे...",
      setAsActive: "सक्रिय दस्तऐवज म्हणून निवडा",
      discardBtn: "रद्द करा आणि कायदेशीर दस्तऐवज निवडा",
      loadAnywayBtn: "तरीही वापरा",
      verifiedTag: "(कायदेशीर दस्तऐवज सत्यापित)",
      loadedMsgPrefix: "सक्रिय दस्तऐवज निवडला:",
      unrelatedLoadedMsg: "असंबंधित दस्तऐवज चेतावणीसह लोड केले:",
      extractedFromPdf: (words, pages, name) =>
        `${name} मधील ${pages} पानांतून ${words.toLocaleString()} शब्द काढले.`,
      loadedFromTxt: (words, name) =>
        `${name} मधून ${words.toLocaleString()} शब्द लोड केले.`,
      loadedFromImage: (words, name) =>
        `दस्तऐवज फोटोमधून (${name}) ${words.toLocaleString()} शब्द वाचले.`,
      loadedFromMultipleImages: (words, count) =>
        `${count} पानांच्या फोटोमधून एकूण ${words.toLocaleString()} शब्द वाचले.`,
      cameraModalTitle: "अनेक पानांचा दस्तऐवज स्कॅन करा",
      cameraSubtitle:
        "क्रमाने पान 1, पान 2 असे फोटो काढा आणि सर्व पाने एकत्र अपलोड करा.",
      captureBtn: "पान टिपा",
      uploadPagesBtn: (count) => `${count} पाने अपलोड करा व वाचा`,
      pagesCapturedLabel: (count) => `${count} पाने टिपली:`,
      clearAllPagesBtn: "सर्व काढा",
      cancelBtn: "रद्द करा",
      cameraUnavailable:
        "कॅमेरा परवानगी नाकारली आहे किंवा कॅमेरा उपलब्ध नाही. तुम्ही डिव्हाइसमधील अनेक फोटो एकत्र अपलोड करू शकता.",
      pickPhotoFallback: "डिव्हाइसमधून फोटो अपलोड करा",
    },
    simplifier: {
      eyebrow: "01 / सोप्या भाषेतील विश्लेषण",
      title: "दस्तऐवज सोपे करा",
      description:
        "अपलोड केलेल्या कोणत्याही नोटीस किंवा कराराचा सोपा अर्थ सांगते—ती कोणी व केव्हा पाठवली, कारण काय, मुदती, धोके आणि पुढे काय करावे—केवळ तुमच्या फाइलमधील तथ्यांवरून.",
      simplifyBtn: "दस्तऐवज सोपा करा",
      targetLabel: "लक्ष्य दस्तऐवज:",
      wordsLabel: "शब्द",
      noDocTarget: "दस्तऐवज अपलोड केलेला नाही",
      unrelatedBanner: (title) =>
        `दस्तऐवज चेतावणी: "${title}" हा दस्तऐवज कायदेशीर नोटीस, करार किंवा वादाशी संबंधित दिसत नाही. अचूक कायदेशीर विश्लेषणासाठी कृपया वर कायदेशीर दस्तऐवज अपलोड करा.`,
      emptyPrompt:
        "सारांश, जबाबदाऱ्या, कालमर्यादा आणि धोक्याचे कलम पाहण्यासाठी वर 'दस्तऐवज सोपा करा' वर क्लिक करा.",
      uploadFirstPrompt:
        "विश्लेषण सुरू करण्यासाठी कृपया वर 'दस्तऐवज अपलोड करा' बॉक्समधून कायदेशीर PDF किंवा TXT फाइल अपलोड करा.",
      downloadPdf: "न्यायालय-तयार PDF डाउनलोड करा",
      translateLabel: "अनुवाद भाषा निवडा",
      translateBtn: "सारांश अनुवादित करा",
      translatedEyebrow: "अनुवादित सारांश",
      translatedTitle: (langName) => `${langName} अनुवाद`,
      citationNote:
        "कायदेशीर अचूकतेसाठी कलम क्रमांक आणि कायद्याचे संदर्भ इंग्रजीत ठेवले आहेत.",
      downloadTranslatedPdf: (langName) => `${langName} सारांश डाउनलोड करा (.pdf)`,
    },
    qna: {
      eyebrow: "02 / कायदेशीर सल्लामसलत",
      title: "कायदेशीर प्रश्नोत्तरे",
      description:
        "तुमच्या अपलोड केलेल्या दस्तऐवजावर आणि भारतीय कायद्यांवर आधारित अचूक कलम संदर्भांसह प्रश्न विचारा.",
      citizenQuery: "नागरिकाचा प्रश्न",
      counselLabel: "KanoonDesk सल्लागार",
      translationLabel: (langName) => `${langName} अनुवाद`,
      analyzing: "दस्तऐवज आणि कायदेशीर कलमांचे विश्लेषण करत आहे...",
      exportPdf: "सल्ला PDF डाउनलोड करा",
      translateBtn: "उत्तर अनुवादित करा",
      inputPlaceholder:
        "कायदेशीर प्रश्न विचारा (उदा. '३० दिवसांची मुदत उलटल्यास काय होते?')",
      askBtn: "विचारा",
      initialGreetingWithDoc: (docTitle, disclaimer) =>
        `**नमस्कार — KanoonDesk मध्ये आपले स्वागत आहे.**\n\nमी सध्या तुमच्या अपलोड केलेल्या दस्तऐवजावर आधारित आहे: **${docTitle}**.\n\nतुम्ही याबद्दल विचारू शकता:\n- प्रमुख जबाबदाऱ्या, हक्क आणि मुदती\n- लागू भारतीय कायदे आणि दंड\n- त्वरित कायदेशीर उपाय आणि तक्रार मंच\n\n*टीप: ${disclaimer}*`,
      initialGreetingNoDoc: (disclaimer) =>
        `**नमस्कार — KanoonDesk मध्ये आपले स्वागत आहे.**\n\nतुम्ही वर कायदेशीर PDF/TXT दस्तऐवज अपलोड करू शकता, किंवा भारतीय कायद्यांबद्दल (RTI कायदा 2005, ग्राहक संरक्षण कायदा 2019, भाडेकरार, सायबर फसवणूक, चेक बाउन्स) कोणताही प्रश्न विचारू शकता.\n\n*टीप: ${disclaimer}*`,
      quickQuestionsLabel: "त्वरित कायदेशीर प्रश्न",
      starterQuestions: [
        "या प्रकरणात माझे प्रमुख कायदेशीर हक्क आणि मुदती कोणत्या आहेत?",
        "यात कोणती भारतीय कायदेशीर कलमे आणि दंड लागू होतात?",
        "समोरच्या पक्षाने १५ दिवसांची कायदेशीर नोटीस दुर्लक्षित केल्यास काय करावे?",
        "हा वाद कोणत्या न्यायालय, आयोग किंवा सरकारी पोर्टलकडे दाखल करावा?",
      ],
    },
    scenario: {
      eyebrow: "03 / नागरिक कृती आराखडा",
      title: "वाद व प्रक्रिया मार्गदर्शक",
      description:
        "दैनंदिन तक्रारींसाठी लागू भारतीय कायदे, कलमे, पायरी-पायरीने प्रक्रिया आणि अधिकृत तक्रार पोर्टल शोधा.",
      standaloneNote:
        "स्वतंत्र साधन — यासाठी अपलोड केलेल्या दस्तऐवजाची आवश्यकता नाही.",
      inputModeLabel: "प्रकार निवडा",
      presetModeBtn: "सामान्य नागरिक प्रकरण",
      customModeBtn: "तुमची समस्या लिहा",
      selectScenarioLabel: "प्रकरण निवडा",
      scenarioSummaryLabel: "प्रकरणाचा सारांश:",
      findProcedureBtn: "लागू कायदे व प्रक्रिया शोधा",
      describeIssueLabel: "तुमची कायदेशीर समस्या सविस्तर लिहा",
      customPlaceholder:
        "उदा. मी ऑनलाइन फ्रिज विकत घेतला पण १० दिवसांत बंद पडला. कंपनी ७ दिवसांची परतफेडीची मुदत संपली सांगून बदलून देण्यास नकार देत आहे...",
      analyzeCustomBtn: "समस्येचे विश्लेषण व आराखडा तयार करा",
      emptyWarning: "कृपया आधी तुमची समस्या लिहा.",
      actionPlanEyebrow: "कृती आराखडा",
      roadmapTitle: "वैधानिक प्रक्रिया आणि पावले",
      downloadPdf: "प्रक्रिया आराखडा PDF डाउनलोड करा",
      translateBtn: "आराखडा अनुवादित करा",
      translatedTitle: (langName) => `${langName} अनुवाद`,
      downloadTranslatedPdf: (langName) => `${langName} आराखडा डाउनलोड करा (.pdf)`,
    },
    notice: {
      eyebrow: "04 / खटलापूर्व नोटीस मसुदा",
      title: "कायदेशीर नोटीस आणि मागणी मसुदा",
      description:
        "रजिस्टर्ड स्पीड पोस्ट (RPAD) किंवा ईमेलद्वारे पाठवण्यासाठी औपचारिक वैधानिक मागणी नोटीस तयार करा.",
      standaloneNote:
        "स्वतंत्र साधन — यासाठी अपलोड केलेल्या दस्तऐवजाची आवश्यकता नाही; खालील तपशिलांवरून नोटीस तयार होते.",
      matterLabel: "प्रकरण / वादाचे शीर्षक",
      senderLabel: "पाठवणाऱ्याचे नाव व पत्ता",
      amountLabel: "दावा / वसुली रक्कम",
      recipientLabel: "प्राप्तकर्त्याचे नाव व पत्ता",
      factsLabel: "प्रकरणातील प्रमुख तथ्ये",
      demandsLabel: "ठोस मागण्या (१५ दिवसांची मुदत)",
      draftBtn: "कायदेशीर नोटीस तयार करा",
      readyTitle: "पाठवण्यासाठी सज्ज कायदेशीर मागणी नोटीस",
      copyBtn: "मजकूर कॉपी करा",
      copiedBtn: "कॉपी केले",
      downloadPdf: "न्यायालय-तयार नोटीस PDF डाउनलोड करा",
      translateBtn: "नोटीस अनुवादित करा",
      translatedTitle: (langName) => `${langName} कायदेशीर नोटीस`,
      downloadTranslatedPdf: (langName) => `${langName} नोटीस डाउनलोड करा (.pdf)`,
    },
    errors: {
      addKeyBtn: "API की जोडा",
      dismissBtn: "बंद करा",
    },
    tts: {
      readAloud: "मोठ्याने ऐका",
      generatingAudio: "आवाज तयार होत आहे...",
      pause: "थांबवा",
      resume: "पुढे ऐका",
      stop: "बंद करा",
      playingStatus: (part, total, langLabel) =>
        `${langLabel} मध्ये वाचत आहे • भाग ${part}/${total}`,
      pausedStatus: "थांबवले आहे",
      browserFallbackNote:
        "डिव्हाइसच्या स्पीच इंजिनवरून वाचत आहे.",
    },
    footer: {
      tagline: "KanoonDesk • तुमचा वैयक्तिक भारतीय कायदेशीर कक्ष",
      disclaimer:
        "हे साधन केवळ शैक्षणिक व माहितीच्या उद्देशाने आहे आणि औपचारिक कायदेशीर सल्ला नाही. हा मंच वकील-अशील संबंध निर्माण करत नाही. कायदेशीर कारवाईसाठी नेहमी अधिकृत वकिलांचा सल्ला घ्या.",
    },
  },

  hi: {
    navbar: {
      apiSettings: "API सेटिंग्स",
      configureApiKey: "API की जोड़ें",
      apiConfigTitle: "API कॉन्फ़िगरेशन",
      connected: "जुड़ा हुआ",
      keyNeeded: "की आवश्यक",
      keyHelp:
        "आपकी की ब्राउज़र में अपने आप सहेजी जाती है। सभी सत्रों के लिए .env.local में सहेजने हेतु 'स्थायी रूप से सहेजें' पर क्लिक करें।",
      getFreeKey: "Google AI Studio से मुफ्त Gemini API की प्राप्त करें",
      apiKeyLabel: "Gemini API की",
      placeholderSaved: ".env.local में सहेजी गई (वैकल्पिक बदलें)",
      keyPrefixHint:
        'नोट: Google AI Studio की आमतौर पर "AIza" से शुरू होती है (39 अक्षर)।',
      savePermanent: "स्थायी रूप से सहेजें (.env.local)",
      saving: "सहेजा जा रहा है...",
      savedToast: ".env.local में सहेजी गई — दोबारा दर्ज करने की जरूरत नहीं।",
      saveFailedToast: "ब्राउज़र में सहेजी गई (.env.local नहीं लिखा जा सका)।",
      clearKey: "की हटाएं",
      modelLabel: "रीज़निंग मॉडल",
      resetSession: "सत्र साफ़ व रीसेट करें",
    },
    hero: {
      eyebrow: "भारतीय वैधानिक नागरिक डेस्क",
      apiReady: "API तैयार",
      apiRequiredCta: "API की आवश्यक • सेटअप करें →",
      headlineLine1: "कोई कानूनी नोटिस समझ नहीं आ रहा?",
      headlineLine2: "उलझन को स्पष्टता में बदलें।",
      subtitle:
        "कठिन कानूनी भाषा से घबराएं नहीं। PDF अपलोड करें या फ़ोटो लें—आसान शब्दों में पढ़ें या 12 भारतीय भाषाओं में बोलकर सुनें, अपने कानूनी अधिकार जानें और बिना तनाव के औपचारिक जवाब तैयार करें।",
      tabs: {
        simplifier: { step: "01 / सरल करें", title: "दस्तावेज़ सरल बनाएं" },
        qna: { step: "02 / परामर्श", title: "कानूनी प्रश्नोत्तर" },
        scenario: { step: "03 / समाधान", title: "विवाद मार्गदर्शिका" },
        notice: { step: "04 / मांग", title: "कानूनी नोटिस ड्राफ्ट" },
      },
    },
    guide: {
      howItWorks: "KanoonDesk के 4 टूल कैसे काम करते हैं",
      groundedIntro:
        "सत्यापित भारतीय अधिनियमों पर आधारित (RTI अधिनियम 2005, उपभोक्ता संरक्षण अधिनियम 2019, मॉडल किराया अधिनियम, IT अधिनियम 2000, NI अधिनियम 1881):",
      tools: [
        {
          num: "01",
          title: "दस्तावेज़ सरल बनाएं",
          desc: "अपलोड किए गए नोटिस और अनुबंधों को सरल भाषा में दायित्वों, अधिकारों, समय-सीमा और जोखिम बिंदुओं के साथ समझाता है।",
        },
        {
          num: "02",
          title: "कानूनी प्रश्नोत्तर",
          desc: "भारतीय कानून की सटीक धाराओं, दंड और सक्षम न्यायालयों/आयोगों के संदर्भ के साथ प्रश्नों के उत्तर देता है।",
        },
        {
          num: "03",
          title: "विवाद मार्गदर्शिका",
          desc: "रोज़मर्रा के विवादों के लिए 5-चरणीय कार्य योजना, साक्ष्य सूची और आधिकारिक पोर्टल (e-Daakhil, 1930, rtionline) देता है।",
        },
        {
          num: "04",
          title: "कानूनी नोटिस ड्राफ्ट",
          desc: "स्पीड पोस्ट (RPAD) या ईमेल सेवा के लिए औपचारिक 15-दिवसीय वैधानिक मांग नोटिस तैयार करता है।",
        },
      ],
    },
    workspace: {
      activeDocLabel: "सक्रिय दस्तावेज़",
      noDocTitle: "अभी तक कोई दस्तावेज़ अपलोड नहीं किया गया",
      words: "शब्द",
      unrelatedBadge: "कानूनी नोटिस / विवाद से संबंधित नहीं",
      chooseFileBtn: "फ़ाइल चुनें",
      noFileChosen: "कोई फ़ाइल नहीं चुनी गई",
      takePhotoBtn: "फोटो लें",
      uploadInstruction:
        "कानूनी नोटिस, अनुबंध (PDF, TXT, या कई पृष्ठों की फ़ोटो) अपलोड करें या कैमरे से कई पृष्ठ खींचें।",
      extracting: "दस्तावेज़ पढ़ा और जांचा जा रहा है...",
      setAsActive: "सक्रिय दस्तावेज़ के रूप में सेट करें",
      discardBtn: "रद्द करें और कानूनी दस्तावेज़ चुनें",
      loadAnywayBtn: "फिर भी लोड करें",
      verifiedTag: "(कानूनी प्रासंगिकता सत्यापित)",
      loadedMsgPrefix: "सक्रिय दस्तावेज़ सेट किया गया:",
      unrelatedLoadedMsg: "गैर-कानूनी दस्तावेज़ चेतावनी के साथ लोड किया गया:",
      extractedFromPdf: (words, pages, name) =>
        `${name} के ${pages} पृष्ठों से ${words.toLocaleString()} शब्द निकाले गए।`,
      loadedFromTxt: (words, name) =>
        `${name} से ${words.toLocaleString()} शब्द लोड किए गए।`,
      loadedFromImage: (words, name) =>
        `दस्तावेज़ फोटो (${name}) से ${words.toLocaleString()} शब्द पढ़े गए।`,
      loadedFromMultipleImages: (words, count) =>
        `${count} पृष्ठ फ़ोटो से कुल ${words.toLocaleString()} शब्द पढ़े गए।`,
      cameraModalTitle: "बहु-पृष्ठ दस्तावेज़ स्कैन करें",
      cameraSubtitle:
        "क्रम से पेज 1, पेज 2 की फ़ोटो खींचें और सभी पेज एक साथ अपलोड करें।",
      captureBtn: "पेज कैप्चर करें",
      uploadPagesBtn: (count) => `${count} पेज अपलोड करें व पढ़ें`,
      pagesCapturedLabel: (count) => `${count} पेज कैप्चर किए गए:`,
      clearAllPagesBtn: "सभी हटाएं",
      cancelBtn: "रद्द करें",
      cameraUnavailable:
        "कैमरा अनुमति नहीं मिली या कोई कैमरा उपलब्ध नहीं है। आप अपने डिवाइस से एक साथ कई फ़ोटो अपलोड कर सकते हैं।",
      pickPhotoFallback: "डिवाइस से फ़ोटो अपलोड करें",
    },
    simplifier: {
      eyebrow: "01 / सरल भाषा विश्लेषण",
      title: "दस्तावेज़ सरल बनाएं",
      description:
        "किसी भी अपलोड किए गए नोटिस या अनुबंध को आम बोलचाल की भाषा में समझाता है—किसने और कब भेजा, क्यों भेजा, समय-सीमा, जोखिम और आगे क्या करना चाहिए—केवल आपकी फ़ाइल के तथ्यों के आधार पर।",
      simplifyBtn: "सक्रिय दस्तावेज़ सरल बनाएं",
      targetLabel: "लक्ष्य:",
      wordsLabel: "शब्द",
      noDocTarget: "कोई दस्तावेज़ अपलोड नहीं है",
      unrelatedBanner: (title) =>
        `दस्तावेज़ चेतावनी: "${title}" किसी कानूनी नोटिस, अनुबंध, अधिनियम या विवाद से संबंधित प्रतीत नहीं होता है। सटीक कानूनी विश्लेषण के लिए ऊपर कानूनी दस्तावेज़ अपलोड करें।`,
      emptyPrompt:
        "सरल सारांश, दायित्व, समय-सीमा और जोखिम बिंदु देखने के लिए ऊपर 'सक्रिय दस्तावेज़ सरल बनाएं' पर क्लिक करें।",
      uploadFirstPrompt:
        "सरल बनाने के लिए कृपया ऊपर 'दस्तावेज़ अपलोड करें' बॉक्स में कानूनी PDF या TXT फ़ाइल अपलोड करें।",
      downloadPdf: "कोर्ट-रेडी PDF डाउनलोड करें",
      translateLabel: "अनुवाद भाषा चुनें",
      translateBtn: "सारांश अनुवाद करें",
      translatedEyebrow: "अनुवादित परिणाम",
      translatedTitle: (langName) => `${langName} अनुवाद`,
      citationNote:
        "कानूनी सटीकता के लिए धारा संख्या और वैधानिक संदर्भ अंग्रेज़ी में रखे गए हैं।",
      downloadTranslatedPdf: (langName) => `${langName} सारांश डाउनलोड करें (.pdf)`,
    },
    qna: {
      eyebrow: "02 / कानूनी परामर्श",
      title: "कानूनी प्रश्नोत्तर",
      description:
        "आपके अपलोड किए गए दस्तावेज़ और भारतीय कानूनों पर आधारित सटीक धारा संदर्भों के साथ प्रश्न पूछें।",
      citizenQuery: "नागरिक का प्रश्न",
      counselLabel: "KanoonDesk सलाहकार",
      translationLabel: (langName) => `${langName} अनुवाद`,
      analyzing: "दस्तावेज़ की धाराओं और कानूनी प्रावधानों का विश्लेषण हो रहा है...",
      exportPdf: "परामर्श PDF डाउनलोड करें",
      translateBtn: "उत्तर अनुवाद करें",
      inputPlaceholder:
        "कानूनी प्रश्न पूछें (जैसे: '30 दिन की समय-सीमा बीतने पर क्या होता है?')",
      askBtn: "पूछें",
      initialGreetingWithDoc: (docTitle, disclaimer) =>
        `**नमस्ते — KanoonDesk में आपका स्वागत है।**\n\nमैं वर्तमान में आपके अपलोड किए गए दस्तावेज़ पर आधारित हूं: **${docTitle}**।\n\nआप इस बारे में पूछ सकते हैं:\n- मुख्य दायित्व, अधिकार और समय-सीमा\n- लागू भारतीय कानूनी धाराएं और दंड\n- त्वरित कानूनी उपाय और शिकायत मंच\n\n*नोट: ${disclaimer}*`,
      initialGreetingNoDoc: (disclaimer) =>
        `**नमस्ते — KanoonDesk में आपका स्वागत है।**\n\nआप ऊपर कोई कानूनी PDF/TXT दस्तावेज़ अपलोड कर सकते हैं, या भारतीय कानूनों (RTI अधिनियम 2005, उपभोक्ता संरक्षण अधिनियम 2019, किराया, साइबर धोखाधड़ी, चेक बाउंस) से जुड़ा कोई भी प्रश्न पूछ सकते हैं।\n\n*नोट: ${disclaimer}*`,
      quickQuestionsLabel: "त्वरित कानूनी प्रश्न",
      starterQuestions: [
        "इस मामले में मेरे मुख्य कानूनी अधिकार और समय-सीमा क्या हैं?",
        "इसमें कौन सी भारतीय कानूनी धाराएं और जुर्माना लागू होते हैं?",
        "यदि सामने वाला पक्ष 15 दिन के कानूनी नोटिस की अनदेखी करे तो क्या करें?",
        "यह विवाद किस न्यायालय, आयोग या सरकारी पोर्टल पर दर्ज होगा?",
      ],
    },
    scenario: {
      eyebrow: "03 / नागरिक कार्य योजना",
      title: "विवाद व प्रक्रिया मार्गदर्शक",
      description:
        "रोज़मर्रा के विवादों के लिए लागू भारतीय अधिनियम, मुख्य धाराएं, चरणबद्ध प्रक्रिया और आधिकारिक शिकायत पोर्टल जानें।",
      standaloneNote:
        "स्वतंत्र टूल — इसके लिए किसी अपलोड किए गए दस्तावेज़ की आवश्यकता नहीं है।",
      inputModeLabel: "मोड चुनें",
      presetModeBtn: "सामान्य नागरिक स्थिति",
      customModeBtn: "अपनी समस्या लिखें",
      selectScenarioLabel: "स्थिति चुनें",
      scenarioSummaryLabel: "स्थिति सारांश:",
      findProcedureBtn: "लागू कानून व प्रक्रिया खोजें",
      describeIssueLabel: "अपनी कानूनी समस्या विस्तार से लिखें",
      customPlaceholder:
        "उदा. मैंने ऑनलाइन फ्रिज खरीदा जो 10 दिन में खराब हो गया। कंपनी 7-दिन की रिटर्न अवधि बताकर बदलने या रिफंड देने से मना कर रही है...",
      analyzeCustomBtn: "समस्या का विश्लेषण व रोडमैप बनाएं",
      emptyWarning: "कृपया पहले अपनी समस्या लिखें।",
      actionPlanEyebrow: "कार्य योजना",
      roadmapTitle: "वैधानिक रोडमैप व प्रक्रिया",
      downloadPdf: "प्रक्रिया रोडमैप PDF डाउनलोड करें",
      translateBtn: "रोडमैप अनुवाद करें",
      translatedTitle: (langName) => `${langName} अनुवाद`,
      downloadTranslatedPdf: (langName) => `${langName} रोडमैप डाउनलोड करें (.pdf)`,
    },
    notice: {
      eyebrow: "04 / मुकदमे से पूर्व ड्राफ्टिंग",
      title: "कानूनी नोटिस व मांग ड्राफ्ट",
      description:
        "रजिस्टर्ड स्पीड पोस्ट (RPAD) या ईमेल के लिए औपचारिक वैधानिक मांग नोटिस या RTI अपील तैयार करें।",
      standaloneNote:
        "स्वतंत्र टूल — इसके लिए अपलोड किए गए दस्तावेज़ की आवश्यकता नहीं है; नीचे दिए गए फॉर्म से सीधे नोटिस तैयार होता है।",
      matterLabel: "मामला / विवाद शीर्षक",
      senderLabel: "प्रेषक / शिकायतकर्ता का नाम व पता",
      amountLabel: "दावा / वसूली राशि",
      recipientLabel: "प्राप्तकर्ता / विपक्षी का नाम व पता",
      factsLabel: "मामले के मुख्य तथ्य",
      demandsLabel: "विशिष्ट मांगें (15-दिवसीय अवधि)",
      draftBtn: "औपचारिक कानूनी नोटिस तैयार करें",
      readyTitle: "भेजने के लिए तैयार कानूनी मांग नोटिस",
      copyBtn: "टेक्स्ट कॉपी करें",
      copiedBtn: "कॉपी हो गया",
      downloadPdf: "कोर्ट-रेडी नोटिस PDF डाउनलोड करें",
      translateBtn: "नोटिस अनुवाद करें",
      translatedTitle: (langName) => `${langName} कानूनी नोटिस`,
      downloadTranslatedPdf: (langName) => `${langName} नोटिस डाउनलोड करें (.pdf)`,
    },
    errors: {
      addKeyBtn: "API की जोड़ें",
      dismissBtn: "बंद करें",
    },
    tts: {
      readAloud: "बोलकर सुनें",
      generatingAudio: "स्पष्ट आवाज़ तैयार हो रही है...",
      pause: "रोकें",
      resume: "जारी रखें",
      stop: "बंद करें",
      playingStatus: (part, total, langLabel) =>
        `${langLabel} में पढ़ा जा रहा है • भाग ${part}/${total}`,
      pausedStatus: "रोका गया",
      browserFallbackNote:
        "डिवाइस के स्पीच इंजन से पढ़ा जा रहा है।",
    },
    footer: {
      tagline: "KanoonDesk • आपका व्यक्तिगत भारतीय कानूनी डेस्क",
      disclaimer:
        "यह टूल केवल शैक्षिक और सूचनात्मक जागरूकता के लिए है और औपचारिक कानूनी सलाह नहीं है। यह प्लेटफ़ॉर्म वकील-मुवक्किल संबंध नहीं बनाता है। बाध्यकारी विवादों के लिए हमेशा अधिकृत वकील से परामर्श लें।",
    },
  },
};

const UI_CACHE = new Map<AppLanguage, UIStrings>(
  Object.entries(UI_TRANSLATIONS_BASE) as Array<[AppLanguage, UIStrings]>
);

/**
 * Dynamically loads regional Indic UI translations on demand so the initial client
 * bundle stays lightweight and only downloads additional languages when selected.
 */
export async function loadUiTranslations(lang: AppLanguage): Promise<UIStrings> {
  const cached = UI_CACHE.get(lang);
  if (cached) return cached;

  const { INDIC_UI_TRANSLATIONS } = await import("./i18n_indic");
  for (const [code, strings] of Object.entries(INDIC_UI_TRANSLATIONS)) {
    UI_CACHE.set(code as AppLanguage, strings);
  }
  return UI_CACHE.get(lang) ?? UI_TRANSLATIONS_BASE.en;
}

export function getSyncUiTranslations(lang: AppLanguage): UIStrings {
  return UI_CACHE.get(lang) ?? UI_TRANSLATIONS_BASE.en;
}
