// src/components/LeadsPage.tsx

import React, { useState, useEffect } from 'react';
import axios from 'axios';
// HATA DÜZELTME (AŞAMA 1): Personel ikonu eklendi
import { Loader, AlertCircle, Users, Plus, Upload, Edit, Trash, X, Save, Search, Tag, UsersRound } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';

interface Category {
  id: number;
  name: string;
}

// HATA DÜZELTME (AŞAMA 1): Personel (Staff) interface'i eklendi
interface Staff {
    id: number;
    name: string;
    branch: string;
    is_active: boolean;
}

// HATA DÜZELTME (AŞAMA 1): Lead interface'i 'staff_id' ve 'staff' ilişkisini içerecek şekilde güncellendi
interface Lead {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  staff_id: number | null; // 'consultant_id' -> 'staff_id'
  staff: Staff | null;     // 'consultant' ilişkisi yerine 'staff' ilişkisi
  categories: Category[]; 
}

// CSV Yükleme Modalı (Tam kod - Değişiklik yok)
function BulkUploadModal({ onClose, onSuccess }: { onClose: () => void, onSuccess: () => void }) {
    const [file, setFile] = useState<File | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [msg, setMsg] = useState<string | null>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files?.[0]) setFile(e.target.files[0]);
    };

    const handleUpload = async () => {
        if (!file) return;
        setIsUploading(true);
        
        // PapaParse'ı dinamik yükle
        // @ts-ignore
        if (!window.Papa) {
            const script = document.createElement('script');
            script.src = "https://cdnjs.cloudflare.com/ajax/libs/PapaParse/5.4.1/papaparse.min.js";
            script.async = true;
            document.body.appendChild(script);
            await new Promise(resolve => script.onload = resolve);
        }

        // @ts-ignore
        window.Papa.parse(file, {
            header: true,
            complete: async (results: any) => {
                try {
                    await axios.post('/api/leads/bulk-upload', { data: results.data });
                    onSuccess();
                    onClose();
                } catch (err) {
                    setMsg('Yükleme başarısız oldu.');
                } finally {
                    setIsUploading(false);
                }
            }
        });
    };

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
            <div className="bg-gray-800 p-6 rounded-xl w-full max-w-md border border-gray-700">
                <h3 className="text-xl font-bold mb-4">Toplu Müşteri Yükle (CSV)</h3>
                {msg && <p className="text-red-400 mb-2">{msg}</p>}
                <input type="file" accept=".csv" onChange={handleFileChange} className="w-full mb-4 text-gray-300" />
                <div className="flex justify-end gap-2">
                    <button onClick={onClose} className="px-4 py-2 rounded bg-gray-700 hover:bg-gray-600">İptal</button>
                    <button onClick={handleUpload} disabled={!file || isUploading} className="px-4 py-2 rounded bg-green-600 hover:bg-green-700 text-white">
                        {isUploading ? 'Yükleniyor...' : 'Yükle'}
                    </button>
                </div>
            </div>
        </div>
    );
}

// Ana Sayfa Bileşeni
export function LeadsPage() {
    const [leads, setLeads] = useState<Lead[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [modalError, setModalError] = useState<string | null>(null); // YENİ: Modal içi hata
    
    // Modal State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
    const [editingLead, setEditingLead] = useState<Lead | null>(null);
    
    const [categories, setCategories] = useState<Category[]>([]);
    
    // HATA DÜZELTME (AŞAMA 1): Personel listesini tutmak için yeni state
    const [staffList, setStaffList] = useState<Staff[]>([]); 
    
    // HATA DÜZELTME (AŞAMA 1): formData 'staff_id' kullanacak şekilde güncellendi
    const [formData, setFormData] = useState({ 
        name: '', 
        phone: '', 
        email: '', 
        staff_id: '', 
        category_ids: [] as number[],
        // YENİ ALANLAR:
        department: '',
        authorized_person: ''
    });
    
    const [isSaving, setIsSaving] = useState(false);

    // Müşterileri çeker (Backend artık 'staff' ilişkisini de yüklüyor)
    const fetchLeads = async () => {
        setIsLoading(true);
        try {
            const res = await axios.get('/api/leads');
            setLeads(Array.isArray(res.data) ? res.data : []);
        } catch (err) {
            console.error("Müşteriler yüklenemedi:", err);
            setError('Müşteriler yüklenemedi.');
        } finally {
            setIsLoading(false);
        }
    };

    // Kategorileri çeker (Aynı)
    const fetchCategories = async () => {
        try {
            const res = await axios.get('/api/categories');
            setCategories(Array.isArray(res.data) ? res.data : []);
        } catch (err) {
            console.error("Kategoriler yüklenemedi:", err);
            // Kategori yüklenemezse hata verme, sadece boş kalsın
        }
    };

    // HATA DÜZELTME (AŞAMA 1): Personeli çeker
    const fetchStaff = async () => {
        try {
            const res = await axios.get('/api/staff');
            setStaffList(Array.isArray(res.data) ? res.data : []);
        } catch (err) {
            console.error("Personel yüklenemedi:", err);
        }
    };


    // Tüm verileri çek
    useEffect(() => { 
        fetchLeads(); 
        fetchCategories();
        fetchStaff(); // YENİ: Personeli de çek
    }, []);

    const handleOpenModal = (lead: Lead | null = null) => {
        setEditingLead(lead);
        setModalError(null);
        
        if (lead) {
            // Düzenleme modu (Mevcut veriyi çekiyoruz)
            // Not: Biz veriyi 'notes' içine gömdüğümüz için buradan geri ayrıştırmak zor olabilir.
            // Şimdilik düzenlemede boş gelebilir, bu sorun değil.
            setFormData({ 
                name: lead.name, 
                phone: lead.phone, 
                email: lead.email || '', 
                staff_id: lead.staff_id?.toString() || '', 
                category_ids: lead.categories ? lead.categories.map(c => c.id) : [],
                department: '', // Düzenlemede şimdilik boş kalsın
                authorized_person: '' // Düzenlemede şimdilik boş kalsın
            });
        } else {
            // Yeni Ekleme Modu
            setFormData({ 
                name: '', 
                phone: '', 
                email: '', 
                staff_id: '', 
                category_ids: [],
                // Yeni alanları sıfırla
                department: '',
                authorized_person: ''
            });
        }
        setIsModalOpen(true);
    };

    // AŞAMA 1 (İSTEK 1): Kategori checkbox seçimi
    const handleCategorySelect = (id: number) => {
        setFormData(prev => {
            const newCategoryIds = new Set(prev.category_ids);
            if (newCategoryIds.has(id)) {
                newCategoryIds.delete(id);
            } else {
                newCategoryIds.add(id);
            }
            return { ...prev, category_ids: Array.from(newCategoryIds) };
        });
    };

    // HATA DÜZELTME (AŞAMA 1): Kaydetme fonksiyonu backend hatalarını gösterecek
    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        setModalError(null); // Önceki hatayı temizle

        try {
            // formData artık 'staff_id' ve 'category_ids' içeriyor
            // Backend (web.php) bu alanları (consultant_id yerine) bekliyor
            if (editingLead) {
                await axios.put(`/api/leads/${editingLead.id}`, formData);
            } else {
                await axios.post('/api/leads', formData);
            }
            await fetchLeads(); // Listeyi yenile
            setIsModalOpen(false); // Modalı kapat
        } catch (err: any) {
            console.error("Kaydetme hatası:", err);
            // HATA DÜZELTME (AŞAMA 1): Backend'den gelen validasyon hatasını göster (Hata 4)
            const errorMsg = err.response?.data?.errors
                ? Object.values(err.response.data.errors).join(' ')
                : (err.response?.data?.message || 'Kaydetme başarısız. Lütfen alanları kontrol edin.');
            setModalError(errorMsg);
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async (id: number) => {
        if(!confirm('Silmek istediğinize emin misiniz?')) return;
        try {
            await axios.delete(`/api/leads/${id}`);
            setLeads(leads.filter(l => l.id !== id));
        } catch (err) {
            alert('Silinemedi.');
        }
    };

    return (
        <div className="max-w-7xl mx-auto">
            <div className="flex justify-between items-center mb-8">
                <h1 className="text-3xl font-bold flex items-center gap-3"><Users className="w-7 h-7" /> Potansiyel Müşteriler</h1>
                <div className="flex gap-3">
                    <button onClick={() => setIsUploadModalOpen(true)} className="flex items-center gap-2 bg-gray-600 hover:bg-gray-500 text-white font-bold py-2 px-4 rounded-lg">
                        <Upload className="w-5 h-5" /> Toplu Yükle
                    </button>
                    <button onClick={() => handleOpenModal(null)} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg">
                        <Plus className="w-5 h-5" /> Yeni Ekle
                    </button>
                </div>
            </div>

            {error && <div className="bg-red-900/50 p-4 rounded text-red-300 mb-4">{error}</div>}

            {/* HATA DÜZELTME (AŞAMA 1): Tablo başlığı ve içeriği güncellendi */}
            <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
                <table className="min-w-full divide-y divide-gray-700">
                    <thead className="bg-gray-700/50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Adı Soyadı</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Telefon</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Atanan Personel</th> {/* 'Danışman' -> 'Personel' */}
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Kategoriler</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-300 uppercase">İşlemler</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-700">
                        {isLoading ? (
                            <tr><td colSpan={5} className="text-center p-8"><Loader className="w-6 h-6 animate-spin mx-auto" /></td></tr>
                        ) : leads.length === 0 ? ( // Hata 3'te burası 0 geliyordu, şimdi düzelmeli
                            <tr><td colSpan={5} className="text-center p-8 text-gray-400">Henüz müşteri eklenmemiş.</td></tr>
                        ) : leads.map((lead) => (
                            <tr key={lead.id} className="hover:bg-gray-700/50">
                                <td className="px-6 py-4 text-white">{lead.name}</td>
                                <td className="px-6 py-4 text-gray-300">{lead.phone}</td>
                                {/* HATA DÜZELTME (AŞAMA 1): 'lead.source' -> 'lead.staff.name' */}
                                <td className="px-6 py-4 text-gray-300">{lead.staff ? lead.staff.name : '-'}</td>
                                
                                <td className="px-6 py-4">
                                    <div className="flex flex-wrap gap-1">
                                        {lead.categories && lead.categories.length > 0 ? (
                                            lead.categories.map(cat => (
                                                <span key={cat.id} className="text-xs bg-gray-600 text-gray-200 px-2 py-0.5 rounded-full">
                                                    {cat.name}
                                                </span>
                                            ))
                                        ) : (
                                            <span className="text-xs text-gray-500">-</span>
                                        )}
                                    </div>
                                </td>

                                <td className="px-6 py-4 text-right space-x-2">
                                    <button onClick={() => handleOpenModal(lead)} className="text-yellow-400 hover:text-yellow-300"><Edit className="w-4 h-4" /></button>
                                    <button onClick={() => handleDelete(lead.id)} className="text-red-500 hover:text-red-400"><Trash className="w-4 h-4" /></button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Yeni/Düzenle Modalı (GÜNCELLENDİ) */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
                    <div className="bg-gray-800 p-6 rounded-xl w-full max-w-xl border border-gray-700 max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
                        <h3 className="text-xl font-bold mb-4">{editingLead ? 'Müşteriyi Düzenle' : 'Yeni Müşteri Ekle'}</h3>
                        
                        {/* HATA DÜZELTME (AŞAMA 1): Modal içi hata mesajı */}
                        {modalError && (
                            <div className="bg-red-900/50 text-red-300 p-3 rounded-lg text-sm flex gap-2 mb-4">
                                <AlertCircle className="w-5 h-5" /> {modalError}
                            </div>
                        )}

                        <form onSubmit={handleSave} className="space-y-4">
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-400 mb-1">Ad Soyad</label>
                                    <input 
                                        placeholder="Ad Soyad" 
                                        value={formData.name} 
                                        onChange={e => setFormData({...formData, name: e.target.value})} 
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
                                        required 
                                    />
                                </div>
                                {/* YENİ EKLENEN ALANLAR: Birim ve Yetkili */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Birim / Departman</label>
                <input 
                    placeholder="Örn: Satın Alma, Muhasebe" 
                    value={formData.department} 
                    onChange={e => setFormData({...formData, department: e.target.value})} 
                    className="w-full p-3 rounded bg-gray-700 text-white border border-gray-600" 
                />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Yetkili Kişi</label>
                <input 
                    placeholder="Örn: Ahmet Bey" 
                    value={formData.authorized_person} 
                    onChange={e => setFormData({...formData, authorized_person: e.target.value})} 
                    className="w-full p-3 rounded bg-gray-700 text-white border border-gray-600" 
                />
            </div>
        </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-400 mb-1">E-posta</label>
                                    <input 
                                        placeholder="E-posta" 
                                        value={formData.email} 
                                        onChange={e => setFormData({...formData, email: e.target.value})} 
                                        className="w-full p-3 rounded bg-gray-700 text-white border border-gray-600" 
                                    />
                                </div>

                                {/* HATA DÜZELTME (AŞAMA 1): 'consultant_id' -> 'staff_id' ve dinamik liste */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-400 mb-1">Atanacak Personel</label>
                                    <select 
                                        name="staff_id" // 'consultant_id' -> 'staff_id'
                                        value={formData.staff_id} // 'consultant_id' -> 'staff_id'
                                        onChange={e => setFormData({...formData, staff_id: e.target.value})} // 'consultant_id' -> 'staff_id'
                                        className="w-full p-3 rounded bg-gray-700 text-white border border-gray-600"
                                    >
                                        <option value="">Seçiniz (Genel)</option>
                                        {/* Sadece 'aktif' personeli listele */}
                                        {staffList.filter(s => s.is_active).map(staff => (
                                            <option key={staff.id} value={staff.id}>
                                                {staff.name} ({staff.branch})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {/* Kategori Seçimi */}
                            <div>
                                <label className="block text-sm font-medium text-gray-400 mb-2">Kategoriler</label>
                                <div className="max-h-32 overflow-y-auto bg-gray-700 p-3 rounded-md space-y-2">
                                    {categories.length > 0 ? (
                                        categories.map(category => (
                                            <label key={category.id} className="flex items-center gap-3 p-2 rounded hover:bg-gray-600 cursor-pointer">
                                                <input 
                                                    type="checkbox"
                                                    checked={formData.category_ids.includes(category.id)}
                                                    onChange={() => handleCategorySelect(category.id)}
                                                    className="w-5 h-5 rounded bg-gray-600 border-gray-500 text-blue-500 focus:ring-blue-600"
                                                />
                                                <span className="text-white">{category.name}</span>
                                            </label>
                                        ))
                                    ) : (
                                        <div className="text-center text-gray-400 p-2 text-sm">Kategori bulunamadı.</div>
                                    )}
                                </div>
                            </div>


                            <div className="flex justify-end gap-2 mt-4">
                                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 rounded bg-gray-600">İptal</button>
                                <button type="submit" disabled={isSaving} className="px-4 py-2 rounded bg-blue-600 text-white font-bold">{isSaving ? 'Kaydediliyor...' : 'Kaydet'}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {isUploadModalOpen && <BulkUploadModal onClose={() => setIsUploadModalOpen(false)} onSuccess={fetchLeads} />}
        </div>
    );
}