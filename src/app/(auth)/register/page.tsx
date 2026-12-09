"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  updateProfile,
} from "firebase/auth";
import { auth } from "@/lib/firebase";
import { ensureUserProfile } from "@/lib/user-profile";
import ThemeToggle from "@/components/ui/ThemeToggle";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function register(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setLoading(true);

    try {
      const result = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(result.user, { displayName: name });
      await ensureUserProfile(result.user);
      router.replace("/student/dashboard");
    } catch (err: unknown) {
      const code = (err as { code?: string }).code;
      setError(
        code === "auth/email-already-in-use"
          ? "This email is already registered."
          : code === "auth/invalid-email"
          ? "Please enter a valid email."
          : "Registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function googleRegister() {
    setError("");
    setLoading(true);

    try {
      const result = await signInWithPopup(auth, new GoogleAuthProvider());
      await ensureUserProfile(result.user);
      router.replace("/student/dashboard");
    } catch {
      setError("Google registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen bg-[var(--background)] text-[var(--foreground)] lg:grid-cols-[1fr_460px]">
      <section className="hidden border-r border-white/[0.07] p-10 lg:flex lg:flex-col lg:justify-between">
        <Link href="/" className="text-xl font-bold">Career<span className="text-orange-500"> Cabin</span></Link>
        <div className="max-w-xl">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-orange-400">Build a routine</p>
          <p className="mt-5 text-5xl font-semibold leading-tight tracking-tight">Turn study time into steady progress.</p>
        </div>
        <p className="text-xs text-[#64716c]">Plan · Focus · Practice · Progress</p>
      </section>
      <div className="flex min-h-screen items-center px-5 py-12 sm:px-10 lg:px-12">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-10 flex items-center justify-between">
            <Link href="/" className="text-xl font-bold lg:hidden">Career<span className="text-orange-500"> Cabin</span></Link>
            <ThemeToggle compact />
          </div>
          <h1 className="text-2xl font-semibold">Create your account</h1>
          <p className="mt-2 text-sm text-gray-400">
            Start building better study habits today.
          </p>

          {error && (
            <p role="alert" className="mt-5 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
              {error}
            </p>
          )}

          <form onSubmit={register} className="mt-7 space-y-5">
            <div>
              <label htmlFor="name" className="mb-2 block text-sm text-gray-300">
                Full name
              </label>
              <input
                id="name"
                required
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="w-full rounded-xl border border-white/10 bg-[#090b0a] px-4 py-3 outline-none focus:border-orange-500"
              />
            </div>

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
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="w-full rounded-xl border border-white/10 bg-[#090b0a] px-4 py-3 pr-16 outline-none focus:border-orange-500"
                />
                <button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#94a3a1]">
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-orange-500 py-3 font-semibold text-black hover:bg-orange-400 disabled:opacity-50"
            >
              {loading ? "Creating account..." : "Create Account"}
            </button>
          </form>

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-white/10" />
            <span className="text-xs text-gray-500">OR</span>
            <div className="h-px flex-1 bg-white/10" />
          </div>

          <button
            type="button"
            onClick={googleRegister}
            disabled={loading}
            className="w-full rounded-xl border border-white/10 py-3 text-sm hover:bg-white/5 disabled:opacity-50"
          >
            Continue with Google
          </button>

          <p className="mt-7 text-center text-sm text-gray-400">
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-orange-400">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
