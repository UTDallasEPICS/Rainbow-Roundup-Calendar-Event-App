import { defineEventHandler, getRouterParam } from "h3";
import { auth } from "~/server/auth";
import { visibleSignupWithUser } from "~/server/utils/userVisibility";

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, "id");
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: "Signup ID is required." });
  }

  const session = await auth.api.getSession({ headers: event.headers });
  const signup = await event.context.prisma.signUp.findUnique({
    where: { id },
    include: { Event: true, User: true },
  });

  if (!signup) {
    throw createError({ statusCode: 404, statusMessage: "Signup not found." });
  }

  return { SignUp: visibleSignupWithUser(signup, session?.user) };
});
