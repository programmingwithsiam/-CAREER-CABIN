import type { User } from "firebase/auth";

export const ADMIN_EMAIL = "mdsiamahmmedloselovestroy@gmail.com";

export function isAdmin(user: User | null): boolean {
  return user?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();
}
