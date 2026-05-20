// Lightweight client-side auth simulation. No real backend yet.
// Tracks failed attempts per phone in localStorage.

const SESSION_KEY = "cruise.session";
const USERS_KEY = "cruise.users";
const ATTEMPTS_KEY = "cruise.attempts";
const LOCKOUT_MS = 5 * 60 * 1000;
const MAX_ATTEMPTS = 5;

export interface CruiseUser {
  phone: string;
  password: string;
  name: string;
  createdAt: number;
}

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try { return JSON.parse(localStorage.getItem(key) || "") as T; } catch { return fallback; }
}
function write(key: string, val: unknown) {
  if (typeof window === "undefined") return;
  localStorage.setItem(key, JSON.stringify(val));
}

export function passwordStrength(pw: string): { score: 0|1|2|3|4; label: string } {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  const labels = ["Too weak", "Weak", "Okay", "Strong", "Excellent"];
  return { score: score as 0|1|2|3|4, label: labels[score] };
}

export function normalizePhone(p: string) {
  return p.replace(/[^\d+]/g, "");
}

export function signUp(input: { phone: string; password: string; name: string }) {
  const phone = normalizePhone(input.phone);
  if (phone.length < 7) throw new Error("Enter a valid phone number");
  if (passwordStrength(input.password).score < 2) throw new Error("Password too weak");
  if (!input.name.trim()) throw new Error("Name is required");
  const users = read<CruiseUser[]>(USERS_KEY, []);
  if (users.some(u => u.phone === phone)) throw new Error("Account already exists");
  const user: CruiseUser = { phone, password: input.password, name: input.name.trim(), createdAt: Date.now() };
  users.push(user);
  write(USERS_KEY, users);
  write(SESSION_KEY, { phone, name: user.name });
  return user;
}

export function login(input: { phone: string; password: string }) {
  const phone = normalizePhone(input.phone);
  const attempts = read<Record<string, { count: number; lockedUntil: number }>>(ATTEMPTS_KEY, {});
  const rec = attempts[phone] || { count: 0, lockedUntil: 0 };
  if (rec.lockedUntil > Date.now()) {
    const mins = Math.ceil((rec.lockedUntil - Date.now()) / 60000);
    throw new Error(`Too many attempts. Try again in ${mins} min.`);
  }
  const users = read<CruiseUser[]>(USERS_KEY, []);
  const user = users.find(u => u.phone === phone && u.password === input.password);
  if (!user) {
    rec.count += 1;
    if (rec.count >= MAX_ATTEMPTS) { rec.lockedUntil = Date.now() + LOCKOUT_MS; rec.count = 0; }
    attempts[phone] = rec;
    write(ATTEMPTS_KEY, attempts);
    const left = MAX_ATTEMPTS - rec.count;
    throw new Error(rec.lockedUntil ? "Account temporarily locked." : `Wrong credentials. ${left} attempts left.`);
  }
  attempts[phone] = { count: 0, lockedUntil: 0 };
  write(ATTEMPTS_KEY, attempts);
  write(SESSION_KEY, { phone, name: user.name });
  return user;
}

export function getSession(): { phone: string; name: string } | null {
  return read<{ phone: string; name: string } | null>(SESSION_KEY, null);
}

export function logout() {
  if (typeof window !== "undefined") localStorage.removeItem(SESSION_KEY);
}

export function getAttemptInfo(phone: string) {
  const attempts = read<Record<string, { count: number; lockedUntil: number }>>(ATTEMPTS_KEY, {});
  return attempts[normalizePhone(phone)] || { count: 0, lockedUntil: 0 };
}
