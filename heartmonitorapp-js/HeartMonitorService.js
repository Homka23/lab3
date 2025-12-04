// HeartMonitorService.js
import { ref, set } from "firebase/database";
import { db } from "./firebaseConfig";

export async function sendHeartData(bpm, zone) {
  try {
    const timestamp = Date.now();
    await set(ref(db, "users/user1/heart_data/" + timestamp), {
      bpm,
      zone,
    });
    console.log("✅ Sent:", bpm, zone);
  } catch (error) {
    console.error("❌ Network error:", error);
  }
}
