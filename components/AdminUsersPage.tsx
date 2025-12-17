// src/components/AdminUsersPage.tsx

import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { 
    Loader, AlertCircle, Plus, Edit, Trash, X, Save, 
    ShieldCheck, CheckCircle, XCircle, Wifi, Search, Coins, LogIn 
} from 'lucide-react';

// Arayüz (Interface)
interface EczaciUser {
    id: number;
    name: string;
    email: string;
    role: string;
    credits_minutes: number; 
    // --- VAPI ID'leri ---
    vapi_assistant_id: string | null;
    vapi_report_assistant_id: string | null; 
    vapi_campaign_assistant_id: string | null;
    vapi_appointment_assistant_id: string | null;
    // --- TELEFON AYARLARI ---
    vapi_phone_number_id: string | null; // YENİ EKLENDİ
    sip_trunk_host: string | null;
    sip_trunk_username: string | null;
    // --- DİĞER ---
    features: {
        rapor_takip: boolean;
        randevu_takvimi: boolean;
    } | null;
    created_at: string;
}

// Form verisi tipi
type FormData = {
    id: number | null;
    name: string;
    email: string;
    password: string;
    credits_minutes: number;
    features: {
        rapor_takip: boolean;
        randevu_takvimi: boolean;
    };
    // Vapi & SIP Alanları
    vapi_assistant_id: string;
    vapi_report_assistant_id: string;
    vapi_campaign_assistant_id: string;
    vapi_appointment_assistant_id: string;
    vapi_phone_number_id: string; // YENİ
    sip_trunk_host: string;
    sip_trunk_username: string;
    sip_trunk_password: string;
};

const defaultFormData: FormData = {
    id: null,
    name: '',
    email: '',
    password: '',
    credits_minutes: 0,
    features: {
        rapor_takip: true,
        randevu_takvimi: true,
    },
    vapi_assistant_id: '',
    vapi_report_assistant_id: '',
    vapi_campaign_assistant_id: '',
    vapi_appointment_assistant_id: '',
    vapi_phone_number_id: '', // YENİ
    sip_trunk_host: '',
    sip_trunk_username: '',
    sip_trunk_password: '',
};

export function AdminUsersPage() {
    const [users, setUsers] = useState<EczaciUser[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [modalError, setModalError] = useState<string | null>(null);
    const [formData, setFormData] = useState<FormData>(defaultFormData);

    // Arama ve Kredi Hesaplama State'leri
    const [searchTerm, setSearchTerm] = useState('');
    const [originalCredits, setOriginalCredits] = useState(0); 
    const [addedCredits, setAddedCredits] = useState<string>(''); 

    // Veri Çekme
    const fetchUsers = async () => {
        setIsLoading(true);
        setError(null);
        try {
            const response = await axios.get('/api/admin/users');
            setUsers(response.data);
        } catch (err: any) {
            console.error("Eczacılar çekilemedi:", err);
            setError(err.response?.data?.error || 'Eczacı listesi çekilirken bir hata oluştu.');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    // --- FİLTRELEME MANTIĞI ---
    const filteredUsers = useMemo(() => {
        return users.filter(user => 
            user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            user.email.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [users, searchTerm]);

    // Modal İşlemleri
    const handleCloseModal = () => {
        setIsModalOpen(false);
        setFormData(defaultFormData);
        setModalError(null);
        setAddedCredits('');
        setOriginalCredits(0);
    };

    const handleOpenCreateModal = () => {
        setFormData(defaultFormData);
        setOriginalCredits(0);
        setAddedCredits('');
        setIsModalOpen(true);
    };

    const handleOpenEditModal = (user: EczaciUser) => {
        setFormData({
            id: user.id,
            name: user.name,
            email: user.email,
            password: '', 
            credits_minutes: Number(user.credits_minutes || 0),
            features: {
                rapor_takip: user.features?.rapor_takip || false,
                randevu_takvimi: user.features?.randevu_takvimi || false,
            },
            vapi_assistant_id: user.vapi_assistant_id || '',
            vapi_report_assistant_id: user.vapi_report_assistant_id || '',
            vapi_campaign_assistant_id: user.vapi_campaign_assistant_id || '',
            vapi_appointment_assistant_id: user.vapi_appointment_assistant_id || '',
            vapi_phone_number_id: user.vapi_phone_number_id || '', // YENİ
            sip_trunk_host: user.sip_trunk_host || '',
            sip_trunk_username: user.sip_trunk_username || '',
            sip_trunk_password: '',
        });
        // Mevcut krediyi kaydet (Referans için)
        setOriginalCredits(Number(user.credits_minutes || 0));
        setAddedCredits('');
        setIsModalOpen(true);
    };

    // Form Değişiklik Takibi
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value, type, checked } = e.target;
        
        if (name.startsWith('feature_')) {
            const featureName = name.split('_')[1];
            setFormData(prev => ({
                ...prev,
                features: {
                    ...prev.features,
                    [featureName]: checked
                }
            }));
        } 
        else {
            setFormData(prev => ({
                ...prev,
                [name]: type === 'number' ? parseFloat(value) || 0 : value
            }));
        }
    };

    // Kredi Ekleme Mantığı
    const handleAddedCreditChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        setAddedCredits(val);
        
        const addedAmount = parseFloat(val) || 0;
        // Form verisini güncelle: Mevcut + Eklenen
        setFormData(prev => ({
            ...prev,
            credits_minutes: originalCredits + addedAmount
        }));
    };

    // Kaydetme
    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        setModalError(null);

        try {
            const payload = { ...formData };
            
            if (formData.id) {
                // GÜNCELLEME
                if (!payload.password) delete (payload as any).password;
                if (!payload.sip_trunk_password) delete (payload as any).sip_trunk_password;

                const response = await axios.put(`/api/admin/users/${formData.id}`, payload);
                setUsers(users.map(u => u.id === formData.id ? response.data : u));
            } else {
                // YENİ OLUŞTURMA
                if (!payload.password) {
                    setModalError("Yeni eczacı oluştururken şifre zorunludur.");
                    setIsSaving(false);
                    return;
                }
                const response = await axios.post('/api/admin/users', payload);
                setUsers([...users, response.data]);
            }
            handleCloseModal();
        } catch (err: any) {
            console.error("Kaydetme hatası:", err);
            setModalError(err.response?.data?.error || 'Kayıt sırasında bir hata oluştu.');
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async (userId: number) => {
        if (!confirm("Bu eczacıyı silmek istediğinizden emin misiniz?")) return;
        try {
            await axios.delete(`/api/admin/users/${userId}`);
            setUsers(users.filter(u => u.id !== userId));
        } catch (err: any) {
            setError('Silme hatası oluştu.');
        }
    };

    // --- GÜNCELLENMİŞ: KULLANICI OLARAK GİRİŞ YAPMA (IMPERSONATION) ---
    const handleLoginAsUser = async (user: EczaciUser) => {
        if (!confirm(`${user.name} hesabına geçiş yapmak üzeresiniz. Devam edilsin mi?`)) return;
        
        try {
            // 1. Backend'den "Taklit Token"ı iste
            const response = await axios.post(`/api/admin/users/${user.id}/impersonate`);
            
            const { token } = response.data;

            if (token) {
                // 2. Yeni token'ı tarayıcıya kaydet (Eski admin oturumu silinir)
                localStorage.setItem('auth_token', token);
                
                // 3. Axios başlığını güncelle
                axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;

                // 4. Dashboard'a yönlendir ve sayfayı yenile (Temiz başlangıç için)
                window.location.href = '/dashboard';
            } else {
                alert("Giriş başarısız: Token alınamadı.");
            }

        } catch (err: any) {
            console.error("Impersonate hatası:", err);
            alert(err.response?.data?.error || "Giriş yapılamadı. Yetkiniz olmayabilir.");
        }
    };

    return (
        <div className="max-w-7xl mx-auto">
            {/* Başlık */}
            <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
                <h1 className="text-3xl font-bold flex items-center gap-3">
                    <ShieldCheck className="w-8 h-8 text-red-500" />
                    Eczacı Yönetimi
                </h1>
                <button 
                    onClick={handleOpenCreateModal} 
                    className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg"
                >
                    <Plus className="w-5 h-5" /> Yeni Eczacı Ekle
                </button>
            </div>

            {/* Arama Çubuğu */}
            <div className="mb-6 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input 
                    type="text" 
                    placeholder="Eczane adı veya e-posta ile ara..." 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 p-3 bg-gray-800 border border-gray-700 rounded-xl text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                />
            </div>

            {error && (
                <div className="bg-red-900/50 p-4 rounded-lg text-red-300 flex items-center gap-3 mb-4">
                    <AlertCircle className="w-5 h-5" /> {error}
                </div>
            )}
            
            {/* Liste */}
            <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden shadow-lg">
                <table className="min-w-full divide-y divide-gray-700">
                    <thead className="bg-gray-700/50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Eczane Adı</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">E-posta</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Kredi</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Modüller</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Entegrasyon</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-300 uppercase">İşlemler</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-700">
                        {isLoading ? (
                            <tr><td colSpan={6} className="text-center p-8"><Loader className="w-6 h-6 animate-spin mx-auto text-blue-500" /></td></tr>
                        ) : filteredUsers.length === 0 ? (
                            <tr><td colSpan={6} className="text-center p-8 text-gray-400">Kayıt bulunamadı.</td></tr>
                        ) : filteredUsers.map((user) => (
                            <tr key={user.id} className="hover:bg-gray-700/50 transition-colors">
                                <td className="px-6 py-4 text-white font-medium">{user.name}</td>
                                <td className="px-6 py-4 text-gray-400 text-sm">{user.email}</td>
                                <td className="px-6 py-4 text-blue-400 font-bold">
                                     {Number(user.credits_minutes || 0).toFixed(2)} dk
                                </td>
                                <td className="px-6 py-4 text-sm text-gray-300 space-y-1">
                                    <div className="flex items-center gap-2">
                                        {user.features?.rapor_takip ? <CheckCircle className="w-4 h-4 text-green-500" /> : <XCircle className="w-4 h-4 text-red-500" />}
                                        <span>Rapor</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {user.features?.randevu_takvimi ? <CheckCircle className="w-4 h-4 text-green-500" /> : <XCircle className="w-4 h-4 text-red-500" />}
                                        <span>Randevu</span>
                                    </div>
                                </td>
                                <td className="px-6 py-4 text-center">
                                    {user.sip_trunk_host && user.vapi_assistant_id ? <Wifi className="w-5 h-5 text-green-500" title="Aktif" /> : <Wifi className="w-5 h-5 text-gray-600" title="Eksik" />}
                                </td>
                                <td className="px-6 py-4 text-right flex justify-end gap-2">
                                    {/* Hesaba Giriş Butonu */}
                                    <button 
                                        onClick={() => handleLoginAsUser(user)} 
                                        className="p-2 bg-blue-600/20 text-blue-400 hover:bg-blue-600/40 rounded-lg transition"
                                        title="Bu eczane olarak giriş yap"
                                    >
                                        <LogIn className="w-4 h-4" />
                                    </button>
                                    
                                    <button onClick={() => handleOpenEditModal(user)} className="p-2 bg-yellow-600/20 text-yellow-400 hover:bg-yellow-600/40 rounded-lg transition"><Edit className="w-4 h-4" /></button>
                                    <button onClick={() => handleDelete(user.id)} className="p-2 bg-red-600/20 text-red-400 hover:bg-red-600/40 rounded-lg transition"><Trash className="w-4 h-4" /></button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* --- MODAL --- */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={handleCloseModal}>
                    <div className="bg-gray-800 rounded-2xl shadow-2xl w-full max-w-lg border border-gray-700 overflow-hidden" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-between p-6 border-b border-gray-700 bg-gray-800">
                            <h3 className="font-bold text-white text-xl">
                                {formData.id ? 'Eczacıyı Düzenle' : 'Yeni Eczacı Oluştur'}
                            </h3>
                            <button type="button" onClick={handleCloseModal} className="text-gray-400 hover:text-white"><X className="w-5 h-5" /></button>
                        </div>
                        
                        <form onSubmit={handleSave}>
                            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
                                {modalError && <div className="bg-red-900/50 text-red-300 p-3 rounded-lg text-sm flex gap-2"><AlertCircle className="w-5 h-5 flex-shrink-0" /> {modalError}</div>}
                                
                                {/* Temel Bilgiler */}
                                <div className="space-y-3">
                                    <div><label className="block text-sm font-medium text-gray-300 mb-1">Eczane Adı *</label><input type="text" name="name" value={formData.name} onChange={handleChange} required className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white focus:ring-blue-500 focus:border-blue-500" /></div>
                                    <div><label className="block text-sm font-medium text-gray-300 mb-1">E-posta *</label><input type="email" name="email" value={formData.email} onChange={handleChange} required className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white focus:ring-blue-500 focus:border-blue-500" /></div>
                                    <div><label className="block text-sm font-medium text-gray-300 mb-1">Şifre {formData.id ? '(Değiştirmek için doldurun)' : '*'}</label><input type="text" name="password" value={formData.password} onChange={handleChange} required={!formData.id} className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white focus:ring-blue-500 focus:border-blue-500" /></div>
                                </div>

                                <hr className="border-gray-600 opacity-50" />

                                {/* Kredi Yönetimi */}
                                <div className="bg-blue-900/20 p-4 rounded-lg border border-blue-800/50">
                                    <h4 className="text-sm font-bold text-blue-400 mb-3 flex items-center gap-2">
                                        <Coins className="w-4 h-4" /> Kredi Yönetimi
                                    </h4>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-xs font-medium text-gray-400 mb-1">Mevcut Kredi</label>
                                            <div className="text-xl font-bold text-white">{originalCredits.toFixed(2)} dk</div>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-400 mb-1">Yüklenecek Miktar (+/-)</label>
                                            <input 
                                                type="number" 
                                                value={addedCredits} 
                                                onChange={handleAddedCreditChange} 
                                                placeholder="Örn: 100" 
                                                className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white focus:ring-green-500 focus:border-green-500 text-right font-bold" 
                                            />
                                        </div>
                                    </div>
                                    <div className="mt-3 pt-3 border-t border-blue-800/30 flex justify-between items-center">
                                        <span className="text-sm text-gray-300">İşlem Sonrası Toplam:</span>
                                        <span className="text-lg font-bold text-green-400">{formData.credits_minutes.toFixed(2)} dk</span>
                                    </div>
                                </div>

                                <hr className="border-gray-600 opacity-50" />
                                
                                {/* Vapi & Netgsm - DÜZENLENMİŞ ALAN */}
                                <h4 className="text-sm font-semibold text-gray-300 flex items-center gap-2"><Wifi className="w-4 h-4" /> Entegrasyon Bilgileri</h4>
                                <div className="grid grid-cols-1 gap-4 bg-gray-900/30 p-4 rounded-lg">
                                    
                                    {/* 1. ASİSTAN ID'LERİ (DÜZELTİLDİ: LABEL EKLENDİ) */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-xs font-medium text-gray-400 mb-1">Genel Karşılama Asistanı ID</label>
                                            <input type="text" name="vapi_assistant_id" value={formData.vapi_assistant_id} onChange={handleChange} className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white text-sm" />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-400 mb-1">Rapor & Teyit Asistanı ID</label>
                                            <input type="text" name="vapi_report_assistant_id" value={formData.vapi_report_assistant_id} onChange={handleChange} className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white text-sm" />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-400 mb-1">Kampanya Asistanı ID</label>
                                            <input type="text" name="vapi_campaign_assistant_id" value={formData.vapi_campaign_assistant_id} onChange={handleChange} className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white text-sm" />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-400 mb-1">Randevu Asistanı ID</label>
                                            <input type="text" name="vapi_appointment_assistant_id" value={formData.vapi_appointment_assistant_id} onChange={handleChange} className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white text-sm" />
                                        </div>
                                    </div>

                                    <hr className="border-gray-700" />

                                    {/* 2. TELEFON AYARLARI (YENİ EKLENDİ) */}
                                    <div>
                                        <label className="block text-sm font-medium text-yellow-400 mb-1">Vapi Telefon ID (Phone Number ID)</label>
                                        <input 
                                            type="text" 
                                            name="vapi_phone_number_id" 
                                            value={formData.vapi_phone_number_id} 
                                            onChange={handleChange} 
                                            placeholder="Vapi panelindeki Phone ID'yi buraya yapıştırın" 
                                            className="w-full p-2 bg-gray-700 border border-yellow-600/50 rounded text-white text-sm focus:border-yellow-500" 
                                        />
                                        <p className="text-xs text-gray-500 mt-1">Twilio veya NetGSM SIP ID'si buraya girilmelidir. Bu alan boşsa sistem varsayılan numarayı kullanır.</p>
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-xs font-medium text-gray-400 mb-1">SIP Host (Opsiyonel)</label>
                                            <input type="text" name="sip_trunk_host" value={formData.sip_trunk_host} onChange={handleChange} className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white text-sm" />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-400 mb-1">SIP Username (Opsiyonel)</label>
                                            <input type="text" name="sip_trunk_username" value={formData.sip_trunk_username} onChange={handleChange} className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white text-sm" />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-gray-400 mb-1">SIP Password (Opsiyonel)</label>
                                        <input type="text" name="sip_trunk_password" value={formData.sip_trunk_password} onChange={handleChange} placeholder="Değiştirmek için yazın" className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white text-sm" />
                                    </div>
                                </div>

                                {/* Yetkiler */}
                                <h4 className="text-sm font-semibold text-gray-300">Modül Yetkileri</h4>
                                <div className="flex gap-4">
                                    <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer"><input type="checkbox" name="feature_rapor_takip" checked={formData.features.rapor_takip} onChange={handleChange} className="rounded bg-gray-600 border-gray-500 text-blue-500" /> Rapor Takip</label>
                                    <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer"><input type="checkbox" name="feature_randevu_takvimi" checked={formData.features.randevu_takvimi} onChange={handleChange} className="rounded bg-gray-600 border-gray-500 text-blue-500" /> Randevu Takvimi</label>
                                </div>
                            </div>
                            
                            <div className="p-6 bg-gray-700/50 flex justify-end gap-3 rounded-b-2xl">
                                <button type="button" onClick={handleCloseModal} className="py-2 px-4 bg-gray-600 hover:bg-gray-500 text-white rounded-lg font-medium">İptal</button>
                                <button type="submit" disabled={isSaving} className="py-2 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium flex items-center gap-2 disabled:opacity-50">{isSaving ? <Loader className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Kaydet</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}