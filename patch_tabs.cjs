const fs = require('fs');
let code = fs.readFileSync('src/components/KelebekSystemAModule.tsx', 'utf8');

const targetTabs = `<button
              type="button"
              onClick={() => setActiveView('yerlesim')}
              className={\`px-5 py-2.5 rounded-xl text-xs font-black tracking-wide select-none transition-all cursor-pointer \${
                activeView === 'yerlesim' 
                  ? 'bg-white text-violet-700 shadow-md' 
                  : 'text-white hover:bg-white/10'
              }\`}
            >
              Yerleşim Planı
            </button>
            <button
              type="button"
              onClick={() => setActiveView('planlar')}
              className={\`px-10 py-2.5 rounded-xl text-xs font-black tracking-wide select-none transition-all cursor-pointer \${
                activeView === 'planlar' 
                  ? 'bg-white text-violet-700 shadow-md' 
                  : 'text-white hover:bg-white/10'
              }\`}
            >
              Planlar
            </button>`;

const replacementTabs = `<button
              type="button"
              disabled={!isAllExamsUploaded}
              onClick={() => setActiveView('yerlesim')}
              className={\`px-5 py-2.5 rounded-xl text-xs font-black tracking-wide select-none transition-all \${
                activeView === 'yerlesim' 
                  ? 'bg-white text-violet-700 shadow-md' 
                  : 'text-white hover:bg-white/10'
              } \${!isAllExamsUploaded ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}\`}
              title={!isAllExamsUploaded ? "Tüm sınav kağıtlarını yüklemeden yerleşim planına geçemezsiniz." : ""}
            >
              Yerleşim Planı
            </button>
            <button
              type="button"
              disabled={!generatedSeating}
              onClick={() => setActiveView('planlar')}
              className={\`px-10 py-2.5 rounded-xl text-xs font-black tracking-wide select-none transition-all \${
                activeView === 'planlar' 
                  ? 'bg-white text-violet-700 shadow-md' 
                  : 'text-white hover:bg-white/10'
              } \${!generatedSeating ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}\`}
              title={!generatedSeating ? "Yerleşim planı oluşturulmadan bu sekmeye geçemezsiniz." : ""}
            >
              Planlar
            </button>`;

if (code.includes(targetTabs)) {
  code = code.replace(targetTabs, replacementTabs);
  fs.writeFileSync('src/components/KelebekSystemAModule.tsx', code);
  console.log("Success tabs");
} else {
  console.log("Target tabs not found!");
}
