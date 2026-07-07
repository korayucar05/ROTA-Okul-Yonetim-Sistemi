const fs = require('fs');
let code = fs.readFileSync('src/components/KelebekSystemAModule.tsx', 'utf8');

const target1 = `    // Place manual first`;
const replacement1 = `    // Sort desks by seq for sequential snake placement
    Object.keys(roomsStructure).forEach(roomName => {
      roomsStructure[roomName].desks.sort((a, b) => a.seq - b.seq);
    });

    // Place manual first`;

const target2 = `    // Prepare the final seated format`;
const replacement2 = `    // Sort desks back to visual order
    Object.keys(roomsStructure).forEach(roomName => {
      roomsStructure[roomName].desks.sort((a, b) => a.id - b.id);
    });

    // Prepare the final seated format`;

if (!code.includes(target1) || !code.includes(target2)) {
  console.log("Targets not found!");
} else {
  code = code.replace(target1, replacement1);
  code = code.replace(target2, replacement2);
  fs.writeFileSync('src/components/KelebekSystemAModule.tsx', code);
  console.log("Success");
}
