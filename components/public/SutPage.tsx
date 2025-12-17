import React from 'react';
import { ShieldAlert, FileSearch, Scale, CheckCircle, ExternalLink } from 'lucide-react';
import { GradientButton } from '../ui/gradient-button';

export const SutPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#0f172a] text-white pt-10">
      
      {/* HERO SECTION */}
      <section className="container mx-auto px-4 py-16 text-center relative z-10">
        <div className="inline-block p-2 px-4 rounded-full bg-red-900/30 border border-red-500/30 text-red-400 font-semibold text-sm mb-6">
           🛡️ Kesintisiz Geri Ödeme Güvencesi
        </div>
        <h1 className="text-4xl md:text-6xl font-bold mb-6 leading-tight">
            SUT Kesintileri ve <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-400 to-orange-500">
                Geri Ödeme Riskine Son
            </span>
        </h1>
        <p className="text-xl text-gray-400 max-w-3xl mx-auto mb-10">
            Yapay zeka destekli SUT analiz sistemi, reçetelerinizi saniyeler içinde güncel mevzuata göre denetler. Hataları ödeme aşamasına gelmeden tespit eder.
        </p>
        <div className="flex justify-center gap-4">
            <a href="https://kontrol.eczaneasistan.com" target="_blank" rel="noreferrer">
                <GradientButton className="px-8 py-3 text-lg flex items-center gap-2">
                    Kontrol Portalına Git <ExternalLink className="w-5 h-5"/>
                </GradientButton>
            </a>
        </div>
      </section>

      {/* NASIL ÇALIŞIR & FAYDALAR */}
      <section className="container mx-auto px-4 py-12 relative z-10">
        <div className="grid lg:grid-cols-3 gap-8">
            {/* Adım 1 */}
            <div className="bg-gray-900/40 p-8 rounded-2xl border-l-4 border-red-500">
                <FileSearch className="w-10 h-10 text-red-500 mb-4" />
                <h3 className="text-xl font-bold mb-2">Anlık Reçete Analizi</h3>
                <p className="text-gray-400">
                    Medula'ya giriş yapmadan önce reçetenizi sistemimize yükleyin. AI motorumuz, tanılar, etken maddeler ve özel şartları saniyeler içinde tarar.
                </p>
            </div>
            
            {/* Adım 2 */}
            <div className="bg-gray-900/40 p-8 rounded-2xl border-l-4 border-orange-500">
                <Scale className="w-10 h-10 text-orange-500 mb-4" />
                <h3 className="text-xl font-bold mb-2">Güncel Mevzuat (SUT)</h3>
                <p className="text-gray-400">
                    Resmi Gazete ve SGK duyuruları anlık olarak sisteme işlenir. "Gözden kaçan değişiklik" riski ortadan kalkar. EK-4D listeleri daima günceldir.
                </p>
            </div>

            {/* Adım 3 */}
            <div className="bg-gray-900/40 p-8 rounded-2xl border-l-4 border-green-500">
                <ShieldAlert className="w-10 h-10 text-green-500 mb-4" />
                <h3 className="text-xl font-bold mb-2">Kesinti Önleme</h3>
                <p className="text-gray-400">
                    Olası kesinti sebeplerini kırmızı uyarı ile bildirir. Düzeltmeniz gereken kodları, rapor eksiklerini veya miktar hatalarını size söyler.
                </p>
            </div>
        </div>
      </section>

      {/* GÖRSEL ANLATIM (Temsili Dashboard) */}
      <section className="container mx-auto px-4 py-16">
        <div className="bg-[#1e293b] rounded-3xl p-8 md:p-12 border border-gray-700 flex flex-col md:flex-row items-center gap-12">
            <div className="flex-1 space-y-6">
                <h2 className="text-3xl font-bold">Neden SUT Asistanı?</h2>
                <ul className="space-y-5">
                    {['K.V.K.K. %100 uygumlu Kişisel Bilgi Kaydetmez.', 'Her yıl değişen binlerce SUT kuralını ezberlemek zorunda kalmayın.', 'Personel kaynaklı manuel giriş hatalarını sıfıra indirin.', 'Geri ödeme kesintilerinden kaynaklı ciro kaybını önleyin.', 'Reçete kontrolüne harcadığınız zamanı %90 azaltın.'].map((item, i) => (
                        <li key={i} className="flex items-start gap-3">
                            <CheckCircle className="w-6 h-6 text-red-400 flex-shrink-0" />
                            <span className="text-gray-300">{item}</span>
                        </li>
                    ))}
                </ul>
            </div>
            <div className="flex-1 relative">
                {/* Temsili UI Görseli - CSS ile oluşturulmuş basit bir mockup */}
                <div className="bg-gray-900 rounded-xl p-4 border border-gray-700 shadow-2xl">
                    <div className="flex items-center justify-between mb-4 border-b border-gray-800 pb-2">
                        <div className="w-3 h-3 rounded-full bg-red-500"></div>
                        <span className="text-xs text-gray-500">SUT Analiz Paneli v2.0</span>
                    </div>
                    <div className="space-y-3">
                        <div className="h-2 bg-gray-800 rounded w-3/4"></div>
                        <div className="h-2 bg-gray-800 rounded w-1/2"></div>
                        <div className="p-3 bg-red-900/20 border border-red-500/30 rounded text-red-400 text-sm mt-4">
                            ⚠️ Uyarı: İlgili tanı kodu ile ilaç dozu uyumsuz. (SUT Madde 4.2.1)
                        </div>
                        <div className="p-3 bg-green-900/20 border border-green-500/30 rounded text-green-400 text-sm">
                            ✅ Rapor Geçerlilik Süresi: Uygun
                        </div>
                    </div>
                </div>
            </div>
        </div>
      </section>
    </div>
  );
};