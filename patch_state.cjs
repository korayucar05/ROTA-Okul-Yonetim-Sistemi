const fs = require('fs');
let code = fs.readFileSync('src/components/KelebekSystemAModule.tsx', 'utf8');

const targetState = `  const [activeView, setActiveView] = useState<'sorular' | 'yerlesim' | 'planlar'>('sorular');`;
const replacementState = `  const [activeView, setActiveView] = useState<'sorular' | 'yerlesim' | 'planlar'>('sorular');
  const [planlarViewMode, setPlanlarViewMode] = useState<'salon' | 'sinif'>('salon');`;

if (code.includes(targetState)) {
  code = code.replace(targetState, replacementState);
  fs.writeFileSync('src/components/KelebekSystemAModule.tsx', code);
  console.log("Success state");
} else {
  console.log("Target state not found!");
}
