"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  updateProfile,
  User,
} from "firebase/auth";
import { auth } from "@/lib/firebase";
import {
  ensureUserProfile,
  getUserPurposes,
  saveUserPurposes,
  type MemberPurpose,
} from "@/lib/user-profile";
import PurposePicker from "@/components/onboarding/PurposePicker";
import ThemeToggle from "@/components/ui/ThemeToggle";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [accountUser, setAccountUser] = useState<User | null>(null);
  const [purposeStep, setPurposeStep] = useState(false);
  const [selectedPurposes, setSelectedPurposes] = useState<MemberPurpose[]>([]);

  async function register(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setLoading(true);
    let createdUser: User | null = null;

    try {
      const result = await createUserWithEmailAndPassword(auth, email, password);
      createdUser = result.user;
      setAccountUser(result.user);
      await updateProfile(result.user, { displayName: name });
      await ensureUserProfile(result.user);
      setSelectedPurposes([]);
      setPurposeStep(true);
    } catch (err: unknown) {
      const code = (err as { code?: string }).code;
      if (createdUser) {
        console.error("Account was created but profile setup failed:", err);
        setSelectedPurposes([]);
        setPurposeStep(true);
        setError("Account created, but setup did not finish. Continue or skip to retry.");
      } else {
        setError(
          code === "auth/email-already-in-use"
            ? "This email is already registered."
            : code === "auth/invalid-email"
            ? "Please enter a valid email."
            : "Registration failed. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  }

  async function googleRegister() {
    setError("");
    setLoading(true);
    let signedInUser: User | null = null;

    try {
      const result = await signInWithPopup(auth, new GoogleAuthProvider());
      signedInUser = result.user;
      setAccountUser(result.user);
      await ensureUserProfile(result.user);
      const savedPurposes = await getUserPurposes(result.user);
      if (savedPurposes === null) {
        setSelectedPurposes([]);
        setPurposeStep(true);
      } else {
        router.replace("/student/dashboard");
      }
    } catch (err: unknown) {
      console.error("Google registration setup failed:", err);
      setError(
        signedInUser
          ? "Signed in, but profile setup could not finish. Please retry."
          : "Google registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function savePurposeSelection(purposes: readonly MemberPurpose[]) {
    if (!accountUser) return;

    setError("");
    setLoading(true);
    try {
      await ensureUserProfile(accountUser);
      await saveUserPurposes(accountUser, purposes);
      router.replace("/student/dashboard");
    } catch (err: unknown) {
      console.error("Could not save purpose preferences:", err);
      setError("Could not save your choices. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function continueToWorkspace() {
    if (selectedPurposes.length === 0) {
      setError("Choose at least one purpose, or skip for now.");
      return;
    }
    void savePurposeSelection(selectedPurposes);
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
          <h1 className="text-2xl font-semibold">
            {purposeStep ? "Make this space yours / নিজের মতো সাজাও" : "Create your account"}
          </h1>
          <p className="mt-2 text-sm text-gray-400">
            {purposeStep
              ? "Choose what fits now. You can change this later. / এখন যেটা মানায় বেছে নাও—পরে বদলাতে পারবে।"
              : "Start building better study habits today."}
          </p>

          {error && (
            <p role="alert" className="mt-5 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
              {error}
            </p>
          )}

          {purposeStep ? (
            <div className="mt-7 space-y-5">
              <PurposePicker
                selected={selectedPurposes}
                onChange={(purposes) => {
                  setSelectedPurposes(purposes);
                  setError("");
                }}
                disabled={loading}
              />
              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void savePurposeSelection([])}
                  className="min-h-12 rounded-xl border border-white/10 px-5 py-3 text-sm disabled:opacity-50"
                >
                  {loading ? "Saving... / সংরক্ষণ হচ্ছে..." : "Skip for now / এখন বাদ দাও"}
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={continueToWorkspace}
                  className="min-h-12 rounded-xl bg-orange-500 px-5 py-3 text-sm font-semibold text-black disabled:opacity-50"
                >
                  {loading ? "Saving... / সংরক্ষণ হচ্ছে..." : "Continue / এগিয়ে যাও"}
                </button>
              </div>
            </div>
          ) : (
            <>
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
            </>
          )}
        </div>
      </div>
    </main>
  );
}
