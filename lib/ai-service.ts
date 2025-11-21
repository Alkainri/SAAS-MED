// lib/ai-service.ts - LLM integration (Anthropic Claude)
import axios from 'axios'

interface CodeSuggestion {
  code: string
  label: string
  confidence: number
  justification: string
  amount: number
  reference: string
}

interface AIResponse {
  codes: CodeSuggestion[]
  warnings: string[]
  notes: string
}

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY
const ANTHROPIC_API_URL = 'https://api.anthropic.com/v1/messages'

export async function generateBillingCodes(prompt: string): Promise<AIResponse> {
  if (!ANTHROPIC_API_KEY) {
    throw new Error('ANTHROPIC_API_KEY not configured')
  }

  try {
    const response = await axios.post(
      ANTHROPIC_API_URL,
      {
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 1024,
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
      },
      {
        headers: {
          'x-api-key': ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01',
          'content-type': 'application/json',
        },
      }
    )

    // Extract text from Claude response
    const content = response.data.content[0]?.text || ''

    // Parse JSON from response
    const jsonMatch = content.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      throw new Error('No valid JSON found in AI response')
    }

    const parsed: AIResponse = JSON.parse(jsonMatch[0])
    return parsed
  } catch (error) {
    console.error('AI Service Error:', error)
    throw new Error(`Failed to generate billing codes: ${error}`)
  }
}

// Safety filter for medical AI responses
export function validateMedicalResponse(response: AIResponse): boolean {
  // Basic validation
  if (!Array.isArray(response.codes) || response.codes.length === 0) {
    return false
  }

  // Ensure all codes have required fields
  return response.codes.every(
    (code) =>
      code.code &&
      code.label &&
      typeof code.confidence === 'number' &&
      code.confidence >= 0 &&
      code.confidence <= 1
  )
}
