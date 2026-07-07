const fs = require('fs');

let content = fs.readFileSync('server.ts', 'utf8');

const oldLogic = `      // Support personalized messages (where message is an array and numbers is an array)
      let finalNumbers: any = targetNumbers;
      if (Array.isArray(message)) {
        if (typeof targetNumbers === "string") {
          finalNumbers = targetNumbers.split(",").map(num => num.trim()).filter(Boolean);
        } else if (Array.isArray(targetNumbers)) {
          finalNumbers = targetNumbers.map(num => String(num).trim()).filter(Boolean);
        }
      } else {
        if (typeof targetNumbers === "string") {
          finalNumbers = targetNumbers.split(",").map(num => num.trim()).filter(Boolean).join(",");
        } else if (Array.isArray(targetNumbers)) {
          finalNumbers = targetNumbers.map(num => String(num).trim()).filter(Boolean).join(",");
        }
      }`;

const newLogic = `      // Support personalized messages (where message is an array and numbers is an array)
      // Always use array for numbers since mhatsapp API likely expects an array
      let finalNumbers: string[] = [];
      if (typeof targetNumbers === "string") {
        finalNumbers = targetNumbers.split(",").map(num => String(num).trim()).filter(Boolean);
      } else if (Array.isArray(targetNumbers)) {
        finalNumbers = targetNumbers.map(num => String(num).trim()).filter(Boolean);
      }`;

if (content.includes(oldLogic)) {
  content = content.replace(oldLogic, newLogic);
  fs.writeFileSync('server.ts', content);
  console.log("Replaced successfully!");
} else {
  console.log("Could not find the target string. The file was not modified.");
}
