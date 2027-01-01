import { betterAuth } from "better-auth";
import { prismaAdapter } from 'better-auth/adapters/prisma'
import { prisma } from "../config/clients.js";

export const auth = betterAuth({
    database: prismaAdapter(prisma, {
        provider: 'postgresql',
    }),
    emailAndPassword: {
        enabled: true,
    },
    advanced: {
        disableOriginCheck: process.env.NODE_ENV !== "production",
    },
    trustedOrigins: [
        'http://localhost:5173',
        'https://sourcemind.ayankoley.me/'
    ]
});