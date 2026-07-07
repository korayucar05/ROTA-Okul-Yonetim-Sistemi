const fs = require('fs');
let content = fs.readFileSync('src/components/CourseModule.tsx', 'utf8');

// 1. Add click-outside overlay right after {/* Dropdowns Toolbar */}
const targetToolbarStart = `{/* Dropdowns Toolbar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2 bg-slate-50 p-2 items-center rounded-2xl border border-slate-100 select-none">`;

const overlayCode = `{activeMainDropdown && <div className="fixed inset-0 z-20" onClick={() => setActiveMainDropdown(null)} />}`;

content = content.replace(targetToolbarStart, targetToolbarStart + '\n              ' + overlayCode);

// 2. Remove "Yeni Sınıf Oluştur" from classroom dropdown
const yeniSinifTarget = `                    <button
                      type="button"
                      onClick={() => {
                        openAddClassModal();
                        setIsClassroomModalOpen(true);
                        setActiveMainDropdown(null);
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-indigo-50 hover:text-indigo-700 text-indigo-600 font-bold rounded-lg text-xs transition-colors flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Yeni Sınıf Oluştur
                    </button>
                    <div className="h-px bg-slate-100 my-1" />`;

content = content.replace(yeniSinifTarget, '');

// 3. Remove onMouseLeave from classroom
content = content.replace(
  `<div className="relative" onMouseLeave={() => activeMainDropdown === 'classroom' && setActiveMainDropdown(null)}>`,
  `<div className="relative z-30">`
);

// 4. Remove onMouseLeave from group
content = content.replace(
  `<div className="relative" onMouseLeave={() => activeMainDropdown === 'group' && setActiveMainDropdown(null)}>`,
  `<div className="relative z-30">`
);

// 5. Remove onMouseLeave from vicePrincipal
content = content.replace(
  `<div className="relative" onMouseLeave={() => activeMainDropdown === 'vicePrincipal' && setActiveMainDropdown(null)}>`,
  `<div className="relative z-30">`
);

// 6. Remove onMouseLeave from advisor
content = content.replace(
  `<div className="relative" onMouseLeave={() => activeMainDropdown === 'advisor' && setActiveMainDropdown(null)}>`,
  `<div className="relative z-30">`
);

// 7. Remove onMouseLeave from counselor
content = content.replace(
  `<div className="relative" onMouseLeave={() => activeMainDropdown === 'counselor' && setActiveMainDropdown(null)}>`,
  `<div className="relative z-30">`
);

fs.writeFileSync('src/components/CourseModule.tsx', content);
console.log('Patch complete.');
