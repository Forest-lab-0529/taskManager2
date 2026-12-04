// Firebase 設定ファイル
// 本番環境で Firebase Firestore と同期する場合は、ご自身の Firebase プロジェクトの設定値を貼り付けて
// USE_FIREBASE = true に変更してください。
// false のままでも localStorage を用いて全機能が完全に動作します（GitHub Pages そのまま公開可能）。

export const USE_FIREBASE = false;

export const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};
