# Civil Guru AI

Developed by: Montu Soni, Priyanshu Koushal, Lalit Patil & Manoj Lovanshi
AI: Google Gemini (primary) + OpenRouter (backup).

## 1. API key
- Gemini: https://aistudio.google.com/apikey
- OpenRouter: https://openrouter.ai/keys
Local: `.env` file mein daalein. Vercel: Settings -> Environment Variables (`GEMINI_API_KEY`, `OPENROUTER_API_KEY`) -> Redeploy.

## 2. Firebase login chalu karna
1. https://console.firebase.google.com -> Add project.
2. Project settings -> Your apps -> Web (</>) -> config copy karke `public/firebase-config.js` mein paste karein.
3. Authentication -> Sign-in method -> Email/Password aur Google ko Enable karein.
4. Authentication -> Settings -> Authorized domains -> apna domain (jaise civilguruai.vercel.app) jodein.
5. Firestore Database -> Create -> Rules tab mein `firestore.rules` ka content paste karke Publish.

## 3. Chalana
`node server.js` -> http://localhost:3000 (npm install nahi chahiye). Vercel: GitHub par push karke Import (`.env` mat daalna).

## Features
- Chatbot, Assignment, Notes, PYQ, Project, Explanation, Diagram, photo/PDF, voice, 3 bhashayein
- Ghar ka estimate: material, matra, rate (badal sakte hain), total, CSV, WhatsApp, EMI
- Front elevation drawing (PNG download). AI photo optional hai aur paid Gemini image model maangti hai.
- Welcome + Login/Signup screen

Estimate thumb rules par hai, asli BOQ ya structural design ka vikalp nahi.
