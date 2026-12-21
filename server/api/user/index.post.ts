import { randomUUID } from 'node:crypto';
import { parseKidBirthYears } from '~/server/utils/parseKidBirthYears';

export default defineEventHandler(async (event) => {
  const prisma = event.context.prisma;
  const body = await readBody(event);

  const birthDates = parseKidBirthYears(body.kidBirthYears);
  const phoneNum = body.phoneNum?.trim() || null;
  const address = body.address?.trim() || null;

  try {
    const existingUser = await prisma.user.findUnique({
      where: { email: body.email },
    });
    const existingPhone = phoneNum && await prisma.demographics.findUnique({
      where: { phoneNum },
    });

    if (existingUser) {
      setResponseStatus(event, 400);
      return {error: "User already exists." };
    }
    if (existingPhone) {
      setResponseStatus(event, 400);
      return {error: "An account with that phone number already exists" };
    }
    await prisma.user.create({
      data: {
        email: body.email,
        firstname: body.firstname,
        lastname: body.lastname,
        Demographic: {
          create: {
            phoneNum,
            address,
            kids: {
              create: birthDates?.map(birthDate => ({ id: randomUUID(), birthDate })),
            },
          },
        },
        profilePic: body.profilePic || "/default-profile.png",
        emailNotif: false,
        lastLoginAt: new Date(),
      },
    });

    return { message: "Account created." };
  } catch (err) {
    console.error("Signup error:", err);
    setResponseStatus(event, 500);
    return {error: "Failed to create account." };
  }
});
