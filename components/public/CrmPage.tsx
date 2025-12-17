import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Mic, Calendar, Users, TrendingUp, Bell, Clock, ShieldCheck, ArrowRight } from 'lucide-react';
import { GradientButton } from '../ui/gradient-button';

export const CrmPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#0f172a] text-white pt-10">
      
      {/* HERO SECTION: Problem & Çözüm */}
      <section className="container mx-auto px-4 py-16 text-center relative z-10">
        <div className="inline-block p-2 px-4 rounded-full bg-blue-900/30 border border-blue-500/30 text-blue-400 font-semibold text-sm mb-6">
           🚀 Eczane Yönetiminde Yapay Zeka Devrimi
        </div>
        <h1 className="text-4xl md:text-6xl font-bold mb-6 leading-tight">
          Eczaneniz İçin Sadece Bir Asistan Değil, <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-500">
            Aktif Bir Yönetici
          </span>
        </h1>
        <p className="text-xl text-gray-400 max-w-3xl mx-auto mb-10">
          Telefonları yanıtlayan bir robottan fazlası. Randevuları yöneten, raporlu hastaları takip eden, kampanyalarla cironuzu artıran ve hasta sadakati yaratan bütünleşik bir CRM sistemi.
        </p>
        <div className="flex justify-center gap-4">
            <GradientButton onClick={() => navigate('/teklif-al')} className="px-8 py-3 text-lg">
                Hemen Teklif Al
            </GradientButton>
        </div>
      </section>

      {/* ÖZELLİKLER GRID (Senin Belirttiğin 4 Ana Yetenek) */}
      <section className="container mx-auto px-4 py-12 relative z-10">
        <div className="grid md:grid-cols-2 gap-8">
            
            {/* Kart 1: Randevu Yönetimi */}
            <div className="bg-gray-900/50 p-8 rounded-3xl border border-gray-800 hover:border-blue-500/50 transition-all group">
                <div className="w-14 h-14 bg-blue-500/10 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                    <Calendar className="w-8 h-8 text-blue-400" />
                </div>
                <h3 className="text-2xl font-bold mb-3">Akıllı Randevu Sistemi</h3>
                <p className="text-gray-400 leading-relaxed">
                    Dermo-kozmetik analizi veya özel danışmanlık hizmetleriniz için sesli asistan otomatik randevu oluşturur. Ajandanızı yönetir, hastalara hatırlatma yapar ve çakışmaları önler.
                </p>
            </div>

            {/* Kart 2: Rapor & Hasta Takibi */}
            <div className="bg-gray-900/50 p-8 rounded-3xl border border-gray-800 hover:border-green-500/50 transition-all group">
                <div className="w-14 h-14 bg-green-500/10 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                    <Users className="w-8 h-8 text-green-400" />
                </div>
                <h3 className="text-2xl font-bold mb-3">Raporlu Hasta Sadakati</h3>
                <p className="text-gray-400 leading-relaxed">
                    Kronik hastalarınızı asla yalnız bırakmayın. İlaç bitim tarihlerini takip eden sistem, hastayı sesli olarak arar, hatırlatır ve reçetesini hazırlamanız için onay alır.
                </p>
            </div>

            {/* Kart 3: Kampanya & Sıcak Satış */}
            <div className="bg-gray-900/50 p-8 rounded-3xl border border-gray-800 hover:border-purple-500/50 transition-all group">
                <div className="w-14 h-14 bg-purple-500/10 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                    <TrendingUp className="w-8 h-8 text-purple-400" />
                </div>
                <h3 className="text-2xl font-bold mb-3">Sesli Kampanya Yönetimi</h3>
                <p className="text-gray-400 leading-relaxed">
                    Özel günlerde veya yeni ürün lansmanlarında hedef kitlenize kişiselleştirilmiş sesli mesajlar iletin. Eczanenize gelen trafiği ve sıcak satışı artırın.
                </p>
            </div>

            {/* Kart 4: Stok & Nöbet Asistanı */}
            <div className="bg-gray-900/50 p-8 rounded-3xl border border-gray-800 hover:border-red-500/50 transition-all group">
                <div className="w-14 h-14 bg-red-500/10 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                    <Bell className="w-8 h-8 text-red-400" />
                </div>
                <h3 className="text-2xl font-bold mb-3">7/24 Nöbetçi Destek</h3>
                <p className="text-gray-400 leading-relaxed">
                    Eczaneniz kapalıyken bile "Elimizde X ilacı var mı?" veya "Nöbetçi misiniz?" sorularını yanıtlar. Hastayı doğru yönlendirir, müşteri memnuniyetini zirveye taşır.
                </p>
            </div>
        </div>
      </section>

      {/* CALL TO ACTION BANDI */}
      <section className="container mx-auto px-4 py-20">
        <div className="bg-gradient-to-r from-blue-900 to-indigo-900 rounded-3xl p-12 text-center relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
            <h2 className="text-3xl font-bold mb-6 relative z-10">Eczanenizin İş Yükünü %60 Hafifletin</h2>
            <p className="text-blue-200 mb-8 max-w-2xl mx-auto relative z-10">
                Personeliniz uzmanlık gerektiren işlere odaklansın, rutin işleri yapay zeka halletsin.
            </p>
            <button onClick={() => navigate('/teklif-al')} className="bg-white text-blue-900 px-8 py-3 rounded-xl font-bold hover:bg-gray-100 transition-colors relative z-10">
                CRM Paketlerini İncele
            </button>
        </div>
      </section>
    </div>
  );
};