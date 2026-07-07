const fs = require('fs');
let code = fs.readFileSync('src/components/KelebekSystemAModule.tsx', 'utf8');

const targetRender = `          {/* Printable Layout Title (Only in Print) */}
          <div className="hidden print:block border-b-2 border-slate-800 pb-4 text-center space-y-1">`;
const replacementRender = `          {planlarViewMode === 'salon' ? (
            <>
          {/* Printable Layout Title (Only in Print) */}
          <div className="hidden print:block border-b-2 border-slate-800 pb-4 text-center space-y-1">`;

const targetEndRender = `        </div>
      ) : (
        <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-[32px] p-16 text-center max-w-lg mx-auto print:hidden space-y-4">
          <Sparkles className="w-12 h-12 text-slate-300 mx-auto animate-pulse" />`;

const replacementEndRender = `        </div>
            </>
          ) : (
            <div className="space-y-8 animate-fade-in">
              <div className="hidden print:block border-b-2 border-slate-800 pb-4 text-center space-y-1">
                <h1 className="text-xl font-bold uppercase">ŞEHİT BÜLENT YURTSEVEN ANADOLU LİSESİ</h1>
                <h2 className="text-lg font-black uppercase">SINIF DAĞILIM LİSTESİ</h2>
                <p className="text-xs font-bold text-slate-600">
                  {formatOturumLabel(selectedBSlot)}
                </p>
                <p className="text-[10px] font-bold text-slate-500">
                  Yazılı No: {selectedBSlot?.exams?.[0]?.gradeLevel} • Tarih: {selectedBSlot?.dateStr}
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 print:grid-cols-1 print:gap-12">
                {Object.keys(studentsByClass).map(className => (
                  <div key={className} className="bg-white border-2 border-slate-200 rounded-[32px] p-6 shadow-xs flex flex-col gap-5 print:border-slate-800 print:rounded-none print:p-4 print:shadow-none break-inside-avoid break-after-page">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3 print:border-slate-800">
                      <div>
                        <h4 className="text-base font-black text-slate-800 uppercase tracking-wide flex items-center gap-2">
                          <Users className="w-5 h-5 text-indigo-500 print:hidden" />
                          {className} Sınıfı
                        </h4>
                        <p className="text-[10px] text-slate-400 font-bold mt-0.5 print:text-slate-600">
                          Toplam Öğrenci: <strong>{studentsByClass[className].length}</strong>
                        </p>
                      </div>
                    </div>
                    
                    <div className="mt-2 text-[10px] font-medium text-slate-700">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b-2 border-slate-200 print:border-slate-800">
                            <th className="py-2 pl-2">Öğrenci No</th>
                            <th className="py-2">Adı Soyadı</th>
                            <th className="py-2">Sınav Salonu</th>
                            <th className="py-2">Sıra No</th>
                          </tr>
                        </thead>
                        <tbody>
                          {studentsByClass[className].map((student, idx) => (
                            <tr key={idx} className="border-b border-slate-100 print:border-slate-300">
                              <td className="py-2 pl-2 font-black">{student.number}</td>
                              <td className="py-2 font-bold">{student.name}</td>
                              <td className="py-2 text-indigo-700 font-extrabold">{student.roomName}</td>
                              <td className="py-2 font-black">{student.seatNum}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-[32px] p-16 text-center max-w-lg mx-auto print:hidden space-y-4">
          <Sparkles className="w-12 h-12 text-slate-300 mx-auto animate-pulse" />`;

if (code.includes(targetRender) && code.includes(targetEndRender)) {
  code = code.replace(targetRender, replacementRender);
  code = code.replace(targetEndRender, replacementEndRender);
  fs.writeFileSync('src/components/KelebekSystemAModule.tsx', code);
  console.log("Success render");
} else {
  console.log("Target render not found!");
}
