// -------------------------------------------------------------
// นำค่า Firebase Config ที่ได้จาก Firebase Console มาวางแทนที่ด้านล่างนี้
// -------------------------------------------------------------
const firebaseConfig = {
  apiKey: "PASTE_YOUR_API_KEY_HERE",
  authDomain: "PASTE_YOUR_PROJECT_ID.firebaseapp.com",
  databaseURL: "https://PASTE_YOUR_PROJECT_ID-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "PASTE_YOUR_PROJECT_ID",
  storageBucket: "PASTE_YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "PASTE_YOUR_MESSAGING_SENDER_ID",
  appId: "PASTE_YOUR_APP_ID"
};

// เริ่มต้นการเชื่อมต่อ Firebase Realtime Database
let db = null;
try {
  if (typeof firebase !== 'undefined' && firebaseConfig.apiKey && firebaseConfig.apiKey !== "PASTE_YOUR_API_KEY_HERE") {
    firebase.initializeApp(firebaseConfig);
    db = firebase.database();
    console.log("✅ Firebase connected successfully!");
  } else {
    console.warn("⚠️ Firebase Config ยังไม่ได้ตั้งค่า: กำลังทำงานในโหมด Offline/Local");
  }
} catch (err) {
  console.error("Firebase init error:", err);
}