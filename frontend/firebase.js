import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyCny_4aV4igNv78nhSVd-lzWfiDSwAPt68",
  authDomain: "govguideai.firebaseapp.com",
  projectId: "govguideai",
  storageBucket: "govguideai.firebasestorage.app",
  messagingSenderId: "686170159804",
  appId: "1:686170159804:web:81243155ac67f0cc96aeb9"
};

// Singleton Firebase App instance prevents duplicate initialization errors and overhead
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
// Frontend routes database queries through backend REST API; db is exported for legacy safety
export const db = null;
