import React, { useState, useEffect } from 'react';
import { Link, useParams, useSearchParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Mail, Lock, Loader, AlertCircle, CheckCircle } from 'lucide-react';

export function ResetPasswordPage() {
  const { token } = useParams<{ token: string }>(); // URL'den token'ı al
  const [searchParams] = useSearchParams(); // URL'den email'i al
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    password_confirmation: '',
  });
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Sayfa yüklendiğinde email'i URL'den alıp state'e ata
  useEffect(() => {
    const emailFromQuery = searchParams.get('email');
    if (emailFromQuery) {
      setFormData(prev => ({ ...prev, email: emailFromQuery }));
    }
  }, [searchParams]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setSuccess(null);

    if (formData.password !== formData.password_confirmation) {
        setError('Şifreler eşleşmiyor.');
        setIsLoading(false);
        return;
    }

    try {
      const response = await axios.post('/api/reset-password', {
        token: token,
        email: formData.email,
        password: formData.password,
        password_confirmation: formData.password_confirmation,
      });
      
      setSuccess(response.data.message + ' Giriş ekranına yönlendiriliyorsunuz...');
      
      // Başarılı sıfırlamadan sonra 3 saniye bekle ve login'e yolla
      setTimeout(() => {
        navigate('/');
      }, 3000);

    } catch (err: any) {
      if (err.response?.data?.errors?.email) {
        setError(err.response.data.errors.email[0]);
      } else {
        setError('Token geçersiz veya süresi dolmuş. Lütfen tekrar sıfırlama talep edin.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-900 text-white">
      <div className="bg-gradient-to-br from-gray-800 to-gray-700 p-8 md:p-12 rounded-xl shadow-2xl w-full max-w-md border border-gray-700">
        <h1 className="text-3xl font-bold text-center mb-8">Yeni Şifre Belirle</h1>

        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          {error && (
            <div className="bg-red-900/50 border border-red-700 text-red-300 p-3 rounded-lg flex gap-2">
              <AlertCircle className="w-5 h-5" /> {error}
            </div>
          )}
          {success && (
            <div className="bg-green-900/50 border border-green-700 text-green-300 p-3 rounded-lg flex gap-2">
              <CheckCircle className="w-5 h-5" /> {success}
            </div>
          )}

          {/* E-posta Alanı (URL'den gelir, değişmez) */}
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-300 mb-2">
              E-posta Adresi
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500" />
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                disabled
                className="w-full bg-gray-900 text-gray-400 rounded-xl pl-11 pr-4 py-3 border border-gray-700 cursor-not-allowed"
              />
            </div>
          </div>
          
          {/* Yeni Şifre */}
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-300 mb-2">
              Yeni Şifre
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
                className="w-full bg-gray-700 text-white rounded-xl pl-11 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 border border-gray-600"
              />
            </div>
          </div>
          
          {/* Yeni Şifre Tekrar */}
          <div>
            <label htmlFor="password_confirmation" className="block text-sm font-medium text-gray-300 mb-2">
              Yeni Şifre (Tekrar)
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="password"
                id="password_confirmation"
                name="password_confirmation"
                value={formData.password_confirmation}
                onChange={handleChange}
                required
                className="w-full bg-gray-700 text-white rounded-xl pl-11 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 border border-gray-600"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading || !!success}
            className="w-full py-3 bg-gradient-to-r from-blue-600 to-red-600 hover:from-blue-700 hover:to-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-semibold transition-all flex items-center justify-center gap-2"
          >
            {isLoading ? <Loader className="w-5 h-5 animate-spin" /> : 'Şifreyi Kaydet ve Giriş Yap'}
          </button>
        </form>
      </div>
    </div>
  );
}