import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
    Save, Building2, Phone, MessageSquare, Calendar, 
    Clock, Trash, Plus, AlertCircle, Loader, ShieldCheck 
} from 'lucide-react';

// Tipler
interface UserSettings {
    pharmacy_address: string;
    public_phone: string;
    transfer_phone: string;
    sms_originator: string;
    assistant_name_custom: string;
    share_stock_info: boolean;
}

interface DutyRoster {
    id: number;
    duty_date: string;
    start_time: string;
    end_time: string;
}

export function SettingsPage() {
    const [activeTab, setActiveTab] = useState<'general' | 'assistant' | 'duty'>('general');
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [message, setMessage] = useState<{type: 'success'|'error', text: string} | null>(null);

    // Form State
    const [settings, setSettings] = useState<UserSettings>({
        pharmacy_address: '',
        public_phone: '',
        transfer_phone: '',
        sms_originator: '',
        assistant_name_custom: '',
        share_stock_info: true
    });

    // Nöbet State
    const [duties, setDuties] = useState<DutyRoster[]>([]);
    const [newDutyDate, setNewDutyDate] = useState('');

    // Verileri Çek
    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setIsLoading(true);
        try {
            const [userRes, dutyRes] = await Promise.all([
                axios.get('/api/user'),
                axios.get('/api/duty-rosters')
            ]);
            
            // Kullanıcı verilerini form'a doldur
            setSettings({
                pharmacy_address: userRes.data.pharmacy_address || '',
                public_phone: userRes.data.public_phone || '',
                transfer_phone: userRes.data.transfer_phone || '',
                sms_originator: userRes.data.sms_originator || '',
                assistant_name_custom: userRes.data.assistant_name_custom || 'Eczane Asistanı',
                share_stock_info: userRes.data.share_stock_info ?? true,
            });

            setDuties(Array.isArray(dutyRes.data) ? dutyRes.data : []);

        } catch (err) {
            console.error(err);
            setMessage({type: 'error', text: 'Ayarlar yüklenirken bir hata oluştu.'});
        } finally {
            setIsLoading(false);
        }
    };

    // Ayarları Kaydet
    const handleSaveSettings = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        setMessage(null);
        try {
            await axios.put('/api/settings/profile', settings);
            setMessage({type: 'success', text: 'Ayarlar başarıyla kaydedildi.'});
        } catch (err: any) {
            setMessage({type: 'error', text: 'Kaydetme hatası: ' + (err.response?.data?.message || 'Bilinmeyen hata')});
        } finally {
            setIsSaving(false);
        }
    };

    // Nöbet Ekle
    const handleAddDuty = async () => {
        if (!newDutyDate) return;
        try {
            const res = await axios.post('/api/duty-rosters', { duty_date: newDutyDate });
            setDuties([...duties, res.data].sort((a, b) => new Date(a.duty_date).getTime() - new Date(b.duty_date).getTime()));
            setNewDutyDate('');
        } catch (err: any) {
            alert('Nöbet eklenemedi: ' + (err.response?.data?.message || 'Hata'));
        }
    };

    // Nöbet Sil
    const handleDeleteDuty = async (id: number) => {
        if (!confirm('Bu nöbet kaydını silmek istediğinize emin misiniz?')) return;
        try {
            await axios.delete(`/api/duty-rosters/${id}`);
            setDuties(duties.filter(d => d.id !== id));
        } catch (err) {
            alert('Silme işlemi başarısız.');
        }
    };

    if (isLoading) return <div className="p-8 text-center"><Loader className="w-8 h-8 animate-spin mx-auto text-blue-500" /></div>;

    return (
        <div className="max-w-5xl mx-auto">
            <h1 className="text-3xl font-bold mb-8 flex items-center gap-3">
                <Building2 className="w-8 h-8" /> Eczane Ayarları & Asistan Yönetimi
            </h1>

            {/* --- SEKMELER --- */}
            <div className="flex border-b border-gray-700 mb-6">
                <button 
                    onClick={() => setActiveTab('general')}
                    className={`py-3 px-6 font-medium flex items-center gap-2 ${activeTab === 'general' ? 'border-b-2 border-blue-500 text-white' : 'text-gray-400 hover:text-gray-200'}`}
                >
                    <Building2 className="w-4 h-4" /> Kurumsal Bilgiler
                </button>
                <button 
                    onClick={() => setActiveTab('assistant')}
                    className={`py-3 px-6 font-medium flex items-center gap-2 ${activeTab === 'assistant' ? 'border-b-2 border-blue-500 text-white' : 'text-gray-400 hover:text-gray-200'}`}
                >
                    <MessageSquare className="w-4 h-4" /> Asistan & Gizlilik
                </button>
                <button 
                    onClick={() => setActiveTab('duty')}
                    className={`py-3 px-6 font-medium flex items-center gap-2 ${activeTab === 'duty' ? 'border-b-2 border-blue-500 text-white' : 'text-gray-400 hover:text-gray-200'}`}
                >
                    <Calendar className="w-4 h-4" /> Nöbet Çizelgesi
                </button>
            </div>

            {message && (
                <div className={`p-4 rounded-lg mb-6 flex items-center gap-3 ${message.type === 'success' ? 'bg-green-900/50 text-green-300 border border-green-700' : 'bg-red-900/50 text-red-300 border border-red-700'}`}>
                    <AlertCircle className="w-5 h-5" /> {message.text}
                </div>
            )}

            <form onSubmit={handleSaveSettings}>
                
                {/* --- SEKME 1: GENEL BİLGİLER --- */}
                <div className={activeTab === 'general' ? 'block' : 'hidden'}>
                    <div className="bg-gray-800 p-6 rounded-xl border border-gray-700 space-y-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">Eczane Tam Adresi (Asistan Tarif Edecek)</label>
                            <textarea 
                                rows={3}
                                className="w-full p-3 bg-gray-700 border border-gray-600 rounded text-white"
                                placeholder="Örn: Cumhuriyet Mah. Atatürk Cad. No:12 (Devlet Hastanesi Karşısı) Merkez/Denizli"
                                value={settings.pharmacy_address}
                                onChange={e => setSettings({...settings, pharmacy_address: e.target.value})}
                            />
                            <p className="text-xs text-gray-500 mt-1">Asistan, "Adresiniz nerede?" sorusuna buradaki metni okuyarak cevap verir.</p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">Halka Açık Telefon (Müşteriler İçin)</label>
                                <input 
                                    type="text" 
                                    className="w-full p-3 bg-gray-700 border border-gray-600 rounded text-white"
                                    placeholder="0258 123 45 67"
                                    value={settings.public_phone}
                                    onChange={e => setSettings({...settings, public_phone: e.target.value})}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">Aktarma Numarası (Acil Durumda Aranacak)</label>
                                <input 
                                    type="text" 
                                    className="w-full p-3 bg-gray-700 border border-gray-600 rounded text-white"
                                    placeholder="0533 123 45 67 (Eczacı Cep)"
                                    value={settings.transfer_phone}
                                    onChange={e => setSettings({...settings, transfer_phone: e.target.value})}
                                />
                                <p className="text-xs text-gray-500 mt-1">Asistan cevap veremediğinde veya "Eczacıyla görüşmek istiyorum" dendiğinde bu numara aranır.</p>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">SMS Başlığı (Originator)</label>
                            <input 
                                type="text" 
                                className="w-full p-3 bg-gray-700 border border-gray-600 rounded text-white"
                                placeholder="Örn: ARTUNECZ"
                                maxLength={11}
                                value={settings.sms_originator}
                                onChange={e => setSettings({...settings, sms_originator: e.target.value})}
                            />
                        </div>
                    </div>
                </div>

                {/* --- SEKME 2: ASİSTAN AYARLARI --- */}
                <div className={activeTab === 'assistant' ? 'block' : 'hidden'}>
                    <div className="bg-gray-800 p-6 rounded-xl border border-gray-700 space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">Asistanın Adı</label>
                                <input 
                                    type="text" 
                                    className="w-full p-3 bg-gray-700 border border-gray-600 rounded text-white"
                                    placeholder="Örn: Merve, Ece, Can"
                                    value={settings.assistant_name_custom}
                                    onChange={e => setSettings({...settings, assistant_name_custom: e.target.value})}
                                />
                                <p className="text-xs text-gray-500 mt-1">Telefonu açtığında "Merhaba ben eczanenizin asistanı [İsim]" diyecektir.</p>
                            </div>
                            
                            <div className="bg-gray-700/50 p-4 rounded-lg border border-gray-600 flex items-start gap-4">
                                <div className="p-2 bg-blue-900/50 rounded-lg text-blue-400">
                                    <ShieldCheck className="w-6 h-6" />
                                </div>
                                <div>
                                    <label className="flex items-center gap-2 font-medium text-white cursor-pointer mb-1">
                                        <input 
                                            type="checkbox" 
                                            className="w-5 h-5 rounded bg-gray-600 border-gray-500 text-blue-600 focus:ring-blue-500"
                                            checked={settings.share_stock_info}
                                            onChange={e => setSettings({...settings, share_stock_info: e.target.checked})}
                                        />
                                        Stok Bilgisi Telefonda Söylensin
                                    </label>
                                    <p className="text-xs text-gray-400">
                                        İşaretli değilse; asistan stokta ürün olsa bile "Stok durumu anlık değişiyor, numaranızı alayım size dönelim" der.
                                        <br/><span className="text-green-400">Stok verilerinizi korumak için kapatmanız önerilir.</span>
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* KAYDET BUTONU (Her iki sekme için de geçerli) */}
                {(activeTab === 'general' || activeTab === 'assistant') && (
                    <div className="mt-6 flex justify-end">
                        <button 
                            type="submit" 
                            disabled={isSaving}
                            className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-8 rounded-lg transition disabled:opacity-50"
                        >
                            {isSaving ? <Loader className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                            {isSaving ? 'Kaydediliyor...' : 'Ayarları Kaydet'}
                        </button>
                    </div>
                )}
            </form>

            {/* --- SEKME 3: NÖBET ÇİZELGESİ (Ayrı Yönetim) --- */}
            <div className={activeTab === 'duty' ? 'block' : 'hidden'}>
                <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
                    <div className="flex flex-wrap items-end gap-4 mb-8 border-b border-gray-700 pb-6">
                        <div className="flex-1">
                            <label className="block text-sm font-medium text-gray-300 mb-2">Nöbet Tarihi Ekle</label>
                            <input 
                                type="date" 
                                className="w-full p-3 bg-gray-700 border border-gray-600 rounded text-white"
                                value={newDutyDate}
                                onChange={e => setNewDutyDate(e.target.value)}
                            />
                        </div>
                        <button 
                            onClick={handleAddDuty}
                            disabled={!newDutyDate}
                            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <Plus className="w-5 h-5" /> Ekle
                        </button>
                    </div>

                    <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                        <Clock className="w-5 h-5 text-yellow-500" /> Planlanmış Nöbetler
                    </h3>

                    {duties.length === 0 ? (
                        <div className="text-center p-8 text-gray-500 bg-gray-900/50 rounded-lg border border-gray-700 border-dashed">
                            Henüz nöbet girişi yapılmamış.
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {duties.map(duty => (
                                <div key={duty.id} className="flex items-center justify-between p-4 bg-gray-700 rounded-lg border border-gray-600">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-red-900/50 text-red-200 rounded-lg font-bold text-center min-w-[60px]">
                                            <span className="block text-xs uppercase">{new Date(duty.duty_date).toLocaleDateString('tr-TR', {month: 'short'})}</span>
                                            <span className="block text-xl">{new Date(duty.duty_date).getDate()}</span>
                                        </div>
                                        <div>
                                            <p className="text-white font-medium">{new Date(duty.duty_date).toLocaleDateString('tr-TR', {weekday: 'long'})}</p>
                                            <p className="text-xs text-gray-400">19:00 - 09:00</p>
                                        </div>
                                    </div>
                                    <button 
                                        onClick={() => handleDeleteDuty(duty.id)}
                                        className="p-2 text-gray-400 hover:text-red-400 transition-colors"
                                        title="Nöbeti Sil"
                                    >
                                        <Trash className="w-5 h-5" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

        </div>
    );
}