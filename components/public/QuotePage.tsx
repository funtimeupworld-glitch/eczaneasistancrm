import React, { useState } from 'react';
import { Send, CheckCircle, Loader2, AlertCircle } from 'lucide-react';
import { GradientButton } from '../ui/gradient-button';
import axios from 'axios';

// Hedef dosyamız (İsim api-handler.php olarak kalmalı)
const API_ENDPOINT = '/api-handler.php'; 

export const QuotePage: React.FC = () => {
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string>(''); 
  
  const [formData, setFormData] = useState({
    pharmacyName: '',
    phone: '',
    serviceType: 'CRM ve Sesli Asistan (Full Paket)',
    email: '', 
    note: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('loading');
    setErrorMessage(''); 

    try {
        const payload = {
            ...formData,
            submittedAt: new Date().toISOString(),
            source: 'Web Sitesi Teklif Formu'
        };

        // --- KRİTİK DÜZELTME ---
        // baseURL ayarını 'window.location.origin' yaparak
        // isteğin CRM'e değil, direkt mevcut siteye (eczaneasistan.com) gitmesini zorluyoruz.
        await axios.post(API_ENDPOINT, payload, {
            baseURL: window.location.origin, // <--- BU SATIR HATAYI ÇÖZER
            headers: {
                'Content-Type': 'application/json'
            }
        });

        setStatus('success');
        window.scrollTo(0, 0);

    } catch (error: any) {
        console.error('Teklif gönderilemedi:', error);
        
        let message = "Beklenmedik bir hata oluştu.";
        
        if (axios.isAxiosError(error)) {
            if (error.response?.status === 404) {
                // Eğer hala 404 alıyorsak dosya sunucuda yok demektir
                message = "Sunucuda 'api-handler.php' dosyası bulunamadı. Lütfen dosyayı yüklediğinizden emin olun.";
            } else if (error.code === 'ERR_NETWORK') {
                message = "Sunucuya erişilemiyor (Network Error).";
            } else {
                message = `Sunucu Hatası: ${error.message}`;
            }
        } else if (error instanceof Error) {
            message = error.message;
        }
        
        setErrorMessage(message);
        setStatus('error');
    }
  };

  if (status === 'success') {
    return (
        <div className="min-h-screen bg-[#0f172a] flex items-center justify-center p-4 pt-24">
            <div className="bg-gray-900/80 p-8 rounded-3xl border border-green-500/50 text-center max-w-md w-full backdrop-blur-xl shadow-2xl">
                <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6 animate-bounce">
                    <CheckCircle className="w-10 h-10 text-green-500" />
                </div>
                <h2 className="text-3xl font-bold text-white mb-4">Talebiniz Bize Ulaştı!</h2>
                <p className="text-gray-300 mb-8 leading-relaxed">
                    Teşekkür ederiz. Eczane Asistan uzmanlarımız, talebinizi inceleyip en kısa sürede <strong>{formData.phone}</strong> numarasından sizinle iletişime geçecektir.
                </p>
                <button onClick={() => window.location.href = '/'} className="px-6 py-3 bg-gray-800 hover:bg-gray-700 rounded-xl text-white font-medium transition-all w-full">
                    Ana Sayfaya Dön
                </button>
            </div>
        </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f172a] pt-32 pb-12 px-4 flex items-center justify-center">
        <div className="max-w-2xl w-full">
            <div className="text-center mb-10">
                <h1 className="text-3xl md:text-5xl font-bold text-white mb-4">
                    Eczanenizi Dönüştürmeye Başlayın
                </h1>
                <p className="text-gray-400">
                    Aşağıdaki formu doldurun, yapay zeka destekli eczane yönetim sistemlerimiz için size özel teklifimizi hazırlayalım.
                </p>
            </div>

            <div className="bg-gray-900/50 p-8 md:p-10 rounded-3xl border border-gray-800 backdrop-blur-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/10 rounded-full blur-[80px] pointer-events-none"></div>

                <form onSubmit={handleSubmit} className="space-y-6 relative z-10">
                    
                    <div className="grid md:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-gray-400 text-sm font-medium mb-2">Eczane Adı</label>
                            <input 
                                required
                                type="text" 
                                className="w-full bg-gray-800/50 border border-gray-700 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all placeholder-gray-600"
                                placeholder="Örn: Eczane Asistan"
                                value={formData.pharmacyName}
                                onChange={(e) => setFormData({...formData, pharmacyName: e.target.value})}
                            />
                        </div>
                        <div>
                            <label className="block text-gray-400 text-sm font-medium mb-2">Telefon Numarası</label>
                            <input 
                                required
                                type="tel" 
                                className="w-full bg-gray-800/50 border border-gray-700 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all placeholder-gray-600"
                                placeholder="05XX XXX XX XX"
                                value={formData.phone}
                                onChange={(e) => setFormData({...formData, phone: e.target.value})}
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-gray-400 text-sm font-medium mb-2">E-posta Adresi (Bilgilendirme için)</label>
                        <input 
                            required
                            type="email" 
                            className="w-full bg-gray-800/50 border border-gray-700 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all placeholder-gray-600"
                            placeholder="ornek@mail.com"
                            value={formData.email}
                            onChange={(e) => setFormData({...formData, email: e.target.value})}
                        />
                    </div>

                    <div>
                        <label className="block text-gray-400 text-sm font-medium mb-2">İlgilendiğiniz Hizmet</label>
                        <div className="relative">
                            <select 
                                className="w-full bg-gray-800/50 border border-gray-700 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all appearance-none cursor-pointer"
                                value={formData.serviceType}
                                onChange={(e) => setFormData({...formData, serviceType: e.target.value})}
                            >
                                <option>CRM ve Sesli Asistan (Full Paket)</option>
                                <option>Sadece SUT Reçete Analiz</option>
                                <option>Pharma Encyclopedia Kurumsal Üyelik</option>
                                <option>Hepsi İçin Bilgi Almak İstiyorum</option>
                            </select>
                            <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                            </div>
                        </div>
                    </div>

                    <div>
                        <label className="block text-gray-400 text-sm font-medium mb-2">Eklemek İstedikleriniz (Opsiyonel)</label>
                        <textarea 
                            rows={3}
                            className="w-full bg-gray-800/50 border border-gray-700 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all placeholder-gray-600 resize-none"
                            placeholder="Özel bir notunuz varsa buraya yazabilirsiniz..."
                            value={formData.note}
                            onChange={(e) => setFormData({...formData, note: e.target.value})}
                        />
                    </div>

                    {status === 'error' && (
                        <div className="p-4 bg-red-900/30 border border-red-500/30 rounded-lg flex flex-col gap-2 text-red-200 text-sm animate-pulse">
                            <div className="flex items-center gap-2 font-bold">
                                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                                <span>Hata Oluştu</span>
                            </div>
                            <span className="opacity-90">{errorMessage}</span>
                            <span className="text-xs opacity-70 mt-1">
                                İpucu: 'api-handler.php' dosyasını sunucuda ana dizine yüklediğinizden emin olun.
                            </span>
                        </div>
                    )}

                    <div className="pt-2">
                        <GradientButton disabled={status === 'loading'} className="w-full py-4 text-lg gap-2 shadow-lg shadow-blue-900/20">
                            {status === 'loading' ? (
                                <> <Loader2 className="w-5 h-5 animate-spin" /> Gönderiliyor... </>
                            ) : (
                                <> Teklif İste <Send className="w-5 h-5" /> </>
                            )}
                        </GradientButton>
                    </div>

                    <p className="text-xs text-gray-500 text-center mt-4">
                        Bu formu göndererek <a href="/gizlilik" className="text-blue-400 hover:underline">KVKK ve Gizlilik Politikası</a>'nı kabul etmiş sayılırsınız.
                    </p>
                </form>
            </div>
        </div>
    </div>
  );
};