const fs = require('fs');
let code = fs.readFileSync('src/components/CourseModule.tsx', 'utf8');

const target1 = `const classGroupsArray = editingCustomCourse.classGroups && editingCustomCourse.classGroups[cls.id] ? editingCustomCourse.classGroups[cls.id] : [];
                            const groupsToRender = (cls.groups && cls.groups.length > 0) ? cls.groups : ["SAY", "EA", "SÖZ", "DİL"];
                            const isAllGroupsSelected = isChecked && groupsToRender.every(g => classGroupsArray.includes(g));`;

const replacement1 = `const classGroupsArray = editingCustomCourse.classGroups && editingCustomCourse.classGroups[cls.id] ? editingCustomCourse.classGroups[cls.id] : [];
                            const hasGroups = cls.groups && cls.groups.length > 0;
                            const groupsToRender = hasGroups ? cls.groups : [];
                            const isAllGroupsSelected = isChecked && hasGroups && groupsToRender.every(g => classGroupsArray.includes(g));`;

const target2 = `                                  {isChecked && editingCustomCourse.courseType === "Seçmeli Ders" && (`;
const replacement2 = `                                  {isChecked && editingCustomCourse.courseType === "Seçmeli Ders" && hasGroups && (`;

const target3 = `                                {isChecked && (
                                  <div className="pl-7 pt-1 border-t border-slate-100 mt-1 flex flex-wrap gap-2">
                                    <span className="text-[10px] font-bold text-slate-500 w-full mb-1">Dersin Verileceği Gruplar (İsteğe Bağlı)</span>
                                    {(() => {
                                      const groupsToRenderLocal = (cls.groups && cls.groups.length > 0) ? cls.groups : ["SAY", "EA", "SÖZ", "DİL"];
                                      return groupsToRenderLocal.map(groupName => {`;

const replacement3 = `                                {isChecked && hasGroups && (
                                  <div className="pl-7 pt-1 border-t border-slate-100 mt-1 flex flex-wrap gap-2">
                                    <span className="text-[10px] font-bold text-slate-500 w-full mb-1">Dersin Verileceği Gruplar (İsteğe Bağlı)</span>
                                    {(() => {
                                      const groupsToRenderLocal = groupsToRender;
                                      return groupsToRenderLocal.map(groupName => {`;

const target4 = `style={isChecked && isAllGroupsSelected ? { borderColor: "#ef4444", backgroundColor: "#fffbfa" } : undefined}`;
const replacement4 = `style={isChecked && isAllGroupsSelected && hasGroups ? { borderColor: "#ef4444", backgroundColor: "#fffbfa" } : undefined}`;

code = code.replace(target1, replacement1);
code = code.replace(target2, replacement2);
code = code.replace(target3, replacement3);
code = code.replace(target4, replacement4);

fs.writeFileSync('src/components/CourseModule.tsx', code);
