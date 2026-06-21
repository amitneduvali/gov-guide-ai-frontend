import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyCny_4aV4igNv78nhSVd-lzWfiDSwAPt68",
  authDomain: "govguideai.firebaseapp.com",
  projectId: "govguideai",
  storageBucket: "govguideai.firebasestorage.app",
  messagingSenderId: "686170159804",
  appId: "1:686170159804:web:81243155ac67f0cc96aeb9"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
