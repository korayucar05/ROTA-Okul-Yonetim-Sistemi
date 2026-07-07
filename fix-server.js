const fs = require('fs');

let content = fs.readFileSync('server.ts', 'utf8');

// Replace the finalNumbers processing logic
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

const newLogic = `      // Always use array for numbers since mhatsapp API likely expects an array for bulk sending
      let finalNumbers: string[] = [];
      if (typeof targetNumbers === "string") {
        finalNumbers = targetNumbers.split(",").map(num => String(num).trim()).filter(Boolean);
      } else if (Array.isArray(targetNumbers)) {
        finalNumbers = targetNumbers.map(num => String(num).trim()).filter(Boolean);
      }`;

content = content.replace(oldLogic, newLogic);

// Also let's ensure token is an array of string and numbers is an array of string
fs.writeFileSync('server.ts', content);
