// Pure helpers and bilingual (English | हिन्दी) copy for Partner KYC & Documents.
// Uses predefined fictional sample assets only — zero real file uploads, OCR, or ID verification.
// Strictly separates "submitted" from "verified" states.

import { KYC_DOC_SLOTS } from './providerAnalytics.js'

export { KYC_DOC_SLOTS }

export const KYC_SAMPLE_ASSETS = Object.freeze({
  identity: {
    fileName: 'sample-identity-proof.pdf',
    docType: { en: 'Sample Identity Card', hi: 'नमूना पहचान पत्र' },
    sampleLines: {
      en: ['SAMPLE ID RECORD', 'Name: Demo Partner', 'Ref: SAMPLE-ONLY'],
      hi: ['नमूना पहचान कार्ड', 'नाम: डेमो पार्टनर', 'संदर्भ: केवल नमूना'],
    },
  },
  address: {
    fileName: 'sample-address-proof.pdf',
    docType: { en: 'Sample Address Statement', hi: 'नमूना पता प्रमाण' },
    sampleLines: {
      en: ['SAMPLE ADDRESS DOC', 'Area: Indirapuram (Demo)', 'City: Ghaziabad'],
      hi: ['नमूना पता दस्तावेज़', 'क्षेत्र: इंदिरापुरम (डेमो)', 'शहर: गाज़ियाबाद'],
    },
  },
  skills: {
    fileName: 'sample-skill-certificate.pdf',
    docType: { en: 'Sample Skill Certificate', hi: 'नमूना कौशल प्रमाणपत्र' },
    sampleLines: {
      en: ['SAMPLE CERTIFICATE', 'Trade: Home Service', 'Issued: Demo Record'],
      hi: ['नमूना प्रमाणपत्र', 'ट्रेड: होम सर्विस', 'जारी: डेमो रिकॉर्ड'],
    },
  },
})

export const KYC_COPY = Object.freeze({
  en: {
    pageTitle: 'KYC & Documents',
    pageSubtitle: 'Manage your documents and track verification status.',
    safetyNote:
      'Demo mode — Use sample documents only. No real identity verification takes place.',
    bannerIncompleteTitle: 'Complete your verification',
    bannerSubmittedTitle: 'All documents submitted',
    bannerVerifiedTitle: 'Demo verification complete',
    bannerSubmittedLabel: 'Documents submitted',
    bannerProgressLabel: 'Verification progress',
    bannerVerifiedShort: 'Verified',
    bannerAwaitingShort: 'Awaiting verification',
    bannerContinue: 'Continue verification',
    bannerDocsSubmitted: (s, t) => `${s} of ${t} documents submitted`,
    bannerRemaining: (r) =>
      r === 1
        ? 'Submit one more sample document to complete your record.'
        : `Submit ${r} more sample documents to complete your record.`,
    bannerAwaitingSub: (v, a) => `${v} verified · ${a} awaiting verification`,
    bannerAllSubmittedBody:
      'Your sample documents are saved. Review individual statuses below.',
    bannerAllVerifiedBody: 'All three sample documents are verified in this demo.',
    checklistTitle: 'Your documents',
    checklistSubtitle: 'Preview, replace or check instructions for each required document.',
    previewBtn: 'Preview',
    replaceBtn: 'Replace',
    resubmitBtn: 'Resubmit sample',
    submitDocBtn: 'Submit sample document',
    stepWord: (n) => `Step ${n} of 3`,
    showDetails: 'How this works',
    hideDetails: 'Hide details',
    docs: {
      identity: {
        name: 'Identity Proof',
        desc: 'Confirms your partner identity using a sample record.',
        instructions:
          'Choose the fictional sample identity card to see how verification works. No real Aadhaar or PAN is accepted.',
        addAction: 'Submit sample document',
        drawerTitle: 'Add identity proof',
        drawerSub: 'Choose a sample identity document to continue.',
        successMsg: 'Sample identity proof submitted successfully.',
      },
      address: {
        name: 'Address Proof',
        desc: 'Confirms your residential area with a sample document.',
        instructions:
          'Use the fictional sample address document to complete this step. Do not attach real utility bills or personal addresses.',
        addAction: 'Submit sample document',
        drawerTitle: 'Add address proof',
        drawerSub: 'Choose a sample address document to continue.',
        successMsg: 'Sample address proof submitted successfully.',
      },
      skills: {
        name: 'Skill Certificate',
        desc: 'Shows your trade qualification using a sample certificate.',
        instructions:
          'Select the fictional sample training certificate to demonstrate this step. Real certificates are not required.',
        addAction: 'Submit sample document',
        drawerTitle: 'Add skill certificate',
        drawerSub: 'Choose a sample training certificate to continue.',
        successMsg: 'Sample skill certificate submitted successfully.',
      },
    },
    statuses: {
      not_submitted: 'Not submitted',
      sample_submitted: 'Submitted',
      under_review: 'Awaiting verification',
      demo_verified: 'Verified',
      needs_correction: 'Needs correction',
    },
    viewSampleDoc: 'Preview',
    replaceSample: 'Replace sample',
    useSampleBtn: 'Use sample document',
    backBtn: 'Cancel',
    closeBtn: 'Close',
    submitSampleBtn: 'Confirm submission',
    replaceConfirmBtn: 'Confirm replace',
    continueTo: (docName) => `Continue to ${docName}`,
    doneBtn: 'Done',
    replaceWarning:
      'Replacing this document will reset its status back to Submitted until reviewed again.',
    previewHeading: 'Selected sample document',
    fileNameLabel: 'Sample filename',
    docTypeLabel: 'Document type',
    recordedDateLabel: 'Submitted on',
    statusFieldLabel: 'Verification status',
    submittedNotice:
      'Submitting a sample does not automatically verify it. No real approval or external check occurs.',
    summaryTitle: 'Verification summary',
    summarySubmitted: 'Documents submitted',
    summaryVerified: 'Verified',
    summaryAwaiting: 'Awaiting verification',
    summaryCorrection: 'Needs correction',
    tipsTitle: 'Document guidelines',
    tipsSubtitle: 'Check these examples to see what makes a document clear and readable.',
    tips: [
      'Make sure all four corners are visible.',
      'Use a clear and readable image.',
      'Avoid blurry or cropped photographs.',
      'Avoid glare and dark shadows.',
    ],
    guidelineExamples: [
      { key: 'clear', variant: 'clear', good: true, label: 'Clear document' },
      { key: 'blurred', variant: 'blurred', good: false, label: 'Blurred document' },
      { key: 'cropped', variant: 'cropped', good: false, label: 'Cropped document' },
      { key: 'glare', variant: 'glare', good: false, label: 'Document with glare' },
    ],
    clearLabel: 'Clear document',
    unclearLabel: 'Blurred document',
    tipsDemoNote: 'In this demo, only predefined sample documents are used.',
    faqEyebrow: 'KYC SUPPORT',
    helpTitle: 'Questions about verification?',
    helpDesc: 'Quick answers about submitting, replacing and checking your sample documents.',
    helpBtn: 'Contact support',
    faqTitle: 'Frequently asked questions',
    faqs: [
      {
        key: 'why',
        icon: 'shield',
        q: 'Why is verification required?',
        a: 'Verification helps confirm partner identity, address, and service skills using placeholder steps in this demo.',
      },
      {
        key: 'submitted',
        icon: 'clock',
        q: 'What does submitted mean?',
        a: 'Submitted means your sample document is saved locally and waiting for review. It is not marked as verified yet.',
      },
      {
        key: 'replace',
        icon: 'refresh',
        q: 'How can I replace a document?',
        a: 'Click Replace on any document card, confirm the sample document preview, and submit. Verified items reset to Submitted.',
      },
      {
        key: 'correction',
        icon: 'alert',
        q: 'What if my document needs correction?',
        a: 'Review the reason shown on the red-highlighted card, then select Resubmit sample to submit a fresh sample document.',
      },
    ],
  },
  hi: {
    pageTitle: 'केवाईसी और दस्तावेज़',
    pageSubtitle: 'अपने दस्तावेज़ प्रबंधित करें और सत्यापन स्थिति देखें।',
    safetyNote:
      'डेमो मोड — केवल नमूना दस्तावेज़ उपयोग करें। कोई वास्तविक पहचान सत्यापन नहीं होता है।',
    bannerIncompleteTitle: 'अपना सत्यापन पूरा करें',
    bannerSubmittedTitle: 'सभी दस्तावेज़ जमा किए गए',
    bannerVerifiedTitle: 'डेमो सत्यापन पूरा हुआ',
    bannerSubmittedLabel: 'जमा किए गए दस्तावेज़',
    bannerProgressLabel: 'सत्यापन प्रगति',
    bannerVerifiedShort: 'सत्यापित',
    bannerAwaitingShort: 'समीक्षा की प्रतीक्षा में',
    bannerContinue: 'सत्यापन जारी रखें',
    bannerDocsSubmitted: (s, t) => `${t} में से ${s} दस्तावेज़ जमा`,
    bannerRemaining: (r) =>
      r === 1
        ? 'अपना रिकॉर्ड पूरा करने के लिए एक और नमूना दस्तावेज़ जमा करें।'
        : `अपना रिकॉर्ड पूरा करने के लिए ${r} और नमूना दस्तावेज़ जमा करें।`,
    bannerAwaitingSub: (v, a) => `${v} सत्यापित · ${a} समीक्षा की प्रतीक्षा में`,
    bannerAllSubmittedBody:
      'आपके नमूना दस्तावेज़ सहेजे गए हैं। नीचे प्रत्येक की स्थिति देखें।',
    bannerAllVerifiedBody: 'तीनों नमूना दस्तावेज़ इस डेमो में सत्यापित हैं।',
    checklistTitle: 'आपके दस्तावेज़',
    checklistSubtitle: 'प्रत्येक आवश्यक दस्तावेज़ देखें, बदलें या निर्देश पढ़ें।',
    previewBtn: 'पूर्वावलोकन',
    replaceBtn: 'बदलें',
    resubmitBtn: 'दोबारा जमा करें',
    submitDocBtn: 'नमूना दस्तावेज़ जमा करें',
    stepWord: (n) => `चरण ${n} / 3`,
    showDetails: 'यह कैसे काम करता है',
    hideDetails: 'विवरण छुपाएं',
    docs: {
      identity: {
        name: 'पहचान प्रमाण',
        desc: 'नमूना रिकॉर्ड के माध्यम से आपकी पहचान की पुष्टि।',
        instructions:
          'यह देखने के लिए कि सत्यापन कैसे काम करता है, काल्पनिक नमूना पहचान पत्र चुनें। कोई असली आधार या पैन स्वीकार नहीं किया जाता।',
        addAction: 'नमूना दस्तावेज़ जमा करें',
        drawerTitle: 'पहचान प्रमाण जोड़ें',
        drawerSub: 'आगे बढ़ने के लिए नमूना पहचान दस्तावेज़ चुनें।',
        successMsg: 'नमूना पहचान प्रमाण सफलतापूर्वक जमा किया गया।',
      },
      address: {
        name: 'पते का प्रमाण',
        desc: 'नमूना दस्तावेज़ के माध्यम से आपके पते की पुष्टि।',
        instructions:
          'इस चरण को पूरा करने के लिए काल्पनिक नमूना पता दस्तावेज़ का उपयोग करें। असली बिजली बिल या निजी पता न जोड़ें।',
        addAction: 'नमूना दस्तावेज़ जमा करें',
        drawerTitle: 'पते का प्रमाण जोड़ें',
        drawerSub: 'आगे बढ़ने के लिए नमूना पता दस्तावेज़ चुनें।',
        successMsg: 'नमूना पता प्रमाण सफलतापूर्वक जमा किया गया।',
      },
      skills: {
        name: 'कौशल प्रमाणपत्र',
        desc: 'नमूना प्रमाणपत्र के माध्यम से आपके कार्य कौशल की पुष्टि।',
        instructions:
          'इस चरण को पूरा करने के लिए काल्पनिक नमूना प्रशिक्षण प्रमाणपत्र चुनें। असली प्रमाणपत्र की आवश्यकता नहीं है।',
        addAction: 'नमूना दस्तावेज़ जमा करें',
        drawerTitle: 'कौशल प्रमाणपत्र जोड़ें',
        drawerSub: 'आगे बढ़ने के लिए नमूना कौशल प्रमाणपत्र चुनें।',
        successMsg: 'नमूना कौशल प्रमाणपत्र सफलतापूर्वक जमा किया गया।',
      },
    },
    statuses: {
      not_submitted: 'जमा नहीं हुआ',
      sample_submitted: 'जमा किया गया',
      under_review: 'समीक्षा की प्रतीक्षा में',
      demo_verified: 'सत्यापित',
      needs_correction: 'सुधार आवश्यक',
    },
    viewSampleDoc: 'पूर्वावलोकन',
    replaceSample: 'नमूना बदलें',
    useSampleBtn: 'नमूना दस्तावेज़ चुनें',
    backBtn: 'रद्द करें',
    closeBtn: 'बंद करें',
    submitSampleBtn: 'जमा करने की पुष्टि करें',
    replaceConfirmBtn: 'बदलने की पुष्टि करें',
    continueTo: (docName) => `${docName} पर आगे बढ़ें`,
    doneBtn: 'हो गया',
    replaceWarning:
      'इस दस्तावेज़ को बदलने से इसकी स्थिति वापस "जमा किया गया" हो जाएगी।',
    previewHeading: 'चयनित नमूना दस्तावेज़',
    fileNameLabel: 'नमूना फ़ाइल नाम',
    docTypeLabel: 'दस्तावेज़ प्रकार',
    recordedDateLabel: 'जमा तिथि',
    statusFieldLabel: 'सत्यापन स्थिति',
    submittedNotice:
      'इस नमूने को जमा करने से यह स्वतः सत्यापित नहीं होता। कोई वास्तविक जांच नहीं होती है।',
    summaryTitle: 'सत्यापन सारांश',
    summarySubmitted: 'जमा किए गए दस्तावेज़',
    summaryVerified: 'सत्यापित',
    summaryAwaiting: 'समीक्षा की प्रतीक्षा में',
    summaryCorrection: 'सुधार आवश्यक',
    tipsTitle: 'दस्तावेज़ दिशानिर्देश',
    tipsSubtitle: 'जानें कि कौन-से दस्तावेज़ साफ़ और पढ़ने योग्य माने जाते हैं।',
    tips: [
      'सुनिश्चित करें कि चारों कोने दिखाई दें।',
      'साफ़ और पढ़ने योग्य फ़ोटो उपयोग करें।',
      'धुंधली या कटी हुई फ़ोटो से बचें।',
      'तेज़ चमक और गहरी परछाई से बचें।',
    ],
    guidelineExamples: [
      { key: 'clear', variant: 'clear', good: true, label: 'साफ़ दस्तावेज़' },
      { key: 'blurred', variant: 'blurred', good: false, label: 'धुंधला दस्तावेज़' },
      { key: 'cropped', variant: 'cropped', good: false, label: 'कटा हुआ दस्तावेज़' },
      { key: 'glare', variant: 'glare', good: false, label: 'चमक वाला दस्तावेज़' },
    ],
    clearLabel: 'साफ़ दस्तावेज़',
    unclearLabel: 'धुंधला दस्तावेज़',
    tipsDemoNote: 'इस डेमो में केवल पूर्व-निर्धारित नमूना दस्तावेज़ उपयोग किए जाते हैं।',
    faqEyebrow: 'केवाईसी सहायता',
    helpTitle: 'सत्यापन से जुड़े प्रश्न?',
    helpDesc: 'नमूना दस्तावेज़ जमा करने, बदलने और जांचने के बारे में त्वरित उत्तर।',
    helpBtn: 'सहायता से संपर्क करें',
    faqTitle: 'अक्सर पूछे जाने वाले प्रश्न',
    faqs: [
      {
        key: 'why',
        icon: 'shield',
        q: 'सत्यापन क्यों आवश्यक है?',
        a: 'यह डेमो चरणों के माध्यम से पार्टनर की पहचान, पता और कार्य कौशल की पुष्टि दिखाता है।',
      },
      {
        key: 'submitted',
        icon: 'clock',
        q: 'जमा किया गया का क्या अर्थ है?',
        a: 'इसका मतलब है कि आपका नमूना दस्तावेज़ इस ब्राउज़र में सहेजा गया है और समीक्षा के लिए प्रतीक्षित है। यह अभी सत्यापित नहीं है।',
      },
      {
        key: 'replace',
        icon: 'refresh',
        q: 'दस्तावेज़ कैसे बदलें?',
        a: 'किसी भी कार्ड पर "बदलें" चुनें, नमूना दस्तावेज़ की पुष्टि करें और जमा करें। सत्यापित दस्तावेज़ वापस "जमा किया गया" हो जाएंगे।',
      },
      {
        key: 'correction',
        icon: 'alert',
        q: 'यदि सुधार आवश्यक हो तो क्या करें?',
        a: 'लाल कार्ड पर दर्ज कारण देखें और "दोबारा जमा करें" चुनकर नया नमूना दस्तावेज़ जमा करें।',
      },
    ],
  },
})

export function normalizeKycStatus(raw) {
  if (raw === 'demo_verified') return 'demo_verified'
  if (raw === 'sample_submitted') return 'sample_submitted'
  if (raw === 'under_review' || raw === 'pending') return 'under_review'
  if (raw === 'needs_correction' || raw === 'rejected') return 'needs_correction'
  return 'not_submitted'
}

export function formatKycDate(ts) {
  if (typeof ts !== 'number' || !Number.isFinite(ts) || ts <= 0) return null
  return new Date(ts).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

// Strictly separates submission counts from verification counts.
export function computeKycSummary(kycRecord = {}) {
  const total = KYC_DOC_SLOTS.length
  let submittedCount = 0
  let verifiedCount = 0
  let awaitingCount = 0
  let needsCorrectionCount = 0
  let nextIncompleteKey = null

  for (const slot of KYC_DOC_SLOTS) {
    const status = normalizeKycStatus(kycRecord?.[slot.key]?.status)
    if (status === 'demo_verified') {
      submittedCount += 1
      verifiedCount += 1
    } else if (status === 'sample_submitted' || status === 'under_review') {
      submittedCount += 1
      awaitingCount += 1
    } else if (status === 'needs_correction') {
      needsCorrectionCount += 1
      if (!nextIncompleteKey) nextIncompleteKey = slot.key
    } else {
      if (!nextIncompleteKey) nextIncompleteKey = slot.key
    }
  }

  let stage = 'incomplete'
  if (verifiedCount === total) stage = 'verified'
  else if (submittedCount === total && needsCorrectionCount === 0) stage = 'submitted'

  return {
    total,
    submittedCount,
    verifiedCount,
    awaitingCount,
    needsCorrectionCount,
    remainingCount: Math.max(0, total - submittedCount),
    nextIncompleteKey,
    stage,
    submittedPct: Math.round((submittedCount / total) * 100),
    verifiedPct: Math.round((verifiedCount / total) * 100),
  }
}

export function buildKycChecklist(kycRecord = {}, lang = 'en') {
  const copy = KYC_COPY[lang] || KYC_COPY.en
  const summary = computeKycSummary(kycRecord)

  return KYC_DOC_SLOTS.map((slot, idx) => {
    const entry = kycRecord?.[slot.key] || null
    const status = normalizeKycStatus(entry?.status)
    const docCopy = copy.docs[slot.key]
    const sample = KYC_SAMPLE_ASSETS[slot.key]
    return {
      key: slot.key,
      stepNumber: idx + 1,
      status,
      statusLabel: copy.statuses[status] || copy.statuses.not_submitted,
      isSubmitted: ['sample_submitted', 'under_review', 'demo_verified'].includes(status),
      isVerified: status === 'demo_verified',
      isNext: summary.nextIncompleteKey === slot.key,
      fileName: entry?.fileName || null,
      updatedAtText: formatKycDate(entry?.updatedAt),
      issueNote: entry?.issueNote || entry?.reason || null,
      sampleFileName: sample.fileName,
      sampleDocType: sample.docType[lang] || sample.docType.en,
      sampleLines: sample.sampleLines[lang] || sample.sampleLines.en,
      ...docCopy,
    }
  })
}
