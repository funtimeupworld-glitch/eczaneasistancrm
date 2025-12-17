// src/components/CalendarPage.tsx

import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { useOutletContext } from 'react-router-dom';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import trLocale from '@fullcalendar/core/locales/tr'; 
import { 
    AlertCircle, Calendar as CalendarIcon, Loader, Plus, X, Save, User, UserPlus, 
    UsersRound, Stethoscope, Trash, Filter, PhoneOutgoing // <-- GÜNCELLENDİ (Aşama 3): Arama ikonu eklendi
} from 'lucide-react'; 
// @ts-ignore (Eğer ReportUploadModal import hatası alıyorsanız, bu satırı kullanın veya import'u silin)
// import { ReportUploadModal } from './ReportUploadModal'; 

// --- INTERFACE'LER (TANIMLAR) ---
interface UserInterface { name: string; email: string; }
interface CreditData { remaining_minutes: number; }
type DashboardContext = { user: UserInterface | null; creditData: CreditData | null; }

interface Lead {
    id: number;
    name: string;
    phone: string | null;
}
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
    staff: Staff[]; 
}
interface Appointment {
    id: number;
    lead_id: number | null;
    service_id: number | null; 
    staff_id: number | null;
    staff_type: string; 
    patient_name: string;
    start_time: string;
    end_time: string;
    notes: string;
    status: string; 
    lead: Lead | null;
    staff: Staff | null;
}
interface CalendarEvent {
    id: string;
    title: string;
    start: string; 
    end: string;   
    allDay: boolean;
    extendedProps: {
      appointmentData: Appointment; 
    };
    backgroundColor: string; 
    borderColor: string;     
    className: string;       
}
type ModalState = { 
    isOpen: boolean; 
    mode: 'create' | 'edit'; 
    selectedAppointment: Appointment | null; 
    start?: Date; 
    end?: Date; 
}

const defaultFormData = {
    service_id: '', 
    staff_id: '',
    start_time: '',
    end_time: '',
    notes: ''
};

const getEventStyle = (app: Appointment) => {
    // 1. ÖZEL KURAL: Eğer randevu Vapi (Sesli Asistan) tarafından alındıysa ve henüz sonuçlanmadıysa TURUNCU yap.
    // (Notlar içinde 'Vapi' kelimesi geçiyorsa ve durum 'confirmed' veya 'cancelled' değilse)
    if (app.notes && app.notes.includes('Vapi') && app.status !== 'confirmed' && app.status !== 'cancelled') {
        return {
            backgroundColor: '#f59e0b', // Amber-500 (Turuncu)
            borderColor: '#d97706',   // Amber-600
            className: 'cursor-pointer hover:opacity-80 transition-opacity'
        };
    }

    // 2. Standart Durumlar
    switch (app.status) {
        case 'pending': 
            return {
                backgroundColor: '#f59e0b', // Turuncu
                borderColor: '#d97706',
                className: 'cursor-pointer hover:opacity-80 transition-opacity'
            };
        case 'confirmed': 
            return {
                backgroundColor: '#10b981', // Yeşil
                borderColor: '#059669',
                className: 'cursor-pointer hover:opacity-80 transition-opacity'
            };
        case 'cancelled': 
            return {
                backgroundColor: '#6b7280', // Gri
                borderColor: '#4b5563',
                className: 'cursor-pointer hover:opacity-80 transition-opacity line-through'
            };
        case 'scheduled': 
        default:
            return {
                backgroundColor: '#3b82f6', // Mavi (Manuel)
                borderColor: '#2563eb',
                className: 'cursor-pointer hover:opacity-80 transition-opacity'
            };
    }
};

export function CalendarPage() {
    const { user } = useOutletContext<DashboardContext>();
    
    // --- STATE'LER ---
    const [events, setEvents] = useState<CalendarEvent[]>([]);
    const [leads, setLeads] = useState<Lead[]>([]);
    const [allStaff, setAllStaff] = useState<Staff[]>([]);
    const [services, setServices] = useState<Service[]>([]); 
    const [filterStaffType, setFilterStaffType] = useState('all');
    const [filterStaffId, setFilterStaffId] = useState('all');
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [modal, setModal] = useState<ModalState>({ isOpen: false, mode: 'create', selectedAppointment: null });
    
    const [isSaving, setIsSaving] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false); // Silme butonu için
    const [isTriggeringCall, setIsTriggeringCall] = useState(false); // Teyit butonu için
    
    const [modalError, setModalError] = useState<string | null>(null);
    const [modalSuccess, setModalSuccess] = useState<string | null>(null); // Başarı mesajı
    
    const [selectedLeadId, setSelectedLeadId] = useState<string>('');
    const [formData, setFormData] = useState(defaultFormData);

    const createEventTitle = (app: Appointment): string => {
        const patient = app.patient_name || 'Bilinmeyen Müşteri';
        const staffInfo = app.staff ? app.staff.name : `(${app.staff_type})`;
        
        let prefix = '';
        if (app.status === 'pending') prefix = '[ONAY BEKLİYOR] ';
        if (app.status === 'confirmed') prefix = '[ONAYLANDI] ';
        if (app.status === 'cancelled') prefix = '[İPTAL EDİLDİ] ';
        
        return `${prefix}${patient} - ${staffInfo}`;
    };

    // --- VERİ ÇEKME ---
    useEffect(() => {
        if (!user) return;
        const fetchData = async () => {
            setIsLoading(true);
            setError(null);
            
            const apiParams = { 
                staff_id: filterStaffId,
                service_id: filterStaffType 
            };

            try {
                const [appointmentsRes, leadsRes, staffRes, servicesRes] = await Promise.all([
                    axios.get('/api/appointments', { params: apiParams }),
                    axios.get('/api/leads'),
                    axios.get('/api/staff'),
                    axios.get('/api/services') 
                ]);

                if (Array.isArray(appointmentsRes.data)) {
                    const mappedEvents = appointmentsRes.data.map((app: Appointment) => {
                        const style = getEventStyle(app); 
                        return {
                            id: app.id.toString(),
                            title: createEventTitle(app), 
                            start: app.start_time,
                            end: app.end_time,
                            allDay: false,
                            extendedProps: { appointmentData: app },
                            ...style 
                        };
                    });
                    setEvents(mappedEvents);
                } else { setEvents([]); }
                
                if (Array.isArray(leadsRes.data)) setLeads(leadsRes.data); else setLeads([]);
                if (Array.isArray(staffRes.data)) setAllStaff(staffRes.data); else setAllStaff([]);
                if (Array.isArray(servicesRes.data)) setServices(servicesRes.data); else setServices([]);

            } catch (err: any) {
                console.error("Veri çekilemedi:", err);
                const apiError = err.response?.data?.error || 'Randevu veya müşteri verisi çekilemedi.';
                setError(apiError);
            } finally {
                setIsLoading(false);
            }
        };
        fetchData();
    }, [user, filterStaffId, filterStaffType]); 

    // --- DİNAMİK PERSONEL FİLTRELEME ---
    const filteredStaffForModal = useMemo(() => {
        const activeStaff = allStaff.filter(s => s.is_active);
        if (!formData.service_id) {
            return activeStaff;
        }
        const selectedService = services.find(s => s.id.toString() === formData.service_id);
        if (!selectedService || selectedService.staff.length === 0) {
            return activeStaff;
        }
        const serviceStaffIds = new Set(selectedService.staff.map(s => s.id));
        return activeStaff.filter(s => serviceStaffIds.has(s.id));
    }, [formData.service_id, services, allStaff]);


    // --- (Aşama 1) Randevuya Tıklama ---
    const handleEventClick = (clickInfo: any) => {
        const eventData = clickInfo.event as CalendarEvent;
        const app = eventData.extendedProps.appointmentData;

        setModal({
            isOpen: true,
            mode: 'edit',
            selectedAppointment: app,
        });

        setSelectedLeadId(app.lead_id ? app.lead_id.toString() : '');
        setFormData({
            service_id: app.service_id ? app.service_id.toString() : '',
            staff_id: app.staff_id ? app.staff_id.toString() : '',
            start_time: formatDateTimeLocal(new Date(app.start_time)),
            end_time: formatDateTimeLocal(new Date(app.end_time)),
            notes: app.notes || ''
        });
        setModalError(null);
        setModalSuccess(null); 
    };

    // --- (Aşama 1) Tarih Seçme ---
    const handleDateSelect = (selectInfo: any) => {
        setModal({
            isOpen: true,
            mode: 'create',
            selectedAppointment: null,
            start: selectInfo.start,
            end: selectInfo.end
        });

        setFormData({
            ...defaultFormData,
            start_time: formatDateTimeLocal(selectInfo.start),
            end_time: formatDateTimeLocal(selectInfo.end),
        });
        setSelectedLeadId(leads.length > 0 ? leads[0].id.toString() : '');
        setModalError(null);
        setModalSuccess(null);
    };
    
    // --- (Aşama 1) Modalı Kapatma ---
    const handleCloseModal = () => {
        setModal({ isOpen: false, mode: 'create', selectedAppointment: null });
        setFormData(defaultFormData); 
        setSelectedLeadId(''); 
        setModalError(null); 
        setModalSuccess(null);
    };
    
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        if (name === 'service_id') {
            setFormData(prev => ({ ...prev, staff_id: '' }));
        }
    };
    
    // --- (Aşama 1) RANDEVU KAYDETME (Oluşturma ve Güncelleme) ---
    const handleSaveAppointment = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        setModalError(null);
        setModalSuccess(null);

        try {
            if (!selectedLeadId || !formData.service_id) {
                setModalError("Lütfen bir müşteri ve işlem türü seçiniz.");
                setIsSaving(false);
                return;
            }

            const selectedLead = leads.find(l => l.id.toString() === selectedLeadId);
            const selectedService = services.find(s => s.id.toString() === formData.service_id);
            
            const payload = {
                lead_id: selectedLeadId,
                patient_name: selectedLead ? selectedLead.name : 'Ziyaretçi', 
                service_id: formData.service_id, 
                staff_type: selectedService ? selectedService.name : 'Diger', 
                staff_id: formData.staff_id || null, 
                start_time: formData.start_time,
                end_time: formData.end_time,
                notes: formData.notes
            };

            if (modal.mode === 'edit' && modal.selectedAppointment) {
                // --- GÜNCELLEME (PUT) ---
                const response = await axios.put(`/api/appointments/${modal.selectedAppointment.id}`, payload);
                const updatedAppointment: Appointment = response.data; 
                
                setEvents(prevEvents => prevEvents.map(event => {
                    if (event.id === updatedAppointment.id.toString()) {
                        const style = getEventStyle(updatedAppointment); 
                        return {
                            id: updatedAppointment.id.toString(),
                            title: createEventTitle(updatedAppointment), 
                            start: updatedAppointment.start_time,
                            end: updatedAppointment.end_time,
                            allDay: false,
                            extendedProps: { appointmentData: updatedAppointment },
                            ...style 
                        };
                    }
                    return event;
                }));

            } else {
                // --- YENİ OLUŞTURMA (POST) ---
                const response = await axios.post('/api/appointments', payload);
                const savedAppointment: Appointment = response.data; 
                
                const style = getEventStyle(savedAppointment); 
                const newEvent: CalendarEvent = {
                     id: savedAppointment.id.toString(),
                     title: createEventTitle(savedAppointment), 
                     start: savedAppointment.start_time,
                     end: savedAppointment.end_time,
                     allDay: false,
                     extendedProps: {
                        appointmentData: savedAppointment
                     },
                     ...style 
                };
                setEvents([...events, newEvent]);
            }

            handleCloseModal();

        } catch (err: any) {
            console.error(err);
            const errorMsg = err.response?.data?.errors
                ? Object.values(err.response.data.errors).join(' ')
                : (err.response?.data?.message || 'İşlem kaydedilemedi. Lütfen tüm alanları kontrol edin.');
            setModalError(errorMsg);
        } finally {
            setIsSaving(false);
        }
    };

    // --- (Aşama 1) Randevu İptal Etme ---
    const handleDeleteAppointment = async () => {
        if (modal.mode !== 'edit' || !modal.selectedAppointment) return;

        if (!confirm("Bu randevuyu iptal etmek istediğinizden emin misiniz? Bu işlem geri alınamaz.")) {
            return;
        }

        setIsDeleting(true);
        setModalError(null);
        setModalSuccess(null);
        try {
            await axios.delete(`/api/appointments/${modal.selectedAppointment.id}`);
            
            setEvents(prevEvents => prevEvents.filter(event => 
                event.id !== modal.selectedAppointment!.id.toString()
            ));

            handleCloseModal(); 

        } catch (err: any) {
            console.error(err);
            const errorMsg = err.response?.data?.message || 'Randevu iptal edilirken bir hata oluştu.';
            setModalError(errorMsg);
        } finally {
            setIsDeleting(false);
        }
    };
    
    // --- YENİ (Aşama 3): Sesli Teyit Aramasını Tetikleme ---
    const handleTriggerConfirmation = async () => {
        if (modal.mode !== 'edit' || !modal.selectedAppointment) return;

        setIsTriggeringCall(true);
        setModalError(null);
        setModalSuccess(null);
        try {
            // Yeni rotayı çağır
            const response = await axios.post(`/api/appointments/${modal.selectedAppointment.id}/trigger-confirmation`);
            
            setModalSuccess(response.data.message || 'Sesli teyit araması başarıyla başlatıldı.');
            
            // (İsteğe bağlı) Teyit araması başlayınca randevunun durumunu ve rengini
            // sayfayı yenilemeden güncelleyebiliriz, ancak şimdilik buna gerek yok.
            // Eczacı, arama bitince sonucu görmek için sayfayı yenileyebilir.

        } catch (err: any) {
            console.error(err);
            const errorMsg = err.response?.data?.error || 'Teyit araması başlatılırken bir hata oluştu.';
            setModalError(errorMsg);
        } finally {
            setIsTriggeringCall(false);
        }
    };
    
    
    const formatDateTimeLocal = (date: Date) => {
        const offset = date.getTimezoneOffset() * 60000;
        const localISOTime = (new Date(date.getTime() - offset)).toISOString().slice(0, 16);
        return localISOTime;
    };


    return (
        <div>
            {/* ... (Başlık ve Hata Alanı Aynı) ... */}
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-bold flex items-center gap-3">
                    <CalendarIcon className="w-7 h-7" />
                    Randevu Takvimi
                </h1>
                <button
                    onClick={() => handleDateSelect({ start: new Date(), end: new Date(Date.now() + 30*60000) })}
                    disabled={isLoading}
                    className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg transition duration-200"
                >
                    <Plus className="w-5 h-5" />
                    Manuel Randevu Ekle
                </button>
            </div>
            {error && (
                <div className="bg-red-900/50 border border-red-700 text-red-300 p-4 rounded-lg flex items-start gap-3 mb-6">
                  <AlertCircle className="w-6 h-6 flex-shrink-0 mt-1" />
                  <p>{error}</p>
                </div>
            )}
            
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="md:col-span-1 space-y-6">
                    {/* --- FİLTRELEME (Aynı) --- */}
                    <div>
                        <h3 className="text-lg font-semibold mb-3">Filtrele</h3>
                        <div className="mb-4">
                            <label htmlFor="service_id_filter" className="block text-sm font-medium text-gray-400 mb-2">İşlem Türüne Göre</label>
                            <select 
                                id="service_id_filter"
                                value={filterStaffType} 
                                onChange={(e) => setFilterStaffType(e.target.value)} 
                                className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white"
                            >
                                <option value="all">Tüm İşlemler</option>
                                {services.map(service => (
                                    <option key={service.id} value={service.id}>{service.name}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="staff_id_filter" className="block text-sm font-medium text-gray-400 mb-2">Personele Göre</label>
                            <select 
                                id="staff_id_filter"
                                value={filterStaffId}
                                onChange={(e) => setFilterStaffId(e.target.value)}
                                className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white"
                            >
                                <option value="all">Tüm Personeller</option>
                                {allStaff.map(staff => (
                                    <option key={staff.id} value={staff.id} className={!staff.is_active ? 'text-gray-500' : ''}>
                                        {staff.name} ({staff.branch}) {!staff.is_active ? '[Pasif]' : ''}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* --- GÜNCELLENDİ (Aşama 3): Metin Değişikliği --- */}
                    <div>
                        <h3 className="text-lg font-semibold mb-3">Durum Rehberi</h3>
                        <div className="space-y-2 text-sm">
                            <div className="flex items-center gap-2">
                                <div className="w-4 h-4 rounded-full bg-blue-500 border border-blue-600"></div>
                                <span className="text-gray-300">Onaylandı / Manuel</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="w-4 h-4 rounded-full bg-amber-500 border border-amber-600"></div>
                                {/* METİN DEĞİŞİKLİĞİ (VAPI -> Sesli Asistan) */}
                                <span className="text-gray-300">Onay Bekliyor (Sesli Asistan)</span>
                            </div>
                             <div className="flex items-center gap-2">
                                <div className="w-4 h-4 rounded-full bg-emerald-500 border border-emerald-600"></div>
                                {/* METİN DEĞİŞİKLİĞİ (Aşama 3 kaldırıldı) */}
                                <span className="text-gray-300">Teyit Edildi</span>
                            </div>
                             <div className="flex items-center gap-2">
                                <div className="w-4 h-4 rounded-full bg-gray-500 border border-gray-600 line-through"></div>
                                {/* METİN DEĞİŞİKLİĞİ (Aşama 3 kaldırıldı) */}
                                <span className="text-gray-300">İptal Edildi</span>
                            </div>
                        </div>
                    </div>

                    <div className="hidden"> 
                        <h3 className="text-lg font-semibold mb-3">Randevu Detayı</h3>
                        <div className="p-4 bg-gray-800 rounded-lg border border-gray-700 min-h-[100px]">
                        </div>
                    </div>
                </div>
                
                {/* --- TAKVİM (Aynı) --- */}
                <div className="md:col-span-3 bg-gray-800 p-6 rounded-lg border border-gray-700">
                    {isLoading ? (
                        <div className="flex items-center justify-center h-96">
                            <Loader className="w-8 h-8 animate-spin text-blue-500" />
                        </div>
                    ) : (
                        <FullCalendar
                            plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
                            initialView="timeGridWeek"
                            headerToolbar={{
                                left: 'prev,next today',
                                center: 'title',
                                right: 'dayGridMonth,timeGridWeek,timeGridDay'
                            }}
                            events={events} 
                            locale={trLocale} 
                            selectable={true}
                            selectMirror={true}
                            dayMaxEvents={true}
                            select={handleDateSelect}
                            eventClick={handleEventClick} 
                        />
                    )}
                </div>
            </div>

            {/* --- MODAL (GÜNCELLENDİ - Aşama 3) --- */}
            {modal.isOpen && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-gray-800 rounded-2xl shadow-2xl w-full max-w-lg border border-gray-700">
                        <div className="flex items-center justify-between p-6 border-b border-gray-700">
                            <h3 className="font-bold text-white text-xl">
                                {modal.mode === 'edit' ? 'Randevuyu Düzenle' : 'Manuel Randevu Oluştur'}
                            </h3>
                            <button onClick={handleCloseModal} className="text-gray-400 hover:text-white"><X className="w-5 h-5" /></button>
                        </div>
                        
                        <form onSubmit={handleSaveAppointment} className="p-6 space-y-4">
                            {modalError && (
                                <div className="bg-red-900/50 text-red-300 p-3 rounded-lg text-sm flex gap-2">
                                    <AlertCircle className="w-5 h-5" /> {modalError}
                                </div>
                            )}
                            {/* YENİ (Aşama 3): Başarı Mesajı (Teyit araması için) */}
                            {modalSuccess && (
                                <div className="bg-green-900/50 text-green-300 p-3 rounded-lg text-sm flex gap-2">
                                    <AlertCircle className="w-5 h-5" /> {modalSuccess}
                                </div>
                            )}

                            <div>
                                <label htmlFor="lead_id" className="block text-sm font-medium text-gray-300 mb-2">Müşteri Ara</label>
                                <div className="relative">
                                    <UserPlus className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                                    <select 
                                        name="lead_id" 
                                        id="lead_id" 
                                        value={selectedLeadId}
                                        onChange={(e) => setSelectedLeadId(e.target.value)}
                                        required 
                                        className="w-full bg-gray-700 text-white rounded-xl pl-11 pr-4 py-3 border border-gray-600 focus:ring-blue-500"
                                    >
                                        <option value="" disabled>Lütfen bir müşteri seçin...</option>
                                        {leads.map(lead => (
                                            <option key={lead.id} value={lead.id}>
                                                {lead.name} ({lead.phone || 'Telefon Yok'})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                            
                            <div>
                                <label htmlFor="service_id" className="block text-sm font-medium text-gray-300 mb-2">İşlem Türü</label>
                                <div className="relative">
                                    <Stethoscope className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                                    <select 
                                        name="service_id" 
                                        id="service_id" 
                                        value={formData.service_id}
                                        onChange={handleChange}
                                        required 
                                        className="w-full bg-gray-700 text-white rounded-xl pl-11 pr-4 py-3 border border-gray-600 focus:ring-blue-500"
                                    >
                                        <option value="" disabled>İşlem türü seçin...</option>
                                        {services.map(service => (
                                            <option key={service.id} value={service.id}>
                                                {service.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label htmlFor="staff_id" className="block text-sm font-medium text-gray-300 mb-2">Atanacak Personel (İsteğe bağlı)</label>
                                <div className="relative">
                                    <UsersRound className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                                    <select 
                                        name="staff_id" 
                                        id="staff_id" 
                                        value={formData.staff_id}
                                        onChange={handleChange}
                                        className="w-full bg-gray-700 text-white rounded-xl pl-11 pr-4 py-3 border border-gray-600 focus:ring-blue-500"
                                    >
                                        <option value="">Personele Atama (Genel)</option>
                                        {filteredStaffForModal.map(staff => (
                                            <option key={staff.id} value={staff.id}>
                                                {staff.name} ({staff.branch})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label htmlFor="start_time" className="block text-sm font-medium text-gray-300 mb-2">Başlangıç</label>
                                    <input type="datetime-local" name="start_time" id="start_time" value={formData.start_time} onChange={handleChange} required className="w-full bg-gray-700 text-white rounded-xl px-4 py-3 border border-gray-600 focus:ring-blue-500" />
                                </div>
                                <div>
                                    <label htmlFor="end_time" className="block text-sm font-medium text-gray-300 mb-2">Bitiş</label>
                                    <input type="datetime-local" name="end_time" id="end_time" value={formData.end_time} onChange={handleChange} required className="w-full bg-gray-700 text-white rounded-xl px-4 py-3 border border-gray-600 focus:ring-blue-500" />
                                </div>
                            </div>
                            <div>
                                <label htmlFor="notes" className="block text-sm font-medium text-gray-300 mb-2">Randevu Notu</label>
                                <textarea name="notes" id="notes" value={formData.notes} onChange={handleChange} rows={3} placeholder="Randevu ile ilgili notlar..." className="w-full bg-gray-700 text-white rounded-xl px-4 py-3 border border-gray-600 focus:ring-blue-500" />
                            </div>
                            
                            {/* --- GÜNCELLENDİ (Aşama 3): Buton Alanı --- */}
                            <div className="pt-4 border-t border-gray-700 space-y-3">
                                
                                {/* YENİ (Aşama 3): Teyit Butonu */}
                                {modal.mode === 'edit' && ['scheduled', 'pending'].includes(modal.selectedAppointment?.status || '') && (
                                    <button
                                        type="button"
                                        onClick={handleTriggerConfirmation}
                                        disabled={isSaving || isDeleting || isTriggeringCall}
                                        className="w-full py-3 px-5 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white rounded-xl font-semibold transition-all flex items-center justify-center gap-2"
                                    >
                                        {isTriggeringCall ? <Loader className="w-5 h-5 animate-spin" /> : <PhoneOutgoing className="w-5 h-5" />}
                                        Sesli Asistan ile Teyit İste
                                    </button>
                                )}
                                
                                <div className="flex items-center justify-between gap-3">
                                    {/* İptal Et (Sil) Butonu */}
                                    <div>
                                        {modal.mode === 'edit' && (
                                            <button
                                                type="button"
                                                onClick={handleDeleteAppointment}
                                                disabled={isSaving || isDeleting || isTriggeringCall}
                                                className="py-3 px-5 bg-red-700 hover:bg-red-800 disabled:opacity-50 text-white rounded-xl font-semibold transition-all flex items-center justify-center gap-2"
                                            >
                                                {isDeleting ? <Loader className="w-5 h-5 animate-spin" /> : <Trash className="w-5 h-5" />}
                                                İptal Et
                                            </button>
                                        )}
                                    </div>
                                    
                                    {/* Kaydet / Güncelle Butonu */}
                                    <div className="flex-grow flex justify-end gap-3">
                                        <button
                                            type="button"
                                            onClick={handleCloseModal}
                                            disabled={isSaving || isDeleting || isTriggeringCall}
                                            className="py-3 px-5 bg-gray-600 hover:bg-gray-500 disabled:opacity-50 text-white rounded-xl font-semibold transition-all"
                                        >
                                            Vazgeç
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={isSaving || isDeleting || isTriggeringCall}
                                            className="py-3 px-5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl font-semibold transition-all flex items-center justify-center gap-2"
                                        >
                                            {isSaving ? <Loader className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                                            {isSaving ? 'Kaydediliyor...' : (modal.mode === 'edit' ? 'Güncelle' : 'Kaydet')}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}