const fs = require('fs');
let code = fs.readFileSync('src/components/SchedulePlannerModule.tsx', 'utf8');

const targetModalSize = `        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-[200] flex items-center justify-center p-4">
          <div className="bg-slate-50 rounded-3xl shadow-2xl border border-slate-100 max-w-5xl w-full p-6 relative flex flex-col max-h-[90vh] overflow-hidden">`;

const replacementModalSize = `        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-[200] flex items-center justify-center p-4">
          <div className="bg-slate-50 rounded-3xl shadow-2xl border border-slate-100 max-w-[95vw] w-full p-6 relative flex flex-col h-[95vh] max-h-[1600px] overflow-hidden">`;

code = code.replace(targetModalSize, replacementModalSize);

const targetSolverAction = `                    {solverRunning ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Optimizasyon Yapılıyor (%{solverProgress})...
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" />
                        Optimizasyonu ve Dağıtımı Başlat
                      </>
                    )}
                  </button>`;

const replSolverAction = `                    {solverRunning ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Optimizasyon Yapılıyor (%{solverProgress})...
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" />
                        Optimizasyonu ve Dağıtımı Başlat
                      </>
                    )}
                  </button>

                  {solverRunning && (
                    <div className="flex gap-2 mt-3">
                      <button
                        onClick={() => {
                          const newState = !isSolverPaused;
                          setIsSolverPaused(newState);
                          solverPausedRef.current = newState;
                        }}
                        className={\`flex-1 py-2 px-3 text-xs font-bold rounded-xl border transition-colors flex items-center justify-center gap-1.5 \${isSolverPaused ? "bg-amber-100 border-amber-300 text-amber-800" : "bg-amber-50 hover:bg-amber-100 border-amber-200 text-amber-700"}\`}
                      >
                         {isSolverPaused ? "Devam Et" : "İşlemi Duraklat"}
                      </button>
                      <button
                        onClick={() => {
                          solverCancelledRef.current = true;
                        }}
                        className="flex-1 py-2 px-3 text-xs font-bold rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 transition-colors flex items-center justify-center gap-1.5"
                      >
                         İşlemi İptal Et
                      </button>
                    </div>
                  )}

                  {solverRunning && unplacedInfo.count > 0 && (
                    <div className="mt-4 p-4 bg-slate-100 border border-slate-200 rounded-2xl flex flex-col gap-2 max-h-[250px] overflow-auto">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-black text-slate-700">Oluşturulmayan Blok Sayısı:</span>
                            <span className="text-sm font-black text-rose-600">{unplacedInfo.count}</span>
                        </div>
                        {unplacedInfo.details.length > 0 && (
                            <div className="mt-2 space-y-1.5">
                                {unplacedInfo.details.slice(0, 50).map((b, idx) => (
                                    <div key={idx} className="flex justify-between items-center text-[10px] bg-white p-2 rounded-lg border border-slate-200">
                                        <span className="font-bold text-slate-700 truncate max-w-[150px]">{b.courseName}</span>
                                        <span className="font-semibold text-slate-500 bg-slate-50 px-2 py-0.5 rounded-md border border-slate-100">{b.className}</span>
                                    </div>
                                ))}
                                {unplacedInfo.details.length > 50 && (
                                    <div className="text-[10px] text-center text-slate-400 font-bold mt-2">
                                        + {unplacedInfo.details.length - 50} daha...
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                  )}
                  `;

code = code.replace(targetSolverAction, replSolverAction);

fs.writeFileSync('src/components/SchedulePlannerModule.tsx', code);
console.log('Patched modal size and UI');
