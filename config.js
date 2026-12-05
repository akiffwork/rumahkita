// Firebase web app settings for Rumah Kita (Firebase project "dalamrumah").
// These values are not secret: who can read what is decided by firestore.rules.
export const firebaseConfig = {
  apiKey: 'AIzaSyAT9JtRce5AfwP8EkNOYSQL7ZWN2kcW4oQ',
  authDomain: 'dalamrumah.firebaseapp.com',
  projectId: 'dalamrumah',
  storageBucket: 'dalamrumah.firebasestorage.app',
  messagingSenderId: '130754003145',
  appId: '1:130754003145:web:aefa1db689d8c6e3dfcd18'
};

// Empty = Rumah Kita mode: many families, each finds its own household after signing in.
export const HOUSEHOLD = '';

// Google Drive copy of receipts: off in Rumah Kita for now.
export const googleClientId = '';

// Photos in each family's own Google Drive (kita/drive.js). The OAuth web client ID from Google Cloud
// (project dalamrumah, origin https://akiffwork.github.io). Not secret. Empty = photos stay in Firebase.
export const driveClientId = '130754003145-k4hj5cr56i00hnhbic32v1oqik6031gp.apps.googleusercontent.com';
// Optional: a browser API key allowed to use the Google Picker API. Empty = the Firebase key above.
export const driveApiKey = '';

// Web Push key (Firebase console > Project settings > Cloud Messaging). Empty = no pushes yet.
export const vapidKey = 'BEuRty0CD_bzvC0VMfHkNYcSUX0vBZctcEPylurfX6ASOwxWvR5D2IdsWGxMHUB6XFrYmU_1Uk1m-sPXe7K5gow';

// Payment auto-log needs the server functions deployed to this project. Off until then.
export const payLog = false;
