// Firebase Console -> Project settings -> Your apps -> Web app ka config yahan paste karein.
// (Ye web config secret nahi hota. Suraksha Firestore rules se hoti hai: firestore.rules dekhein.)
// null chhodne par app Guest mode mein chalega.
window.FIREBASE_CONFIG = null;
/* Example:
window.FIREBASE_CONFIG = {
  apiKey: "...",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project",
  appId: "..."
};
*/
