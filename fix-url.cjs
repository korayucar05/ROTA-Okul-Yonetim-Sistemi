const fs = require('fs');

function fixFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  content = content.replace(/a\.click\(\);/g, "document.body.appendChild(a);\n      a.click();\n      document.body.removeChild(a);");
  content = content.replace(/https:\/\/wa\.me\/90\$\{/g, "https://api.whatsapp.com/send?phone=90${");
  content = content.replace(/https:\/\/wa\.me\/\?text=/g, "https://api.whatsapp.com/send?text=");
  fs.writeFileSync(filePath, content);
}

fixFile('src/components/BehaviorModule.tsx');
fixFile('src/components/DisciplineModule.tsx');
fixFile('src/components/QuestionManagerView.tsx');
