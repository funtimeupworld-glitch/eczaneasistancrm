import React from 'react';

export const PrivacyPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#0f172a] text-white pt-24 pb-12">
      <div className="container mx-auto px-4 max-w-4xl">
        <h1 className="text-3xl md:text-5xl font-bold mb-8">Gizlilik Politikası ve KVKK Aydınlatma Metni</h1>
        
        <div className="prose prose-invert prose-lg text-gray-400">
            <p>Son Güncelleme: 05 Aralık 2025</p>
            
            <h3>1. Veri Sorumlusu</h3>
            <p>EczaneAsistan olarak kişisel verilerinizin güvenliğine önem veriyoruz. Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK") kapsamında hazırlanmıştır.</p>

            <h3>2. Toplanan Veriler</h3>
            <p>Hizmetlerimizi kullandığınızda ad, soyad, e-posta adresi, telefon numarası ve eczane bilgileri gibi verileriniz toplanabilir. Bu veriler sadece hizmet kalitesini artırmak ve yasal yükümlülükleri yerine getirmek için kullanılır.</p>

            <h3>3. Verilerin Kullanım Amacı</h3>
            <ul>
                <li>Hizmetlerin sunulması ve iyileştirilmesi.</li>
                <li>Müşteri desteği sağlanması.</li>
                <li>Yasal zorunlulukların yerine getirilmesi.</li>
            </ul>

            <h3>4. Çerezler (Cookies)</h3>
            <p>Web sitemizde kullanıcı deneyimini artırmak için çerezler kullanılmaktadır. Tarayıcı ayarlarınızdan çerezleri yönetebilirsiniz.</p>

            <h3>5. İletişim</h3>
            <p>Gizlilik politikamızla ilgili sorularınız için <strong>info@eczaneasistan.com</strong> adresinden bize ulaşabilirsiniz.</p>
        </div>
      </div>
    </div>
  );
};