const fs = require('fs');
let code = fs.readFileSync('src/components/KelebekSystemAModule.tsx', 'utf8');

const targetBtn5 = `              {/* Button 5: Yerleşimi Hazırla / Yeniden Yap */}
              <button
                type="button"
                onClick={handleGenerateSeating}
                className="w-20 h-10 sm:w-24 sm:h-11 rounded-2xl bg-violet-50 hover:bg-violet-100 border border-violet-100 hover:border-violet-200 flex flex-col items-center justify-center text-center p-1 text-violet-700 shadow-3xs transition-all cursor-pointer active:scale-95"
              >`;

const replacementBtn5 = `              {/* Button 5: Yerleşimi Hazırla / Yeniden Yap */}
              <button
                type="button"
                disabled={examStudents.length === 0 || totalRoomsCapacity < examStudents.length}
                onClick={handleGenerateSeating}
                className={\`w-20 h-10 sm:w-24 sm:h-11 rounded-2xl flex flex-col items-center justify-center text-center p-1 shadow-3xs transition-all \${
                  (examStudents.length === 0 || totalRoomsCapacity < examStudents.length)
                    ? 'bg-slate-50 border-slate-100 text-slate-300 cursor-not-allowed opacity-50'
                    : 'bg-violet-50 hover:bg-violet-100 border border-violet-100 hover:border-violet-200 text-violet-700 cursor-pointer active:scale-95'
                }\`}
                title={totalRoomsCapacity < examStudents.length ? "Öğrenci sayısı kapasiteden fazla, salon ekleyin." : ""}
              >`;

if (code.includes(targetBtn5)) {
  code = code.replace(targetBtn5, replacementBtn5);
  fs.writeFileSync('src/components/KelebekSystemAModule.tsx', code);
  console.log("Success btn5");
} else {
  console.log("Target btn5 not found!");
}
