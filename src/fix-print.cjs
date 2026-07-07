const fs = require('fs');

const printWindowCode = `
const printHtmlSafely = (htmlContent: string, customPrintStyles: string = "") => {
  const printWindow = window.open("", "_blank");
  if (printWindow) {
    printWindow.document.write(\`
      <html>
        <head>
          <title>Yazdır</title>
          <style>
            body { font-family: Arial, Helvetica, sans-serif; background: white; color: black; }
            \${customPrintStyles}
          </style>
        </head>
        <body>
          \${htmlContent}
        </body>
      </html>
    \`);
    printWindow.document.close();
    printWindow.focus();
    
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 500);
  } else {
    alert("Lütfen tarayıcınızda açılır pencerelere (pop-up) izin verin.");
  }
};
`;

let content = fs.readFileSync('src/components/DisciplineModule.tsx', 'utf8');

// The original printHtmlSafely function goes from line 173 to 218. Let's use a regex to replace it.
const oldPrintRegex = /const printHtmlSafely = \([\s\S]*?setTimeout\(\(\) => \{\n\s*window\.print\(\);\n\s*\}, 250\);\n\};\n/m;
content = content.replace(oldPrintRegex, printWindowCode);

fs.writeFileSync('src/components/DisciplineModule.tsx', content);
