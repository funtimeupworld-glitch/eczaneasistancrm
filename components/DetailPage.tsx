import React from 'react';
import { X, Clock, Sparkles, Users } from 'lucide-react';

interface DetailPageProps {
  page: string;
}

const DetailPageContent: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
    <div className="container mx-auto px-4 py-16 md:py-24 relative z-20 min-h-screen">
        <div className="text-center mb-10">
            <h1 className="text-5xl font-bold text-blue-400 mb-4">{title}</h1>
            <button
                onClick={() => window.location.hash = ''} // Ana sayfaya dön
                className="text-red-400 hover:text-red-500 flex items-center mx-auto transition-colors"
            >
                <X className="w-5 h-5 mr-1" /> Ana Sayfaya Geri Dön
            </button>
        </div>
        <div className="max-w-4xl mx-auto text-left bg-gray-900/50 p-8 rounded-xl border border-gray-700 space-y-6">
            {children}
        </div>
    </div>
);


const DetailPage: React.FC<DetailPageProps> = ({ page }) => {
  let content;

  switch (page) {
    case 'hizli-yanitlar':
      content = (
        <DetailPageContent title="Hızlı Yanıtlar: Müşteri Memnuniyetinin Anahtarı">
            <p>Eczane Asistanı, entegre yapay zeka sayesinde WhatsApp, Instagram ve web sitesi üzerinden gelen tüm sorulara anında yanıt verir. Müşterilerin ilaç stok durumu, nöbetçi eczane bilgisi veya basit sağlık soruları gibi konularda bekleme süresini sıfıra indirir.</p>
            <h3 className="text-2xl font-semibold mt-6">Nasıl Çalışır?</h3>
            <p>AI, doğal dil işlemeyi (NLP) kullanarak soruları anlar ve saniyeler içinde eczanenin veritabanına bağlı kalmadan, belirlenen kural setleri dahilinde doğru ve kişiselleştirilmiş yanıtlar üretir. 7/24 hizmet verir.</p>
        </DetailPageContent>
      );
      break;
    case '7-24-aktif-sistem':
      content = (
        <DetailPageContent title="7/24 Aktif Sistem: Nöbetçi Eczanede Bile Destek">
            <p>Eczaneniz kapalıyken veya nöbetçi eczane hizmetindeyken bile AI asistanımız kesintisiz çalışmaya devam eder. Gece gelen basit soruları, stok sorgulamalarını ve nöbetçi eczane yönlendirmelerini otomatik olarak yapar. Müşterileriniz asla cevapsız kalmaz.</p>
            <h3 className="text-2xl font-semibold mt-6">Güvenilirlik ve Süreklilik</h3>
            <p>Bulut tabanlı altyapımız sayesinde elektrik kesintileri veya personel vardiyalarından etkilenmez. Müşterilerin acil durumları için doğru nöbetçi eczane bilgilerini sağlayarak memnuniyetinizi artırır.</p>
        </DetailPageContent>
      );
      break;
    case 'manuel-isleri-azaltir':
      content = (
        <DetailPageContent title="Manuel İşleri Azaltır: Verimlilik ve Odaklanma">
            <p>Stok takibi, basit reçete kontrolü, randevu hatırlatmaları ve basit soru-cevap döngüleri gibi zaman alan tekrarlı görevleri AI asistanına devredin. Eczane personeliniz, daha çok uzmanlık gerektiren hasta bakımı ve danışmanlığına odaklanarak iş yükünü hafifletir.</p>
            <h3 className="text-2xl font-semibold mt-6">Otomasyon Örnekleri</h3>
            <ul>
                <li>•  Stok Dışı Uyarısı: Belirli bir ilacın stoğu azaldığında otomatik olarak sipariş listesine ekler.</li>
                <li>•  Teslimat Takibi: Müşteri teslimat sorgularına anında otomatik yanıt verir.</li>
            </ul>
        </DetailPageContent>
      );
      break;
    default:
      return null;
  }

  return content;
};

export default DetailPage;