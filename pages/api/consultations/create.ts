// pages/api/consultations/create.ts - Create consultation and generate codes
import type { NextApiRequest, NextApiResponse } from 'next'
import { PrismaClient } from '@prisma/client'
import { withAuth } from '@/middleware/auth'
import { buildPrompt } from '@/lib/ai-prompt'
import { generateBillingCodes, validateMedicalResponse } from '@/lib/ai-service'

const prisma = new PrismaClient()

async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const user = (req as any).user
  const { patientId, textConclusion, ageAtConsultation, isAld, isDomiciliary, isTechnical } =
    req.body

  if (!patientId || !textConclusion) {
    return res.status(400).json({ error: 'Missing required fields' })
  }

  try {
    // Create consultation record
    const consultation = await prisma.consultation.create({
      data: {
        userId: user.userId,
        patientId,
        textConclusion,
        ageAtConsultation: ageAtConsultation || undefined,
        isAld: isAld || false,
        isDomiciliary: isDomiciliary || false,
        isTechnical: isTechnical || false,
      },
    })

    // Build AI prompt
    const prompt = buildPrompt(
      textConclusion,
      ageAtConsultation,
      isAld,
      isDomiciliary,
      isTechnical
    )

    // Generate billing codes via AI
    const aiResponse = await generateBillingCodes(prompt)

    // Validate response
    if (!validateMedicalResponse(aiResponse)) {
      return res.status(400).json({ error: 'Invalid AI response' })
    }

    // Save suggested codes
    const codes = await Promise.all(
      aiResponse.codes.map((code) =>
        prisma.billingCode.create({
          data: {
            consultationId: consultation.id,
            code: code.code,
            label: code.label,
            amount: code.amount,
            confidence: code.confidence,
            justification: code.justification,
            legalReference: code.reference,
          },
        })
      )
    )

    // Log action (for GDPR audit)
    await prisma.auditLog.create({
      data: {
        userId: user.userId,
        action: 'GENERATE_BILLING_CODES',
        details: JSON.stringify({
          consultationId: consultation.id,
          codesCount: codes.length,
          confidence: codes.map((c) => c.confidence),
        }),
        ipAddress: req.headers['x-forwarded-for'] as string,
      },
    })

    res.status(201).json({
      consultation,
      suggestedCodes: codes,
      warnings: aiResponse.warnings,
      notes: aiResponse.notes,
    })
  } catch (error) {
    console.error('Consultation creation error:', error)
    res.status(500).json({ error: 'Failed to create consultation and generate codes' })
  }
}

export default withAuth(handler)
