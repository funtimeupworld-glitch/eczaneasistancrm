import { useState } from 'react';
// Gerekli tüm simgeler (Phone, Briefcase, MapPin) lucide-react'ten eklendi
import { X, Mail, User, Phone, Briefcase, MapPin } from 'lucide-react'; 

interface QuoteRequestModalProps {
  onClose: () => void;
  packageName: string;
}

export function QuoteRequestModal({ onClose, packageName }: QuoteRequestModalProps) {
  // YENİ STATE: Yeni alanlar eklenerek güncellendi
  const [formData, setFormData] = useState({
    fullName: '',
    phoneNumber: '', // Yeni
    pharmacyName: '', // Yeni
    city: '', // Yeni
    email: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // WEBHOOK VERİLERİ: Tüm yeni alanlar payload'a dahil edildi
      const webhookData = {
        fullName: formData.fullName,
        phoneNumber: formData.phoneNumber,
        pharmacyName: formData.pharmacyName,
        email: formData.email,
        city: formData.city,
        packageName: packageName,
        timestamp: new Date().toISOString(),
      };

      // Webhook URL'si
      const response = await fetch('https://n8n.agentclinics.com/webhook/e-posta', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(webhookData),
      });

      if (!response.ok) {
        throw new Error('Webhook isteği başarısız');
      }

      setSubmitSuccess(true);
      setTimeout(() => {
        onClose();
      }, 2000);
    } catch (error) {
      console.error('Form gönderimi başarısız:', error);
      alert('Bir hata oluştu. Lütfen tekrar deneyin.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };
  
  // NOT: InputField helper bileşeni kaldırıldı, çünkü doğrudan form yapısında kullanmak daha güvenilir.

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
      {/* Modalı kapatmayı engelle */}
      <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl shadow-2xl w-full max-w-lg border border-gray-700" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-6 border-b border-gray-700">
          <div>
            <h3 className="font-bold text-white text-xl">Teklif Talebi</h3>
            <p className="text-sm text-gray-400 mt-1">{packageName}</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors p-2 hover:bg-gray-800 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {submitSuccess ? (
          <div className="p-6">
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-green-600/20 rounded-full flex items-center justify-center mx-auto mb-4 border border-green-500/30">
                <svg
                  className="w-8 h-8 text-green-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
              <h4 className="text-xl font-bold text-white mb-2">Başarılı!</h4>
              <p className="text-gray-400">
                Talebiniz alındı. En kısa sürede sizinle iletişime geçeceğiz.
              </p>
            </div>
          </div>
        ) : (
          <form 
              onSubmit={handleSubmit} 
              className="p-6 space-y-4"
              noValidate 
          >
            {/* 1. İsim Soyisim */}
            <div>
              <label htmlFor="fullName" className="block text-sm font-medium text-gray-300 mb-2">
                İsim Soyisim
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  id="fullName"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleChange}
                  required // Zorunlu alan olarak bırakıldı
                  placeholder="Adınız ve soyadınız"
                  className="w-full bg-gray-800 text-white rounded-xl pl-11 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 border border-gray-700"
                />
              </div>
            </div>

            {/* 2. Telefon Numarası (YENİ) */}
            <div>
              <label htmlFor="phoneNumber" className="block text-sm font-medium text-gray-300 mb-2">
                Telefon Numarası
              </label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text" 
                  id="phoneNumber"
                  name="phoneNumber"
                  value={formData.phoneNumber} // KRİTİK: State'e bağlı
                  onChange={handleChange} // KRİTİK: Değişiklikleri kaydeder
                  placeholder="Örn: 5xx xxx xx xx" 
                  className="w-full bg-gray-800 text-white rounded-xl pl-11 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 border border-gray-700"
                />
              </div>
            </div>
            
            {/* 3. Eczane İsmi (YENİ) */}
            <div>
              <label htmlFor="pharmacyName" className="block text-sm font-medium text-gray-300 mb-2">
                Eczane İsmi
              </label>
              <div className="relative">
                <Briefcase className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  id="pharmacyName"
                  name="pharmacyName"
                  value={formData.pharmacyName} // KRİTİK: State'e bağlı
                  onChange={handleChange} // KRİTİK: Değişiklikleri kaydeder
                  placeholder="Örn: Eczane Merki"
                  className="w-full bg-gray-800 text-white rounded-xl pl-11 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 border border-gray-700"
                />
              </div>
            </div>

            {/* 4. E-posta Adresi (Mevcut) */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-300 mb-2">
                E-posta Adresi
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required={true} // ZORUNLU
                  placeholder="ornek@email.com"
                  className="w-full bg-gray-800 text-white rounded-xl pl-11 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 border border-gray-700"
                />
              </div>
            </div>

            {/* 5. Başvuru İli (YENİ) */}
            <div>
              <label htmlFor="city" className="block text-sm font-medium text-gray-300 mb-2">
                Başvuru İli
              </label>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  id="city"
                  name="city"
                  value={formData.city} // KRİTİK: State'e bağlı
                  onChange={handleChange} // KRİTİK: Değişiklikleri kaydeder
                  placeholder="Örn: İstanbul"
                  className="w-full bg-gray-800 text-white rounded-xl pl-11 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 border border-gray-700"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 bg-gradient-to-r from-blue-600 to-red-600 hover:from-blue-700 hover:to-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-semibold transition-all mt-6"
            >
              {isSubmitting ? 'Gönderiliyor...' : 'Teklif Talep Et'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}