import React, { useState } from 'react';
import axios from 'axios';
import { Phone, Loader, AlertCircle } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';

// Context'ten gelen veri tipini Layout'a göre tekrar tanımla
interface CreditData {
  remaining_minutes: number;
}
type DashboardContext = {
  creditData: CreditData | null;
  // User objesinden sadece Asistan ID'yi alıyoruz
  user: { vapi_assistant_id: string } | null; 
};


interface ErrorState {
  message: string;
  redirect: string | null;
}

export function StartCallComponent() {
  // Layout'tan gelen canlı kredi verisini ve asistan ID'sini alıyoruz
  const { creditData, user } = useOutletContext<DashboardContext>(); 
  
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isCalling, setIsCalling] = useState(false);
  const [error, setError] = useState<ErrorState | null>(null);

  const handleStartCall = async () => {
    // Asistan ID kontrolü
    if (!phoneNumber || !user?.vapi_assistant_id) {
        setError({
            message: 'Lütfen Asistan Ayarları sayfasından geçerli bir Vapi Asistan ID\'si tanımlayın ve geçerli bir telefon numarası girin.',
            redirect: null
        });
        return;
    }

    // UI Koruması: Kredi kontrolü (backend yine kontrol edecek, bu sadece hızlı geri bildirim)
    if ((creditData?.remaining_minutes ?? 0) < 1) {
        setError({
            message: 'Görüşme dakikanız kalmamıştır. Lütfen yeni kredi yükleyin.',
            redirect: 'https://portal.eczaneasistan.com'
        });
        return; 
    }
    
    setIsCalling(true);
    setError(null);

    try {
      // Laravel'deki /api/vapi/start-call rotasını çağırıyoruz
      // Önemli: Bu istek, Vapi'ye arama başlatması için gerekli bilgileri göndermelidir.
      const response = await axios.post('/api/vapi/start-call', { 
        phoneNumber: phoneNumber,
        assistantId: user.vapi_assistant_id, 
        // ... diğer Vapi parametreleri (callerId, vs.) ...
      });

      // Başarılı olursa, kullanıcıya bilgi ver
      alert('Arama başarıyla başlatıldı!');
      
    } catch (err: any) {
      const responseData = err.response?.data;

      // 1. Kredi Bitti (403 ve özel 'CREDIT_EXHAUSTED' kodu) kontrolü
      if (err.response?.status === 403 && responseData?.code === 'CREDIT_EXHAUSTED') {
          
          setError({
              message: responseData.message || 'Görüşme dakikanız kalmamıştır.',
              redirect: responseData.redirect_url || 'https://portal.eczaneasistan.com'
          });

      } else {
          // 2. Diğer hatalar
          setError({
              message: responseData?.message || 'Arama başlatılırken beklenmeyen bir hata oluştu.',
              redirect: null
          });
      }
    } finally {
      setIsCalling(false);
    }
  };

  return (
    <div className="p-6 bg-gray-800 rounded-lg border border-gray-700 shadow-xl">
      <h2 className="text-xl font-semibold mb-4 text-white">Yeni Görüşme Başlat</h2>
      
      {/* Hata Mesajı ve Yönlendirme */}
      {error && (
        <div className="bg-red-900/50 border border-red-700 text-red-300 p-4 rounded-lg flex flex-col items-center gap-3 mb-4">
          <AlertCircle className="w-5 h-5" />
          <p className="text-center">{error.message}</p>
          
          {error.redirect && (
              <a 
                  href={error.redirect} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="mt-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded transition duration-200 shadow-md"
              >
                  Kredi Yüklemek İçin Tıklayın
              </a>
          )}
        </div>
      )}

      {/* Arama Formu */}
      <div className="flex gap-3">
        <input
          type="tel"
          value={phoneNumber}
          onChange={(e) => setPhoneNumber(e.target.value)}
          placeholder="Aranacak Telefon Numarası (+90...)"
          className="flex-grow p-3 rounded bg-gray-700 border border-gray-600 text-white focus:ring-blue-500 focus:border-blue-500"
          disabled={isCalling}
        />
        <button
          onClick={handleStartCall}
          className="flex items-center justify-center bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-6 rounded transition duration-200 disabled:opacity-50"
          disabled={isCalling || !phoneNumber || !user?.vapi_assistant_id}
        >
          {isCalling ? <Loader className="w-5 h-5 animate-spin" /> : <Phone className="w-5 h-5" />}
          <span className="ml-2 hidden sm:inline">{isCalling ? 'Aranıyor...' : 'Ara'}</span>
        </button>
      </div>
      
      {/* Asistan ID Yoksa Uyarı */}
      {!user?.vapi_assistant_id && (
          <p className="text-sm text-yellow-500 mt-2">
              ⚠️ Lütfen Asistan Ayarları sayfasından geçerli bir Vapi Asistan ID'si tanımlayın.
          </p>
      )}
    </div>
  );
}