// scripts/seed.ts - Sample data for development
import { PrismaClient } from '@prisma/client'
import { hashPassword } from '../lib/auth'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database...')

  // Create sample doctor
  const doctor = await prisma.user.upsert({
    where: { email: 'dr.dupont@example.com' },
    update: {},
    create: {
      email: 'dr.dupont@example.com',
      password: await hashPassword('TestPassword123'),
      firstName: 'Jean',
      lastName: 'Dupont',
      speciality: 'Médecin généraliste',
      license: 'OM123456',
    },
  })

  console.log(`✅ Created doctor: ${doctor.email}`)

  // Create sample patients
  const patient1 = await prisma.patient.upsert({
    where: { id: 'patient-1' },
    update: {},
    create: {
      id: 'patient-1',
      userId: doctor.id,
      firstName: 'Marie',
      lastName: 'Martin',
      dateOfBirth: new Date('1965-05-15'),
      ald: true,
    },
  })

  console.log(`✅ Created patient: ${patient1.firstName} ${patient1.lastName}`)

  // Create sample consultation
  const consultation = await prisma.consultation.create({
    data: {
      userId: doctor.id,
      patientId: patient1.id,
      textConclusion: 'Suivi HTA, bien équilibrée, ECG normal',
      ageAtConsultation: 58,
      isAld: true,
      isDomiciliary: false,
      isTechnical: true,
    },
  })

  console.log(`✅ Created consultation: ${consultation.id}`)

  // Create sample billing codes
  await prisma.billingCode.createMany({
    data: [
      {
        consultationId: consultation.id,
        code: 'C',
        label: 'Consultation',
        amount: 25.0,
        confidence: 0.95,
        justification: 'Consultation standard pour suivi HTA',
        legalReference: 'NGAP Article 1',
      },
      {
        consultationId: consultation.id,
        code: 'ECG',
        label: 'Électrocardiogramme',
        amount: 12.0,
        confidence: 0.90,
        justification: 'Acte technique de bilan cardiaque',
        legalReference: 'CCAM DEQP001',
      },
      {
        consultationId: consultation.id,
        code: 'MCG',
        label: 'Majoration ALD',
        amount: 9.0,
        confidence: 0.85,
        justification: 'Patient ALD - majoration applicable',
        legalReference: 'NGAP ALD',
      },
    ],
  })

  console.log(`✅ Created sample billing codes`)

  console.log('✅ Database seeded successfully!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
