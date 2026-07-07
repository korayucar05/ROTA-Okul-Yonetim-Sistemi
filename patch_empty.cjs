const fs = require('fs');
const content = fs.readFileSync('src/components/CourseModule.tsx', 'utf8');

const target = `            {/* Dropdowns Toolbar */}`;
const replacement = `            {classrooms.length === 0 ? (
              <div className="text-center py-10 bg-slate-50 rounded-2xl border border-slate-100 border-dashed">
                <School className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                <h3 className="text-slate-500 font-bold mb-1">Henüz hiç sınıf oluşturulmadı</h3>
                <p className="text-slate-400 text-xs mb-4">Sınıf oluşturarak ders atamalarına başlayabilirsiniz.</p>
                <button
                  type="button"
                  onClick={() => {
                    openAddClassModal();
                    setIsClassroomModalOpen(true);
                  }}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs px-5 py-2.5 rounded-xl transition-all shadow-md inline-flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Yeni Sınıf Oluştur
                </button>
              </div>
            ) : (
              <>
            {/* Dropdowns Toolbar */}`;

const endTarget = `          </div>
        </div>
      ) : currentSubTab === "seating-plan" ? (`;

const endReplacement = `          </>
            )}
          </div>
        </div>
      ) : currentSubTab === "seating-plan" ? (`;

let newContent = content.replace(target, replacement);
newContent = newContent.replace(endTarget, endReplacement);
fs.writeFileSync('src/components/CourseModule.tsx', newContent);
console.log('empty state added');
