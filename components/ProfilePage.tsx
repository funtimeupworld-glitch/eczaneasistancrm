import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useOutletContext } from 'react-router-dom';
import { User, Mail, Building, Lock, Save, Loader, Phone } from 'lucide-react';

// --- DashboardLayout'tan gelen tam tipleri tanımla ---
interface User {
  name: string; // Eczane Adı
  email: string; // Kullanıcı Adı (Değişmez)
  // Bu alanlar TÜM KODLAR.pages dosyanızda vardı:
  credits_minutes: number;
  vapi_assistant_id: string;
  vapi_phone_number_id: string | null; // Profilde seçili ID
}
// ... (Diğer context tipleri)
type DashboardContext = {
    user: User | null; // Ana layout'tan gelen kullanıcı verisi
}
// --- Tipler Bitiş ---

interface VapiPhoneNumber {
    id: string;
    number: string;
    description: string;
}

// HATA DÜZELTMESİ: Fonksiyonu 'export' ediyoruz
export function ProfilePage() {
    // Ana Layout'tan kullanıcı verisini al
    const { user } = useOutletContext<DashboardContext>();

    // Form State'leri
    // HATA DÜZELTMESİ: user verisi yüklendiğinde formu doldur
    const [pharmacyName, setPharmacyName] = useState('');
    const [selectedPhoneId, setSelectedPhoneId] = useState('');
    
    const [phoneNumbers, setPhoneNumbers] = useState<VapiPhoneNumber[]>([]);
    
    // Şifre State'leri
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [newPasswordConfirmation, setNewPasswordConfirmation] = useState('');

    // Durum State'leri
    const [isLoadingPhones, setIsLoadingPhones] = useState(false);
    const [isSavingProfile, setIsSavingProfile] = useState(false);
    const [isSavingPassword, setIsSavingPassword] = useState(false);
    const [status, setStatus] = useState<{ type: 'success' | 'error', section: 'profile' | 'password', message: string } | null>(null);

    // DÜZELTME: Kullanıcı verisi (user) değiştiğinde formu doldur
    useEffect(() => {
        if (user) {
            setPharmacyName(user.name || '');
            setSelectedPhoneId(user.vapi_phone_number_id || '');
        }
    }, [user]); // 'user' nesnesi geldiğinde tetiklenir

    // Vapi Telefon Numaralarını Çek
    useEffect(() => {
        setIsLoadingPhones(true);
        axios.get('/api/vapi/phone-numbers')
            .then(response => {
                // --- DÖNEN İMLEÇ DÜZELTMESİ ---
                const phonesData = Array.isArray(response.data) 
                    ? response.data 
                    : (response.data.data || []);
                // --- DÜZELTME BİTİŞİ ---
                
                setPhoneNumbers(phonesData);
                
                // Kullanıcının kayıtlı numarasını seç (eğer user verisi zaten yüklendiyse)
                if (user?.vapi_phone_number_id) {
                    setSelectedPhoneId(user.vapi_phone_number_id);
                }
            })
            .catch(error => {
                console.error("Vapi telefon numaraları çekilemedi:", error);
                setStatus({ type: 'error', section: 'profile', message: 'Telefon numaraları yüklenemedi.' });
            })
            .finally(() => {
                setIsLoadingPhones(false);
            });
    }, [user]); // user'ı buraya da ekleyelim ki senkronize olsun

    // Profil (Eczane Adı, Tel No) Kaydetme
    const handleProfileUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSavingProfile(true);
        setStatus(null);

        try {
            await axios.post('/api/user/profile-update', {
                name: pharmacyName,
                vapi_phone_number_id: selectedPhoneId,
            });
            setStatus({ type: 'success', section: 'profile', message: 'Profil başarıyla güncellendi.' });
        } catch (error: any) {
            console.error("Profil güncellenemedi:", error);
            setStatus({ type: 'error', section: 'profile', message: error.response?.data?.message || 'Bir hata oluştu.' });
        } finally {
            setIsSavingProfile(false);
        }
    };

    // Şifre Kaydetme
    const handlePasswordUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSavingPassword(true);
        setStatus(null);

        if (newPassword !== newPasswordConfirmation) {
            setStatus({ type: 'error', section: 'password', message: 'Yeni şifreler eşleşmiyor.' });
            setIsSavingPassword(false);
            return;
        }

        try {
            await axios.post('/api/user/password-update', {
                current_password: currentPassword,
                new_password: newPassword,
                new_password_confirmation: newPasswordConfirmation,
            });
            setStatus({ type: 'success', section: 'password', message: 'Şifre başarıyla güncellendi.' });
            setCurrentPassword('');
            setNewPassword('');
            setNewPasswordConfirmation('');
        } catch (error: any) {
            console.error("Şifre güncellenemedi:", error);
            const errorMsg = error.response?.data?.errors?.current_password?.[0] || 'Şifre güncellenirken bir hata oluştu.';
            setStatus({ type: 'error', section: 'password', message: errorMsg });
        } finally {
            setIsSavingPassword(false);
        }
    };

    // Eğer user context'i yüklenmediyse, formu gösterme (veya bir yükleniyor ekranı göster)
    if (!user) {
         return <div className="flex justify-center items-center p-16"><Loader className="w-8 h-8 animate-spin" /> Profil bilgileri yükleniyor...</div>;
    }

    return (
        <div className="max-w-4xl mx-auto">
            <h1 className="text-3xl font-bold mb-8 flex items-center gap-3">
                <User className="w-7 h-7" />
                Profil ve Hesap Ayarları
            </h1>

            {/* Durum Mesajı (Genel) */}
            {status && (
                <div className={`p-4 mb-6 rounded-lg ${status.type === 'success' ? 'bg-green-600/30 text-green-400 border border-green-700' : 'bg-red-600/30 text-red-400 border border-red-700'}`}>
                    {status.message}
                </div>
            )}

            {/* --- 1. BÖLÜM: PROFİL BİLGİLERİ --- */}
            <form onSubmit={handleProfileUpdate} className="bg-gray-800 p-8 rounded-lg border border-gray-700 shadow-xl mb-8">
                <h2 className="text-xl font-semibold mb-6">Profil Bilgileri</h2>
                <div className="space-y-6">
                    {/* Mail Adresi (Değişmez) */}
                    <div>
                        <label className="block text-sm font-medium text-gray-400 mb-2">
                            Kullanıcı Adı (Mail Adresi)
                        </label>
                        <div className="relative">
                            <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500" />
                            <input
                                type="email"
                                value={user.email} /* Artık 'user?' değil, 'user' kullanabiliriz */
                                disabled
                                className="w-full bg-gray-900 text-gray-400 rounded-xl pl-11 pr-4 py-3 border border-gray-700 cursor-not-allowed"
                            />
                        </div>
                    </div>
                    
                    {/* Eczane Adı (Değişir) */}
                    <div>
                        <label htmlFor="pharmacyName" className="block text-sm font-medium text-gray-400 mb-2">
                            Eczane Adı
                        </label>
                        <div className="relative">
                            <Building className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                            <input
                                type="text"
                                id="pharmacyName"
                                value={pharmacyName}
                                onChange={(e) => setPharmacyName(e.target.value)}
                                required
                                className="w-full bg-gray-700 text-white rounded-xl pl-11 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 border border-gray-600"
                            />
                        </div>
                    </div>

                    {/* Vapi Telefon Numarası Seçimi */}
                    <div>
                        <label htmlFor="vapiPhone" className="block text-sm font-medium text-gray-400 mb-2">
                            Vapi Arama Hattı (Telefon Numaranız)
                        </label>
                        <div className="relative">
                            <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                            <select
                                id="vapiPhone"
                                value={selectedPhoneId}
                                onChange={(e) => setSelectedPhoneId(e.target.value)}
                                disabled={isLoadingPhones}
                                className="w-full appearance-none bg-gray-700 text-white rounded-xl pl-11 pr-10 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 border border-gray-600"
                            >
                                <option value="">{isLoadingPhones ? 'Numaralar yükleniyor...' : 'Lütfen bir numara seçin...'}</option>
                                {phoneNumbers.map(num => (
                                    <option key={num.id} value={num.id}>
                                        {num.number} ({num.description})
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={isSavingProfile}
                        className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded transition duration-200 disabled:opacity-50 shadow-md"
                    >
                        {isSavingProfile ? <Loader className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                        Profili Kaydet
                    </button>
                </div>
            </form>

            {/* --- 2. BÖLÜM: ŞİFRE DEĞİŞTİRME --- */}
            <form onSubmit={handlePasswordUpdate} className="bg-gray-800 p-8 rounded-lg border border-gray-700 shadow-xl">
                <h2 className="text-xl font-semibold mb-6">Şifre Değiştir</h2>
                 <div className="space-y-6">
                    <div>
                        <label htmlFor="currentPassword" className="block text-sm font-medium text-gray-400 mb-2">Mevcut Şifre</label>
                        <div className="relative">
                            <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                            <input
                                type="password"
                                id="currentPassword"
                                value={currentPassword}
                                onChange={(e) => setCurrentPassword(e.target.value)}
                                required
                                className="w-full bg-gray-700 text-white rounded-xl pl-11 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 border border-gray-600"
                            />
                        </div>
                    </div>
                    <div>
                        <label htmlFor="newPassword" className="block text-sm font-medium text-gray-400 mb-2">Yeni Şifre</label>
                        <div className="relative">
                            <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                            <input
                                type="password"
                                id="newPassword"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                required
                                className="w-full bg-gray-700 text-white rounded-xl pl-11 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 border border-gray-600"
                            />
                        </div>
                    </div>
                    <div>
                        <label htmlFor="newPasswordConfirmation" className="block text-sm font-medium text-gray-400 mb-2">Yeni Şifre (Tekrar)</label>
                        <div className="relative">
                            <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                            <input
                                type="password"
                                id="newPasswordConfirmation"
                                value={newPasswordConfirmation}
                                onChange={(e) => setNewPasswordConfirmation(e.target.value)}
                                required
                                className="w-full bg-gray-700 text-white rounded-xl pl-11 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 border border-gray-600"
                            />
                        </div>
                    </div>
                    <button
                        type="submit"
                        disabled={isSavingPassword}
                        className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded transition duration-200 disabled:opacity-50 shadow-md"
                    >
                        {isSavingPassword ? <Loader className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                        Şifreyi Güncelle
                    </button>
                </div>
            </form>
        </div>
    );
}