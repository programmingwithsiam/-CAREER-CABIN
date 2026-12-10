import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import type { User } from "firebase/auth";
import { db } from "@/lib/firebase";

export const memberPurposeOptions = [
  { value: "academic", bn: "পরীক্ষা / একাডেমিক পড়া", en: "Academic study" },
  { value: "job-prep", bn: "চাকরির প্রস্তুতি", en: "Job preparation" },
  { value: "skill-learning", bn: "নতুন skill শেখা", en: "Learning a new skill" },
  { value: "reading", bn: "বই / গল্প পড়া", en: "Reading books or stories" },
  { value: "own-work", bn: "নিজের কাজ / freelancing", en: "Your own work or freelancing" },
  { value: "other", bn: "অন্য", en: "Other" },
] as const;

export type MemberPurpose = (typeof memberPurposeOptions)[number]["value"];

function isMemberPurpose(value: unknown): value is MemberPurpose {
  return memberPurposeOptions.some((option) => option.value === value);
}

export async function ensureUserProfile(user: User) {
  const userRef = doc(db, "users", user.uid);
  const userSnapshot = await getDoc(userRef);

  if (!userSnapshot.exists()) {
    await setDoc(userRef, {
      uid: user.uid,
      displayName: user.displayName ?? "",
      email: user.email ?? "",
      photoURL: user.photoURL ?? "",
      role: "student",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
}

export async function getUserPurposes(user: User): Promise<MemberPurpose[] | null> {
  const userSnapshot = await getDoc(doc(db, "users", user.uid));
  if (!userSnapshot.exists()) {
    throw new Error("User profile not found.");
  }

  const storedPurposes: unknown = userSnapshot.data().purposes;
  if (storedPurposes === undefined) {
    return null;
  }
  if (
    !Array.isArray(storedPurposes) ||
    storedPurposes.length > memberPurposeOptions.length ||
    !storedPurposes.every(isMemberPurpose) ||
    new Set(storedPurposes).size !== storedPurposes.length
  ) {
    throw new Error("The saved purpose preferences are invalid.");
  }

  return storedPurposes;
}

export async function saveUserPurposes(
  user: User,
  purposes: readonly MemberPurpose[]
) {
  if (
    purposes.length > memberPurposeOptions.length ||
    !purposes.every(isMemberPurpose) ||
    new Set(purposes).size !== purposes.length
  ) {
    throw new Error("Choose valid purpose preferences.");
  }

  await updateDoc(doc(db, "users", user.uid), {
    purposes: [...purposes],
    updatedAt: serverTimestamp(),
  });
}
