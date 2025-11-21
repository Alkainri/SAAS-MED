// middleware/auth.ts - JWT verification middleware
import type { NextApiRequest, NextApiResponse } from 'next'
import { verifyToken, TokenPayload } from '@/lib/auth'

declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload
    }
  }
}

export function withAuth(handler: any) {
  return async (req: NextApiRequest, res: NextApiResponse) => {
    const authHeader = req.headers.authorization
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing or invalid token' })
    }

    const token = authHeader.slice(7)
    const payload = verifyToken(token)
    if (!payload) {
      return res.status(401).json({ error: 'Invalid token' })
    }

    ;(req as any).user = payload
    return handler(req, res)
  }
}
