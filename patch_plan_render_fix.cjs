const fs = require('fs');
let code = fs.readFileSync('src/components/KelebekSystemAModule.tsx', 'utf8');

code = code.replace("{planlarViewMode === 'salon' ? (\n            <>\n          {/* Printable Layout Title (Only in Print) */}", "{planlarViewMode === 'salon' ? (\n            <div className=\"w-full\">\n          {/* Printable Layout Title (Only in Print) */}");

code = code.replace("        </div>\n            </>\n          ) : (", "        </div>\n            </div>\n          ) : (");

fs.writeFileSync('src/components/KelebekSystemAModule.tsx', code);
console.log("Success fix");
