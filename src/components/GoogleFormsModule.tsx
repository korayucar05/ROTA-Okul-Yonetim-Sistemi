import React, { useState, useEffect } from "react";
import { googleSignIn } from "../lib/googleDrive";
import { FileText, ExternalLink, RefreshCw, Loader2, Link2, CheckCircle2 } from "lucide-react";

export default function GoogleFormsModule() {
  const [forms, setForms] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [notification, setNotification] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [accessToken, setAccessToken] = useState<string | null>(null);

  const fetchForms = async (token: string) => {
    setIsLoading(true);
    try {
      // Use Drive API to search for Forms
      const query = "mimeType = 'application/vnd.google-apps.form' and trashed = false";
      const res = await fetch(
        `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id,name,webViewLink,createdTime)&orderBy=createdTime desc`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (!res.ok) throw new Error("Google Drive form listesi alınamadı.");
      
      const data = await res.json();
      setForms(data.files || []);
      setIsAuthenticated(true);
      setAccessToken(token);
    } catch (error: any) {
      alert("Hata: " + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoginAndFetch = async () => {
    try {
      setIsLoading(true);
      const result = await googleSignIn();
      if (result) {
        await fetchForms(result.accessToken);
      }
    } catch (error: any) {
      alert("Giriş yapılamadı: " + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // Try to restore session if available
    const sessionToken = sessionStorage.getItem("drive_access_token");
    if (sessionToken) {
      fetchForms(sessionToken);
    }
  }, []);

  const triggerNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(""), 3000);
  };

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6 relative h-[calc(100vh-80px)] overflow-y-auto">
      {/* Header Container */}
      <div className="bg-white border-2 border-dashed border-emerald-600/30 rounded-3xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
        <div className="bg-emerald-50 p-1.5 rounded-2xl flex items-center overflow-x-auto gap-1 w-full flex-1 md:w-auto scrollbar-hide h-[52px]">
          <div className="flex-none flex items-center justify-center gap-1.5 px-4 rounded-xl text-[11px] font-bold h-[40px] bg-white text-emerald-700 shadow-sm whitespace-nowrap border border-emerald-100">
            <FileText className="w-4 h-4 shrink-0 text-emerald-600" />
            <span className="truncate">Google Forms Entegrasyonu</span>
          </div>
        </div>

        <div className="shrink-0 flex items-center gap-2">
          {isAuthenticated ? (
            <button
              onClick={() => accessToken && fetchForms(accessToken)}
              disabled={isLoading}
              className="flex items-center justify-center bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold w-[52px] rounded-2xl cursor-pointer transition-all shadow-sm h-[52px] border border-emerald-200"
              title="Yenile"
            >
              <RefreshCw className={`w-5 h-5 ${isLoading ? "animate-spin opacity-50" : ""}`} />
            </button>
          ) : (
            <button
              onClick={handleLoginAndFetch}
              disabled={isLoading}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-5 rounded-2xl cursor-pointer flex items-center justify-center gap-2 shadow-md shadow-blue-600/20 hover:scale-[1.01] transition-all whitespace-nowrap h-[52px] disabled:opacity-50"
            >
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <img src="https://www.gstatic.com/images/branding/product/1x/forms_48dp.png" alt="Google Forms" className="w-5 h-5" />}
              <span>Google ile Bağlan</span>
            </button>
          )}
          
          <a
            href="https://docs.google.com/forms"
            target="_blank"
            rel="noopener noreferrer"
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-5 rounded-2xl cursor-pointer flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 hover:scale-[1.01] transition-all whitespace-nowrap h-[52px]"
          >
            <ExternalLink className="w-4 h-4 shrink-0" />
            <span>Yeni Form Oluştur</span>
          </a>
        </div>
      </div>

      {notification && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-xl flex items-center gap-3 text-sm font-semibold shadow-sm animate-fadeIn">
          <CheckCircle2 className="w-5 h-5 text-emerald-500" />
          {notification}
        </div>
      )}

      {isAuthenticated && (
        <div className="bg-white border border-slate-200 rounded-3xl shadow-sm p-6 lg:p-8">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-xl font-black text-slate-800">Mevcut Formlarınız</h2>
            <div className="text-xs font-bold text-slate-400 bg-slate-100 px-3 py-1.5 rounded-lg">
              {forms.length} Form Bulundu
            </div>
          </div>
          
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 text-emerald-600 gap-3">
              <Loader2 className="w-8 h-8 animate-spin" />
              <p className="text-sm font-bold text-slate-500">Formlar yükleniyor...</p>
            </div>
          ) : forms.length === 0 ? (
            <div className="text-center py-20 bg-slate-50 border border-dashed border-slate-200 rounded-2xl">
              <p className="text-slate-500 font-bold mb-2">Henüz hiç formunuz yok.</p>
              <p className="text-xs text-slate-400">Google Drive'ınızda form bulunamadı.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {forms.map(form => (
                <div key={form.id} className="border border-slate-100 hover:border-emerald-300 hover:shadow-md hover:shadow-emerald-500/5 bg-slate-50 hover:bg-white rounded-2xl p-5 transition-all group flex flex-col justify-between min-h-[160px]">
                  <div>
                    <div className="flex items-start gap-3 mb-3">
                      <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center shrink-0">
                        <img src="https://www.gstatic.com/images/branding/product/1x/forms_48dp.png" alt="Google Forms" className="w-6 h-6" />
                      </div>
                      <h3 className="font-bold text-slate-800 text-sm leading-snug line-clamp-2 pt-1 group-hover:text-emerald-700 transition-colors">
                        {form.name}
                      </h3>
                    </div>
                    {form.createdTime && (
                      <p className="text-[11px] font-semibold text-slate-400 ml-13">
                        Oluşturulma: {new Date(form.createdTime).toLocaleDateString('tr-TR')}
                      </p>
                    )}
                  </div>
                  
                  <div className="mt-5 flex gap-2">
                    <a
                      href={form.webViewLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 bg-white border border-slate-200 hover:bg-emerald-50 hover:border-emerald-200 hover:text-emerald-700 text-slate-600 text-[11px] font-extrabold py-2.5 rounded-xl flex items-center justify-center gap-1.5 transition-colors shadow-sm"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Aç & Düzenle
                    </a>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(form.webViewLink);
                        triggerNotification("Form bağlantısı kopyalandı!");
                      }}
                      className="w-10 h-10 bg-white border border-slate-200 hover:bg-emerald-50 hover:border-emerald-200 hover:text-emerald-700 text-slate-400 rounded-xl flex items-center justify-center shrink-0 transition-colors shadow-sm cursor-pointer"
                      title="Bağlantıyı Kopyala"
                    >
                      <Link2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
