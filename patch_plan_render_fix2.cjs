const fs = require('fs');
let code = fs.readFileSync('src/components/KelebekSystemAModule.tsx', 'utf8');

code = code.replace("        </div>\n            </div>\n          ) : (", "        </div>\n          ) : (");

fs.writeFileSync('src/components/KelebekSystemAModule.tsx', code);
console.log("Success fix2");
