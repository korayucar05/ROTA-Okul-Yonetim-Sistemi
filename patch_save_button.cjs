const fs = require('fs');
let content = fs.readFileSync('src/components/CourseModule.tsx', 'utf8');

const target = `            <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
              {editingClassId ? (
                <button type="button" className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl font-bold flex items-center gap-2 transition-all cursor-pointer text-xs" onClick={() => handleDeleteClass(editingClassId, classForm.name)}>
                  <Trash2 className="w-4 h-4" />
                  Bu Sınıfı Sil
                </button>
              ) : <div />}
            </div>`;

const replacement = `            <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
              {editingClassId ? (
                <>
                  <button type="button" className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl font-bold flex items-center gap-2 transition-all cursor-pointer text-xs" onClick={() => handleDeleteClass(editingClassId, classForm.name)}>
                    <Trash2 className="w-4 h-4" />
                    Bu Sınıfı Sil
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleAddClass(e as unknown as React.FormEvent)}
                    className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold flex items-center gap-2 transition-all cursor-pointer text-xs shadow-md"
                  >
                    <Save className="w-4 h-4" />
                    Sınıfı Güncelle (Kaydet)
                  </button>
                </>
              ) : <div />}
            </div>`;

content = content.replace(target, replacement);

fs.writeFileSync('src/components/CourseModule.tsx', content);
console.log('Done');
