const fs = require('fs');
const content = fs.readFileSync('src/components/CourseModule.tsx', 'utf8');

const target = `<div className="space-y-6">
          <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm space-y-6">
            {/* Form Area */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
              {/* Sınıf Düzeyi */}
              <div className="md:col-span-3 lg:col-span-2 flex flex-col gap-2">
                <label className="text-xs font-bold text-slate-600">Sınıf Seviyesi</label>
                <select
                  value={newCourseGrade}
                  onChange={(e) => {
                    setNewCourseGrade(e.target.value);
                    // Reset selected classrooms when level changes to avoid picking mismatching classes
                    setNewCourseClassrooms([]);
                  }}
                  className="w-full h-[42px] px-4 py-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                >
                  {["9. Sınıf", "10. Sınıf", "11. Sınıf", "12. Sınıf"].map(grade => (
                    <option key={grade} value={grade}>{grade}</option>
                  ))}
                </select>
              </div>

              {/* Ders Türü (Açılır buton) */}
              <div className="md:col-span-3 lg:col-span-2 flex flex-col gap-2">
                <label className="text-xs font-bold text-slate-600">Ders Türü</label>
                <select
                  value={newCourseType}
                  onChange={(e) => setNewCourseType(e.target.value as any)}
                  className="w-full h-[42px] px-4 py-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                >
                  <option value="Zorunlu Ders">Zorunlu Ders</option>
                  <option value="Seçmeli Ders">Seçmeli Ders</option>
                </select>
              </div>

              {/* Ders Adı (El ile girilecek, hizasına ve sağına) */}
              <div className="md:col-span-6 lg:col-span-3 flex flex-col gap-2">
                <label className="text-xs font-bold text-slate-600">Ders Adı</label>
                <input
                  type="text"
                  placeholder="Örn: Görsel Sanatlar, Matematik vb."
                  value={newCourseName}
                  onChange={(e) => setNewCourseName(e.target.value)}
                  className="w-full h-[42px] px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                />
              </div>

              {/* Haftalık Ders Saati */}
              <div className="md:col-span-3 lg:col-span-1 flex flex-col gap-2">
                <label className="text-xs font-bold text-slate-600">Saat</label>
                <input
                  type="number"
                  min="1"
                  max="40"
                  value={newCourseHours}
                  onChange={(e) => setNewCourseHours(Math.max(1, parseInt(e.target.value) || 2))}
                  className="w-full h-[42px] px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                />
              </div>

              {/* Grup */}
              <div className="md:col-span-4 lg:col-span-2 flex flex-col gap-2 relative">
                <label className="text-xs font-bold text-slate-600">Grup <span className="font-normal text-slate-400">(İsteğe Bağlı)</span></label>
                <div
                  className="w-full h-[42px] px-4 py-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none cursor-pointer flex items-center justify-between"
                  onClick={() => setIsNewCourseGroupDropdownOpen(!isNewCourseGroupDropdownOpen)}
                >
                  <span className="truncate pr-2">
                    {newCourseGroups.length > 0
                      ? newCourseGroups.join(", ")
                      : "Seçiniz..."}
                  </span>
                  <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                </div>
                
                {isNewCourseGroupDropdownOpen && (
                  <div className="absolute top-[64px] z-30 w-full bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
                    {["SAY", "EA", "SÖZ", "DİL"].map((groupName) => {
                      const isChecked = newCourseGroups.includes(groupName);
                      return (
                        <label
                          key={groupName}
                          className="flex items-center gap-2 px-3 py-2.5 hover:bg-slate-50 cursor-pointer border-b border-slate-100 last:border-b-0"
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              let updatedGroups = [...newCourseGroups];
                              if (e.target.checked) {
                                updatedGroups.push(groupName);
                              } else {
                                updatedGroups = updatedGroups.filter(g => g !== groupName);
                              }
                              setNewCourseGroups(updatedGroups);
                            }}
                            className="rounded text-indigo-600 focus:ring-indigo-500/20 w-3.5 h-3.5"
                          />
                          <span className="text-xs font-bold text-slate-700">{groupName}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Ders Ekle Butonu */}
              <div className="md:col-span-5 lg:col-span-2 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!newCourseName.trim()) {
                      alert("Lütfen ders adı giriniz.");
                      return;
                    }
                    if (newCourseGroups.length > 0) {
                      const matchingClasses = classrooms
                        .filter(c => c.level === newCourseGrade && c.groups && c.groups.some(g => newCourseGroups.includes(g)))
                        .map(c => c.id);
                      setNewCourseClassrooms(matchingClasses);
                    } else {
                      setNewCourseClassrooms(classrooms.filter(c => c.level === newCourseGrade).map(c => c.id));
                    }
                    setIsClassroomSelectModalOpen(true);
                  }}
                  className="w-full h-[42px] px-6 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl transition-all shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4 shrink-0" />
                  <span>Ders Ekle ve Kaydet</span>
                </button>
              </div>
            </div>
          </div>`;

const replacement = `<div className="space-y-6">`;

if (content.includes(target)) {
  fs.writeFileSync('src/components/CourseModule.tsx', content.replace(target, replacement));
  console.log('Removed inline form successfully.');
} else {
  console.log('Inline form not found. Here is a snippet of the file to check why it failed to match:');
  console.log(content.substring(content.indexOf('/* --- COURSES/MÜFREDAT MAIN PANEL --- */'), content.indexOf('/* --- COURSES/MÜFREDAT MAIN PANEL --- */') + 2000));
}
