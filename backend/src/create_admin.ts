
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
    const email = 'admin@example.com';
    const password = 'adminpassword';
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create Admin
    const user = await prisma.user.upsert({
        where: { email },
        update: { accountType: 'ADMIN' },
        create: {
            email,
            username: 'AdminUser',
            password: hashedPassword,
            accountType: 'ADMIN',
        },
    });

    console.log(`Admin user ready: ${user.email} / ${password} (ID: ${user.id})`);

    // Create Club Owner (if different) or use Admin
    // Let's create a separate user for the club owner to be realistic
    const ownerEmail = 'clubowner@example.com';
    const ownerPassword = 'ownerpassword';
    const hashedOwnerPassword = await bcrypt.hash(ownerPassword, 10);

    const owner = await prisma.user.upsert({
        where: { email: ownerEmail },
        update: {},
        create: {
            email: ownerEmail,
            username: 'ClubOwner',
            password: hashedOwnerPassword,
            accountType: 'PLAYER', // or CLUB
        },
    });

    // Create Club
    const club = await prisma.club.upsert({
        where: { name: 'Test Club for Deletion' },
        update: { ownerId: owner.id },
        create: {
            name: 'Test Club for Deletion',
            description: 'Auto-generated club for testing',
            ownerId: owner.id
        }
    });

    // Create Membership
    await prisma.clubMembership.upsert({
        where: { userId_clubId: { userId: owner.id, clubId: club.id } },
        update: {},
        create: {
            userId: owner.id,
            clubId: club.id,
            role: 'ADMIN',
            status: 'ACCEPTED'
        }
    });

    console.log(`Club ready: ${club.name} (ID: ${club.id}) owned by ${owner.username}`);
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
