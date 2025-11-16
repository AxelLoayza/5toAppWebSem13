import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import GithubProvider from "next-auth/providers/github";
import CredentialsProvider from "next-auth/providers/credentials";
import { validateCredentials } from "@/lib/users";
import { isBlocked, recordFailedAttempt, clearAttempts } from "@/lib/loginAttempts";

export const authOptions = {
    providers: [
        GoogleProvider({
            clientId: process.env.GOOGLE_CLIENT_ID as string,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
        }),
        GithubProvider({
            clientId: process.env.GITHUB_ID as string,
            clientSecret: process.env.GITHUB_SECRET as string,
        }),
        CredentialsProvider({
            name: "Credentials",
            credentials: {
                email: { label: "Email", type: "email", placeholder: "tu@email.com" },
                password: { label: "Password", type: "password", placeholder: "Tu contraseña" }
            },
            async authorize(credentials) {
                if (!credentials?.email || !credentials?.password) {
                    throw new Error("Email y contraseña son requeridos");
                }

                // Verificar si el usuario está bloqueado
                const blockStatus = isBlocked(credentials.email);
                if (blockStatus.blocked) {
                    const minutesLeft = Math.ceil((blockStatus.blockedUntil!.getTime() - Date.now()) / 60000);
                    throw new Error(`Cuenta bloqueada. Intenta de nuevo en ${minutesLeft} minutos`);
                }

                // Validar credenciales con bcrypt
                const user = await validateCredentials(credentials.email, credentials.password);
                
                if (!user) {
                    // Registrar intento fallido
                    const attemptResult = recordFailedAttempt(credentials.email);
                    
                    if (attemptResult.blocked) {
                        throw new Error(`Demasiados intentos fallidos. Cuenta bloqueada por 15 minutos`);
                    }
                    
                    throw new Error(`Credenciales inválidas. Te quedan ${attemptResult.attemptsLeft} intentos`);
                }

                // Login exitoso - limpiar intentos fallidos
                clearAttempts(credentials.email);

                return {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                };
            },
        }),
    ],
    pages: {
        signIn: '/signIn',
    },
    secret: process.env.NEXTAUTH_SECRET,
};

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };