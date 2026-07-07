const fs = require('fs');
const content = fs.readFileSync('src/components/CourseModule.tsx', 'utf8');

let newContent = content.replace(
  'const [newCourseHours, setNewCourseHours] = useState<number>(2);',
  'const [newCourseHours, setNewCourseHours] = useState<number>(2);\n  const [isAddCourseModalOpen, setIsAddCourseModalOpen] = useState(false);'
);

// We need to inject the handleSaveCustomCourse
const handleSaveStr = `
  const handleSaveCustomCourse = () => {
    if (!newCourseName.trim()) {
      alert("Lütfen ders adı giriniz.");
      return;
    }
    const formattedName = newCourseName.trim().toLocaleUpperCase('tr-TR');

    let finalClassroomIds: string[] = [];
    if (newCourseType === "Zorunlu Ders") {
      finalClassroomIds = classrooms.filter(c => c.level === newCourseGrade).map(c => c.id);
    } else {
      finalClassroomIds = [];
    }

    setClassrooms(prev => prev.map(cls => {
      if (finalClassroomIds.includes(cls.id)) {
        if (cls.assignedCourses?.some(c => c.courseName.toLocaleLowerCase('tr-TR') === formattedName.toLocaleLowerCase('tr-TR'))) {
          return cls;
        }
        return {
          ...cls,
          assignedCourses: [
            ...(cls.assignedCourses || []),
            {
              courseName: formattedName,
              teacherId: "",
              teacherName: "Belirtilmedi",
              weeklyHours: newCourseHours,
              groupName: undefined
            }
          ]
        };
      }
      return cls;
    }));

    if (editingClassId && finalClassroomIds.includes(editingClassId)) {
      setClassCourses(prev => {
        if (prev.some(c => c.courseName.toLocaleLowerCase('tr-TR') === formattedName.toLocaleLowerCase('tr-TR'))) {
          return prev;
        }
        return [
          ...prev,
          {
            courseName: formattedName,
            teacherId: "",
            teacherName: "Belirtilmedi",
            weeklyHours: newCourseHours,
            studentIds: [],
            type: newCourseType === "Zorunlu Ders" ? "compulsory" : "elective",
            uiGroupSelectVisible: false,
            uiTempSelectedGroup: "SAY",
            groupName: undefined
          }
        ];
      });
    }

    setCourses(prev => {
      const newGlobalCourses = classrooms
        .filter(cls => finalClassroomIds.includes(cls.id))
        .filter(cls => !prev.some(c => c.name.toLocaleLowerCase('tr-TR') === formattedName.toLocaleLowerCase('tr-TR') && c.classroom === cls.name))
        .map((cls, index) => {
          const safeCode = String(formattedName).substring(0, 3).toUpperCase().replace(/[^A-Za-z0-9]/g, "DRS");
          return {
            id: \`course-\${Date.now()}-\${cls.id}-\${index}\`,
            name: formattedName,
            code: \`\${safeCode}-\${cls.name.replace(/\\s+/g, '')}-\${index}\`,
            weeklyHours: newCourseHours,
            type: newCourseType === "Zorunlu Ders" ? "compulsory" : "elective",
            color: newCourseType === "Zorunlu Ders" ? "bg-emerald-100" : "bg-amber-100",
            classroom: cls.name,
            teacherId: "",
            teacherName: "Belirtilmedi",
            schedule: \`Haftalık \${newCourseHours} Saat\`,
            studentCount: 24,
            groupName: undefined,
          };
        });
      return [...prev, ...newGlobalCourses];
    });

    const newCustomCourseItem = {
      id: \`cc-\${Date.now()}\`,
      gradeLevel: newCourseGrade,
      courseType: newCourseType,
      courseName: formattedName,
      courseGroup: undefined,
      weeklyHours: newCourseHours,
      selectedClassrooms: finalClassroomIds,
    };

    setCustomCreatedCourses(prev => {
      if (prev.some(c => c.courseName.toLocaleLowerCase('tr-TR') === formattedName.toLocaleLowerCase('tr-TR') && c.gradeLevel === newCourseGrade)) {
        return prev;
      }
      return [...prev, newCustomCourseItem];
    });

    setNewCourseName("");
    setIsAddCourseModalOpen(false);
  };
`;

// Insert the save function
const fnTarget = `  const [curriculumActiveGrade, setCurriculumActiveGrade] = useState("9. Sınıf");`;
newContent = newContent.replace(fnTarget, handleSaveStr + '\n' + fnTarget);

// Remove the inline form and add the header button
const inlineFormTarget = `<div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm space-y-6">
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

newContent = newContent.replace(inlineFormTarget, '');

const tabMenuTarget = `          {(displayMode === "all" || displayMode === "courses") && (
            <button
              id="subtab-curriculum-btn"
              onClick={() => {
                setCurrentSubTab("curriculum");
                setSearchTerm("");
              }}
              className={\`flex-none flex items-center justify-center gap-1.5 px-4 rounded-xl text-[11px] font-bold transition-all cursor-pointer border whitespace-nowrap h-[40px] \${
                currentSubTab === "curriculum"
                  ? "bg-white text-purple-900 shadow-sm border-transparent"
                  : "text-purple-200 hover:text-white hover:bg-purple-900/50 border-white"
              }\`}
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              Müfredat
            </button>
          )}`;

const tabMenuReplacement = tabMenuTarget + `
          {currentSubTab === "courses" && (
            <div className="flex-1" />
          )}
          {currentSubTab === "courses" && (
            <button
              onClick={() => setIsAddCourseModalOpen(true)}
              className="ml-auto bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs px-5 rounded-2xl cursor-pointer flex items-center justify-center gap-2 shadow-md shadow-rose-600/10 hover:scale-[1.01] transition-all whitespace-nowrap h-[40px]"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Ders Ekle ve Kaydet</span>
            </button>
          )}`;

newContent = newContent.replace(tabMenuTarget, tabMenuReplacement);

const newModalStr = `
      {isAddCourseModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-xl w-full max-w-lg overflow-hidden animate-fadeIn">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <h3 className="font-bold text-slate-800 flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-rose-600" />
                Ders Ekle
              </h3>
              <button
                onClick={() => setIsAddCourseModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 hover:bg-slate-100 p-1.5 rounded-full transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex flex-col gap-2">
                <label className="text-xs font-bold text-slate-600">Sınıf Seviyesi</label>
                <select
                  value={newCourseGrade}
                  onChange={(e) => setNewCourseGrade(e.target.value)}
                  className="w-full h-[42px] px-4 py-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 bg-white focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none"
                >
                  {["9. Sınıf", "10. Sınıf", "11. Sınıf", "12. Sınıf"].map(grade => (
                    <option key={grade} value={grade}>{grade}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-xs font-bold text-slate-600">Ders Türü</label>
                <select
                  value={newCourseType}
                  onChange={(e) => setNewCourseType(e.target.value as any)}
                  className="w-full h-[42px] px-4 py-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 bg-white focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none"
                >
                  <option value="Zorunlu Ders">Zorunlu Ders</option>
                  <option value="Seçmeli Ders">Seçmeli Ders</option>
                </select>
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-xs font-bold text-slate-600">Ders Adı</label>
                <input
                  type="text"
                  placeholder="Örn: Görsel Sanatlar, Matematik vb."
                  value={newCourseName}
                  onChange={(e) => setNewCourseName(e.target.value)}
                  className="w-full h-[42px] px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 bg-white focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-xs font-bold text-slate-600">Haftalık Ders Saati</label>
                <input
                  type="number"
                  min="1"
                  max="40"
                  value={newCourseHours}
                  onChange={(e) => setNewCourseHours(Math.max(1, parseInt(e.target.value) || 2))}
                  className="w-full h-[42px] px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 bg-white focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none"
                />
              </div>
              
              <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  onClick={() => setIsAddCourseModalOpen(false)}
                  className="px-5 py-2 hover:bg-slate-100 text-slate-600 rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  İptal
                </button>
                <button
                  onClick={handleSaveCustomCourse}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-md shadow-rose-500/10 transition-all cursor-pointer"
                >
                  Kaydet
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
`;

newContent = newContent.replace('{curriculumModalState.isOpen && (', newModalStr + '\n      {curriculumModalState.isOpen && (');

// Try removing the old classroom selection modal. Note that we might not capture it exactly, but we'll try a rough replace or keep it dead code.
const classSelectModalStartIndex = newContent.indexOf('{isClassroomSelectModalOpen && (');
if (classSelectModalStartIndex !== -1) {
  let depth = 0;
  let endIndex = -1;
  for (let i = classSelectModalStartIndex; i < newContent.length; i++) {
    if (newContent[i] === '{') depth++;
    if (newContent[i] === '}') depth--;
    if (depth === 0) {
      endIndex = i;
      break;
    }
  }
  if (endIndex !== -1) {
    newContent = newContent.substring(0, classSelectModalStartIndex) + newContent.substring(endIndex + 1);
  }
}

fs.writeFileSync('src/components/CourseModule.tsx', newContent);
console.log('Patch complete.');
