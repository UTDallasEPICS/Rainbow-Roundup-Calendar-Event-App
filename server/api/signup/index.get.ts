import { visibleSignupWithUser } from "~/server/utils/userVisibility";
import type { User } from "~/prisma/generated/client";
import { auth } from "~/server/auth";

export default defineEventHandler(async (event) =>{
    const prisma = event.context.prisma;
    const session = await auth.api.getSession({
            headers:  event.headers
        })
    const user = session?.user as User | undefined;
    try{

        const signups = await prisma.signUp.findMany({ include: { Event: true, User: true } });
        setResponseStatus(event, 200);
        return signups.map(signup => visibleSignupWithUser(signup, user));
    } catch (error) {
        setResponseStatus(event, 500);
        const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
        return {
            error: `Error fetching signups: ${errorMessage}`,
        };
    }
})
