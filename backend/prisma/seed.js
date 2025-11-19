const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  // Create admin user
  const hashedPassword = await bcrypt.hash('admin123', 10);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      name: 'Admin User',
      email: 'admin@example.com',
      password: hashedPassword,
      role: 'ADMIN',
      verified: true,
    },
  });

  // Create test user
  const testPassword = await bcrypt.hash('test123', 10);
  const testUser = await prisma.user.upsert({
    where: { email: 'test@example.com' },
    update: {},
    create: {
      name: 'Test User',
      email: 'test@example.com',
      password: testPassword,
      role: 'USER',
      verified: true,
    },
  });

  // Create sample form
  const form = await prisma.form.upsert({
    where: { id: 'sample-form-id' },
    update: {},
    create: {
      id: 'sample-form-id',
      title: 'Sample Survey',
      description: 'This is a sample form to test the application.',
      ownerId: testUser.id,
      published: true,
      questions: {
        create: [
          {
            type: 'SHORT_ANSWER',
            label: 'What is your name?',
            required: true,
            order: 0,
          },
          {
            type: 'MULTIPLE_CHOICE',
            label: 'What is your favorite color?',
            required: false,
            order: 1,
            options: ['Red', 'Blue', 'Green', 'Yellow'],
          },
        ],
      },
    },
  });

  console.log('Seed data created');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
