import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs } from 'firebase/firestore';
import fs from 'fs';

const configStr = fs.readFileSync('./firebase-applet-config.json', 'utf-8');
const firebaseConfig = JSON.parse(configStr);

const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function run() {
  const teachersSnapshot = await getDocs(collection(db, 'teachers'));

  console.log('--- Teachers ---');
  teachersSnapshot.forEach(doc => {
    console.log(doc.data().name, doc.data().branch);
  });
  
  process.exit(0);
}

run().catch(console.error);
