const fs = require('fs');

function fixFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  content = content.replace(/a\.click\(\);/g, "document.body.appendChild(a);\n      a.click();\n      document.body.removeChild(a);");
  fs.writeFileSync(filePath, content);
}

fixFile('src/components/BehaviorModule.tsx');
fixFile('src/components/DisciplineModule.tsx');
fixFile('src/components/QuestionManagerView.tsx');
