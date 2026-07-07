const { initializeApp } = require("firebase/app");
const { getFirestore, collection, getDocs } = require("firebase/firestore");
const fs = require("fs");
const config = JSON.parse(fs.readFileSync("firebase-applet-config.json"));
const app = initializeApp(config);
const db = getFirestore(app, config.firestoreDatabaseId);
async function main() {
  const qs = await getDocs(collection(db, "customCreatedCourses"));
  qs.forEach(doc => {
    console.log("Course:", doc.id, doc.data().courseName, doc.data().selectedClassrooms);
  });
  const qs2 = await getDocs(collection(db, "classrooms"));
  qs2.forEach(doc => {
    console.log("Class:", doc.id, doc.data().name, "AssignedCourses length:", doc.data().assignedCourses?.length);
    if(doc.data().assignedCourses?.length > 0) {
       console.log("  first:", doc.data().assignedCourses[0].courseName, doc.data().assignedCourses[0].type);
    }
  });
}
main().catch(console.error);
