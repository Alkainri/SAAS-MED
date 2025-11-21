// lib/billing-rules.ts - Fallback rules engine for code suggestions
// This provides deterministic rules when AI is unavailable

export interface MedicalContext {
  textConclusion: string
  age?: number
  isAld: boolean
  isDomiciliary: boolean
  isTechnical: boolean
}

export interface SuggestedCode {
  code: string
  label: string
  amount: number
  confidence: number
  justification: string
  reference: string
}

// NGAP Base Codes
const NGAP_CODES = {
  C: {
    label: 'Consultation',
    baseAmount: 25.0,
    reference: 'NGAP Article 1',
  },
  V: {
    label: 'Visite',
    baseAmount: 50.0,
    reference: 'NGAP Article 2',
  },
  MPC: {
    label: 'Consultation complexe',
    baseAmount: 35.0,
    reference: 'NGAP Article 3',
  },
  MCS: {
    label: 'Consultation technique complexe',
    baseAmount: 40.0,
    reference: 'NGAP Article 4',
  },
  MCG: {
    label: 'Majoration ALD',
    baseAmount: 9.0,
    reference: 'NGAP ALD',
  },
}

// CCAM Technical Codes
const CCAM_CODES = {
  DEQP001: {
    label: 'Électrocardiogramme',
    baseAmount: 12.0,
    reference: 'CCAM DEQP001',
    keywords: ['ecg', 'electrocardiogramme', 'cardiaque', 'coeur', 'arythmie', 'hypertension'],
  },
  DEQP011: {
    label: 'Spirométrie',
    baseAmount: 22.0,
    reference: 'CCAM DEQP011',
    keywords: ['spirométrie', 'respiration', 'poumon', 'asthme', 'spirale', 'dyspnée'],
  },
  DEQP021: {
    label: 'Tensiométrie 24h',
    baseAmount: 45.0,
    reference: 'CCAM DEQP021',
    keywords: ['holter', 'tensio', '24h', 'ambulatoire', 'hypertension'],
  },
}

/**
 * Extract keywords from medical text to match codes
 */
function extractKeywords(text: string): string[] {
  const normalized = text.toLowerCase()
  return normalized
    .split(/[\s,;.]+/)
    .filter((word) => word.length > 2)
}

/**
 * Match CCAM codes based on keywords
 */
function matchCcamCodes(textConclusion: string): SuggestedCode[] {
  const keywords = extractKeywords(textConclusion)
  const matched: SuggestedCode[] = []

  for (const [code, details] of Object.entries(CCAM_CODES)) {
    const matchCount = details.keywords.filter((kw) =>
      keywords.some((word) => word.includes(kw) || kw.includes(word))
    ).length

    if (matchCount > 0) {
      matched.push({
        code,
        label: details.label,
        amount: details.baseAmount,
        confidence: Math.min(0.95, 0.5 + matchCount * 0.2),
        justification: `Acte technique détecté : ${details.label}`,
        reference: details.reference,
      })
    }
  }

  return matched
}

/**
 * Apply context modifiers to amount
 */
function calculateAmount(baseAmount: number, context: MedicalContext): number {
  let amount = baseAmount

  // ALD modifier
  if (context.isAld) {
    amount += 9.0
  }

  // Elderly modifier (80+)
  if (context.age && context.age >= 80) {
    amount += 5.0
  }

  // Domiciliary visit
  if (context.isDomiciliary) {
    amount += 20.0 // Additional visit cost
  }

  return amount
}

/**
 * Main rule-based code generation (fallback from AI)
 */
export function generateCodesFromRules(context: MedicalContext): {
  codes: SuggestedCode[]
  warnings: string[]
  notes: string
} {
  const codes: SuggestedCode[] = []
  const warnings: string[] = []

  // Always start with base consultation
  let baseCode = 'C'
  if (context.isDomiciliary) {
    baseCode = 'V'
  }

  const base = NGAP_CODES[baseCode as keyof typeof NGAP_CODES]
  const baseAmount = calculateAmount(base.baseAmount, context)

  codes.push({
    code: baseCode,
    label: base.label,
    amount: baseAmount,
    confidence: 0.9,
    justification: context.isDomiciliary ? 'Visite à domicile' : 'Consultation standard',
    reference: base.reference,
  })

  // Add ALD modifier if applicable
  if (context.isAld) {
    codes.push({
      code: 'MCG',
      label: NGAP_CODES.MCG.label,
      amount: NGAP_CODES.MCG.baseAmount,
      confidence: 0.95,
      justification: 'Patient ALD - majoration applicable',
      reference: NGAP_CODES.MCG.reference,
    })
  }

  // Match technical codes
  const technicalCodes = matchCcamCodes(context.textConclusion)
  if (context.isTechnical) {
    codes.push(...technicalCodes)
  } else if (technicalCodes.length > 0) {
    warnings.push(`Actes techniques détectés mais "isTechnical" non coché: ${technicalCodes.map((c) => c.code).join(', ')}`)
  }

  // Detect complexity
  const wordCount = context.textConclusion.split(/\s+/).length
  if (wordCount > 50 || /complexe|sévère|urgent|critique/i.test(context.textConclusion)) {
    warnings.push('Consultation complexe détectée - vérifier si MPC/MCS applicable')
  }

  // Age warnings
  if (context.age && context.age > 80) {
    warnings.push('Patient âgé (>80 ans) - vérifier majorations spécifiques')
  }

  return {
    codes,
    warnings,
    notes: 'Codes générés par moteur de règles (IA indisponible). Validation manuelle recommandée.',
  }
}

/**
 * Validate confidence score
 */
export function validateConfidence(confidence: number): boolean {
  return confidence >= 0 && confidence <= 1
}

/**
 * Check if code is valid NGAP/CCAM
 */
export function isValidCode(code: string): boolean {
  return code in NGAP_CODES || code in CCAM_CODES
}
