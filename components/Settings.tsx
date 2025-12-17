import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useOutletContext } from 'react-router-dom';
import { 
    Save, Building2, Phone, MessageSquare, Calendar as CalendarIcon, 
    Clock, Trash, Plus, AlertCircle, Loader, ShieldCheck, Bot,
    ChevronLeft, ChevronRight, X, ToggleLeft, ToggleRight
} from 'lucide-react';

// --- TİPLER ---
interface User {
  vapi_assistant_id: string | null;
  vapi_report_assistant_id: string | null;
  vapi_campaign_assistant_id: string | null;
  vapi_appointment_assistant_id: string | null;
  pharmacy_address?: string;
  public_phone?: string;
  transfer_phone?: string;
  sms_originator?: string;
  assistant_name_custom?: string;
  share_stock_info?: boolean;
  working_hours?: WorkingHours; // YENİ
}

// Haftalık Saat Yapısı
interface DaySchedule {
    start: string;
    end: string;
    closed: boolean;
}

interface WorkingHours {
    monday: DaySchedule;
    tuesday: DaySchedule;
    wednesday: DaySchedule;
    thursday: DaySchedule;
    friday: DaySchedule;
    saturday: DaySchedule;
    sunday: DaySchedule;
}

interface VapiAssistant {
  id: string;
  name: string;
}

interface DutyRoster {
  id: number;
  duty_date: string;
  start_time: string;
  end_time: string;
}

type DashboardContext = {
  user: User | null;
}

// Varsayılan Saatler (TR Standardı)
const defaultSchedule: DaySchedule = { start: '09:00', end: '19:00', closed: false };
const defaultWorkingHours: WorkingHours = {
    monday: { ...defaultSchedule },
    tuesday: { ...defaultSchedule },
    wednesday: { ...defaultSchedule },
    thursday: { ...defaultSchedule },
    friday: { ...defaultSchedule },
    saturday: { start: '09:00', end: '13:00', closed: false },
    sunday: { start: '09:00', end: '19:00', closed: true },
};

const dayNames: { [key: string]: string } = {
    monday: 'Pazartesi',
    tuesday: 'Salı',
    wednesday: 'Çarşamba',
    thursday: 'Perşembe',
    friday: 'Cuma',
    saturday: 'Cumartesi',
    sunday: 'Pazar'
};

export function Settings() {
    const { user } = useOutletContext<DashboardContext>();
    
    // YENİ: 'hours' sekmesi eklendi
    const [activeTab, setActiveTab] = useState<'general' | 'hours' | 'assistants' | 'duty'>('general');
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [message, setMessage] = useState<{type: 'success'|'error', text: string} | null>(null);

    const [assistants, setAssistants] = useState<VapiAssistant[]>([]);
    
    // Form Verileri
    const [formData, setFormData] = useState({
        pharmacy_address: '',
        public_phone: '',
        transfer_phone: '',
        sms_originator: '',
        assistant_name_custom: '',
        share_stock_info: true,
        vapi_assistant_id: '',
        vapi_report_assistant_id: '',
        vapi_campaign_assistant_id: '',
        vapi_appointment_assistant_id: ''
    });

    // Çalışma Saatleri State'i
    const [workingHours, setWorkingHours] = useState<WorkingHours>(defaultWorkingHours);

    const [duties, setDuties] = useState<DutyRoster[]>([]);
    const [currentDate, setCurrentDate] = useState(new Date()); 
    const [newDutyDate, setNewDutyDate] = useState('');

    useEffect(() => {
        const fetchAllData = async () => {
            setIsLoading(true);
            try {
                const [userRes, assistantsRes, dutyRes] = await Promise.all([
                    axios.get('/api/user'),
                    axios.get('/api/vapi/assistants'),
                    axios.get('/api/duty-rosters')
                ]);

                const u = userRes.data;
                
                const rawAssistants = assistantsRes.data.data || assistantsRes.data;
                const assistantList = Array.isArray(rawAssistants) ? rawAssistants : [];
                setAssistants(assistantList);

                setFormData({
                    pharmacy_address: u.pharmacy_address || '',
                    public_phone: u.public_phone || '',
                    transfer_phone: u.transfer_phone || '',
                    sms_originator: u.sms_originator || '',
                    assistant_name_custom: u.assistant_name_custom || 'Eczane Asistanı',
                    share_stock_info: u.share_stock_info ?? true,
                    vapi_assistant_id: u.vapi_assistant_id || '',
                    vapi_report_assistant_id: u.vapi_report_assistant_id || '',
                    vapi_campaign_assistant_id: u.vapi_campaign_assistant_id || '',
                    vapi_appointment_assistant_id: u.vapi_appointment_assistant_id || ''
                });

                // Çalışma saatlerini yükle (Veritabanından gelen JSON veya Varsayılan)
                if (u.working_hours) {
                    // Eksik gün varsa varsayılanla birleştir
                    setWorkingHours({ ...defaultWorkingHours, ...u.working_hours });
                }

                setDuties(Array.isArray(dutyRes.data) ? dutyRes.data : []);

            } catch (err) {
                console.error(err);
                setMessage({type: 'error', text: 'Veriler yüklenirken bir hata oluştu.'});
            } finally {
                setIsLoading(false);
            }
        };

        fetchAllData();
    }, []);

    const handleSaveAll = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        setMessage(null);
        try {
            // Tüm veriyi tek pakette gönderiyoruz
            await axios.put('/api/settings/profile', {
                ...formData,
                working_hours: workingHours // YENİ: Saatleri de gönder
            });
            setMessage({type: 'success', text: 'Tüm ayarlar başarıyla kaydedildi.'});
        } catch (err: any) {
            setMessage({type: 'error', text: 'Kaydetme hatası: ' + (err.response?.data?.message || 'Bilinmeyen hata')});
        } finally {
            setIsSaving(false);
        }
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value
        }));
    };

    // Saat Değişikliklerini Yönet
    const handleHourChange = (day: keyof WorkingHours, field: keyof DaySchedule, value: any) => {
        setWorkingHours(prev => ({
            ...prev,
            [day]: {
                ...prev[day],
                [field]: value
            }
        }));
    };

    // --- TAKVİM MANTIĞI (AYNI KALDI) ---
    const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
    const getFirstDayOfMonth = (year: number, month: number) => {
        const day = new Date(year, month, 1).getDay();
        return day === 0 ? 6 : day - 1; 
    };
    const handlePrevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
    const handleNextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));

    const handleDateClick = async (day: number) => {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth() + 1; 
        const dateStr = `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
        const existingDuty = duties.find(d => d.duty_date === dateStr);

        if (existingDuty) {
            if(!confirm(`${dateStr} tarihindeki nöbeti silmek istiyor musunuz?`)) return;
            try {
                await axios.delete(`/api/duty-rosters/${existingDuty.id}`);
                setDuties(duties.filter(d => d.id !== existingDuty.id));
            } catch (err) { alert('Silinemedi.'); }
        } else {
            try {
                const res = await axios.post('/api/duty-rosters', { duty_date: dateStr });
                setDuties([...duties, res.data]);
            } catch (err: any) {
                alert('Eklenemedi: ' + err.response?.data?.message);
            }
        }
    };

    const renderCalendar = () => {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();
        const daysInMonth = getDaysInMonth(year, month);
        const firstDay = getFirstDayOfMonth(year, month);
        const todayStr = new Date().toISOString().split('T')[0];
        const blanks = Array(firstDay).fill(null);
        const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

        return (
            <div className="w-full">
                <div className="flex justify-between items-center mb-4 bg-gray-700 p-3 rounded-t-lg">
                    <button onClick={handlePrevMonth} className="p-1 hover:bg-gray-600 rounded"><ChevronLeft /></button>
                    <span className="font-bold text-lg capitalize">
                        {currentDate.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })}
                    </span>
                    <button onClick={handleNextMonth} className="p-1 hover:bg-gray-600 rounded"><ChevronRight /></button>
                </div>
                <div className="grid grid-cols-7 gap-1 mb-2 text-center text-xs text-gray-400 font-medium">
                    {['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map(d => <div key={d}>{d}</div>)}
                </div>
                <div className="grid grid-cols-7 gap-2">
                    {blanks.map((_, i) => <div key={`blank-${i}`} className="h-12"></div>)}
                    {days.map(day => {
                        const dateStr = `${year}-${(month + 1).toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
                        const isDuty = duties.some(d => d.duty_date === dateStr);
                        const isToday = dateStr === todayStr;
                        return (
                            <button
                                key={day}
                                onClick={() => handleDateClick(day)}
                                className={`
                                    h-14 rounded-lg flex flex-col items-center justify-center relative transition-all
                                    ${isDuty 
                                        ? 'bg-green-600 text-white hover:bg-green-700 shadow-lg border border-green-500' 
                                        : 'bg-gray-800 text-gray-300 hover:bg-gray-700 border border-gray-700'}
                                    ${isToday ? 'ring-2 ring-blue-500' : ''}
                                `}
                            >
                                <span className="text-sm font-bold">{day}</span>
                                {isDuty && <span className="text-[10px] mt-1 bg-green-800 px-1.5 rounded text-green-200">Nöbetçi</span>}
                            </button>
                        );
                    })}
                </div>
            </div>
        );
    };

    if (isLoading) return <div className="p-8 text-center"><Loader className="w-10 h-10 animate-spin mx-auto text-blue-500" /></div>;

    return (
        <div className="max-w-5xl mx-auto">
            <h1 className="text-3xl font-bold mb-8 flex items-center gap-3">
                <Bot className="w-8 h-8" /> Eczane & Asistan Yönetim Merkezi
            </h1>

            {message && (
                <div className={`p-4 rounded-lg mb-6 flex items-center gap-3 ${message.type === 'success' ? 'bg-green-900/50 text-green-300 border border-green-700' : 'bg-red-900/50 text-red-300 border border-red-700'}`}>
                    <AlertCircle className="w-5 h-5" /> {message.text}
                </div>
            )}

            <div className="flex border-b border-gray-700 mb-6 overflow-x-auto">
                <button onClick={() => setActiveTab('general')} className={`py-3 px-6 font-medium flex items-center gap-2 whitespace-nowrap ${activeTab === 'general' ? 'border-b-2 border-blue-500 text-white' : 'text-gray-400 hover:text-gray-200'}`}><Building2 className="w-4 h-4" /> Kurumsal Bilgiler</button>
                {/* YENİ TAB */}
                <button onClick={() => setActiveTab('hours')} className={`py-3 px-6 font-medium flex items-center gap-2 whitespace-nowrap ${activeTab === 'hours' ? 'border-b-2 border-blue-500 text-white' : 'text-gray-400 hover:text-gray-200'}`}><Clock className="w-4 h-4" /> Çalışma Saatleri</button>
                <button onClick={() => setActiveTab('assistants')} className={`py-3 px-6 font-medium flex items-center gap-2 whitespace-nowrap ${activeTab === 'assistants' ? 'border-b-2 border-blue-500 text-white' : 'text-gray-400 hover:text-gray-200'}`}><MessageSquare className="w-4 h-4" /> Asistan & Davranış</button>
                <button onClick={() => setActiveTab('duty')} className={`py-3 px-6 font-medium flex items-center gap-2 whitespace-nowrap ${activeTab === 'duty' ? 'border-b-2 border-blue-500 text-white' : 'text-gray-400 hover:text-gray-200'}`}><CalendarIcon className="w-4 h-4" /> Nöbet Çizelgesi</button>
            </div>

            <form onSubmit={handleSaveAll}>
                
                {/* SEKME 1: GENEL (Aynı) */}
                <div className={activeTab === 'general' ? 'block' : 'hidden'}>
                    <div className="bg-gray-800 p-6 rounded-xl border border-gray-700 space-y-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">Eczane Tam Adresi</label>
                            <textarea name="pharmacy_address" rows={3} className="w-full p-3 bg-gray-700 border border-gray-600 rounded text-white" value={formData.pharmacy_address} onChange={handleInputChange} />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div><label className="block text-sm font-medium text-gray-300 mb-2">Halka Açık Telefon</label><input type="text" name="public_phone" className="w-full p-3 bg-gray-700 border border-gray-600 rounded text-white" value={formData.public_phone} onChange={handleInputChange} /></div>
                            <div><label className="block text-sm font-medium text-gray-300 mb-2">Aktarma Numarası</label><input type="text" name="transfer_phone" className="w-full p-3 bg-gray-700 border border-gray-600 rounded text-white" value={formData.transfer_phone} onChange={handleInputChange} /></div>
                        </div>
                        <div><label className="block text-sm font-medium text-gray-300 mb-2">SMS Başlığı</label><input type="text" name="sms_originator" className="w-full p-3 bg-gray-700 border border-gray-600 rounded text-white" value={formData.sms_originator} onChange={handleInputChange} /></div>
                    </div>
                </div>

                {/* SEKME 2: ÇALIŞMA SAATLERİ (YENİ) */}
                <div className={activeTab === 'hours' ? 'block' : 'hidden'}>
                    <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
                        <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
                            <Clock className="w-5 h-5 text-blue-400" /> Haftalık Çalışma Programı
                        </h3>
                        <div className="space-y-4">
                            {Object.entries(dayNames).map(([key, label]) => {
                                const dayKey = key as keyof WorkingHours;
                                const schedule = workingHours[dayKey];
                                
                                return (
                                    <div key={key} className="flex items-center justify-between bg-gray-700/50 p-3 rounded-lg border border-gray-600">
                                        <div className="w-32 font-medium text-white">{label}</div>
                                        
                                        {schedule.closed ? (
                                            <div className="flex-1 text-center text-red-400 font-medium">KAPALI</div>
                                        ) : (
                                            <div className="flex items-center gap-3">
                                                <input 
                                                    type="time" 
                                                    value={schedule.start} 
                                                    onChange={(e) => handleHourChange(dayKey, 'start', e.target.value)}
                                                    className="bg-gray-800 text-white p-2 rounded border border-gray-500 w-32"
                                                />
                                                <span className="text-gray-400">-</span>
                                                <input 
                                                    type="time" 
                                                    value={schedule.end} 
                                                    onChange={(e) => handleHourChange(dayKey, 'end', e.target.value)}
                                                    className="bg-gray-800 text-white p-2 rounded border border-gray-500 w-32"
                                                />
                                            </div>
                                        )}

                                        <div className="ml-6">
                                            <button
                                                type="button"
                                                onClick={() => handleHourChange(dayKey, 'closed', !schedule.closed)}
                                                className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${schedule.closed ? 'bg-red-900/50 text-red-200 border border-red-700' : 'bg-green-900/50 text-green-200 border border-green-700'}`}
                                            >
                                                {schedule.closed ? <ToggleLeft className="w-4 h-4" /> : <ToggleRight className="w-4 h-4" />}
                                                {schedule.closed ? 'Kapalı' : 'Açık'}
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                        <p className="text-xs text-gray-400 mt-4">
                            * Sesli asistan, nöbetçi olmadığınız günlerde bu saatlere bakarak "Açığız" veya "Kapalıyız" cevabı verir.
                        </p>
                    </div>
                </div>

                {/* SEKME 3: ASİSTANLAR (Aynı) */}
                <div className={activeTab === 'assistants' ? 'block' : 'hidden'}>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="bg-gray-800 p-6 rounded-xl border border-gray-700 space-y-5">
                            <h3 className="text-lg font-semibold text-white border-b border-gray-700 pb-2">Asistan Görev Atamaları</h3>
                            <div><label className="block text-sm font-medium text-gray-400 mb-1">Gelen Çağrı Asistanı</label><select name="vapi_assistant_id" value={formData.vapi_assistant_id} onChange={handleInputChange} className="w-full bg-gray-700 text-white p-2 rounded border border-gray-600"><option value="">Seçiniz...</option>{assistants.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
                            <div><label className="block text-sm font-medium text-gray-400 mb-1">Rapor Takip Asistanı</label><select name="vapi_report_assistant_id" value={formData.vapi_report_assistant_id} onChange={handleInputChange} className="w-full bg-gray-700 text-white p-2 rounded border border-gray-600"><option value="">Seçiniz...</option>{assistants.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
                            <div><label className="block text-sm font-medium text-gray-400 mb-1">Kampanya Asistanı</label><select name="vapi_campaign_assistant_id" value={formData.vapi_campaign_assistant_id} onChange={handleInputChange} className="w-full bg-gray-700 text-white p-2 rounded border border-gray-600"><option value="">Seçiniz...</option>{assistants.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
                            <div><label className="block text-sm font-medium text-gray-400 mb-1">Randevu Teyit Asistanı</label><select name="vapi_appointment_assistant_id" value={formData.vapi_appointment_assistant_id} onChange={handleInputChange} className="w-full bg-gray-700 text-white p-2 rounded border border-gray-600"><option value="">Seçiniz...</option>{assistants.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
                        </div>
                        <div className="bg-gray-800 p-6 rounded-xl border border-gray-700 space-y-6">
                            <h3 className="text-lg font-semibold text-white border-b border-gray-700 pb-2">Asistan Davranışı</h3>
                            <div><label className="block text-sm font-medium text-gray-300 mb-2">Asistanın Adı</label><input type="text" name="assistant_name_custom" className="w-full p-3 bg-gray-700 border border-gray-600 rounded text-white" value={formData.assistant_name_custom} onChange={handleInputChange} /></div>
                            <div className="bg-gray-700/50 p-4 rounded-lg border border-gray-600 flex items-start gap-4">
                                <div className="p-2 bg-blue-900/50 rounded-lg text-blue-400"><ShieldCheck className="w-6 h-6" /></div>
                                <div>
                                    <label className="flex items-center gap-2 font-medium text-white cursor-pointer mb-1"><input type="checkbox" name="share_stock_info" className="w-5 h-5 rounded bg-gray-600 border-gray-500 text-blue-600 focus:ring-blue-500" checked={formData.share_stock_info} onChange={handleInputChange} />Stok Bilgisi Telefonda Söylensin</label>
                                    <p className="text-xs text-gray-400">İşaretli değilse, stokta olsa bile "Stok durumu anlık değişiyor" cevabı verilir.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* KAYDET BUTONU (İlk 3 sekme için) */}
                {activeTab !== 'duty' && (
                    <div className="mt-6 flex justify-end">
                        <button type="submit" disabled={isSaving} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-lg transition disabled:opacity-50 shadow-lg">
                            {isSaving ? <Loader className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                            {isSaving ? 'Kaydediliyor...' : 'Tüm Ayarları Kaydet'}
                        </button>
                    </div>
                )}
            </form>

            {/* SEKME 4: NÖBET (Ayrı Yönetim) */}
            <div className={activeTab === 'duty' ? 'block' : 'hidden'}>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 bg-gray-800 p-6 rounded-xl border border-gray-700">
                        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2"><CalendarIcon className="w-5 h-5 text-blue-400" /> Nöbet Takvimi</h3>
                        <p className="text-sm text-gray-400 mb-4">Nöbet eklemek veya silmek için takvimdeki günlerin üzerine tıklayın.</p>
                        {renderCalendar()}
                    </div>
                    <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
                        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2"><Clock className="w-5 h-5 text-yellow-500" /> Yaklaşan Nöbetler</h3>
                        {duties.length === 0 ? (<div className="text-center p-8 text-gray-500 border border-gray-700 border-dashed rounded-lg">Planlanmış nöbet yok.</div>) : (
                            <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
                                {duties.map(duty => (
                                    <div key={duty.id} className="flex items-center justify-between p-3 bg-gray-700/50 rounded-lg border border-gray-600">
                                        <div className="flex items-center gap-3">
                                            <div className="text-center"><div className="text-xs text-gray-400">{new Date(duty.duty_date).toLocaleDateString('tr-TR', {month:'short'})}</div><div className="text-lg font-bold text-white">{new Date(duty.duty_date).getDate()}</div></div>
                                            <div className="h-8 w-px bg-gray-600"></div>
                                            <div><div className="text-sm font-medium text-white">{new Date(duty.duty_date).toLocaleDateString('tr-TR', {weekday:'long'})}</div><div className="text-xs text-gray-400">19:00 - 09:00</div></div>
                                        </div>
                                        <button onClick={() => handleDateClick(new Date(duty.duty_date).getDate())} className="text-gray-400 hover:text-red-400 p-1"><X className="w-4 h-4" /></button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}