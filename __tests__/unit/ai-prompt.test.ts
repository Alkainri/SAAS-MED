// __tests__/unit/ai-prompt.test.ts
import { buildPrompt, MEDICAL_CODING_PROMPT } from '@/lib/ai-prompt'

describe('AI Prompt Building', () => {
  it('should build prompt with all parameters', () => {
    const prompt = buildPrompt(
      'Hypertension découverte',
      58,
      true,
      false,
      true
    )

    expect(prompt).toContain('Hypertension découverte')
    expect(prompt).toContain('58')
    expect(prompt).toContain('Yes') // ALD = true
    expect(prompt).toContain('No') // isDomiciliary = false
  })

  it('should handle missing parameters', () => {
    const prompt = buildPrompt('Simple consultation')

    expect(prompt).toContain('Simple consultation')
    expect(prompt).toContain('Unknown') // age
    expect(prompt).toContain('No') // ALD, domiciliary, technical defaults
  })

  it('should include CCAM codes in rules', () => {
    expect(MEDICAL_CODING_PROMPT).toContain('ECG')
    expect(MEDICAL_CODING_PROMPT).toContain('CCAM')
    expect(MEDICAL_CODING_PROMPT).toContain('NGAP')
  })
})
