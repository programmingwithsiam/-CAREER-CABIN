"use client";

import { useState } from "react";
import Link from "next/link";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "@/lib/firebase";
import ThemeToggle from "@/components/ui/ThemeToggle";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function resetPassword(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    setError("");
    setLoading(true);

    try {
      await sendPasswordResetEmail(auth, email);
      setMessage("If an account exists for this email, a password reset link has been sent.");
    } catch {
      setError("Unable to send reset email. Please check your email and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--background)] px-5 py-12 text-[var(--foreground)]">
      <div className="w-full max-w-sm">
        <div className="flex items-center justify-between">
          <Link href="/" className="text-xl font-bold">
            Career<span className="text-orange-500"> Cabin</span>
          </Link>
          <ThemeToggle compact />
        </div>

        <h1 className="mt-10 text-2xl font-semibold">Reset password</h1>
        <p className="mt-2 text-sm leading-6 text-gray-400">
          Enter your registered email address to receive a password reset link.
        </p>

        {message && <p role="status" className="mt-5 rounded-xl bg-emerald-500/10 p-3 text-sm text-emerald-400">{message}</p>}
        {error && <p role="alert" className="mt-5 rounded-xl bg-red-500/10 p-3 text-sm text-red-400">{error}</p>}

        <form onSubmit={resetPassword} className="mt-7 space-y-5">
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email"
            className="w-full rounded-xl border border-white/10 bg-[#090b0a] px-4 py-3 outline-none focus:border-orange-500"
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-orange-500 py-3 font-semibold text-black hover:bg-orange-400 disabled:opacity-50"
          >
            {loading ? "Sending..." : "Send Reset Link"}
          </button>
        </form>

        <Link href="/login" className="mt-7 block text-center text-sm text-orange-400">
          ← Back to login
        </Link>
      </div>
    </main>
  );
}
