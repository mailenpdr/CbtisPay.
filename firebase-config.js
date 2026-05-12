import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyD4ollVR-T9KGABRBlIDtT5m-FXoQDE9_o",
  authDomain: "cbtispay-f2528.firebaseapp.com",
  projectId: "cbtispay-f2528",
  storageBucket: "cbtispay-f2528.firebasestorage.app",
  messagingSenderId: "1057590818022",
  appId: "1:1057590818022:web:71cb45aed01f0d7b93f727",
  measurementId: "G-1EG0TKKRP1"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);