const fs = require('fs');
let code = fs.readFileSync('src/components/KelebekSystemAModule.tsx', 'utf8');

const target1 = `SIRA {desk.id}`;
const replacement1 = `{desk.seatNumLeft}{sittingPattern === 'ciftli' ? ' - ' + desk.seatNumRight : ''}`;

if (code.includes(target1)) {
  code = code.replaceAll(target1, replacement1);
  fs.writeFileSync('src/components/KelebekSystemAModule.tsx', code);
  console.log("Success");
} else {
  console.log("Targets not found!");
}
