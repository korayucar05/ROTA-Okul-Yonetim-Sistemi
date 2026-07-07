import React, { useState } from "react";
import { Calculator, Save, AlertCircle } from "lucide-react";

const TYT_STRUCTURE = [
  {
    testName: "Türkçe Testi",
    subjects: [{ name: "Türkçe", count: 40 }],
  },
  {
    testName: "Sosyal Bilimler Testi",
    subjects: [
      { name: "Tarih", count: 5 },
      { name: "Coğrafya", count: 5 },
      { name: "Felsefe", count: 5 },
      { name: "Din Kültürü ve Ahlak Bilgisi", count: 5 },
    ],
  },
  {
    testName: "Temel Matematik Testi",
    subjects: [{ name: "Matematik", count: 40 }],
  },
  {
    testName: "Fen Bilimleri Testi",
    subjects: [
      { name: "Fizik", count: 7 },
      { name: "Kimya", count: 7 },
      { name: "Biyoloji", count: 6 },
    ],
  },
];

const INITIAL_AYT_TYT_COEFFICIENTS: Record<string, Record<string, number>> = {
  "2023": {
    Türkçe: 1.32,
    Tarih: 1.36,
    Coğrafya: 1.36,
    Felsefe: 1.36,
    "Din Kültürü": 1.36,
    Matematik: 1.32,
    Fizik: 1.36,
    Kimya: 1.36,
    Biyoloji: 1.36,
  },
  "2024": {
    Türkçe: 1.32,
    Tarih: 1.36,
    Coğrafya: 1.36,
    Felsefe: 1.36,
    "Din Kültürü": 1.36,
    Matematik: 1.32,
    Fizik: 1.36,
    Kimya: 1.36,
    Biyoloji: 1.36,
  },
  "2025": {
    Türkçe: 1.32,
    Tarih: 1.36,
    Coğrafya: 1.36,
    Felsefe: 1.36,
    "Din Kültürü": 1.36,
    Matematik: 1.32,
    Fizik: 1.36,
    Kimya: 1.36,
    Biyoloji: 1.36,
  },
};

const AYT_SAYISAL_AYT_STRUCTURE = [
  {
    testName: "Matematik Testi",
    subjects: [{ name: "Matematik", count: 40 }],
  },
  {
    testName: "Fen Bilimleri Testi",
    subjects: [
      { name: "Fizik", count: 14 },
      { name: "Kimya", count: 13 },
      { name: "Biyoloji", count: 13 },
    ],
  },
];

const AYT_SAYISAL_AYT_COEFFICIENTS: Record<string, Record<string, number>> = {
  "2023": { Matematik: 3, Fizik: 2.85, Kimya: 3.07, Biyoloji: 3.07 },
  "2024": { Matematik: 3, Fizik: 2.85, Kimya: 3.07, Biyoloji: 3.07 },
  "2025": { Matematik: 3, Fizik: 2.85, Kimya: 3.07, Biyoloji: 3.07 },
};

const AYT_EA_AYT_STRUCTURE = [
  {
    testName: "Matematik Testi",
    subjects: [{ name: "Matematik", count: 40 }],
  },
  {
    testName: "Türk Dili ve Edebiyatı - Sosyal Bilimler-1 Testi",
    subjects: [
      { name: "Türk Dili ve Edebiyatı", count: 24 },
      { name: "Tarih-1", count: 10 },
      { name: "Coğrafya-1", count: 6 },
    ],
  },
];

const AYT_EA_AYT_COEFFICIENTS: Record<string, Record<string, number>> = {
  "2023": {
    Matematik: 3,
    "Türk Dili ve Edebiyatı": 3,
    "Tarih-1": 2.8,
    "Coğrafya-1": 3.33,
  },
  "2024": {
    Matematik: 3,
    "Türk Dili ve Edebiyatı": 3,
    "Tarih-1": 2.8,
    "Coğrafya-1": 3.33,
  },
  "2025": {
    Matematik: 3,
    "Türk Dili ve Edebiyatı": 3,
    "Tarih-1": 2.8,
    "Coğrafya-1": 3.33,
  },
};

const AYT_SOZEL_AYT_STRUCTURE = [
  {
    testName: "Türk Dili ve Edebiyatı - Sosyal Bilimler-1 Testi",
    subjects: [
      { name: "Türk Dili ve Edebiyatı", count: 24 },
      { name: "Tarih-1", count: 10 },
      { name: "Coğrafya-1", count: 6 },
    ],
  },
  {
    testName: "Sosyal Bilimler-2 Testi",
    subjects: [
      { name: "Tarih-2", count: 11 },
      { name: "Coğrafya-2", count: 11 },
      { name: "Felsefe Grubu", count: 12 },
      { name: "Din Kültürü ve Ahlak Bilgisi", count: 6 },
    ],
  },
];

const AYT_SOZEL_AYT_COEFFICIENTS: Record<string, Record<string, number>> = {
  "2023": {
    "Türk Dili ve Edebiyatı": 3,
    "Tarih-1": 2.8,
    "Coğrafya-1": 3.33,
    "Tarih-2": 2.91,
    "Coğrafya-2": 2.91,
    "Felsefe Grubu": 3,
    "Din Kültürü ve Ahlak Bilgisi": 3.33,
  },
  "2024": {
    "Türk Dili ve Edebiyatı": 3,
    "Tarih-1": 2.8,
    "Coğrafya-1": 3.33,
    "Tarih-2": 2.91,
    "Coğrafya-2": 2.91,
    "Felsefe Grubu": 3,
    "Din Kültürü ve Ahlak Bilgisi": 3.33,
  },
  "2025": {
    "Türk Dili ve Edebiyatı": 3,
    "Tarih-1": 2.8,
    "Coğrafya-1": 3.33,
    "Tarih-2": 2.91,
    "Coğrafya-2": 2.91,
    "Felsefe Grubu": 3,
    "Din Kültürü ve Ahlak Bilgisi": 3.33,
  },
};

const AYT_DIL_AYT_STRUCTURE = [
  {
    testName: "Yabancı Dil Testi",
    subjects: [{ name: "Yabancı Dil", count: 80 }],
  },
];

const AYT_DIL_AYT_COEFFICIENTS: Record<string, Record<string, number>> = {
  "2023": { "Yabancı Dil": 3 },
  "2024": { "Yabancı Dil": 3 },
  "2025": { "Yabancı Dil": 3 },
};

const DEFAULT_TYT_COEFFICIENTS: Record<string, Record<string, number>> = {
  "2023": {
    Türkçe: 3.3,
    Tarih: 3.4,
    Coğrafya: 3.4,
    Felsefe: 3.4,
    "Din Kültürü ve Ahlak Bilgisi": 3.4,
    Matematik: 3.3,
    Fizik: 3.4,
    Kimya: 3.4,
    Biyoloji: 3.4,
  },
  "2024": {
    Türkçe: 3.3,
    Tarih: 3.4,
    Coğrafya: 3.4,
    Felsefe: 3.4,
    "Din Kültürü ve Ahlak Bilgisi": 3.4,
    Matematik: 3.3,
    Fizik: 3.4,
    Kimya: 3.4,
    Biyoloji: 3.4,
  },
  "2025": {
    Türkçe: 3.3,
    Tarih: 3.4,
    Coğrafya: 3.4,
    Felsefe: 3.4,
    "Din Kültürü ve Ahlak Bilgisi": 3.4,
    Matematik: 3.3,
    Fizik: 3.4,
    Kimya: 3.4,
    Biyoloji: 3.4,
  },
};

export default function ScoringModule() {
  const [selectedYear, setSelectedYear] = useState<string>("2025");
  const [examType, setExamType] = useState<"TYT" | "AYT">("TYT");
  const [aytScoreType, setAytScoreType] = useState<
    "Sayısal" | "Eşit Ağırlık" | "Sözel" | "Dil"
  >("Sayısal");
  const [coefficients, setCoefficients] = useState(DEFAULT_TYT_COEFFICIENTS);

  // States for AYT
  const [aytTytCoefficients, setAytTytCoefficients] = useState<
    Record<string, Record<string, Record<string, number>>>
  >({
    Sayısal: INITIAL_AYT_TYT_COEFFICIENTS,
    "Eşit Ağırlık": INITIAL_AYT_TYT_COEFFICIENTS,
    Sözel: INITIAL_AYT_TYT_COEFFICIENTS,
    Dil: INITIAL_AYT_TYT_COEFFICIENTS,
  });
  const [aytSayisalAytCoefficients, setAytSayisalAytCoefficients] = useState(
    AYT_SAYISAL_AYT_COEFFICIENTS,
  );
  const [aytEaAytCoefficients, setAytEaAytCoefficients] = useState(
    AYT_EA_AYT_COEFFICIENTS,
  );
  const [aytSozelAytCoefficients, setAytSozelAytCoefficients] = useState(
    AYT_SOZEL_AYT_COEFFICIENTS,
  );
  const [aytDilAytCoefficients, setAytDilAytCoefficients] = useState(
    AYT_DIL_AYT_COEFFICIENTS,
  );

  const handleCoefficientChange = (
    year: string,
    subject: string,
    value: string,
  ) => {
    let numVal = parseFloat(value);
    if (isNaN(numVal)) numVal = 0;

    setCoefficients((prev) => ({
      ...prev,
      [year]: {
        ...(prev[year] || {}),
        [subject]: numVal,
      },
    }));
  };

  const handleAytTytChange = (
    type: string,
    year: string,
    subject: string,
    value: string,
  ) => {
    let numVal = parseFloat(value);
    if (isNaN(numVal)) numVal = 0;
    setAytTytCoefficients((prev) => ({
      ...prev,
      [type]: {
        ...(prev[type] || {}),
        [year]: {
          ...((prev[type] && prev[type][year]) || {}),
          [subject]: numVal,
        },
      },
    }));
  };

  const handleAytSayisalAytChange = (
    year: string,
    subject: string,
    value: string,
  ) => {
    let numVal = parseFloat(value);
    if (isNaN(numVal)) numVal = 0;
    setAytSayisalAytCoefficients((prev) => ({
      ...prev,
      [year]: { ...(prev[year] || {}), [subject]: numVal },
    }));
  };

  const handleAytEaAytChange = (
    year: string,
    subject: string,
    value: string,
  ) => {
    let numVal = parseFloat(value);
    if (isNaN(numVal)) numVal = 0;
    setAytEaAytCoefficients((prev) => ({
      ...prev,
      [year]: { ...(prev[year] || {}), [subject]: numVal },
    }));
  };

  const handleAytSozelAytChange = (
    year: string,
    subject: string,
    value: string,
  ) => {
    let numVal = parseFloat(value);
    if (isNaN(numVal)) numVal = 0;
    setAytSozelAytCoefficients((prev) => ({
      ...prev,
      [year]: { ...(prev[year] || {}), [subject]: numVal },
    }));
  };

  const handleAytDilAytChange = (
    year: string,
    subject: string,
    value: string,
  ) => {
    let numVal = parseFloat(value);
    if (isNaN(numVal)) numVal = 0;
    setAytDilAytCoefficients((prev) => ({
      ...prev,
      [year]: { ...(prev[year] || {}), [subject]: numVal },
    }));
  };

  const handleSave = () => {
    alert("Katsayılar başarıyla kaydedildi.");
  };

  return (
    <div className="text-left w-full animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 mb-6 flex flex-col lg:flex-row items-end justify-between gap-4">
        <div className="flex flex-col sm:flex-row flex-wrap items-start sm:items-center gap-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">
              Puanlama Yılı
            </label>
            <div className="flex items-center gap-2 bg-white rounded-lg border border-slate-200 p-1">
              {["2023", "2024", "2025"].map((year) => (
                <button
                  key={year}
                  onClick={() => setSelectedYear(year)}
                  className={`px-4 py-1.5 rounded-md text-xs font-bold transition-all ${
                    selectedYear === year
                      ? "bg-purple-100 text-purple-700"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {year}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">
              Sınav Türü
            </label>
            <div className="flex items-center gap-2 bg-white rounded-lg border border-slate-200 p-1">
              {(["TYT", "AYT"] as const).map((type) => (
                <button
                  key={type}
                  onClick={() => setExamType(type)}
                  className={`px-4 py-1.5 rounded-md text-xs font-bold transition-all ${
                    examType === type
                      ? "bg-purple-100 text-purple-700"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {type} Sınavı Katsayıları
                </button>
              ))}
            </div>
          </div>

          {examType === "AYT" && (
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">
                AYT Puan Türü
              </label>
              <div className="flex items-center">
                <select
                  value={aytScoreType}
                  onChange={(e) => setAytScoreType(e.target.value as any)}
                  className="px-4 py-1.5 rounded-md text-xs font-bold bg-purple-100 text-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500/20 cursor-pointer border-none"
                >
                  <option value="Sayısal">Sayısal</option>
                  <option value="Eşit Ağırlık">Eşit Ağırlık</option>
                  <option value="Sözel">Sözel</option>
                  <option value="Dil">Dil</option>
                </select>
              </div>
            </div>
          )}
        </div>

        <button
          onClick={handleSave}
          className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-2.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-2 whitespace-nowrap h-fit mb-[2px]"
        >
          <Save className="w-4 h-4 shrink-0" />
          Katsayıları Kaydet
        </button>
      </div>

      {examType === "TYT" ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-6">
            {TYT_STRUCTURE.map((test, index) => (
              <div
                key={index}
                className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col"
              >
                <div className="bg-slate-100 px-4 py-3 border-b border-slate-200">
                  <h3 className="font-bold text-slate-800 text-sm">
                    {test.testName}
                  </h3>
                </div>
                <div className="p-4 space-y-4 flex-1">
                  {test.subjects.map((subject, subIndex) => (
                    <div
                      key={subIndex}
                      className="flex items-center justify-between gap-4"
                    >
                      <span className="text-sm font-medium text-slate-600 flex-1">
                        {subject.name}{" "}
                        <span className="text-slate-400 text-xs">
                          ({subject.count} soru)
                        </span>
                      </span>
                      <div className="w-24">
                        <input
                          type="number"
                          step="0.1"
                          value={
                            coefficients[selectedYear]?.[subject.name] || 0
                          }
                          onChange={(e) =>
                            handleCoefficientChange(
                              selectedYear,
                              subject.name,
                              e.target.value,
                            )
                          }
                          className="w-full text-right px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-800 focus:ring-2 focus:ring-purple-500/20 outline-none"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="bg-blue-50 text-blue-800 p-4 rounded-xl border border-blue-100 flex gap-3 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <p>
              <strong>Bilgi:</strong> Puan hesaplamalarında ayrıca her yılın
              kendi taban puanı testlerin üzerine eklenecektir. Öğrenci netleri
              bu katsayılar ile çarpılarak ham puanı elde edilir.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          <div className="space-y-6">
            {/* HER TÜRE ÖZEL TYT KATSAYILARI */}
            <div className="bg-indigo-50/50 border border-indigo-100 rounded-2xl p-5">
              <h3 className="font-bold text-indigo-900 mb-4 text-sm tracking-wide uppercase">
                {aytScoreType} PUANLAMA İÇİN TYT KATSAYILARI
              </h3>
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-4">
                {TYT_STRUCTURE.map((test, index) => (
                  <div
                    key={`ayt-tyt-${index}`}
                    className="bg-white border border-indigo-100 rounded-xl overflow-hidden"
                  >
                    <div className="bg-indigo-50/80 px-3 py-2 border-b border-indigo-100">
                      <h4 className="font-bold text-indigo-800 text-xs">
                        {test.testName}
                      </h4>
                    </div>
                    <div className="p-3 space-y-3">
                      {test.subjects.map((subject, subIndex) => {
                        const lookupName =
                          subject.name === "Din Kültürü ve Ahlak Bilgisi"
                            ? "Din Kültürü"
                            : subject.name;
                        return (
                          <div
                            key={`ayt-tyt-sub-${subIndex}`}
                            className="flex items-center justify-between gap-2"
                          >
                            <span className="text-xs font-medium text-slate-600 flex-1 truncate">
                              {subject.name}{" "}
                              <span className="text-slate-400">
                                ({subject.count}s)
                              </span>
                            </span>
                            <div className="w-20">
                              <input
                                type="number"
                                step="0.01"
                                value={
                                  aytTytCoefficients[aytScoreType]?.[
                                    selectedYear
                                  ]?.[lookupName] || 0
                                }
                                onChange={(e) =>
                                  handleAytTytChange(
                                    aytScoreType,
                                    selectedYear,
                                    lookupName,
                                    e.target.value,
                                  )
                                }
                                className="w-full text-right px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500/20 outline-none"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* AYT KATSAYILARI (Sayısal veya Eşit Ağırlık) */}
            {aytScoreType === "Sayısal" ? (
              <div className="bg-purple-50/50 border border-purple-100 rounded-2xl p-5">
                <h3 className="font-bold text-purple-900 mb-4 text-sm tracking-wide uppercase">
                  {aytScoreType} PUANLAMA İÇİN AYT KATSAYILARI
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl">
                  {AYT_SAYISAL_AYT_STRUCTURE.map((test, index) => (
                    <div
                      key={`ayt-ayt-${index}`}
                      className="bg-white border border-purple-100 rounded-xl overflow-hidden"
                    >
                      <div className="bg-purple-50/80 px-3 py-2 border-b border-purple-100">
                        <h4 className="font-bold text-purple-800 text-xs">
                          {test.testName}
                        </h4>
                      </div>
                      <div className="p-3 space-y-3">
                        {test.subjects.map((subject, subIndex) => (
                          <div
                            key={`ayt-ayt-sub-${subIndex}`}
                            className="flex items-center justify-between gap-2"
                          >
                            <span className="text-xs font-medium text-slate-600 flex-1 truncate">
                              {subject.name}{" "}
                              <span className="text-slate-400">
                                ({subject.count}s)
                              </span>
                            </span>
                            <div className="w-20">
                              <input
                                type="number"
                                step="0.01"
                                value={
                                  aytSayisalAytCoefficients[selectedYear]?.[
                                    subject.name
                                  ] || 0
                                }
                                onChange={(e) =>
                                  handleAytSayisalAytChange(
                                    selectedYear,
                                    subject.name,
                                    e.target.value,
                                  )
                                }
                                className="w-full text-right px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs font-bold text-slate-800 focus:ring-2 focus:ring-purple-500/20 outline-none"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : aytScoreType === "Eşit Ağırlık" ? (
              <div className="bg-purple-50/50 border border-purple-100 rounded-2xl p-5">
                <h3 className="font-bold text-purple-900 mb-4 text-sm tracking-wide uppercase">
                  {aytScoreType} PUANLAMA İÇİN AYT KATSAYILARI
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl">
                  {AYT_EA_AYT_STRUCTURE.map((test, index) => (
                    <div
                      key={`ayt-ea-ayt-${index}`}
                      className="bg-white border border-purple-100 rounded-xl overflow-hidden"
                    >
                      <div className="bg-purple-50/80 px-3 py-2 border-b border-purple-100">
                        <h4 className="font-bold text-purple-800 text-xs">
                          {test.testName}
                        </h4>
                      </div>
                      <div className="p-3 space-y-3">
                        {test.subjects.map((subject, subIndex) => (
                          <div
                            key={`ayt-ea-ayt-sub-${subIndex}`}
                            className="flex items-center justify-between gap-2"
                          >
                            <span className="text-xs font-medium text-slate-600 flex-1 truncate">
                              {subject.name}{" "}
                              <span className="text-slate-400">
                                ({subject.count}s)
                              </span>
                            </span>
                            <div className="w-20">
                              <input
                                type="number"
                                step="0.01"
                                value={
                                  aytEaAytCoefficients[selectedYear]?.[
                                    subject.name
                                  ] || 0
                                }
                                onChange={(e) =>
                                  handleAytEaAytChange(
                                    selectedYear,
                                    subject.name,
                                    e.target.value,
                                  )
                                }
                                className="w-full text-right px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs font-bold text-slate-800 focus:ring-2 focus:ring-purple-500/20 outline-none"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : aytScoreType === "Sözel" ? (
              <div className="bg-purple-50/50 border border-purple-100 rounded-2xl p-5">
                <h3 className="font-bold text-purple-900 mb-4 text-sm tracking-wide uppercase">
                  {aytScoreType} PUANLAMA İÇİN AYT KATSAYILARI
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl">
                  {AYT_SOZEL_AYT_STRUCTURE.map((test, index) => (
                    <div
                      key={`ayt-sozel-ayt-${index}`}
                      className="bg-white border border-purple-100 rounded-xl overflow-hidden"
                    >
                      <div className="bg-purple-50/80 px-3 py-2 border-b border-purple-100">
                        <h4 className="font-bold text-purple-800 text-xs">
                          {test.testName}
                        </h4>
                      </div>
                      <div className="p-3 space-y-3">
                        {test.subjects.map((subject, subIndex) => (
                          <div
                            key={`ayt-sozel-ayt-sub-${subIndex}`}
                            className="flex items-center justify-between gap-2"
                          >
                            <span className="text-xs font-medium text-slate-600 flex-1 truncate">
                              {subject.name}{" "}
                              <span className="text-slate-400">
                                ({subject.count}s)
                              </span>
                            </span>
                            <div className="w-20">
                              <input
                                type="number"
                                step="0.01"
                                value={
                                  aytSozelAytCoefficients[selectedYear]?.[
                                    subject.name
                                  ] || 0
                                }
                                onChange={(e) =>
                                  handleAytSozelAytChange(
                                    selectedYear,
                                    subject.name,
                                    e.target.value,
                                  )
                                }
                                className="w-full text-right px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs font-bold text-slate-800 focus:ring-2 focus:ring-purple-500/20 outline-none"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : aytScoreType === "Dil" ? (
              <div className="bg-purple-50/50 border border-purple-100 rounded-2xl p-5">
                <h3 className="font-bold text-purple-900 mb-4 text-sm tracking-wide uppercase">
                  {aytScoreType} PUANLAMA İÇİN AYT KATSAYILARI
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl">
                  {AYT_DIL_AYT_STRUCTURE.map((test, index) => (
                    <div
                      key={`ayt-dil-ayt-${index}`}
                      className="bg-white border border-purple-100 rounded-xl overflow-hidden"
                    >
                      <div className="bg-purple-50/80 px-3 py-2 border-b border-purple-100">
                        <h4 className="font-bold text-purple-800 text-xs">
                          {test.testName}
                        </h4>
                      </div>
                      <div className="p-3 space-y-3">
                        {test.subjects.map((subject, subIndex) => (
                          <div
                            key={`ayt-dil-ayt-sub-${subIndex}`}
                            className="flex items-center justify-between gap-2"
                          >
                            <span className="text-xs font-medium text-slate-600 flex-1 truncate">
                              {subject.name}{" "}
                              <span className="text-slate-400">
                                ({subject.count}s)
                              </span>
                            </span>
                            <div className="w-20">
                              <input
                                type="number"
                                step="0.01"
                                value={
                                  aytDilAytCoefficients[selectedYear]?.[
                                    subject.name
                                  ] || 0
                                }
                                onChange={(e) =>
                                  handleAytDilAytChange(
                                    selectedYear,
                                    subject.name,
                                    e.target.value,
                                  )
                                }
                                className="w-full text-right px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs font-bold text-slate-800 focus:ring-2 focus:ring-purple-500/20 outline-none"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
