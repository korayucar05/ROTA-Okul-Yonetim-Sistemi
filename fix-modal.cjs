const fs = require('fs');

let content = fs.readFileSync('src/components/CourseModule.tsx', 'utf8');

const oldSection = `<div className="flex flex-col gap-2">
                <label className="text-xs font-bold text-slate-600">Atanacak Şubeler</label>
                <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 flex flex-wrap items-center gap-3">
                  {(() => {
                    const levelClasses = [...classrooms]
                      .filter(c => c.level === editingCustomCourse.gradeLevel)
                      .sort((a, b) => a.name.localeCompare(b.name, "tr"));

                    if (levelClasses.length === 0) {
                      return (
                        <p className="text-xs text-slate-500 font-semibold py-1">
                          Bu sınıf seviyesinde henüz şube bulunmuyor.
                        </p>
                      );
                    }

                    return (
                      <>
                        {levelClasses.map(cls => {
                          const isChecked = editingCustomCourse.selectedClassrooms.includes(cls.id);
                          return (
                            <label
                              key={cls.id}
                              className={\`flex items-center gap-2 px-3 py-1.5 border rounded-xl cursor-pointer text-xs font-bold transition-all \${
                                isChecked
                                  ? "bg-indigo-50 border-indigo-300 text-indigo-700 shadow-sm"
                                  : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                              }\`}
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={(e) => {
                                  let newSelected = [...editingCustomCourse.selectedClassrooms];
                                  if (e.target.checked) {
                                    newSelected.push(cls.id);
                                  } else {
                                    newSelected = newSelected.filter(id => id !== cls.id);
                                  }
                                  setEditingCustomCourse({ ...editingCustomCourse, selectedClassrooms: newSelected });
                                }}
                                className="rounded text-indigo-600 focus:ring-indigo-500/20 w-3.5 h-3.5"
                              />
                              <span>{cls.name}</span>
                            </label>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() => {
                            const allLevelClassIds = levelClasses.map(c => c.id);
                            if (editingCustomCourse.selectedClassrooms.length === allLevelClassIds.length) {
                              setEditingCustomCourse({ ...editingCustomCourse, selectedClassrooms: [] });
                            } else {
                              setEditingCustomCourse({ ...editingCustomCourse, selectedClassrooms: allLevelClassIds });
                            }
                          }}
                          className="text-[10px] text-indigo-600 font-bold hover:underline px-2"
                        >
                          {editingCustomCourse.selectedClassrooms.length === levelClasses.length ? "Seçimleri Kaldır" : "Tüm Şubeleri Seç"}
                        </button>
                      </>
                    );
                  })()}
                </div>
              </div>`;

const newSection = `<div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-600">Atanacak Şubeler ve Gruplar</label>
                </div>
                <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 flex flex-col gap-3">
                  {(() => {
                    const levelClasses = [...classrooms]
                      .filter(c => c.level === editingCustomCourse.gradeLevel)
                      .sort((a, b) => a.name.localeCompare(b.name, "tr"));

                    if (levelClasses.length === 0) {
                      return (
                        <p className="text-xs text-slate-500 font-semibold py-1">
                          Bu sınıf seviyesinde henüz şube bulunmuyor.
                        </p>
                      );
                    }

                    return (
                      <>
                        <div className="flex items-center justify-end">
                           <button
                             type="button"
                             onClick={() => {
                               const allLevelClassIds = levelClasses.map(c => c.id);
                               if (editingCustomCourse.selectedClassrooms.length === allLevelClassIds.length) {
                                 setEditingCustomCourse({ ...editingCustomCourse, selectedClassrooms: [] });
                               } else {
                                 setEditingCustomCourse({ ...editingCustomCourse, selectedClassrooms: allLevelClassIds });
                               }
                             }}
                             className="text-[10px] text-indigo-600 font-bold hover:underline px-2"
                           >
                             {editingCustomCourse.selectedClassrooms.length === levelClasses.length ? "Tüm Şube Seçimlerini Kaldır" : "Tüm Şubeleri Seç"}
                           </button>
                        </div>
                        <div className="grid grid-cols-1 gap-2 max-h-[300px] overflow-y-auto pr-1">
                          {levelClasses.map(cls => {
                            const isChecked = editingCustomCourse.selectedClassrooms.includes(cls.id);
                            const classGroupsArray = editingCustomCourse.classGroups && editingCustomCourse.classGroups[cls.id] ? editingCustomCourse.classGroups[cls.id] : [];
                            
                            // If global courseGroup is set and classGroups is empty, maybe fallback? 
                            // But let's just use classGroups directly.
                            
                            return (
                              <div
                                key={cls.id}
                                className={\`flex flex-col gap-2 p-3 border rounded-xl transition-all \${
                                  isChecked
                                    ? "bg-white border-indigo-200 shadow-sm"
                                    : "bg-slate-50 border-slate-200 opacity-70 hover:opacity-100"
                                }\`}
                              >
                                <label className="flex items-center gap-3 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={(e) => {
                                      let newSelected = [...editingCustomCourse.selectedClassrooms];
                                      if (e.target.checked) {
                                        newSelected.push(cls.id);
                                      } else {
                                        newSelected = newSelected.filter(id => id !== cls.id);
                                      }
                                      setEditingCustomCourse({ ...editingCustomCourse, selectedClassrooms: newSelected });
                                    }}
                                    className="rounded text-indigo-600 focus:ring-indigo-500/20 w-4 h-4"
                                  />
                                  <span className="text-sm font-bold text-slate-800">{cls.name}</span>
                                </label>
                                
                                {isChecked && (
                                  <div className="pl-7 pt-1 border-t border-slate-100 mt-1 flex flex-wrap gap-2">
                                    <span className="text-[10px] font-bold text-slate-500 w-full mb-1">Dersin Verileceği Gruplar (İsteğe Bağlı)</span>
                                    {["SAY", "EA", "SÖZ", "DİL"].map(groupName => {
                                      const isGroupChecked = classGroupsArray.includes(groupName);
                                      return (
                                        <label key={groupName} className={\`flex items-center gap-1.5 px-2 py-1 rounded-lg border cursor-pointer text-[10px] font-bold transition-colors \${isGroupChecked ? "bg-indigo-50 border-indigo-200 text-indigo-700" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"}\`}>
                                          <input 
                                            type="checkbox" 
                                            checked={isGroupChecked}
                                            onChange={(e) => {
                                              const currentClassGroups = { ...(editingCustomCourse.classGroups || {}) };
                                              let updatedGroups = [...(currentClassGroups[cls.id] || [])];
                                              
                                              if (e.target.checked) {
                                                updatedGroups.push(groupName);
                                              } else {
                                                updatedGroups = updatedGroups.filter(g => g !== groupName);
                                              }
                                              
                                              currentClassGroups[cls.id] = updatedGroups;
                                              setEditingCustomCourse({ ...editingCustomCourse, classGroups: currentClassGroups });
                                            }}
                                            className="rounded text-indigo-600 focus:ring-indigo-500/20 w-3 h-3"
                                          />
                                          {groupName}
                                        </label>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </>
                    );
                  })()}
                </div>
              </div>`;

if (content.includes(oldSection)) {
  content = content.replace(oldSection, newSection);
  fs.writeFileSync('src/components/CourseModule.tsx', content);
  console.log("Success!");
} else {
  console.log("Could not find the section.");
}
