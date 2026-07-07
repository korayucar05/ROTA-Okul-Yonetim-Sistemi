import React, { useState, useEffect } from "react";
import { MessageCircle, Save, X, Settings } from "lucide-react";
import localforage from "localforage";

export default function ExamResultsWhatsAppModal({ onClose }: { onClose: () => void }) {
  const [template, setTemplate] = useState("Merhaba, *{ogrenci_adi}* için hazırlanan *{sinav_adi}* sesli yapay zeka deneme sınavı analiz dökümünü aşağıdaki bağlantıdan dinleyebilirsiniz:\n\n🎧 {link}");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    localforage.getItem("whatsappConfig").then((res: any) => {
      if (res && res.messageTemplate) {
        setTemplate(res.messageTemplate);
      }
    });
  }, []);

  const handleSave = async () => {
    const res: any = await localforage.getItem("whatsappConfig");
    const updatedConfig = {
      ...res,
      messageTemplate: template
    };
    await localforage.setItem("whatsappConfig", updatedConfig);
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      onClose();
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white rounded-3xl w-full max-w-xl overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between p-6 border-b border-slate-100">
          <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-emerald-500" />
            Sınav Sonuçları Mesaj Şablonu
          </h3>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="p-6 space-y-6">
          <div className="space-y-3">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-2">
              <Settings className="w-4 h-4 text-slate-400" />
              WhatsApp Gönderim Şablonu
            </label>
            <textarea
              value={template}
              onChange={(e) => setTemplate(e.target.value)}
              className="w-full h-32 px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all resize-none text-sm font-medium text-slate-700"
              placeholder="Şablonunuzu buraya yazın..."
            />
            <div className="text-[10px] font-bold text-slate-500 space-y-1">
              <p>Kullanabileceğiniz değişkenler:</p>
              <div className="flex flex-wrap gap-2 mt-1">
                <span className="px-2 py-1 bg-slate-100 rounded-md text-slate-600">{`{ogrenci_adi}`}</span>
                <span className="px-2 py-1 bg-slate-100 rounded-md text-slate-600">{`{sinav_adi}`}</span>
                <span className="px-2 py-1 bg-slate-100 rounded-md text-slate-600">{`{link}`}</span>
              </div>
            </div>
          </div>
          
          <div className="flex justify-end pt-4 border-t border-slate-100">
            <button
              onClick={handleSave}
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold shadow-md shadow-emerald-600/20 transition-all flex items-center gap-2 cursor-pointer"
            >
              {saved ? "Kaydedildi!" : (
                <>
                  <Save className="w-4 h-4" />
                  Şablonu Kaydet
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
