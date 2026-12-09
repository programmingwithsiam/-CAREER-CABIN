import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyCS_0faVAmcXfZ12FiEc-YkhzfdFLLb180",
  authDomain: "career-cabin.firebaseapp.com",
  projectId: "career-cabin",
  storageBucket: "career-cabin.firebasestorage.app",
  messagingSenderId: "605886093981",
  appId: "1:605886093981:web:58039ce1e20718f6ce9274",
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;
