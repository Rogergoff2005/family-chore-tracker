/*
 * Firebase configuration for the Goff family chore board.
 *
 * The live project config is built in, so every device that opens the app
 * syncs automatically through Cloud Firestore document:
 *     families/goff-family-board
 *
 * If the device is offline (or Firebase can't be reached), the app keeps
 * working from localStorage and pushes changes once the connection returns.
 *
 * You can override this per device from Settings -> Cloud Sync (paste a
 * different config) or by opening a Sync Link.
 */
export const DEFAULT_FIREBASE_CONFIG = {
  apiKey: "AIzaSyDwqIlXtmqOeWzOcpZ87cLD_00-Gv_ynvE",
  authDomain: "goff-family-chores.firebaseapp.com",
  projectId: "goff-family-chores",
  storageBucket: "goff-family-chores.firebasestorage.app",
  messagingSenderId: "273490068431",
  appId: "1:273490068431:web:258da91029826e4fc788ba"
};
export const DEFAULT_FAMILY_ID = "goff-family-board";

// Exposed for app.js (loaded after this module).
window.CHORE_FIREBASE_CONFIG = Object.assign({}, DEFAULT_FIREBASE_CONFIG, { familyId: DEFAULT_FAMILY_ID });
