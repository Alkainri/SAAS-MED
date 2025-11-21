// __tests__/unit/auth.test.ts
import { generateToken, verifyToken, comparePassword, hashPassword } from '@/lib/auth'

describe('Auth Utils', () => {
  describe('JWT', () => {
    it('should generate and verify token', async () => {
      const payload = { userId: 'test-123', email: 'test@example.com' }
      const token = generateToken(payload)
      expect(token).toBeTruthy()

      const verified = verifyToken(token)
      expect(verified).toEqual(payload)
    })

    it('should return null for invalid token', () => {
      const verified = verifyToken('invalid-token')
      expect(verified).toBeNull()
    })
  })

  describe('Password', () => {
    it('should hash and compare password correctly', async () => {
      const password = 'SecurePassword123'
      const hash = await hashPassword(password)

      expect(hash).not.toBe(password)
      const isMatch = await comparePassword(password, hash)
      expect(isMatch).toBe(true)

      const isWrongMatch = await comparePassword('WrongPassword', hash)
      expect(isWrongMatch).toBe(false)
    })
  })
})
