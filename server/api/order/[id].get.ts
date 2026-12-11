import { canViewUserDetails, visibleSignup } from "~/server/utils/userVisibility";
import { defineEventHandler, setResponseStatus, getRouterParam, createError } from "h3";
import type { User } from "../../../types/session";
import { auth } from "~/server/auth"
export default defineEventHandler(async (event) => {
    const orderId = getRouterParam(event, "id"); 
    const session = await auth.api.getSession({
      headers:  event.headers
    })
    const user = session?.user as User | undefined;
    const prisma = event.context.prisma;

    if (!orderId) {
        setResponseStatus(event, 400);
        return {
            error: "Order ID is required",
        };
    }

    try {
        const order = await prisma.order.findUnique({
            where: { 
                id: orderId
             },
            include: {
                OrderItems: {
                    include: {
                        ItemVariants: {
                            include: { item: true },
                        },
                    },
                },
                User: true,
                event: {
                    include: {
                        SignUps: true
                    }
                }
            },
        });

        // Auth check
        if (!order || !canViewUserDetails(user, order.userId)) {
            throw createError({
                statusMessage: "Unauthenticated",
                statusCode: 403,
            });
        }

        setResponseStatus(event, 200);
        return {
            data: order.event ? {
                ...order,
                event: { ...order.event, SignUps: order.event.SignUps.map(signup => visibleSignup(signup, user)) },
            } : order,
        };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
        setResponseStatus(event, 500);
        return {
            error: errorMessage,
        };
    }
});
