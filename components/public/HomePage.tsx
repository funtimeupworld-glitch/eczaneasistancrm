import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Mic, ShieldCheck, BookOpen, ArrowRight, Activity, Users, Database } from 'lucide-react';
import { GradientButton } from '../ui/gradient-button'; // Mevcut butonunu kullanıyoruz

export const HomePage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <>
      {/* --- HERO SECTION --- */}
      <section className="relative min-h-[85vh] flex items-center justify-center overflow-hidden">
        {/* Arka plan glow efekti */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[500px] bg-blue-600/20 blur-[120px] rounded-full pointer-events-none"></div>
        
        <div className="container mx-auto px-4 text-center relative z-20">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-sm font-medium mb-8 animate-fade-in-up">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                </span>
                Yapay Zeka Destekli Sağlık Ekosistemi
            </div>

            <h1 className="text-5xl md:text-7xl font-bold mb-8 leading-tight tracking-tight">
                Eczanenizin Dijital <br />
                <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-red-400 bg-clip-text text-transparent">
                    Dönüşüm Merkezi
                </span>
            </h1>

            <p className="text-xl text-gray-400 max-w-2xl mx-auto mb-12 leading-relaxed">
                Sesli asistan ile müşteri yönetimi, yapay zeka ile SUT reçete kontrolü ve en kapsamlı dijital ilaç ansiklopedisi. Hepsi tek bir platformda.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                <GradientButton onClick={() => document.getElementById('products')?.scrollIntoView({ behavior: 'smooth'})} className="px-8 py-4 text-lg">
                    Çözümleri Keşfet
                </GradientButton>
                <button onClick={() => navigate('/teklif-al')} className="px-8 py-4 rounded-xl border border-gray-700 hover:bg-gray-800 transition-all text-gray-300 font-medium flex items-center gap-2">
                    Teklif İste <ArrowRight className="w-4 h-4" />
                </button>
            </div>
        </div>
      </section>

      {/* --- ÜRÜN VİTRİNİ (3 KART) --- */}
      <section id="products" className="py-24 relative z-20">
        <div className="container mx-auto px-4">
            <div className="grid lg:grid-cols-3 gap-8">
                
                {/* 1. KART: CRM & ASİSTAN */}
                <div className="group relative bg-gray-900/40 rounded-3xl border border-gray-800 hover:border-blue-500/50 transition-all duration-500 hover:-translate-y-2 overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 to-cyan-500"></div>
                    <div className="p-8 h-full flex flex-col">
                        <div className="w-16 h-16 rounded-2xl bg-blue-500/10 flex items-center justify-center mb-6 text-blue-400 group-hover:scale-110 transition-transform">
                            <Mic className="w-8 h-8" />
                        </div>
                        <h3 className="text-2xl font-bold text-white mb-3">CRM & Sesli Asistan</h3>
                        <p className="text-gray-400 mb-6 flex-grow">
                            Eczaneniz için 7/24 çalışan bir yönetici asistanı. Randevu takibi, raporlu hasta yönetimi, stok sorgulama ve sıcak satış kampanyaları.
                        </p>
                        <ul className="space-y-3 mb-8 text-sm text-gray-500">
                            <li className="flex items-center gap-2"><Users className="w-4 h-4 text-blue-500"/> Hasta Sadakat Yönetimi</li>
                            <li className="flex items-center gap-2"><Activity className="w-4 h-4 text-blue-500"/> Otomatik Kampanya Aramaları</li>
                        </ul>
                        <button onClick={() => navigate('/cozumler/crm-asistan')} className="w-full py-3 rounded-xl bg-blue-600/10 text-blue-400 hover:bg-blue-600 hover:text-white transition-all font-medium flex items-center justify-center gap-2">
                            Detaylı İncele <ArrowRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                {/* 2. KART: SUT ASİSTAN (KONTROL) */}
                <div className="group relative bg-gray-900/40 rounded-3xl border border-gray-800 hover:border-red-500/50 transition-all duration-500 hover:-translate-y-2 overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-red-500 to-orange-500"></div>
                    <div className="p-8 h-full flex flex-col">
                        <div className="w-16 h-16 rounded-2xl bg-red-500/10 flex items-center justify-center mb-6 text-red-400 group-hover:scale-110 transition-transform">
                            <ShieldCheck className="w-8 h-8" />
                        </div>
                        <h3 className="text-2xl font-bold text-white mb-3">SUT & Reçete Analiz</h3>
                        <p className="text-gray-400 mb-6 flex-grow">
                            SUT kesintilerine son. Yapay zeka destekli analiz sistemi, reçetelerinizi mevzuata göre saniyeler içinde denetler ve hataları önler.
                        </p>
                        <ul className="space-y-3 mb-8 text-sm text-gray-500">
                            <li className="flex items-center gap-2"><Database className="w-4 h-4 text-red-500"/> Anlık Mevzuat Güncellemeleri</li>
                            <li className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-red-500"/> Kesinti Önleme Garantisi</li>
                        </ul>
                        <button onClick={() => navigate('/cozumler/sut-asistan')} className="w-full py-3 rounded-xl bg-red-600/10 text-red-400 hover:bg-red-600 hover:text-white transition-all font-medium flex items-center justify-center gap-2">
                            Nasıl Çalışır? <ArrowRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                {/* 3. KART: PHARMA ENCYCLOPEDIA */}
                <div className="group relative bg-gray-900/40 rounded-3xl border border-gray-800 hover:border-purple-500/50 transition-all duration-500 hover:-translate-y-2 overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-purple-500 to-pink-500"></div>
                    <div className="p-8 h-full flex flex-col">
                        <div className="w-16 h-16 rounded-2xl bg-purple-500/10 flex items-center justify-center mb-6 text-purple-400 group-hover:scale-110 transition-transform">
                            <BookOpen className="w-8 h-8" />
                        </div>
                        <h3 className="text-2xl font-bold text-white mb-3">Pharma Encyclopedia</h3>
                        <p className="text-gray-400 mb-6 flex-grow">
                            Türkiye'nin en kapsamlı dijital ilaç ve sağlık kütüphanesi. Doktorlar, eczacılar ve sağlık bileşenleri için dev bir bilgi kaynağı.
                        </p>
                        <ul className="space-y-3 mb-8 text-sm text-gray-500">
                            <li className="flex items-center gap-2"><BookOpen className="w-4 h-4 text-purple-500"/> Yeni İlaç Lansmanları</li>
                            <li className="flex items-center gap-2"><Activity className="w-4 h-4 text-purple-500"/> Prospektüs ve Endikasyonlar</li>
                        </ul>
                        <button onClick={() => navigate('/cozumler/pharma-encyclopedia')} className="w-full py-3 rounded-xl bg-purple-600/10 text-purple-400 hover:bg-purple-600 hover:text-white transition-all font-medium flex items-center justify-center gap-2">
                            Kütüphaneye Git <ArrowRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>

            </div>
        </div>
      </section>
    </>
  );
};