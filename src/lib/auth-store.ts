// Real Supabase email/password auth. Keeps a tiny client-side rate-limit
// for failed attempts so the existing UI keeps its lockout feel.
import { supabase } from "@/integrations/supabase/client";

const ATTEMPTS_KEY = "cruise.attempts";
const LOCKOUT_MS = 5 * 60 * 1000;
const MAX_ATTEMPTS = 5;

export function passwordStrength(pw: string): { score: 0 | 1 | 2 | 3 | 4; label: string } {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  const labels = ["Too weak", "Weak", "Okay", "Strong", "Excellent"];
  return { score: score as 0 | 1 | 2 | 3 | 4, label: labels[score] };
}

function readAttempts(): Record<string, { count: number; lockedUntil: number }> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(ATTEMPTS_KEY) || "{}");
  } catch {
    return {};
  }
}
function writeAttempts(v: Record<string, { count: number; lockedUntil: number }>) {
  if (typeof window === "undefined") return;
  localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(v));
}

export async function signUp(input: { email: string; password: string; name: string }) {
  const email = input.email.trim().toLowerCase();
  if (!email.includes("@")) throw new Error("Enter a valid email");
  if (passwordStrength(input.password).score < 2) throw new Error("Password too weak");
  if (!input.name.trim()) throw new Error("Name is required");

  const { error } = await supabase.auth.signUp({
    email,
    password: input.password,
    options: {
      emailRedirectTo: typeof window !== "undefined" ? window.location.origin : undefined,
      data: { name: input.name.trim() },
    },
  });
  if (error) throw new Error(error.message);
}

export async function login(input: { email: string; password: string }) {
  const email = input.email.trim().toLowerCase();
  const attempts = readAttempts();
  const rec = attempts[email] || { count: 0, lockedUntil: 0 };
  if (rec.lockedUntil > Date.now()) {
    const mins = Math.ceil((rec.lockedUntil - Date.now()) / 60000);
    throw new Error(`Too many attempts. Try again in ${mins} min.`);
  }
  const { error } = await supabase.auth.signInWithPassword({ email, password: input.password });
  if (error) {
    rec.count += 1;
    if (rec.count >= MAX_ATTEMPTS) {
      rec.lockedUntil = Date.now() + LOCKOUT_MS;
      rec.count = 0;
    }
    attempts[email] = rec;
    writeAttempts(attempts);
    const left = MAX_ATTEMPTS - rec.count;
    throw new Error(
      rec.lockedUntil
        ? "Account temporarily locked."
        : `${error.message}. ${left} attempts left.`,
    );
  }
  attempts[email] = { count: 0, lockedUntil: 0 };
  writeAttempts(attempts);
}

export async function logout() {
  await supabase.auth.signOut();
}

export function getAttemptInfo(email: string) {
  return readAttempts()[email.trim().toLowerCase()] || { count: 0, lockedUntil: 0 };
}
