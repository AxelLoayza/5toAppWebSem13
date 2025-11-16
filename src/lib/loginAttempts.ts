// Sistema de bloqueo por intentos fallidos
interface LoginAttempt {
  count: number;
  lastAttempt: number;
  blockedUntil?: number;
}

const loginAttempts = new Map<string, LoginAttempt>();

const MAX_ATTEMPTS = 5;
const BLOCK_DURATION = 15 * 60 * 1000; // 15 minutos
const RESET_TIME = 5 * 60 * 1000; // 5 minutos para resetear contador

export function recordFailedAttempt(email: string): { blocked: boolean; attemptsLeft: number; blockedUntil?: Date } {
  const now = Date.now();
  const attempt = loginAttempts.get(email);

  if (attempt) {
    // Si ha pasado el tiempo de reseteo, reiniciar contador
    if (now - attempt.lastAttempt > RESET_TIME) {
      loginAttempts.set(email, { count: 1, lastAttempt: now });
      return { blocked: false, attemptsLeft: MAX_ATTEMPTS - 1 };
    }

    // Incrementar intentos fallidos
    const newCount = attempt.count + 1;
    
    if (newCount >= MAX_ATTEMPTS) {
      const blockedUntil = now + BLOCK_DURATION;
      loginAttempts.set(email, { count: newCount, lastAttempt: now, blockedUntil });
      return { blocked: true, attemptsLeft: 0, blockedUntil: new Date(blockedUntil) };
    }

    loginAttempts.set(email, { count: newCount, lastAttempt: now });
    return { blocked: false, attemptsLeft: MAX_ATTEMPTS - newCount };
  }

  // Primer intento fallido
  loginAttempts.set(email, { count: 1, lastAttempt: now });
  return { blocked: false, attemptsLeft: MAX_ATTEMPTS - 1 };
}

export function isBlocked(email: string): { blocked: boolean; blockedUntil?: Date } {
  const now = Date.now();
  const attempt = loginAttempts.get(email);

  if (!attempt || !attempt.blockedUntil) {
    return { blocked: false };
  }

  // Si el bloqueo ha expirado, limpiar
  if (now > attempt.blockedUntil) {
    loginAttempts.delete(email);
    return { blocked: false };
  }

  return { blocked: true, blockedUntil: new Date(attempt.blockedUntil) };
}

export function clearAttempts(email: string): void {
  loginAttempts.delete(email);
}
