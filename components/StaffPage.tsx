// src/components/StaffPage.tsx

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Loader, UsersRound, Plus, Edit, Trash, X, Save, AlertCircle } from 'lucide-react';

// Staff (Personel) verisi için interface
// app/Models/Staff.php modelimiz ile eşleşiyor
interface Staff {
  id: number;
  name: string;
  branch: string; // Branş
  email: string | null;
  phone: string | null;
  is_active: boolean; // Aktif/Pasif
}

// Form verisi için varsayılan state
const defaultFormData = {
    name: '',
    branch: '',
    email: '',
    phone: '',
    is_active: true, // Varsayılan olarak 'Aktif'
};

export function StaffPage() {
    const [staffList, setStaffList] = useState<Staff[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [modalError, setModalError] = useState<string | null>(null); // Modal içi hata
    
    // Modal State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingStaff, setEditingStaff] = useState<Staff | null>(null);
    const [formData, setFormData] = useState(defaultFormData);
    const [isSaving, setIsSaving] = useState(false);

    // Backend'den (/api/staff) personeli çeker
    const fetchStaff = async () => {
        setIsLoading(true);
        try {
            const res = await axios.get('/api/staff');
            setStaffList(Array.isArray(res.data) ? res.data : []);
            setError(null);
        } catch (err) {
            console.error("Personel yüklenemedi:", err);
            setError('Personel listesi yüklenemedi. Lütfen daha sonra tekrar deneyin.');
        } finally {
            setIsLoading(false);
        }
    };

    // Sayfa yüklendiğinde personeli çek
    useEffect(() => {
        fetchStaff();
    }, []);

    // Yeni/Düzenle modalını açar
    const handleOpenModal = (staff: Staff | null = null) => {
        setEditingStaff(staff);
        setModalError(null); // Hataları temizle
        if (staff) {
            // Düzenleme: Formu mevcut personel verisiyle doldur
            setFormData({
                name: staff.name,
                branch: staff.branch,
                email: staff.email || '',
                phone: staff.phone || '',
                is_active: staff.is_active,
            });
        } else {
            // Yeni: Formu sıfırla
            setFormData(defaultFormData);
        }
        setIsModalOpen(true);
    };

    // Yeni personel kaydeder veya günceller
    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        setModalError(null); // Hataları temizle
        try {
            if (editingStaff) {
                // Güncelleme (PUT)
                await axios.put(`/api/staff/${editingStaff.id}`, formData);
            } else {
                // Yeni Ekleme (POST)
                await axios.post('/api/staff', formData);
            }
            await fetchStaff(); // Listeyi yenile
            setIsModalOpen(false); // Modalı kapat
        } catch (err: any) {
            console.error("Kaydetme hatası:", err);
            // Backend'den gelen validasyon hatasını göster
            const errorMsg = err.response?.data?.errors
                ? Object.values(err.response.data.errors).join(' ')
                : (err.response?.data?.message || 'Kaydetme başarısız. Lütfen alanları kontrol edin.');
            setModalError(errorMsg);
        } finally {
            setIsSaving(false);
        }
    };

    // Personeli siler
    const handleDelete = async (id: number) => {
        if (!confirm('Bu personeli silmek istediğinizden emin misiniz? (İlgili randevular etkilenebilir)')) return;
        try {
            await axios.delete(`/api/staff/${id}`);
            setStaffList(staffList.filter(s => s.id !== id)); // Listeden anında kaldır
        } catch (err) {
            console.error("Silme hatası:", err);
            alert('Silme işlemi başarısız.');
        }
    };

    return (
        <div className="max-w-7xl mx-auto">
            <div className="flex justify-between items-center mb-8">
                <h1 className="text-3xl font-bold flex items-center gap-3">
                    <UsersRound className="w-7 h-7" /> Personel Yönetimi (Birimler)
                </h1>
                <button 
                    onClick={() => handleOpenModal(null)} 
                    className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg"
                >
                    <Plus className="w-5 h-5" /> Yeni Personel Ekle
                </button>
            </div>

            {error && (
                <div className="bg-red-900/50 p-4 rounded-lg text-red-300 flex items-center gap-3 mb-4">
                    <AlertCircle className="w-5 h-5" /> {error}
                </div>
            )}

            {/* Personel Listesi Tablosu */}
            <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
                <table className="min-w-full divide-y divide-gray-700">
                    <thead className="bg-gray-700/50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Adı Soyadı</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Branş (Birim)</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Durum</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Telefon</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">E-posta</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-300 uppercase">İşlemler</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-700">
                        {isLoading ? (
                            <tr><td colSpan={6} className="text-center p-8"><Loader className="w-6 h-6 animate-spin mx-auto" /></td></tr>
                        ) : staffList.length === 0 ? (
                            <tr><td colSpan={6} className="text-center p-8 text-gray-400">Henüz personel eklenmemiş.</td></tr>
                        ) : staffList.map((staff) => (
                            <tr key={staff.id} className="hover:bg-gray-700/50">
                                <td className="px-6 py-4 text-white font-medium">{staff.name}</td>
                                <td className="px-6 py-4 text-gray-300">{staff.branch}</td>
                                <td className="px-6 py-4">
                                    {staff.is_active ? (
                                        <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-green-600 text-green-100">Aktif</span>
                                    ) : (
                                        <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-gray-600 text-gray-200">Pasif</span>
                                    )}
                                </td>
                                <td className="px-6 py-4 text-gray-300">{staff.phone || '-'}</td>
                                <td className="px-6 py-4 text-gray-300">{staff.email || '-'}</td>
                                <td className="px-6 py-4 text-right space-x-3">
                                    <button onClick={() => handleOpenModal(staff)} className="text-yellow-400 hover:text-yellow-300" title="Düzenle">
                                        <Edit className="w-4 h-4" />
                                    </button>
                                    <button onClick={() => handleDelete(staff.id)} className="text-red-500 hover:text-red-400" title="Sil">
                                        <Trash className="w-4 h-4" />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Yeni/Düzenle Modalı */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={() => setIsModalOpen(false)}>
                    <div className="bg-gray-800 p-6 rounded-xl w-full max-w-lg border border-gray-700" onClick={e => e.stopPropagation()}>
                        <h3 className="text-xl font-bold mb-6">{editingStaff ? 'Personeli Düzenle' : 'Yeni Personel Ekle'}</h3>
                        
                        {/* Hata Mesajı Alanı */}
                        {modalError && (
                            <div className="bg-red-900/50 text-red-300 p-3 rounded-lg text-sm flex gap-2 mb-4">
                                <AlertCircle className="w-5 h-5" /> {modalError}
                            </div>
                        )}

                        <form onSubmit={handleSave} className="space-y-4">
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-400 mb-1">Ad Soyad *</label>
                                    <input 
                                        placeholder="Ad Soyad" 
                                        value={formData.name} 
                                        onChange={e => setFormData({...formData, name: e.target.value})} 
                                        className="w-full p-3 rounded bg-gray-700 text-white border border-gray-600" 
                                        required 
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-400 mb-1">Branş (Birim) *</label>
                                    <input 
                                        placeholder="örn: Diyetisyen, Uzman Estetisyen" 
                                        value={formData.branch} 
                                        onChange={e => setFormData({...formData, branch: e.target.value})} 
                                        className="w-full p-3 rounded bg-gray-700 text-white border border-gray-600" 
                                        required 
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-400 mb-1">Telefon</label>
                                    <input 
                                        placeholder="Telefon" 
                                        value={formData.phone} 
                                        onChange={e => setFormData({...formData, phone: e.target.value})} 
                                        className="w-full p-3 rounded bg-gray-700 text-white border border-gray-600" 
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-400 mb-1">E-posta</label>
                                    <input 
                                        type="email"
                                        placeholder="E-posta" 
                                        value={formData.email} 
                                        onChange={e => setFormData({...formData, email: e.target.value})} 
                                        className="w-full p-3 rounded bg-gray-700 text-white border border-gray-600" 
                                    />
                                </div>
                            </div>

                            {/* Aktif/Pasif Durumu */}
                            <div>
                                <label className="block text-sm font-medium text-gray-400 mb-1">Durum</label>
                                <select 
                                    value={formData.is_active ? 'true' : 'false'} 
                                    onChange={e => setFormData({...formData, is_active: e.target.value === 'true'})}
                                    className="w-full p-3 rounded bg-gray-700 text-white border border-gray-600"
                                >
                                    <option value="true">Aktif (Randevu listelerinde görünsün)</option>
                                    <option value="false">Pasif (Listelerde görünmesin)</option>
                                </select>
                            </div>

                            <div className="flex justify-end gap-2 pt-4">
                                <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2 rounded bg-gray-600 hover:bg-gray-500 font-medium">İptal</button>
                                <button type="submit" disabled={isSaving} className="px-5 py-2 rounded bg-blue-600 hover:bg-blue-700 text-white font-bold disabled:opacity-50">
                                    {isSaving ? 'Kaydediliyor...' : 'Kaydet'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}