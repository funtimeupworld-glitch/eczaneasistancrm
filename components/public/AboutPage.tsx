import React from 'react';
import { Target, Users, Shield, Lightbulb } from 'lucide-react';

export const AboutPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#0f172a] text-white pt-24 pb-12">
      <div className="container mx-auto px-4">
        {/* Başlık */}
        <div className="text-center mb-16">
            <h1 className="text-4xl md:text-6xl font-bold mb-4 bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                Biz Kimiz?
            </h1>
            <p className="text-xl text-gray-400 max-w-3xl mx-auto">
                EczaneAsistan, sağlık teknolojilerinde yapay zeka devrimini başlatan, eczacı ve mühendislerin ortak vizyonuyla kurulmuş bir teknoloji şirketidir.
            </p>
        </div>

        {/* Misyon & Vizyon */}
        <div className="grid md:grid-cols-2 gap-12 mb-20">
            <div className="bg-gray-900/50 p-8 rounded-3xl border border-gray-800">
                <Target className="w-12 h-12 text-blue-500 mb-6" />
                <h2 className="text-2xl font-bold mb-4">Misyonumuz</h2>
                <p className="text-gray-400 leading-relaxed">
                    Eczanelerin operasyonel yükünü yapay zeka ile minimize ederek, eczacıların asıl odak noktası olan "Hasta Danışmanlığına" daha fazla vakit ayırmalarını sağlamak. SUT kesintilerini önleyerek finansal sürdürülebilirliği korumak.
                </p>
            </div>
            <div className="bg-gray-900/50 p-8 rounded-3xl border border-gray-800">
                <Lightbulb className="w-12 h-12 text-purple-500 mb-6" />
                <h2 className="text-2xl font-bold mb-4">Vizyonumuz</h2>
                <p className="text-gray-400 leading-relaxed">
                    Türkiye'deki tüm sağlık bileşenlerini (Eczane, Doktor, Depo) tek bir dijital platformda buluşturarak, bilginin en hızlı ve doğru şekilde aktığı global bir sağlık ekosistemi oluşturmak.
                </p>
            </div>
        </div>

        {/* Değerler */}
        <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center p-6">
                <div className="w-16 h-16 bg-blue-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Shield className="w-8 h-8 text-blue-400" />
                </div>
                <h3 className="text-xl font-bold mb-2">Güvenilirlik</h3>
                <p className="text-gray-500">Veri güvenliği ve mevzuat uyumluluğu (KVKK) bizim kırmızı çizgimizdir.</p>
            </div>
            <div className="text-center p-6">
                <div className="w-16 h-16 bg-purple-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Users className="w-8 h-8 text-purple-400" />
                </div>
                <h3 className="text-xl font-bold mb-2">Kullanıcı Odaklılık</h3>
                <p className="text-gray-500">Ürünlerimizi eczacıların geri bildirimleriyle, sahadaki ihtiyaçlara göre geliştiriyoruz.</p>
            </div>
            <div className="text-center p-6">
                <div className="w-16 h-16 bg-green-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Lightbulb className="w-8 h-8 text-green-400" />
                </div>
                <h3 className="text-xl font-bold mb-2">İnovasyon</h3>
                <p className="text-gray-500">En son AI teknolojilerini (LLM, NLP) sağlık sektörüne ilk entegre eden olmaktan gurur duyuyoruz.</p>
            </div>
        </div>
      </div>
    </div>
  );
};