// pages/api/auth/register.ts - User registration
import type { NextApiRequest, NextApiResponse } from 'next'
import { PrismaClient } from '@prisma/client'
import { hashPassword, generateToken } from '@/lib/auth'

const prisma = new PrismaClient()

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const { email, password, firstName, lastName, speciality } = req.body

  if (!email || !password || !firstName || !lastName) {
    return res.status(400).json({ error: 'Missing required fields' })
  }

  try {
    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing) {
      return res.status(409).json({ error: 'User already exists' })
    }

    const hashedPassword = await hashPassword(password)
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        firstName,
        lastName,
        speciality: speciality || 'Médecin généraliste',
      },
    })

    const token = generateToken({ userId: user.id, email: user.email })

    res.status(201).json({
      user: { id: user.id, email: user.email, firstName, lastName },
      token,
    })
  } catch (error) {
    console.error('Registration error:', error)
    res.status(500).json({ error: 'Registration failed' })
  }
}
