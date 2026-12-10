import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, afterEach, before, test } from "node:test";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from "@firebase/rules-unit-testing";
import { doc, setDoc, updateDoc } from "firebase/firestore";

let testEnvironment;

const profile = (uid, extra = {}) => ({
  uid,
  displayName: "Test member",
  email: `${uid}@example.com`,
  photoURL: "",
  role: "student",
  createdAt: "created",
  updatedAt: "updated",
  ...extra,
});

function ownProfile(uid) {
  return doc(testEnvironment.authenticatedContext(uid).firestore(), "users", uid);
}

before(async () => {
  testEnvironment = await initializeTestEnvironment({
    projectId: "demo-career-cabin",
    firestore: {
      rules: await readFile(new URL("../firestore.rules", import.meta.url), "utf8"),
    },
  });
});

afterEach(async () => {
  await testEnvironment.clearFirestore();
});

after(async () => {
  await testEnvironment.cleanup();
});

test("legacy profiles without purposes can still be created and updated", async () => {
  const memberProfile = ownProfile("legacy-member");

  await assertSucceeds(setDoc(memberProfile, profile("legacy-member")));
  await assertSucceeds(updateDoc(memberProfile, { displayName: "Updated member" }));
});

test("members can create, update, and clear their own valid purposes", async () => {
  const memberProfile = ownProfile("purpose-owner");

  await assertSucceeds(
    setDoc(memberProfile, profile("purpose-owner", { purposes: ["academic", "reading"] }))
  );
  await assertSucceeds(updateDoc(memberProfile, { purposes: ["skill-learning"] }));
  await assertSucceeds(updateDoc(memberProfile, { purposes: [] }));
});

test("members cannot write purposes to another profile", async () => {
  const otherProfile = doc(
    testEnvironment.authenticatedContext("intruder").firestore(),
    "users",
    "another-member"
  );

  await assertFails(
    setDoc(otherProfile, profile("another-member", { purposes: ["reading"] }))
  );
});

test("invalid purpose values and shapes are rejected", async () => {
  const memberProfile = ownProfile("invalid-purpose-owner");
  await assertSucceeds(setDoc(memberProfile, profile("invalid-purpose-owner")));

  for (const purposes of [
    "academic",
    [1],
    ["unknown-purpose"],
    ["academic", "academic"],
    Array(7).fill("academic"),
  ]) {
    await assertFails(updateDoc(memberProfile, { purposes }));
  }
});

test("purpose updates cannot change role, uid, or any unapproved field", async () => {
  const memberProfile = ownProfile("immutable-role-owner");
  await assertSucceeds(setDoc(memberProfile, profile("immutable-role-owner")));

  await assertFails(
    updateDoc(memberProfile, { purposes: ["academic"], role: "admin" })
  );
  await assertFails(
    updateDoc(memberProfile, { purposes: ["academic"], uid: "another-member" })
  );
  await assertFails(
    updateDoc(memberProfile, { purposes: ["academic"], isAdmin: true })
  );
});
