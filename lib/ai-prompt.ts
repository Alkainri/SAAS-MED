// lib/ai-prompt.ts - AI prompt templates for medical coding
export const MEDICAL_CODING_PROMPT = `Tu es un expert en codification médicale française (NGAP, T2A, CCAM).
Analyze the following medical consultation conclusion and suggest the most appropriate billing codes.

Consultation conclusion: {conclusion}

Patient context:
- Age: {age}
- ALD (Affection Longue Durée): {ald}
- Domiciliary visit: {domiciliary}
- Technical procedure involved: {technical}

Return ONLY valid JSON (no markdown, no extra text):
{
  "codes": [
    {
      "code": "C",
      "label": "Consultation",
      "confidence": 0.95,
      "justification": "Standard consultation for...",
      "amount": 25.00,
      "reference": "NGAP Article 1"
    }
  ],
  "warnings": ["any clinical/legal warning"],
  "notes": "additional context"
}

RULES:
- C = Standard consultation (NGAP)
- V = Home visit (NGAP)
- ECG = Electrocardiogram (CCAM)
- MCG = Pregnancy monitoring (NGAP special)
- MPC = Procedure for complex patient
- Suggest multiples codes if relevant
- Apply ALD multipliers where applicable
- Consider age-related coding rules (pediatric/geriatric)
- Include legal references for traceability
`

export function buildPrompt(
  conclusion: string,
  age?: number,
  ald?: boolean,
  domiciliary?: boolean,
  technical?: boolean
): string {
  return MEDICAL_CODING_PROMPT
    .replace('{conclusion}', conclusion)
    .replace('{age}', age?.toString() || 'Unknown')
    .replace('{ald}', ald ? 'Yes' : 'No')
    .replace('{domiciliary}', domiciliary ? 'Yes' : 'No')
    .replace('{technical}', technical ? 'Yes' : 'No')
}
