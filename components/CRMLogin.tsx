import { useNavigate, Link } from 'react-router-dom'; // <-- DÜZELTME: 'Link' buraya eklendi
import React, { useState } from 'react';
import { Mail, Lock, LogIn } from 'lucide-react';
import axios from 'axios';

// API URL
//const BASE_API_URL = 'https://crm.eczaneasistan.com'; 

// Axios varsayılan ayarları
//axios.defaults.baseURL = BASE_API_URL;
//axios.defaults.withCredentials = true; 

export function CRMLogin() {
  const [formData, setFormData] = useState({
    email: '....@mail.com',
    password: '',
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(''); 
  const navigate = useNavigate(); 

  // Form inputları değiştiğinde state'i günceller
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // src/pages/CRMLogin.tsx içindeki handleSubmit fonksiyonu

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); 
    setError('');
    setSuccess('');
    setIsLoading(true);

    try {
      // 1. Login isteğini MANUEL TOKEN ROTASINA gönder
      const response = await axios.post('https://crm.eczaneasistan.com/api/login-user', { // <-- TAM ADRES
          email: formData.email,
          password: formData.password,
      });

      // --- KRİTİK EKSİKLİK DÜZELTME BAŞLANGICI ---
      const token = response.data.token;
      
      // a. Token'ı LocalStorage'a kaydet
      localStorage.setItem('auth_token', token);

      // b. TOKEN'I AXIOS'A AYARLA (Şu anki session için)
      //axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      
      // c. Çerezleri zorla silme (önceki hatalardan kalanları temizlemek için)
      document.cookie.split(";").forEach(function(c) {
          document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/;domain=.eczaneasistan.com");
          document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/;domain=.crm.eczaneasistan.com");
      });
      // --- KRİTİK EKSİKLİK DÜZELTME SONU ---


      // 4. Başarılı!
      setSuccess('Giriş başarılı! Yönlendiriliyorsunuz...');

      setTimeout(() => {
        // Yönlendirmeden önce token ayarlandığından emin ol!
        window.location.href = '/dashboard'; 
      }, 100); 

    } catch (err: any) {
      // ... (hata yönetimi) ...
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-900 text-white">
      <div className="bg-gradient-to-br from-gray-800 to-gray-700 p-8 md:p-12 rounded-xl shadow-2xl w-full max-w-md border border-gray-700">
        <h1 className="text-3xl font-bold text-center mb-2">CRM Panel Girişi V2.0 (TEST)</h1>
        <p className="text-center text-gray-400 mb-8">Eczane yönetiminizi başlatın.</p>

        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          {/* Hata ve Başarı Mesajları */}
          {error && (
            <div className="bg-red-900/50 border border-red-700 text-red-300 p-3 rounded-lg">
              {error}
            </div>
          )}
          {success && (
            <div className="bg-green-900/50 border border-green-700 text-green-300 p-3 rounded-lg">
              {success}
            </div>
          )}

          {/* E-posta Alanı */}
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
                required
                placeholder="eczane@email.com"
                className="w-full bg-gray-700 text-white rounded-xl pl-11 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 border border-gray-600"
              />
            </div>
          </div>

          {/* Şifre Alanı */}
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-300 mb-2">
              Şifre
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="password"
                id="password"
                name="password"
                value={formData.password}
                onChange={handleChange} 
                required
                placeholder="••••••••"
                className="w-full bg-gray-700 text-white rounded-xl pl-11 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 border border-gray-600"
              />
            </div>
          </div>

          {/* Parolamı Unuttum Linki */}
          <div className="text-right">
            <Link 
              to="/forgot-password" 
              className="text-sm text-blue-400 hover:text-blue-300 transition-colors"
            >
              Parolamı unuttum?
            </Link>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 bg-gradient-to-r from-blue-600 to-red-600 hover:from-blue-700 hover:to-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-semibold transition-all flex items-center justify-center gap-2"
          >
            <LogIn className="w-5 h-5" />
            {isLoading ? 'Giriş Yapılıyor...' : 'Giriş Yap'}
          </button>
        </form>
      </div>
    </div>
  );
}