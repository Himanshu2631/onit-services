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
    pageSubtitle: 'Complete your verification in three simple steps.',
    safetyNote:
      'Demo mode — Use sample documents only. Never upload real Aadhaar, PAN, bank details or personal documents. No real verification takes place.',
    bannerIncompleteTitle: 'Complete your professional verification',
    bannerSubmittedTitle: 'All documents submitted',
    bannerVerifiedTitle: 'Demo verification complete',
    bannerSubmittedLabel: 'Documents submitted',
    bannerContinue: 'Continue verification',
    bannerDocsSubmitted: (s, t) => `${s} of ${t} documents submitted`,
    bannerRemaining: (r) =>
      r === 1
        ? 'One more document is needed to complete your submission.'
        : `${r} more documents are needed to complete your submission.`,
    bannerAwaitingSub: (v, a) => `${v} verified · ${a} awaiting verification`,
    bannerAllSubmittedBody:
      'Your sample documents have been submitted successfully. You can check their status below.',
    bannerAllVerifiedBody: 'All three sample documents are marked as verified.',
    checklistTitle: 'Your documents',
    checklistSubtitle: 'Select a document to view instructions or complete the step.',
    stepWord: (n) => `Step ${n} of 3`,
    showDetails: 'How this works',
    hideDetails: 'Hide details',
    docs: {
      identity: {
        name: 'Identity proof',
        desc: 'This helps confirm your identity.',
        instructions:
          'Choose the fictional sample identity card to see how verification works. No real Aadhaar or PAN is accepted.',
        addAction: 'Add sample ID',
        drawerTitle: 'Add identity proof',
        drawerSub: 'Choose a sample identity document to continue.',
        successMsg: 'Sample identity proof submitted successfully.',
      },
      address: {
        name: 'Address proof',
        desc: 'This helps confirm your residential address.',
        instructions:
          'Use the fictional sample address document to complete this step. Do not attach real utility bills or personal addresses.',
        addAction: 'Add sample address proof',
        drawerTitle: 'Add address proof',
        drawerSub: 'Choose a sample address document to continue.',
        successMsg: 'Sample address proof submitted successfully.',
      },
      skills: {
        name: 'Skill certificate',
        desc: 'This helps demonstrate your professional skills and training.',
        instructions:
          'Select the fictional sample training certificate to demonstrate this step. Real certificates are not required.',
        addAction: 'Add sample certificate',
        drawerTitle: 'Add skill certificate',
        drawerSub: 'Choose a sample training certificate to continue.',
        successMsg: 'Sample skill certificate submitted successfully.',
      },
    },
    statuses: {
      not_submitted: 'Not submitted',
      sample_submitted: 'Submitted',
      under_review: 'Under review',
      demo_verified: 'Verified (demo)',
      needs_correction: 'Needs correction',
    },
    viewSampleDoc: 'View sample document',
    replaceSample: 'Replace sample',
    useSampleBtn: 'Use sample document',
    backBtn: 'Back',
    closeBtn: 'Close',
    submitSampleBtn: 'Submit sample document',
    continueTo: (docName) => `Continue to ${docName}`,
    doneBtn: 'Done',
    replaceWarning:
      'Replacing a verified sample document resets its status back to Submitted until reviewed again.',
    previewHeading: 'Selected sample document',
    fileNameLabel: 'Sample filename',
    docTypeLabel: 'Document type',
    recordedDateLabel: 'Last updated',
    submittedNotice:
      'Submitting this sample does not automatically verify it. No real approval or external check occurs.',
    summaryTitle: 'Verification summary',
    summarySubmitted: 'Documents submitted',
    summaryVerified: 'Verified in demo',
    summaryAwaiting: 'Awaiting verification',
    summaryCorrection: 'Needs correction',
    tipsTitle: 'Before you begin',
    tips: [
      'Make sure all four corners are visible.',
      'Use a clear and readable image.',
      'Avoid blurry or cropped photographs.',
      'Avoid glare and dark shadows.',
    ],
    clearLabel: 'Clear photo',
    unclearLabel: 'Unclear photo',
    tipsDemoNote: 'In this demo, only predefined sample documents are used.',
    helpTitle: 'Need help with verification?',
    helpDesc: 'Find answers or request assistance with your documents.',
    helpBtn: 'Get help',
    faqTitle: 'Common questions',
    faqs: [
      {
        key: 'why',
        q: 'Why is verification required?',
        a: 'Verification helps confirm partner identity, address, and service skills using placeholder steps in this demo.',
      },
      {
        key: 'submitted',
        q: 'What does submitted mean?',
        a: 'Submitted means your sample document is saved locally and waiting for review. It is not marked as verified yet.',
      },
      {
        key: 'replace',
        q: 'How can I replace a document?',
        a: 'Select "Replace sample" on any submitted or verified document step, choose the sample file again, and submit.',
      },
      {
        key: 'correction',
        q: 'What should I do if a document needs correction?',
        a: 'Open the highlighted step to see the recorded issue, then select "Replace sample" to submit an updated sample.',
      },
      {
        key: 'later',
        q: 'Can I complete verification later?',
        a: 'Yes. You can exit at any step and return later — your saved sample progress stays stored in this browser.',
      },
    ],
  },
  hi: {
    pageTitle: 'केवाईसी और दस्तावेज़',
    pageSubtitle: 'अपना सत्यापन तीन आसान चरणों में पूरा करें।',
    safetyNote:
      'डेमो मोड — केवल नमूना दस्तावेज़ उपयोग करें। कभी भी असली आधार, पैन, बैंक विवरण या निजी दस्तावेज़ अपलोड न करें। कोई वास्तविक सत्यापन नहीं होता है।',
    bannerIncompleteTitle: 'अपना व्यावसायिक सत्यापन पूरा करें',
    bannerSubmittedTitle: 'सभी दस्तावेज़ जमा किए गए',
    bannerVerifiedTitle: 'डेमो सत्यापन पूरा हुआ',
    bannerSubmittedLabel: 'जमा किए गए दस्तावेज़',
    bannerContinue: 'सत्यापन जारी रखें',
    bannerDocsSubmitted: (s, t) => `${t} में से ${s} दस्तावेज़ जमा`,
    bannerRemaining: (r) =>
      r === 1
        ? 'अपना आवेदन पूरा करने के लिए एक और दस्तावेज़ आवश्यक है।'
        : `अपना आवेदन पूरा करने के लिए ${r} और दस्तावेज़ आवश्यक हैं।`,
    bannerAwaitingSub: (v, a) => `${v} सत्यापित · ${a} समीक्षा की प्रतीक्षा में`,
    bannerAllSubmittedBody:
      'आपके नमूना दस्तावेज़ सफलतापूर्वक जमा कर दिए गए हैं। आप नीचे उनकी स्थिति देख सकते हैं।',
    bannerAllVerifiedBody: 'तीनों नमूना दस्तावेज़ सत्यापित के रूप में चिह्नित हैं।',
    checklistTitle: 'आपके दस्तावेज़',
    checklistSubtitle: 'निर्देश देखने या चरण पूरा करने के लिए कोई दस्तावेज़ चुनें।',
    stepWord: (n) => `चरण ${n} / 3`,
    showDetails: 'यह कैसे काम करता है',
    hideDetails: 'विवरण छुपाएं',
    docs: {
      identity: {
        name: 'पहचान प्रमाण',
        desc: 'यह आपकी पहचान की पुष्टि करने में मदद करता है।',
        instructions:
          'यह देखने के लिए कि सत्यापन कैसे काम करता है, काल्पनिक नमूना पहचान पत्र चुनें। कोई असली आधार या पैन स्वीकार नहीं किया जाता।',
        addAction: 'नमूना पहचान जोड़ें',
        drawerTitle: 'पहचान प्रमाण जोड़ें',
        drawerSub: 'आगे बढ़ने के लिए नमूना पहचान दस्तावेज़ चुनें।',
        successMsg: 'नमूना पहचान प्रमाण सफलतापूर्वक जमा किया गया।',
      },
      address: {
        name: 'पते का प्रमाण',
        desc: 'यह आपके आवासीय पते की पुष्टि करने में मदद करता है।',
        instructions:
          'इस चरण को पूरा करने के लिए काल्पनिक नमूना पता दस्तावेज़ का उपयोग करें। असली बिजली बिल या निजी पता न जोड़ें।',
        addAction: 'नमूना पता प्रमाण जोड़ें',
        drawerTitle: 'पते का प्रमाण जोड़ें',
        drawerSub: 'आगे बढ़ने के लिए नमूना पता दस्तावेज़ चुनें।',
        successMsg: 'नमूना पता प्रमाण सफलतापूर्वक जमा किया गया।',
      },
      skills: {
        name: 'कौशल प्रमाणपत्र',
        desc: 'यह आपके कार्य कौशल और प्रशिक्षण को दर्शाने में मदद करता है।',
        instructions:
          'इस चरण को पूरा करने के लिए काल्पनिक नमूना प्रशिक्षण प्रमाणपत्र चुनें। असली प्रमाणपत्र की आवश्यकता नहीं है।',
        addAction: 'नमूना प्रमाणपत्र जोड़ें',
        drawerTitle: 'कौशल प्रमाणपत्र जोड़ें',
        drawerSub: 'आगे बढ़ने के लिए नमूना कौशल प्रमाणपत्र चुनें।',
        successMsg: 'नमूना कौशल प्रमाणपत्र सफलतापूर्वक जमा किया गया।',
      },
    },
    statuses: {
      not_submitted: 'जमा नहीं हुआ',
      sample_submitted: 'जमा किया गया',
      under_review: 'समीक्षा में',
      demo_verified: 'सत्यापित (डेमो)',
      needs_correction: 'सुधार आवश्यक',
    },
    viewSampleDoc: 'नमूना दस्तावेज़ देखें',
    replaceSample: 'नमूना बदलें',
    useSampleBtn: 'नमूना दस्तावेज़ चुनें',
    backBtn: 'वापस',
    closeBtn: 'बंद करें',
    submitSampleBtn: 'नमूना दस्तावेज़ जमा करें',
    continueTo: (docName) => `${docName} पर आगे बढ़ें`,
    doneBtn: 'हो गया',
    replaceWarning:
      'सत्यापित नमूना दस्तावेज़ बदलने से उसकी स्थिति वापस "जमा किया गया" हो जाएगी।',
    previewHeading: 'चयनित नमूना दस्तावेज़',
    fileNameLabel: 'नमूना फ़ाइल नाम',
    docTypeLabel: 'दस्तावेज़ प्रकार',
    recordedDateLabel: 'अंतिम अपडेट',
    submittedNotice:
      'इस नमूने को जमा करने से यह स्वतः सत्यापित नहीं होता। कोई वास्तविक जांच नहीं होती है।',
    summaryTitle: 'सत्यापन सारांश',
    summarySubmitted: 'जमा किए गए दस्तावेज़',
    summaryVerified: 'डेमो में सत्यापित',
    summaryAwaiting: 'समीक्षा की प्रतीक्षा में',
    summaryCorrection: 'सुधार आवश्यक',
    tipsTitle: 'शुरू करने से पहले',
    tips: [
      'सुनिश्चित करें कि चारों कोने दिखाई दें।',
      'साफ़ और पढ़ने योग्य फ़ोटो उपयोग करें।',
      'धुंधली या कटी हुई फ़ोटो से बचें।',
      'तेज़ चमक और गहरी परछाई से बचें।',
    ],
    clearLabel: 'साफ़ फ़ोटो',
    unclearLabel: 'अस्पष्ट फ़ोटो',
    tipsDemoNote: 'इस डेमो में केवल पूर्व-निर्धारित नमूना दस्तावेज़ उपयोग किए जाते हैं।',
    helpTitle: 'सत्यापन में सहायता चाहिए?',
    helpDesc: 'जवाब खोजें या अपने दस्तावेज़ों के लिए मदद लें।',
    helpBtn: 'सहायता लें',
    faqTitle: 'सामान्य प्रश्न',
    faqs: [
      {
        key: 'why',
        q: 'सत्यापन क्यों आवश्यक है?',
        a: 'यह डेमो चरणों के माध्यम से पार्टनर की पहचान, पता और कार्य कौशल की पुष्टि दिखाता है।',
      },
      {
        key: 'submitted',
        q: 'जमा किया गया का क्या अर्थ है?',
        a: 'इसका मतलब है कि आपका नमूना दस्तावेज़ इस ब्राउज़र में सहेजा गया है और समीक्षा के लिए प्रतीक्षित है। यह अभी सत्यापित नहीं है।',
      },
      {
        key: 'replace',
        q: 'दस्तावेज़ कैसे बदलें?',
        a: 'किसी भी जमा या सत्यापित चरण पर "नमूना बदलें" चुनें और नया नमूना जमा करें।',
      },
      {
        key: 'correction',
        q: 'यदि सुधार आवश्यक हो तो क्या करें?',
        a: 'दर्ज की गई समस्या देखने के लिए चरण खोलें और अपडेट किया गया नमूना जमा करें।',
      },
      {
        key: 'later',
        q: 'क्या मैं बाद में पूरा कर सकता हूँ?',
        a: 'हाँ, आप कभी भी बाहर निकलकर बाद में वापस आ सकते हैं — आपकी प्रगति सहेजी रहती है।',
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
