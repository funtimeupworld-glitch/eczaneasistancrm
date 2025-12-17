import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Mail, Loader, AlertCircle, CheckCircle } from 'lucide-react';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setSuccess(null);

    try {
      // Backend'deki yeni /api/forgot-password rotasını çağır
      const response = await axios.post('/api/forgot-password', { email });
      setSuccess(response.data.message);
    } catch (err: any) {
      if (err.response?.data?.errors?.email) {
        setError(err.response.data.errors.email[0]);
      } else {
        setError('Bir hata oluştu. Lütfen tekrar deneyin.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-900 text-white">
      <div className="bg-gradient-to-br from-gray-800 to-gray-700 p-8 md:p-12 rounded-xl shadow-2xl w-full max-w-md border border-gray-700">
        <h1 className="text-3xl font-bold text-center mb-2">Parola Sıfırlama</h1>
        <p className="text-center text-gray-400 mb-8">Hesabınıza ait e-posta adresini girin.</p>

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
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="eczane@email.com"
                className="w-full bg-gray-700 text-white rounded-xl pl-11 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 border border-gray-600"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading || !!success} // Başarılıysa butonu kapat
            className="w-full py-3 bg-gradient-to-r from-blue-600 to-red-600 hover:from-blue-700 hover:to-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-semibold transition-all flex items-center justify-center gap-2"
          >
            {isLoading ? <Loader className="w-5 h-5 animate-spin" /> : 'Sıfırlama Linki Gönder'}
          </button>
        </form>

        <div className="text-center mt-6">
          <Link to="/" className="text-sm text-blue-400 hover:text-blue-300 transition-colors">
            Giriş ekranına geri dön
          </Link>
        </div>
      </div>
    </div>
  );
}