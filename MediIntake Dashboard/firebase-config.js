import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, setPersistence, browserLocalPersistence, onAuthStateChanged, signOut, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

// TODO: Replace this configuration with your actual Firebase project settings
const firebaseConfig = {
  apiKey: "AIzaSyDikeMEAjGxMlhwBYfDdGCbFJv3vfTwhCI",
  authDomain: "medintake-317c9.firebaseapp.com",
  projectId: "medintake-317c9",
  storageBucket: "medintake-317c9.firebasestorage.app",
  messagingSenderId: "530015520451",
  appId: "1:530015520451:web:0fa9945621ff5f43924476",
  measurementId: "G-CQH9EMP3Y3"
};

// Initialize Firebase (wrapped in try-catch to prevent crashing if config is missing)
let app, auth;
try {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
} catch (error) {
    console.warn("Firebase is not properly configured. Please update firebase-config.js.");
}

export { 
    auth,
    createUserWithEmailAndPassword, 
    signInWithEmailAndPassword, 
    setPersistence, 
    browserLocalPersistence, 
    onAuthStateChanged, 
    signOut,
    sendPasswordResetEmail
};
