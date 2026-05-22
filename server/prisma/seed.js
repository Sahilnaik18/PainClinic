import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
import prismaPkg from '@prisma/client';

const { PrismaClient, Role } = prismaPkg;

dotenv.config();

const prisma = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_SEED_EMAIL || 'admin@spineclinic.com';
  const password = process.env.ADMIN_SEED_PASSWORD || 'Admin@123';
  const existing = await prisma.user.findUnique({ where: { email } });

  if (!existing) {
    const hashedPassword = await bcrypt.hash(password, 10);

    await prisma.user.create({
      data: {
        name: 'Clinic Admin',
        email,
        password: hashedPassword,
        role: Role.ADMIN,
      },
    });

    console.log(`Seeded admin user: ${email}`);
  } else {
    console.log(`Admin user already exists: ${email}`);
  }

  const today = new Date();

  await prisma.clinicSetting.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      sundayClosed: true,
      openingTime: '08:00',
      closingTime: '14:00',
      weeklyClosedDays: [],
      recurringBreaks: [
        {
          dayOfWeek: 1,
          label: 'Lunch Break',
          startTime: '12:30',
          endTime: '13:00',
        },
      ],
    },
  });

  for (let dayOffset = 0; dayOffset < 7; dayOffset += 1) {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + dayOffset);
    for (const time of ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00']) {
      const existingSlot = await prisma.appointmentSlot.findFirst({
        where: {
          date,
          time,
          service: null,
        },
      });

      if (!existingSlot) {
        await prisma.appointmentSlot.create({
          data: {
            date,
            time,
            capacity: 2,
            isActive: true,
            service: null,
            notes: 'Seeded default slot',
          },
        });
      }
    }
  }

  console.log('Seeded default appointment slots for the next 7 days.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
