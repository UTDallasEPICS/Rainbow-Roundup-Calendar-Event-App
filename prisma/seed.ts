import { PrismaClient, Role } from "./generated/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { google } from "googleapis";
import "dotenv/config";

const connectionString = `${process.env.DATABASE_URL}`;
const adapter = new PrismaBetterSqlite3({ url: connectionString });
const prisma = new PrismaClient({ adapter }); 

async function main() {
  console.log('Start seeding...')

  const samUser = await prisma.user.findUnique({
    where: {
      email: 'samuel.ma@npts.tech'
    }
  })

  if (!samUser) {
    await prisma.user.create
      ({
        data: {
            email: 'samuel.ma@npts.tech',
            firstname: 'Samuel',
            lastname: 'Ma',
            role: Role.SUPER,
        }
      })
    } 

  const kimberlyUser = await prisma.user.findUnique({
    where: {
      email: 'kimberly@rrup.org'
    }
  })

  if (!kimberlyUser) {
    await prisma.user.create({
      data: {
        email: 'kimberly@rrup.org',
        firstname: 'Kimberly',
        lastname: 'Kantor',
        role: Role.SUPER,
      }
    })
  }


  // Seed leadership team for About Us page
  const kimberlyKantor = await prisma.leadershipTeam.findFirst({
    where: {
      name: 'Kimberly Kantor'
    }
  })

  if (!kimberlyKantor) {
    await prisma.leadershipTeam.create
      ({
        data: {
            name: 'Kimberly Kantor',
            role: 'Executive Director',
            description: 'Kimberly Kantor is an Adapted Physical Education Consultant for school districts across North Texas (Region X). Focusing on students with special needs in physical education and recreation, she dedicates time to helping students celebrate their accomplishments and showcase their athletic abilities.',
            picture: '/images/kimberly.png',
        }
      })
    }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });