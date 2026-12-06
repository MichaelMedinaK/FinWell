import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Uso: npm run db:make-admin -- correo@ejemplo.com  (el primer administrador se crea así; luego se gestionan desde /admin).
async function makeAdmin(): Promise<void> {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) throw new Error('Indica el correo: npm run db:make-admin -- correo@ejemplo.com');

  const result = await prisma.user.updateMany({ where: { email }, data: { role: 'ADMIN' } });
  if (result.count === 0) throw new Error(`No existe un usuario con el correo ${email}.`);
  console.log(`${email} ahora es administrador.`);
}

makeAdmin()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
