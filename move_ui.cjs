const fs = require('fs');

const subviewCode = fs.readFileSync('src/components/KelebekSeatingPlanSubview.tsx', 'utf8');
const moduleCode = fs.readFileSync('src/components/KelebekSystemAModule.tsx', 'utf8');

const startMarker = '{/* PLACEMENT RESULTS VIEW */}';
const endMarker = '    </div>\n  );\n}';
const startIndex = subviewCode.indexOf(startMarker);
const endIndex = subviewCode.lastIndexOf(endMarker);

if (startIndex === -1 || endIndex === -1) {
  console.log("Could not find markers in subview");
  process.exit(1);
}

const uiToMove = subviewCode.substring(startIndex, endIndex);

// Remove the UI from subview
const newSubviewCode = subviewCode.substring(0, startIndex) + '\n' + endMarker + subviewCode.substring(endIndex + endMarker.length);
fs.writeFileSync('src/components/KelebekSeatingPlanSubview.tsx', newSubviewCode);

// Now find where to put it in module
const planlarStartMarker = '/* Planlar View */';
const planlarStart = moduleCode.indexOf(planlarStartMarker);

// Find the start of the grid
const gridStartMarker = '{bPlan?.slots && bPlan.slots.length > 0 ? (';
const gridStart = moduleCode.indexOf(gridStartMarker, planlarStart);

// Find the end of the Planlar view else branch
// Let's use a regex or just find the string
const gridEndMarker = '                  </div>\n                )}';
const gridEnd = moduleCode.indexOf(gridEndMarker, gridStart);

if (gridStart === -1 || gridEnd === -1) {
  console.log("Could not find markers in module");
  process.exit(1);
}

const newModuleCode = moduleCode.substring(0, gridStart) + '\n' + uiToMove + '\n' + moduleCode.substring(gridEnd + gridEndMarker.length);
fs.writeFileSync('src/components/KelebekSystemAModule.tsx', newModuleCode);
console.log("Success");
