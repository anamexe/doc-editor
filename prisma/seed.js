/* eslint-disable @typescript-eslint/no-require-imports */
const { PrismaClient } = require("@prisma/client");
const db = new PrismaClient();

async function main() {
  const users = [
    { name: "Asha", email: "asha@test.com" },
    { name: "Ravi", email: "ravi@test.com" },
  ];

  for (const user of users) {
    // create the user only if it doesn't exist
    await db.user.upsert({ where: { email: user.email }, update: {}, create: user });
  }
}

main().finally(() => db.$disconnect());
