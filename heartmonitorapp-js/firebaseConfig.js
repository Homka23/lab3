// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database"; // 👈 додаємо Realtime Database

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBsSq-M9cJDFa5-13XftRCcQJBbxjlcaUA",
  authDomain: "heartmonitorapp-79027.firebaseapp.com",
  databaseURL: "https://heartmonitorapp-ab2ea-default-rtdb.firebaseio.com/", // 👈 важливо
  projectId: "heartmonitorapp-79027",
  storageBucket: "heartmonitorapp-79027.firebasestorage.app",
  messagingSenderId: "27592081359",
  appId: "1:27592081359:web:4f15c6b195f968024a9cba"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getDatabase(app); // 👈 тепер db — це твоя база даних
