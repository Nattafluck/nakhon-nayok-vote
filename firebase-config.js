// -------------------------------------------------------------
// นำค่า Firebase Config ที่ได้จาก Firebase Console มาวางแทนที่ด้านล่างนี้
// -------------------------------------------------------------
const firebaseConfig = {
  apiKey: "AIzaSyAxImKh6ehGNlLe6Fe5BD5ZQv9QD9Zd9-Q",
  authDomain: "nakhon-nayok-vote.firebaseapp.com",
  databaseURL: "https://nakhon-nayok-vote-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "nakhon-nayok-vote",
  storageBucket: "nakhon-nayok-vote.firebasestorage.app",
  messagingSenderId: "206024362003",
  appId: "1:206024362003:web:145a0444b74460b6b957e6",
  measurementId: "G-JSDGV4BBR8"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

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