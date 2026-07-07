const fs = require('fs');
const content = fs.readFileSync('src/components/CourseModule.tsx', 'utf8');

const target = `          {currentSubTab === "classrooms" ? (
            <button
              id="add-classroom-btn"
              type="button"
              onClick={() => {
                if (editingClassId) {
                  const currentClass = classrooms.find(c => c.id === editingClassId);
                  if (currentClass) {
                    openEditClassModal(currentClass);
                  }
                  setIsClassroomModalOpen(true);
                } else {
                  openAddClassModal();
                  setIsClassroomModalOpen(true);
                }
              }}
              className="bg-purple-950 hover:bg-purple-900 water-ripple-hover text-white font-bold text-xs px-5 rounded-2xl cursor-pointer flex items-center justify-center gap-2 shadow-md shadow-purple-950/10 hover:scale-[1.01] transition-all whitespace-nowrap h-[52px]"
            >
              {editingClassId ? <Check className="w-4 h-4 shrink-0" /> : <Plus className="w-4 h-4 shrink-0" />}
              <span>{editingClassId ? "Sınıf Bilgilerini Güncelle" : "Yeni Sınıf Oluştur"}</span>
            </button>
          ) : null}`;

const replacement = `          {currentSubTab === "classrooms" ? (
            <div className="flex items-center gap-2">
              {editingClassId && (
                <button
                  type="button"
                  onClick={() => {
                    const currentClass = classrooms.find(c => c.id === editingClassId);
                    if (currentClass) {
                      openEditClassModal(currentClass);
                      setIsClassroomModalOpen(true);
                    }
                  }}
                  className="bg-white/10 hover:bg-white/20 text-white font-bold text-xs px-4 rounded-2xl cursor-pointer flex items-center justify-center gap-2 transition-all whitespace-nowrap h-[52px]"
                >
                  <Check className="w-4 h-4 shrink-0" />
                  <span>Sınıfı Düzenle</span>
                </button>
              )}
              <button
                id="add-classroom-btn"
                type="button"
                onClick={() => {
                  openAddClassModal();
                  setIsClassroomModalOpen(true);
                }}
                className="bg-purple-950 hover:bg-purple-900 water-ripple-hover text-white font-bold text-xs px-5 rounded-2xl cursor-pointer flex items-center justify-center gap-2 shadow-md shadow-purple-950/10 hover:scale-[1.01] transition-all whitespace-nowrap h-[52px]"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>Yeni Sınıf Oluştur</span>
              </button>
            </div>
          ) : null}`;

if (content.includes(target)) {
  fs.writeFileSync('src/components/CourseModule.tsx', content.replace(target, replacement));
  console.log('header button patched');
} else {
  console.log('header button target not found');
}
