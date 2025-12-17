import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { useOutletContext } from 'react-router-dom';
import { 
    Loader, AlertCircle, Plus, Edit, Trash, X, Save, FileText, Upload,
    Inbox, PhoneCall, Archive, PlusCircle, XCircle, Barcode, User, 
    Search, Filter 
} from 'lucide-react';
import { ReportUploadModal } from './ReportUploadModal'; 

// --- TİPLER ---
interface Lead {
    id: number;
    name: string;
    phone: string | null;
}

interface PatientReportInterface {
    id: number;
    report_name: string;
    report_number: string | null;
    doctor_name: string | null;
    details: string | null;
}

interface ReportItemInterface {
    id: number;
    lead_id: number;
    patient_report_id: number;
    drug_name: string;
    barcode: string | null; 
    report_start_date: string | null;
    expiry_date: string;
    status: 'active' | 'renewed' | 'expired';
    lead: Lead;
    patientReport: PatientReportInterface;
    reminder_days_before?: number; 
}

// HATA ÇÖZÜMÜ: 'patient_report' artık opsiyonel olabilir (Gelen aramalar için)
interface ReportCallLog {
    id: number;
    patient_report_id: number | null;
    customer_number?: string | null; // Gelen arama numarası
    vapi_call_id: string | null;
    status: 'success' | 'no-answer' | 'failed' | 'pending' | 'processing';
    failure_reason: string | null;
    transcript: string | null;
    duration_minutes: number;
    created_at: string;
    patient_report?: { // Opsiyonel (?) yapıldı
        id: number;
        report_name: string;
        lead: Lead; 
    }
}

type FormItem = {
    id: number;
    drug_name: string;
    barcode: string;
    report_start_date: string;
    expiry_date: string;
    reminder_days_before: number;
};

type ReportFormData = {
    lead_id: string; 
    report_name: string; 
    report_number: string;
    doctor_name: string;
    items: FormItem[];
};

type DashboardContext = {
  user: { name: string } | null;
}

// --- ANA BİLEŞEN ---
export function ReportAssistantPage() {
    const { user } = useOutletContext<DashboardContext>();

    const [activeTab, setActiveTab] = useState<'reports' | 'logs'>('reports'); 
    const [reportItems, setReportItems] = useState<ReportItemInterface[]>([]);
    const [leads, setLeads] = useState<Lead[]>([]);
    const [callLogs, setCallLogs] = useState<ReportCallLog[]>([]); 
    
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [modalError, setModalError] = useState<string | null>(null);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    
    const [logFilter, setLogFilter] = useState<'all' | 'success' | 'no-answer' | 'failed'>('all');
    const [selectedLog, setSelectedLog] = useState<ReportCallLog | null>(null);
    
    const [patientSearch, setPatientSearch] = useState('');
    const [isPatientDropdownOpen, setIsPatientDropdownOpen] = useState(false);

    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<ReportItemInterface | null>(null);
    const [editFormData, setEditFormData] = useState({
        drug_name: '',
        barcode: '',
        expiry_date: '',
        reminder_days_before: 3
    });

    const [mainFilters, setMainFilters] = useState({
        patientName: '',
        reportName: '',
        reportNumber: '',
        doctorName: '',
        dateStart: '',
        dateEnd: '',
    });

    const createNewItem = (): FormItem => ({
        id: Date.now(), 
        drug_name: '',
        barcode: '',
        report_start_date: '',
        expiry_date: '',
        reminder_days_before: 3,
    });

    const [formData, setFormData] = useState<ReportFormData>({
        lead_id: '',
        report_name: '',
        report_number: '',
        doctor_name: '',
        items: [createNewItem()],
    });

    const fetchData = async () => {
        setIsLoading(true);
        setError(null);
        try {
            const [itemsRes, leadsRes, logsRes] = await Promise.all([
                axios.get('/api/reports'), 
                axios.get('/api/leads'),
                axios.get('/api/reports/all-logs')
            ]);

            setReportItems(Array.isArray(itemsRes.data) ? itemsRes.data : []);
            setLeads(Array.isArray(leadsRes.data) ? leadsRes.data : []);
            setCallLogs(Array.isArray(logsRes.data) ? logsRes.data : []);
            
            if (Array.isArray(leadsRes.data) && leadsRes.data.length > 0) {
                 const defaultLead = leadsRes.data[0];
                 setFormData(prev => ({ ...prev, lead_id: defaultLead.id.toString() }));
                 setPatientSearch(`${defaultLead.name} (${defaultLead.phone || ''})`);
            }
        } catch (err: any) {
            console.error("Veri yüklenemedi:", err);
            const errorMsg = err.response?.data?.error || 'Veriler yüklenirken bir hata oluştu.';
            setError(errorMsg);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (user) {
            fetchData();
        }
    }, [user]);

    const handleOpenModal = () => {
        setModalError(null);
        const defaultLead = leads.length > 0 ? leads[0] : null;
        
        setFormData({
            lead_id: defaultLead ? defaultLead.id.toString() : '',
            report_name: '',
            report_number: '',
            doctor_name: '',
            items: [createNewItem()],
        });
        
        setPatientSearch(defaultLead ? `${defaultLead.name} (${defaultLead.phone || ''})` : '');
        setIsModalOpen(true);
    };
    
    const handleCloseModal = () => setIsModalOpen(false);
    
    const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handlePatientSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { value } = e.target;
        setPatientSearch(value);
        setIsPatientDropdownOpen(true);
        const selectedLead = leads.find(l => `${l.name} (${l.phone || ''})` === value);
        if (!selectedLead) {
            setFormData(prev => ({ ...prev, lead_id: '' }));
        }
    };
    const handlePatientSelect = (lead: Lead) => {
        setFormData(prev => ({ ...prev, lead_id: lead.id.toString() }));
        setPatientSearch(`${lead.name} (${lead.phone || ''})`);
        setIsPatientDropdownOpen(false);
    };
    const filteredLeads = useMemo(() => {
        if (!patientSearch) return [];
        const selectedLead = leads.find(l => `${l.name} (${l.phone || ''})` === patientSearch);
        if (selectedLead && formData.lead_id === selectedLead.id.toString()) return [];
        return leads.filter(lead =>
            lead.name.toLowerCase().includes(patientSearch.toLowerCase()) ||
            (lead.phone && lead.phone.includes(patientSearch))
        );
    }, [patientSearch, leads, formData.lead_id]);

    const handleMainFilterChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setMainFilters(prev => ({
            ...prev,
            [name]: value,
        }));
    };

    const clearMainFilters = () => {
        setMainFilters({
            patientName: '',
            reportName: '',
            reportNumber: '',
            doctorName: '',
            dateStart: '',
            dateEnd: '',
        });
    };

    const handleItemChange = (id: number, e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            items: prev.items.map(item => 
                item.id === id ? { ...item, [name]: value } : item
            )
        }));
    };

    const handleAddItem = () => {
        setFormData(prev => ({
            ...prev,
            items: [...prev.items, createNewItem()]
        }));
    };

    const handleRemoveItem = (id: number) => {
        setFormData(prev => ({
            ...prev,
            items: prev.items.length > 1 
                   ? prev.items.filter(item => item.id !== id) 
                   : prev.items, 
        }));
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.lead_id || !formData.report_name || formData.items.length === 0) {
            setModalError('Lütfen Müşteri, Rapor Adı ve en az bir ilaç bilgisi girin.');
            return;
        }
        for (const item of formData.items) {
            if (!item.drug_name || !item.expiry_date || !item.barcode) {
                setModalError('Tüm ilaç satırları için "İlaç Adı", "Barkod" ve "Bitiş Tarihi" zorunludur.');
                return;
            }
        }
        
        setIsSaving(true);
        setModalError(null);
        try {
            await axios.post('/api/reports', formData);
            fetchData();
            handleCloseModal();
        } catch (err: any) {
             console.error("Rapor kaydetme hatası:", err);
             const errorMsg = err.response?.data?.errors
                ? Object.values(err.response.data.errors).join(' ')
                : (err.response?.data?.message || 'Rapor kaydedilemedi.');
             setModalError(errorMsg);
        } finally {
            setIsSaving(false);
        }
    };
    
    const handleDeleteItem = async (itemId: number) => {
        if (!confirm("Bu ilaç kaydını silmek istediğinizden emin misiniz?")) return;
        try {
            await axios.delete(`/api/reports/items/${itemId}`);
            setReportItems(reportItems.filter(item => item.id !== itemId));
        } catch (err: any) {
            setError('İlaç kaydı silinemedi.');
        }
    };

    const handleEditClick = (item: ReportItemInterface) => {
        setEditingItem(item);
        setEditFormData({
            drug_name: item.drug_name,
            barcode: item.barcode || '',
            expiry_date: new Date(item.expiry_date).toISOString().split('T')[0],
            // @ts-ignore
            reminder_days_before: item.reminder_days_before || 3 
        });
        setIsEditModalOpen(true);
    };

    const handleUpdateItem = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingItem) return;

        try {
            await axios.put(`/api/reports/items/${editingItem.id}`, {
                ...editFormData,
                status: editingItem.status 
            });
            
            fetchData(); 
            setIsEditModalOpen(false);
            setEditingItem(null);
        } catch (err: any) {
            alert('Güncelleme hatası: ' + (err.response?.data?.error || err.message));
        }
    };
    
    const filteredLogs = useMemo(() => {
        if (logFilter === 'all') { return callLogs; }
        return callLogs.filter(log => log.status === logFilter);
    }, [callLogs, logFilter]);
    
    const filteredReportItems = useMemo(() => {
        let items = [...reportItems]; 

        if (mainFilters.patientName) {
            items = items.filter(item => 
                item.lead?.name.toLowerCase().includes(mainFilters.patientName.toLowerCase())
            );
        }
        if (mainFilters.reportName) {
            items = items.filter(item => 
                item.patientReport?.report_name.toLowerCase().includes(mainFilters.reportName.toLowerCase())
            );
        }
        if (mainFilters.reportNumber) {
            items = items.filter(item => 
                item.patientReport?.report_number?.toLowerCase().includes(mainFilters.reportNumber.toLowerCase())
            );
        }
        if (mainFilters.doctorName) {
            items = items.filter(item => 
                item.patientReport?.doctor_name?.toLowerCase().includes(mainFilters.doctorName.toLowerCase())
            );
        }
        
        if (mainFilters.dateStart) {
            items = items.filter(item => item.expiry_date >= mainFilters.dateStart);
        }
        if (mainFilters.dateEnd) {
            items = items.filter(item => item.expiry_date <= mainFilters.dateEnd);
        }

        return items;
    }, [reportItems, mainFilters]);

    
    const renderCallStatusBadge = (status: string) => {
        switch (status) {
            case 'success': return <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-green-600 text-green-100">Başarılı</span>;
            case 'no-answer': return <span className="px-2 py-0.s text-xs font-medium rounded-full bg-yellow-600 text-yellow-100">Cevap Yok</span>;
            case 'failed': return <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-red-600 text-red-100">Hatalı</span>;
            default: return <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-gray-500 text-gray-100">{status}</span>;
        }
    };
    const renderStatusBadge = (status: string) => {
        switch (status) {
            case 'active': return <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-blue-600 text-blue-100">Takipte</span>;
            case 'renewed': return <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-green-600 text-green-100">Yenilendi</span>;
            case 'expired': return <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-gray-600 text-gray-200">Süresi Geçti</span>;
            default: return <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-gray-500 text-gray-100">{status}</span>;
        }
    };


    // --- ANA RENDER ---
    return (
        <div className="max-w-7xl mx-auto">
            {/* Başlık ve Butonlar */}
            <div className="flex justify-between items-center mb-8">
                <h1 className="text-3xl font-bold flex items-center gap-3">
                    <FileText className="w-7 h-7" /> 
                    Rapor Takip Asistanı
                </h1>
                <div className="flex gap-3">
                    <button 
                        onClick={() => setIsUploadModalOpen(true)}
                        className="flex items-center gap-2 bg-gray-600 hover:bg-gray-500 text-white font-bold py-2 px-4 rounded-lg"
                    >
                        <Upload className="w-5 h-5" /> Toplu Yükle (CSV)
                    </button>
                    <button 
                        onClick={handleOpenModal} 
                        className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg"
                    >
                        <Plus className="w-5 h-5" /> Yeni Manuel Rapor Ekle
                    </button>
                </div>
            </div>

            {error && (
                <div className="bg-red-900/50 p-4 rounded-lg text-red-300 flex items-center gap-3 mb-4">
                    <AlertCircle className="w-5 h-5" /> {error}
                </div>
            )}
            
            {/* Sekmeli Yapı */}
            <div className="flex border-b border-gray-700 mb-6">
                <button 
                    onClick={() => setActiveTab('reports')}
                    className={`flex items-center gap-2 py-3 px-5 font-medium ${activeTab === 'reports' ? 'border-b-2 border-blue-500 text-white' : 'text-gray-400 hover:text-gray-200'}`}
                >
                    <Inbox className="w-5 h-5" />
                    Takipteki İlaçlar ({filteredReportItems.length})
                </button>
                <button 
                    onClick={() => setActiveTab('logs')}
                    className={`flex items-center gap-2 py-3 px-5 font-medium ${activeTab === 'logs' ? 'border-b-2 border-blue-500 text-white' : 'text-gray-400 hover:text-gray-200'}`}
                >
                    <PhoneCall className="w-5 h-5" />
                    Arama Geçmişi ({callLogs.length})
                </button>
            </div>
            
            {/* Sekme 1: Takipteki İlaçlar Listesi */}
            <div className={activeTab === 'reports' ? 'block' : 'hidden'}>
                
                {/* Filtreleme Alanı */}
                <div className="mb-6 p-4 bg-gray-800 rounded-lg border border-gray-700">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                            <Filter className="w-5 h-5" />
                            İlaçları Filtrele
                        </h3>
                        <button onClick={clearMainFilters} className="text-sm text-blue-400 hover:text-blue-300 flex items-center gap-1"><XCircle className="w-4 h-4" />Temizle</button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-4">
                        {/* Filtre Inputları */}
                        <div><label className="block text-sm font-medium text-gray-300 mb-1">Hasta Adı</label><input type="text" name="patientName" value={mainFilters.patientName} onChange={handleMainFilterChange} className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white text-sm" /></div>
                        <div><label className="block text-sm font-medium text-gray-300 mb-1">Rapor Adı</label><input type="text" name="reportName" value={mainFilters.reportName} onChange={handleMainFilterChange} className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white text-sm" /></div>
                        <div><label className="block text-sm font-medium text-gray-300 mb-1">Rapor Numarası</label><input type="text" name="reportNumber" value={mainFilters.reportNumber} onChange={handleMainFilterChange} className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white text-sm" /></div>
                        <div><label className="block text-sm font-medium text-gray-300 mb-1">Doktor Adı</label><input type="text" name="doctorName" value={mainFilters.doctorName} onChange={handleMainFilterChange} className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white text-sm" /></div>
                        <div><label className="block text-sm font-medium text-gray-300 mb-1">Bitiş (Başlangıç)</label><input type="date" name="dateStart" value={mainFilters.dateStart} onChange={handleMainFilterChange} className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white text-sm" /></div>
                        <div><label className="block text-sm font-medium text-gray-300 mb-1">Bitiş (Bitiş)</label><input type="date" name="dateEnd" value={mainFilters.dateEnd} onChange={handleMainFilterChange} className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white text-sm" /></div>
                    </div>
                </div>


                <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
                    <table className="min-w-full divide-y divide-gray-700">
                        <thead className="bg-gray-700/50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Hasta Adı</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">İlaç Adı</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Barkod</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Ana Rapor Detayı</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Durum</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">İlaç Bitiş Tarihi</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-300 uppercase">İşlemler</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-700">
                            {isLoading ? (
                                <tr><td colSpan={7} className="text-center p-8"><Loader className="w-6 h-6 animate-spin mx-auto" /></td></tr>
                            ) : reportItems.length === 0 ? (
                                <tr><td colSpan={7} className="text-center p-8 text-gray-400">Henüz takip edilen ilaç kaydı yok.</td></tr>
                            ) : filteredReportItems.length === 0 ? (
                                <tr><td colSpan={7} className="text-center p-8 text-gray-400">Filtre kriterlerine uyan kayıt bulunamadı.</td></tr>
                            ) : (
                                filteredReportItems.map((item) => (
                                    <tr key={item.id} className="hover:bg-gray-700/50">
                                        <td className="px-6 py-4 text-white font-medium">
                                            {item.lead ? item.lead.name : 'Silinmiş Müşteri'}
                                            <span className="block text-xs text-gray-400">{item.lead?.phone}</span>
                                        </td>
                                        <td className="px-6 py-4 text-gray-300 font-bold">
                                            {item.drug_name}
                                        </td>
                                        <td className="px-6 py-4 text-gray-400 text-sm font-mono">
                                            {item.barcode || '-'}
                                        </td>
                                        <td className="px-6 py-4 text-gray-400 text-sm">
                                            <div className="flex items-center gap-2" title={item.patientReport?.report_name || ''}>
                                                <Archive className="w-4 h-4" />
                                                <span>{item.patientReport?.report_name || 'HATA: Rapor Yok'}</span>
                                            </div>
                                            {item.patientReport?.doctor_name && (
                                                <div className="flex items-center gap-2 mt-1 text-xs" title="Doktor Adı">
                                                    <User className="w-3 h-3" />
                                                    <span>{item.patientReport.doctor_name}</span>
                                                </div>
                                            )}
                                            {item.patientReport?.report_number && (
                                                <div className="flex items-center gap-2 mt-1 text-xs" title="Rapor Numarası">
                                                    <Barcode className="w-3 h-3" />
                                                    <span>{item.patientReport.report_number}</span>
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-6 py-4">
                                            {renderStatusBadge(item.status)}
                                        </td>
                                        <td className="px-6 py-4 text-red-400 font-medium">
                                            {new Date(item.expiry_date).toLocaleDateString('tr-TR', { timeZone: 'UTC', day: '2-digit', month: 'long', year: 'numeric' })}
                                        </td>
                                        <td className="px-6 py-4 text-right space-x-3">
                                            <button 
                                                onClick={() => handleEditClick(item)} 
                                                className="text-yellow-400 hover:text-yellow-300" 
                                                title="İlaç Kaydını Düzenle"
                                            >
                                                <Edit className="w-4 h-4" />
                                            </button>
                                            <button onClick={() => handleDeleteItem(item.id)} className="text-red-500 hover:text-red-400" title="İlaç Kaydını Sil">
                                                <Trash className="w-4 h-4" />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Sekme 2: Arama Geçmişi */}
            <div className={activeTab === 'logs' ? 'block' : 'hidden'}>
                 <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <div className="md:col-span-1 space-y-6">
                        <div>
                            <h3 className="text-lg font-semibold mb-3">Filtrele</h3>
                            <div className="flex flex-col space-y-2">
                                <button onClick={() => setLogFilter('all')} className={`text-left p-3 rounded-lg ${logFilter === 'all' ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}>Tümü ({callLogs.length})</button>
                                <button onClick={() => setLogFilter('success')} className={`text-left p-3 rounded-lg ${logFilter === 'success' ? 'bg-green-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}>Başarılı ({callLogs.filter(l => l.status === 'success').length})</button>
                                <button onClick={() => setLogFilter('no-answer')} className={`text-left p-3 rounded-lg ${logFilter === 'no-answer' ? 'bg-yellow-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}>Cevap Yok ({callLogs.filter(l => l.status === 'no-answer').length})</button>
                                <button onClick={() => setLogFilter('failed')} className={`text-left p-3 rounded-lg ${logFilter === 'failed' ? 'bg-red-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}>Hatalı ({callLogs.filter(l => l.status === 'failed').length})</button>
                            </div>
                        </div>
                        <div>
                            <h3 className="text-lg font-semibold mb-3">Arama Detayı</h3>
                            <div className="p-4 bg-gray-800 rounded-lg border border-gray-700 min-h-[100px]">
                                {selectedLog ? (
                                    <div className="space-y-2 text-sm">
                                        {/* HATA ÇÖZÜMÜ: Güvenli erişim (Optional Chaining) */}
                                        <p className="font-bold text-white text-base">
                                            {selectedLog.patient_report?.lead?.name || selectedLog.customer_number || 'Bilinmeyen Arama'}
                                        </p>
                                        <p className="text-gray-300">
                                            <span className="font-semibold">Rapor:</span> {selectedLog.patient_report?.report_name || 'Rapor Yok'}
                                        </p>
                                        <p className="text-gray-300"><span className="font-semibold">Tarih:</span> {new Date(selectedLog.created_at).toLocaleString('tr-TR')}</p>
                                        <p className="text-gray-300"><span className="font-semibold">Durum:</span> {renderCallStatusBadge(selectedLog.status)}</p>
                                        <p className="text-gray-300"><span className="font-semibold">Neden:</span> {selectedLog.failure_reason || '-'}</p>
                                        <p className="text-gray-300"><span className="font-semibold">Transkript:</span></p>
                                        <p className="text-gray-400 italic bg-gray-900 p-2 rounded">{selectedLog.transcript || 'Transkript yok.'}</p>
                                    </div>
                                ) : (
                                    <p className="text-gray-400 text-sm">Detayları görmek için bir arama kaydına tıklayın.</p>
                                )}
                            </div>
                        </div>
                    </div>
                    <div className="md:col-span-3">
                        <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
                            <table className="min-w-full divide-y divide-gray-700">
                                <thead className="bg-gray-700/50">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Kişi / Numara</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Rapor Adı</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Arama Durumu</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Tarih</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-700">
                                    {isLoading ? (
                                        <tr><td colSpan={4} className="text-center p-8"><Loader className="w-6 h-6 animate-spin mx-auto" /></td></tr>
                                    ) : filteredLogs.length === 0 ? (
                                        <tr><td colSpan={4} className="text-center p-8 text-gray-400">Bu filtreye uygun arama kaydı bulunamadı.</td></tr>
                                    ) : filteredLogs.map((log) => (
                                        <tr key={log.id} onClick={() => setSelectedLog(log)} className="hover:bg-gray-700/50 cursor-pointer">
                                            {/* HATA ÇÖZÜMÜ: Tabloda da güvenli erişim */}
                                            <td className="px-6 py-4 text-white">
                                                {log.patient_report?.lead?.name || log.customer_number || 'Bilinmeyen'}
                                            </td>
                                            <td className="px-6 py-4 text-gray-300">
                                                {log.patient_report?.report_name || '-'}
                                            </td>
                                            <td className="px-6 py-4">{renderCallStatusBadge(log.status)}</td>
                                            <td className="px-6 py-4 text-gray-400 text-sm">{new Date(log.created_at).toLocaleString('tr-TR')}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>

            {/* --- MANUEL RAPOR EKLEME MODALI (DEĞİŞİKLİK YOK) --- */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={handleCloseModal}>
                    <div className="bg-gray-800 rounded-2xl shadow-2xl w-full max-w-3xl border border-gray-700" onClick={e => e.stopPropagation()}>
                        <form onSubmit={handleSave}>
                            {/* ... (Modal İçeriği Aynı) ... */}
                             <div className="flex items-center justify-between p-6 border-b border-gray-700">
                                <h3 className="font-bold text-white text-xl">Yeni Rapor Ekle</h3> 
                                <button type="button" onClick={handleCloseModal} className="text-gray-400 hover:text-white"><X className="w-5 h-5" /></button>
                            </div>
                            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                                {modalError && (
                                    <div className="bg-red-900/50 text-red-300 p-3 rounded-lg text-sm flex gap-2">
                                        <AlertCircle className="w-5 h-5 flex-shrink-0" /> {modalError}
                                    </div>
                                )}
                                <h4 className="text-lg font-semibold text-white">1. Rapor Bilgileri</h4>
                                <div className="grid grid-cols-3 gap-4">
                                    <div className="relative">
                                        <label htmlFor="patient_search" className="block text-sm font-medium text-gray-300 mb-1">Müşteri (Hasta) *</label>
                                        <div className="relative">
                                            <input type="text" id="patient_search" value={patientSearch} onChange={handlePatientSearchChange} onFocus={() => setIsPatientDropdownOpen(true)} onBlur={() => { setTimeout(() => { if (!formData.lead_id && leads.length > 0) { const defaultLead = leads[0]; setPatientSearch(`${defaultLead.name} (${defaultLead.phone || ''})`); setFormData(prev => ({ ...prev, lead_id: defaultLead.id.toString() })); } setIsPatientDropdownOpen(false); }, 200); }} className="w-full p-2 pl-8 bg-gray-700 border border-gray-600 rounded text-white" placeholder="Müşteri adı veya telefon ile arayın..." disabled={leads.length === 0} />
                                            <Search className="w-4 h-4 absolute left-2 top-1/2 -translate-y-1/2 text-gray-400" />
                                        </div>
                                        <input type="hidden" name="lead_id" value={formData.lead_id} />
                                        {isPatientDropdownOpen && filteredLeads.length > 0 && (
                                            <div className="absolute z-10 w-full mt-1 bg-gray-600 border border-gray-500 rounded-md shadow-lg max-h-60 overflow-y-auto">
                                                {filteredLeads.map(lead => (
                                                    <div key={lead.id} className="p-3 text-white hover:bg-blue-600 cursor-pointer" onMouseDown={() => handlePatientSelect(lead)}> {lead.name} ({lead.phone || 'Telefon Yok'}) </div>
                                                ))}
                                            </div>
                                        )}
                                        {isPatientDropdownOpen && filteredLeads.length === 0 && patientSearch && !formData.lead_id && (
                                             <div className="absolute z-10 w-full mt-1 bg-gray-600 border border-gray-500 rounded-md shadow-lg p-3 text-gray-300"> Sonuç bulunamadı. </div>
                                        )}
                                    </div>
                                    <div><label htmlFor="report_name" className="block text-sm font-medium text-gray-300 mb-1">Rapor Adı (Açıklama) *</label><input type="text" id="report_name" name="report_name" value={formData.report_name} onChange={handleFormChange} className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white" placeholder="Örn: Diyabet Raporu" /></div>
                                    <div><label htmlFor="report_number" className="block text-sm font-medium text-gray-300 mb-1">Rapor Numarası</label><input type="text" id="report_number" name="report_number" value={formData.report_number} onChange={handleFormChange} className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white" placeholder="Opsiyonel" /></div>
                                    <div className="col-span-3"><label htmlFor="doctor_name" className="block text-sm font-medium text-gray-300 mb-1">Doktor Adı</label><input type="text" id="doctor_name" name="doctor_name" value={formData.doctor_name} onChange={handleFormChange} className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white" placeholder="Opsiyonel (Örn: Dr. Ali Veli)" /></div>
                                </div>
                                <hr className="border-gray-600 my-4" />
                                <h4 className="text-lg font-semibold text-white">2. Bu Rapora Eklenecek İlaçlar</h4>
                                <div className="space-y-3">
                                    <div className="grid grid-cols-12 gap-2 px-3">
                                        <label className="col-span-3 block text-xs font-medium text-gray-400">İlaç Adı *</label>
                                        <label className="col-span-2 block text-xs font-medium text-gray-400">Barkod *</label>
                                        <label className="col-span-2 block text-xs font-medium text-gray-400">Başlangıç Tarihi</label>
                                        <label className="col-span-2 block text-xs font-medium text-gray-400">Bitiş Tarihi *</label>
                                        <label className="col-span-2 block text-xs font-medium text-gray-400">Hatırlatma (Gün)</label>
                                        <label className="col-span-1 block text-xs font-medium text-gray-400">Sil</label>
                                    </div>
                                    {formData.items.map((item, index) => (
                                        <div key={item.id} className="grid grid-cols-12 gap-2 items-center">
                                            <div className="col-span-3"><input type="text" name="drug_name" value={item.drug_name} onChange={(e) => handleItemChange(item.id, e)} className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white text-sm" placeholder="İnsülin" /></div>
                                            <div className="col-span-2"><input type="text" name="barcode" value={item.barcode} onChange={(e) => handleItemChange(item.id, e)} className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white text-sm" placeholder="8699..." /></div>
                                            <div className="col-span-2"><input type="date" name="report_start_date" value={item.report_start_date} onChange={(e) => handleItemChange(item.id, e)} className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white text-sm" /></div>
                                            <div className="col-span-2"><input type="date" name="expiry_date" value={item.expiry_date} onChange={(e) => handleItemChange(item.id, e)} className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white text-sm" /></div>
                                            <div className="col-span-2"><input type="number" name="reminder_days_before" min="1" max="30" value={item.reminder_days_before} onChange={(e) => handleItemChange(item.id, e)} className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white text-sm text-center" /></div>
                                            <div className="col-span-1 flex justify-center"><button type="button" onClick={() => handleRemoveItem(item.id)} className="p-2 text-red-500 hover:text-red-400 disabled:opacity-30" disabled={formData.items.length <= 1}><XCircle className="w-5 h-5" /></button></div>
                                        </div>
                                    ))}
                                </div>
                                <button type="button" onClick={handleAddItem} className="flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300"><PlusCircle className="w-4 h-4" /> Yeni İlaç Satırı Ekle</button>
                            </div>
                            <div className="p-6 bg-gray-700/50 flex justify-end gap-3 rounded-b-2xl">
                                <button type="button" onClick={handleCloseModal} className="py-2 px-4 bg-gray-600 hover:bg-gray-500 text-white rounded-lg font-medium">İptal</button>
                                <button type="submit" disabled={isSaving || !formData.lead_id} className="py-2 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium flex items-center gap-2 disabled:opacity-50">{isSaving ? <Loader className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />} {isSaving ? 'Kaydediliyor...' : 'Kaydet'}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
            
            {/* --- TOPLU YÜKLEME VE DÜZENLEME MODALLARI (AYNI) --- */}
            {isUploadModalOpen && (
                <ReportUploadModal onClose={() => setIsUploadModalOpen(false)} onUploadSuccess={() => { fetchData(); setIsUploadModalOpen(false); }} />
            )}
            {isEditModalOpen && editingItem && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md border border-gray-700">
                        <form onSubmit={handleUpdateItem}>
                            <div className="flex items-center justify-between p-6 border-b border-gray-700"><h3 className="font-bold text-white text-lg">İlaç Kaydını Düzenle</h3><button type="button" onClick={() => setIsEditModalOpen(false)} className="text-gray-400 hover:text-white"><X className="w-5 h-5" /></button></div>
                            <div className="p-6 space-y-4">
                                <div><label className="block text-sm font-medium text-gray-300 mb-1">İlaç Adı</label><input type="text" value={editFormData.drug_name} onChange={e => setEditFormData({...editFormData, drug_name: e.target.value})} className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white" required /></div>
                                <div><label className="block text-sm font-medium text-gray-300 mb-1">Barkod</label><input type="text" value={editFormData.barcode} onChange={e => setEditFormData({...editFormData, barcode: e.target.value})} className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white" required /></div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div><label className="block text-sm font-medium text-gray-300 mb-1">Bitiş Tarihi</label><input type="date" value={editFormData.expiry_date} onChange={e => setEditFormData({...editFormData, expiry_date: e.target.value})} className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white" required /></div>
                                    <div><label className="block text-sm font-medium text-gray-300 mb-1">Hatırlatma (Gün)</label><input type="number" min="1" max="30" value={editFormData.reminder_days_before} onChange={e => setEditFormData({...editFormData, reminder_days_before: parseInt(e.target.value)})} className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white" /></div>
                                </div>
                            </div>
                            <div className="p-6 bg-gray-700/50 flex justify-end gap-3 rounded-b-2xl">
                                <button type="button" onClick={() => setIsEditModalOpen(false)} className="px-4 py-2 bg-gray-600 text-white rounded-lg">İptal</button>
                                <button type="submit" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold flex items-center gap-2"><Save className="w-4 h-4" /> Güncelle</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}