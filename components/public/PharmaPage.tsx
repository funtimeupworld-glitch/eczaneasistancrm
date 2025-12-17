import React from 'react';
import { Search, BookOpen, FlaskConical, Dna, Activity, Newspaper, ArrowRight, Microscope, Sparkles } from 'lucide-react';
import { GradientButton } from '../ui/gradient-button';

export const PharmaPage: React.FC = () => {
  const openControl = () => {
    window.location.href = 'https://kontrol.eczaneasistan.com';
  };

  return (
    <div className="min-h-screen bg-[#0f172a] text-white pt-10">
      
      {/* --- YENİ EKLENEN 7 GÜN ÜCRETSİZ DENE BANDI --- */}
      <div className="container mx-auto px-4 mb-8">
        <div className="bg-gradient-to-r from-purple-900/50 to-pink-900/50 border border-purple-500/30 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-center gap-3 text-center sm:text-left relative overflow-hidden group cursor-pointer" onClick={openControl}>
            <div className="absolute top-0 left-0 w-full h-full bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <Sparkles className="w-5 h-5 text-yellow-400 animate-pulse" />
            <span className="text-purple-200 font-medium">Pharma Encyclopedia'yı keşfedin!</span>
            <span className="bg-white text-purple-900 text-xs font-bold px-2 py-1 rounded">7 GÜN ÜCRETSİZ</span>
            <span className="text-sm text-gray-300 hidden sm:inline">Hemen başlayın &rarr;</span>
        </div>
      </div>

      {/* HERO SECTION */}
      <section className="container mx-auto px-4 py-8 text-center relative z-10">
        <div className="inline-block p-2 px-4 rounded-full bg-purple-900/30 border border-purple-500/30 text-purple-400 font-semibold text-sm mb-6 animate-pulse">
           🧬 Türkiye'nin İlk Yapay Zeka Destekli İlaç Kütüphanesi
        </div>
        <h1 className="text-4xl md:text-6xl font-bold mb-6 leading-tight">
            Bilgiye Erişimde <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-pink-400 to-red-400">
                Sınırları Kaldırın
            </span>
        </h1>
        <p className="text-xl text-gray-400 max-w-3xl mx-auto mb-10">
            120.000+ ilaç, etken madde, endikasyon ve SUT kuralı tek bir platformda. Doktorlar, Eczacılar ve Sağlık Profesyonelleri için en kapsamlı dijital kaynak.
        </p>
        
        {/* Search Bar - Yönlendirmeli */}
        <div className="max-w-2xl mx-auto relative mb-12 group">
            <div className="absolute -inset-1 bg-gradient-to-r from-purple-600 to-pink-600 rounded-2xl blur opacity-25 group-hover:opacity-75 transition duration-1000"></div>
            <div className="relative bg-[#1e293b] rounded-2xl p-2 flex items-center border border-gray-700">
                <Search className="w-6 h-6 text-gray-400 ml-4" />
                <input 
                    type="text" 
                    placeholder="İlaç, etken madde veya endikasyon arayın..." 
                    // Tıklayınca direkt siteye gitsin diye readOnly yaptık
                    readOnly
                    onClick={openControl}
                    className="w-full bg-transparent border-none focus:ring-0 text-white px-4 py-3 cursor-pointer"
                />
                <button onClick={openControl} className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-2 rounded-xl font-medium transition-colors">
                    Keşfet
                </button>
            </div>
            <p className="text-xs text-gray-500 mt-2 text-left pl-4">* Detaylı arama yapmak için Giriş Yapınız.</p>
        </div>
      </section>

      {/* ÖZELLİKLER GRID */}
      <section className="container mx-auto px-4 py-12 relative z-10">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-gray-900/40 p-6 rounded-2xl border border-purple-500/20 hover:border-purple-500 transition-all group">
                <BookOpen className="w-10 h-10 text-purple-500 mb-4 group-hover:scale-110 transition-transform" />
                <h3 className="text-lg font-bold mb-2">Canlı Prospektüs</h3>
                <p className="text-sm text-gray-400">Tüm ilaçların en güncel KÜB/KT bilgileri, dozaj şemaları ve yan etki profilleri.</p>
            </div>
            <div className="bg-gray-900/40 p-6 rounded-2xl border border-pink-500/20 hover:border-pink-500 transition-all group">
                <FlaskConical className="w-10 h-10 text-pink-500 mb-4 group-hover:scale-110 transition-transform" />
                <h3 className="text-lg font-bold mb-2">Etkileşim Analizi</h3>
                <p className="text-sm text-gray-400">Çoklu ilaç kullanımında olası etkileşimleri (Drug-Drug Interaction) anında raporlar.</p>
            </div>
            <div className="bg-gray-900/40 p-6 rounded-2xl border border-blue-500/20 hover:border-blue-500 transition-all group">
                <Dna className="w-10 h-10 text-blue-500 mb-4 group-hover:scale-110 transition-transform" />
                <h3 className="text-lg font-bold mb-2">Etken Madde</h3>
                <p className="text-sm text-gray-400">Etken madde bazlı muadil sorgulama ve biyoeşdeğerlik tabloları.</p>
            </div>
            <div className="bg-gray-900/40 p-6 rounded-2xl border border-orange-500/20 hover:border-orange-500 transition-all group">
                <Activity className="w-10 h-10 text-orange-500 mb-4 group-hover:scale-110 transition-transform" />
                <h3 className="text-lg font-bold mb-2">SUT Koşulları</h3>
                <p className="text-sm text-gray-400">İlacın ödenme koşulları, gerekli rapor kodları ve kısıtlamalar tek ekranda.</p>
            </div>
        </div>
      </section>

      {/* HABERLER VE LANSMANLAR (Mock Data - Statik) */}
      <section className="container mx-auto px-4 py-16">
        <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl md:text-3xl font-bold flex items-center gap-3">
                <Newspaper className="w-8 h-8 text-purple-400" />
                Sektörel Haberler & Lansmanlar
            </h2>
            <button onClick={openControl} className="text-purple-400 hover:text-purple-300 text-sm font-medium flex items-center gap-1">
                Tümünü Gör <ArrowRight className="w-4 h-4"/>
            </button>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
            {/* Haber 1 */}
            <div className="bg-[#1e293b] rounded-xl overflow-hidden group hover:ring-2 ring-purple-500/50 transition-all cursor-pointer" onClick={openControl}>
                <div className="h-48 bg-gradient-to-br from-gray-700 to-gray-800 relative">
                     <div className="absolute inset-0 flex items-center justify-center">
                        <Microscope className="w-16 h-16 text-gray-600 group-hover:text-purple-500 transition-colors" />
                     </div>
                     <div className="absolute top-4 left-4 bg-green-500 text-white text-xs font-bold px-2 py-1 rounded">YENİ LANSMAN</div>
                </div>
                <div className="p-6">
                    <span className="text-xs text-purple-400 font-medium">05 Aralık 2025</span>
                    <h3 className="text-lg font-bold mt-2 mb-3 group-hover:text-purple-400 transition-colors">Diyabet Tedavisinde Yeni Nesil Molekül Onaylandı</h3>
                    <p className="text-sm text-gray-400 line-clamp-3">FDA, tip 2 diyabet tedavisi için geliştirilen haftalık enjeksiyon formundaki yeni molekülü onayladı. Detaylar ansiklopedide...</p>
                </div>
            </div>

            {/* Haber 2 */}
            <div className="bg-[#1e293b] rounded-xl overflow-hidden group hover:ring-2 ring-purple-500/50 transition-all cursor-pointer" onClick={openControl}>
                <div className="h-48 bg-gradient-to-br from-gray-700 to-gray-800 relative">
                     <div className="absolute inset-0 flex items-center justify-center">
                        <Activity className="w-16 h-16 text-gray-600 group-hover:text-pink-500 transition-colors" />
                     </div>
                     <div className="absolute top-4 left-4 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded">SUT DEĞİŞİKLİĞİ</div>
                </div>
                <div className="p-6">
                    <span className="text-xs text-purple-400 font-medium">03 Aralık 2025</span>
                    <h3 className="text-lg font-bold mt-2 mb-3 group-hover:text-purple-400 transition-colors">Onkoloji İlaçlarında EK-4D Güncellemesi</h3>
                    <p className="text-sm text-gray-400 line-clamp-3">Resmi Gazete'de yayımlanan tebliğ ile 14 onkoloji ilacının ödeme koşulları değişti. Yeni kodlar sisteme işlendi.</p>
                </div>
            </div>

            {/* Haber 3 */}
            <div className="bg-[#1e293b] rounded-xl overflow-hidden group hover:ring-2 ring-purple-500/50 transition-all cursor-pointer" onClick={openControl}>
                <div className="h-48 bg-gradient-to-br from-gray-700 to-gray-800 relative">
                     <div className="absolute inset-0 flex items-center justify-center">
                        <FlaskConical className="w-16 h-16 text-gray-600 group-hover:text-blue-500 transition-colors" />
                     </div>
                     <div className="absolute top-4 left-4 bg-blue-500 text-white text-xs font-bold px-2 py-1 rounded">BİLİMSEL GELİŞME</div>
                </div>
                <div className="p-6">
                    <span className="text-xs text-purple-400 font-medium">01 Aralık 2025</span>
                    <h3 className="text-lg font-bold mt-2 mb-3 group-hover:text-purple-400 transition-colors">Mevsimsel Grip Aşılarında Etkinlik Raporu</h3>
                    <p className="text-sm text-gray-400 line-clamp-3">Bu yılki grip aşılarının viral suşlara karşı koruyuculuk oranları açıklandı. Eczacılar için danışmanlık rehberi yayında.</p>
                </div>
            </div>
        </div>
      </section>

      {/* CTA BAND */}
      <section className="container mx-auto px-4 pb-20">
         <div className="bg-gradient-to-r from-purple-900 to-pink-900 rounded-2xl p-8 flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
                <h3 className="text-2xl font-bold mb-2">Bilgi Güçtür.</h3>
                <p className="text-purple-200">EczaneAsistan Ansiklopedisi ile en doğru bilgiye, en hızlı şekilde ulaşın.</p>
            </div>
            <GradientButton onClick={openControl} className="whitespace-nowrap">
                Kütüphaneye Ücretsiz Giriş
            </GradientButton>
         </div>
      </section>

    </div>
  );
};