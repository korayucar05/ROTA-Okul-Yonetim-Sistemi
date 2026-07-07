const fs = require('fs');
let lines = fs.readFileSync('src/components/CourseModule.tsx', 'utf8').split('\n');

const block = `                  {isClassGroupDropdownOpen && (
                    <div className="absolute z-20 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
                      {["SAY", "EA", "SÖZ", "DİL"].map((groupName) => {
                        const isChecked = classForm.groups.includes(groupName);
                        return (
                          <label
                            key={groupName}
                            className="flex items-center gap-2 px-3 py-2.5 hover:bg-slate-50 cursor-pointer border-b border-slate-100 last:border-b-0"
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={(e) => {
                                let newGroups = [...classForm.groups];
                                if (e.target.checked) {
                                  newGroups.push(groupName);
                                } else {
                                  newGroups = newGroups.filter(g => g !== groupName);
                                }
                                setClassForm({ ...classForm, groups: newGroups });
                              }}
                              className="rounded text-indigo-600 focus:ring-indigo-500/20 w-3.5 h-3.5"
                            />
                            <span className="text-xs font-bold text-slate-700">{groupName}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}`;

// Find where to insert
for (let i = 2560; i < 2600; i++) {
  if (lines[i] && lines[i].includes('<ChevronDown')) {
    // ChevronDown is at 2577. Next is </div>.
    lines.splice(i + 2, 0, ...block.split('\n'));
    break;
  }
}

fs.writeFileSync('src/components/CourseModule.tsx', lines.join('\n'));
