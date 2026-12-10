"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  getRedirectResult,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithRedirect,
  User,
} from "firebase/auth";
import { auth } from "@/lib/firebase";
import { ensureUserProfile } from "@/lib/user-profile";
import ThemeToggle from "@/components/ui/ThemeToggle";

function getErrorCode(error: unknown) {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string"
  ) {
    return error.code;
  }
  return "";
}

function getGoogleSignInError(error: unknown) {
  const code = getErrorCode(error);
  if (code === "auth/unauthorized-domain") {
    return "Google sign-in is not enabled for this site. Add its domain to Firebase Authentication's authorized domains.";
  }
  if (code === "auth/operation-not-allowed") {
    return "Google sign-in is disabled. Enable the Google provider in Firebase Authentication.";
  }
  if (code === "auth/network-request-failed") {
    return "Google sign-in could not reach Firebase. Check your internet connection and try again.";
  }
  if (code === "auth/popup-blocked") {
    return "The sign-in popup was blocked. Allow popups for this site and try again.";
  }
  return code
    ? `Google sign-in failed (${code}). Check Firebase Authentication settings and try again.`
    : "Google sign-in failed. Check Firebase Authentication settings and try again.";
}

async function getPostLoginPath(user: User) {
  try {
    await ensureUserProfile(user);
  } catch (err: unknown) {
    console.error("Could not ensure the user profile:", err);
  }

  const { claims } = await user.getIdTokenResult(true);
  const hasAdminClaim =
    claims.admin === true ||
    claims.superAdmin === true ||
    claims.role === "admin" ||
    claims.role === "super_admin";
  return hasAdminClaim ? "/admin/dashboard" : "/student/dashboard";
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    let active = true;

    async function finishGoogleRedirect() {
      try {
        const result = await getRedirectResult(auth);
        if (!result || !active) return;

        setLoading(true);
        const destination = await getPostLoginPath(result.user);
        if (active) router.replace(destination);
      } catch (err: unknown) {
        console.error("Google sign-in failed:", err);
        if (active) setError(getGoogleSignInError(err));
      } finally {
        if (active) setLoading(false);
      }
    }

    void finishGoogleRedirect();
    return () => {
      active = false;
    };
  }, [router]);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = await signInWithEmailAndPassword(auth, email, password);
      const destination = await getPostLoginPath(result.user);
      router.replace(destination);
    } catch (err: unknown) {
      const code = getErrorCode(err);
      console.error("Email sign-in failed:", err);
      setError(
        code === "auth/invalid-credential" ||
          code === "auth/user-not-found" ||
          code === "auth/wrong-password"
          ? "Incorrect email or password."
          : code === "auth/too-many-requests"
          ? "Too many attempts. Try again later."
          : code
          ? `Login failed (${code}). Please try again.`
          : "Login failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function googleLogin() {
    setError("");
    setLoading(true);

    try {
      const provider = new GoogleAuthProvider();
      await signInWithRedirect(auth, provider);
    } catch (err: unknown) {
      console.error("Could not start Google sign-in:", err);
      setError(getGoogleSignInError(err));
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen bg-[var(--background)] text-[var(--foreground)] lg:grid-cols-[1fr_460px]">
      <section className="hidden border-r border-white/[0.07] p-10 lg:flex lg:flex-col lg:justify-between">
        <Link href="/" className="text-xl font-bold">Career<span className="text-orange-500"> Cabin</span></Link>
        <div className="max-w-xl">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-orange-400">Member workspace</p>
          <p className="mt-5 text-5xl font-semibold leading-tight tracking-tight">A quieter way to get serious work done.</p>
        </div>
        <p className="text-xs text-[#64716c]">Plan · Focus · Practice · Progress</p>
      </section>
      <div className="flex min-h-screen items-center px-5 py-12 sm:px-10 lg:px-12">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-10 flex items-center justify-between gap-3">
            <Link href="/" className="text-xl font-bold lg:hidden">Career<span className="text-orange-500"> Cabin</span></Link>
            <ThemeToggle compact />
          </div>
          <h1 className="text-2xl font-semibold">Welcome back</h1>
          <p className="mt-2 text-sm text-[#94a3a1]">
            Sign in to continue your learning journey.
          </p>

          {error && (
            <p role="alert" className="mt-5 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
              {error}
            </p>
          )}

          <form onSubmit={login} className="mt-7 space-y-5">
            <div>
              <label htmlFor="email" className="mb-2 block text-sm text-gray-300">
                Email address
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-white/10 bg-[#090b0a] px-4 py-3 outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-2 block text-sm text-gray-300">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-lg border border-white/10 bg-[#111513] px-4 py-3 pr-16 outline-none focus:border-orange-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 flex h-11 min-w-11 -translate-y-1/2 touch-manipulation items-center justify-center rounded-md px-2 text-xs text-[#94a3a1]"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <div className="text-right">
              <Link href="/forgot-password" className="text-xs text-orange-400 hover:text-orange-300">
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="min-h-12 w-full touch-manipulation rounded-xl bg-orange-500 py-3 font-semibold text-black transition hover:bg-orange-400 active:scale-[0.99] disabled:opacity-50"
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-white/10" />
            <span className="text-xs text-gray-500">OR CONTINUE WITH</span>
            <div className="h-px flex-1 bg-white/10" />
          </div>

          <button
            type="button"
            onClick={googleLogin}
            disabled={loading}
            className="min-h-12 w-full touch-manipulation rounded-xl border border-white/10 py-3 text-sm font-medium transition hover:bg-white/5 active:scale-[0.99] disabled:opacity-50"
          >
            Continue with Google
          </button>

          <p className="mt-7 text-center text-sm text-gray-400">
            New to Career Cabin?{" "}
            <Link href="/register" className="font-semibold text-orange-400">
              Create account
            </Link>
          </p>
        </div>

        <Link href="/" className="mt-7 block text-center text-sm text-[#64716c] hover:text-white">
          ← Back to website
        </Link>
      </div>
    </main>
  );
}
