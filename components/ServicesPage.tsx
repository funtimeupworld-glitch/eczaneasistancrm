import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Loader, Plus, Edit, Trash, AlertCircle, Stethoscope, Check, X } from 'lucide-react';

// --- TİPLER ---
interface Staff {
  id: number;
  name: string;
  branch: string;
  is_active: boolean;
}

interface Service {
  id: number;
  name: string;
  duration_minutes: number;
  price: number | null;
  is_active: boolean;
  staff: Staff[]; // Bu hizmeti veren personeller
}

export function ServicesPage() {
    // --- STATE'LER ---
    const [services, setServices] = useState<Service[]>([]);
    const [staffList, setStaffList] = useState<Staff[]>([]);
    
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Modal State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingService, setEditingService] = useState<Service | null>(null);
    
    // Form Verisi
    const [formData, setFormData] = useState({
        name: '',
        duration_minutes: 30,
        price: '',
        staff_ids: [] as number[] // Seçilen personellerin ID'leri
    });

    // --- VERİ ÇEKME ---
    const fetchData = async () => {
        setIsLoading(true);
        try {
            // Hem hizmetleri hem personeli aynı anda çekelim
            const [servicesRes, staffRes] = await Promise.all([
                axios.get('/api/services'),
                axios.get('/api/staff')
            ]);

            setServices(Array.isArray(servicesRes.data) ? servicesRes.data : []);
            setStaffList(Array.isArray(staffRes.data) ? staffRes.data : []);
        } catch (err) {
            console.error("Veri yüklenemedi:", err);
            setError("Hizmetler veya personel listesi yüklenirken hata oluştu.");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    // --- MODAL İŞLEMLERİ ---
    const handleOpenModal = (service: Service | null = null) => {
        setEditingService(service);
        setError(null);

        if (service) {
            // Düzenleme Modu: Mevcut verileri doldur
            setFormData({
                name: service.name,
                duration_minutes: service.duration_minutes,
                price: service.price ? service.price.toString() : '',
                // İlişkili personellerin ID'lerini diziye çevir
                staff_ids: service.staff.map(s => s.id)
            });
        } else {
            // Yeni Ekleme Modu: Sıfırla
            setFormData({
                name: '',
                duration_minutes: 30,
                price: '',
                staff_ids: []
            });
        }
        setIsModalOpen(true);
    };

    // Personel Seçimi (Checkbox Mantığı)
    const toggleStaffSelection = (staffId: number) => {
        setFormData(prev => {
            const currentIds = prev.staff_ids;
            if (currentIds.includes(staffId)) {
                // Varsa çıkar
                return { ...prev, staff_ids: currentIds.filter(id => id !== staffId) };
            } else {
                // Yoksa ekle
                return { ...prev, staff_ids: [...currentIds, staffId] };
            }
        });
    };

    // Kaydetme
    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        try {
            // Fiyatı sayıya çevir (boşsa null)
            const payload = {
                ...formData,
                price: formData.price ? parseFloat(formData.price) : null
            };

            if (editingService) {
                await axios.put(`/api/services/${editingService.id}`, payload);
            } else {
                await axios.post('/api/services', payload);
            }
            
            await fetchData(); // Listeyi yenile
            setIsModalOpen(false);
        } catch (err: any) {
        console.error(err);
        // ESKİ: alert('Kaydetme başarısız oldu.');
        // YENİ:
        const errorMsg = err.response?.data?.error || err.message;
        alert('Kaydetme başarısız oldu: ' + errorMsg);
        } finally {
            setIsSaving(false);
        }
    };

    // Silme
    const handleDelete = async (id: number) => {
        if (!confirm("Bu hizmeti silmek istediğinize emin misiniz?")) return;
        try {
            await axios.delete(`/api/services/${id}`);
            setServices(services.filter(s => s.id !== id));
        } catch (err) {
            alert("Silinemedi.");
        }
    };

    // --- RENDER ---
    return (
        <div className="max-w-7xl mx-auto">
            <div className="flex justify-between items-center mb-8">
                <h1 className="text-3xl font-bold flex items-center gap-3">
                    <Stethoscope className="w-7 h-7" /> Hizmetler & İşlem Türleri
                </h1>
                <button 
                    onClick={() => handleOpenModal(null)} 
                    className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg"
                >
                    <Plus className="w-5 h-5" /> Yeni Hizmet Ekle
                </button>
            </div>

            {error && <div className="bg-red-900/50 p-4 rounded mb-4 flex gap-2"><AlertCircle /> {error}</div>}

            {/* TABLO */}
            <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
                <table className="min-w-full divide-y divide-gray-700">
                    <thead className="bg-gray-700/50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Hizmet Adı</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Süre</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Fiyat</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Yetkili Personeller</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-300 uppercase">İşlemler</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-700">
                        {isLoading ? (
                            <tr><td colSpan={5} className="p-8 text-center"><Loader className="w-6 h-6 animate-spin mx-auto"/></td></tr>
                        ) : services.length === 0 ? (
                            <tr><td colSpan={5} className="p-8 text-center text-gray-400">Henüz hizmet eklenmemiş.</td></tr>
                        ) : services.map(service => (
                            <tr key={service.id} className="hover:bg-gray-700/50">
                                <td className="px-6 py-4 font-medium text-white">{service.name}</td>
                                <td className="px-6 py-4 text-gray-300">{service.duration_minutes} dk</td>
                                <td className="px-6 py-4 text-gray-300">{service.price ? `${service.price} ₺` : '-'}</td>
                                <td className="px-6 py-4">
                                    <div className="flex flex-wrap gap-1">
                                        {service.staff.length > 0 ? service.staff.map(s => (
                                            <span key={s.id} className="text-xs bg-blue-900 text-blue-200 px-2 py-1 rounded border border-blue-800">
                                                {s.name}
                                            </span>
                                        )) : <span className="text-xs text-gray-500">Atama Yok</span>}
                                    </div>
                                </td>
                                <td className="px-6 py-4 text-right space-x-2">
                                    <button onClick={() => handleOpenModal(service)} className="text-yellow-400 hover:text-yellow-300"><Edit className="w-4 h-4"/></button>
                                    <button onClick={() => handleDelete(service.id)} className="text-red-500 hover:text-red-400"><Trash className="w-4 h-4"/></button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* MODAL */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={() => setIsModalOpen(false)}>
                    <div className="bg-gray-800 p-6 rounded-xl w-full max-w-lg border border-gray-700 max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
                        <h3 className="text-xl font-bold mb-6">{editingService ? 'Hizmeti Düzenle' : 'Yeni Hizmet Ekle'}</h3>
                        
                        <form onSubmit={handleSave} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-400 mb-1">Hizmet Adı (İşlem Türü)</label>
                                <input 
                                    required
                                    placeholder="Örn: Cilt Bakımı, Lazer Epilasyon"
                                    value={formData.name}
                                    onChange={e => setFormData({...formData, name: e.target.value})}
                                    className="w-full p-3 rounded bg-gray-700 text-white border border-gray-600"
                                />
                            </div>
                            
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-400 mb-1">Süre (Dakika)</label>
                                    <input 
                                        type="number"
                                        required
                                        min="1"
                                        value={formData.duration_minutes}
                                        onChange={e => setFormData({...formData, duration_minutes: parseInt(e.target.value)})}
                                        className="w-full p-3 rounded bg-gray-700 text-white border border-gray-600"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-400 mb-1">Fiyat (TL)</label>
                                    <input 
                                        type="number"
                                        placeholder="Opsiyonel"
                                        value={formData.price}
                                        onChange={e => setFormData({...formData, price: e.target.value})}
                                        className="w-full p-3 rounded bg-gray-700 text-white border border-gray-600"
                                    />
                                </div>
                            </div>

                            {/* PERSONEL SEÇİMİ (CHECKBOX LISTESI) */}
                            <div className="bg-gray-700/30 p-4 rounded-lg border border-gray-600">
                                <label className="block text-sm font-bold text-gray-300 mb-3">Bu işlemi kimler yapabilir?</label>
                                <div className="space-y-2 max-h-40 overflow-y-auto">
                                    {staffList.filter(s => s.is_active).length === 0 ? (
                                        <p className="text-sm text-gray-500">Aktif personel bulunamadı. Önce personel ekleyin.</p>
                                    ) : (
                                        staffList.filter(s => s.is_active).map(staff => (
                                            <label key={staff.id} className="flex items-center gap-3 p-2 rounded hover:bg-gray-700 cursor-pointer select-none">
                                                <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${formData.staff_ids.includes(staff.id) ? 'bg-blue-600 border-blue-600' : 'border-gray-500'}`}>
                                                    {formData.staff_ids.includes(staff.id) && <Check className="w-3.5 h-3.5 text-white" />}
                                                </div>
                                                <input 
                                                    type="checkbox" 
                                                    className="hidden"
                                                    checked={formData.staff_ids.includes(staff.id)}
                                                    onChange={() => toggleStaffSelection(staff.id)}
                                                />
                                                <span className="text-gray-200">{staff.name}</span>
                                                <span className="text-xs text-gray-400 ml-auto">{staff.branch}</span>
                                            </label>
                                        ))
                                    )}
                                </div>
                            </div>

                            <div className="flex justify-end gap-2 pt-4">
                                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 rounded bg-gray-600 hover:bg-gray-500">İptal</button>
                                <button type="submit" disabled={isSaving} className="px-4 py-2 rounded bg-blue-600 hover:bg-blue-700 text-white font-bold disabled:opacity-50">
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