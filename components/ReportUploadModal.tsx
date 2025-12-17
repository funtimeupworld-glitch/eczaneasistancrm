import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Loader, AlertCircle, X, Upload, ListChecks } from 'lucide-react';
import { Log } from 'lucide-react'; // Log import'u eklendi (ya da 'lucide-react'tan başka bir ikon)

// --- TİPLER ---
interface ReportUploadModalProps {
    onClose: () => void;
    onUploadSuccess: () => void;
}

// GÜNCELLENDİ (FAZ 8): Yeni alanlar eklendi
type Mappings = {
    phone: string;
    expiry_date: string;
    report_name: string;
    drug_name: string; 
    barcode: string;
    report_number: string;
    doctor_name: string;
    reminder_days_before: string; // <--- YENİ EKLENDİ
    patient_name: string; // <--- YENİ
};

export function ReportUploadModal({ onClose, onUploadSuccess }: ReportUploadModalProps) {
    const [file, setFile] = useState<File | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [uploadError, setUploadError] = useState<string | null>(null);
    
    const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
    const [csvData, setCsvData] = useState<any[]>([]);
    
    // GÜNCELLENDİ (FAZ 8): State yeni alanları içerecek şekilde
    const [mappings, setMappings] = useState<Mappings>({
    phone: '',
    expiry_date: '',
    report_name: '',
    drug_name: '',
    barcode: '',
    report_number: '',
    doctor_name: '',
    reminder_days_before: '', // <--- YENİ EKLENDİ
    patient_name: '', // <--- YENİ
});

    // PapaParse kütüphanesini dinamik olarak yükle
    const [isPapaLoading, setIsPapaLoading] = useState(true);
    useEffect(() => {
        // @ts-ignore
        if (window.Papa) {
            setIsPapaLoading(false);
            return;
        }
        const script = document.createElement('script');
        script.src = "https://cdnjs.cloudflare.com/ajax/libs/PapaParse/5.4.1/papaparse.min.js";
        script.async = true;
        script.onload = () => setIsPapaLoading(false);
        script.onerror = () => setUploadError("CSV okuyucu kütüphanesi yüklenemedi. Sayfayı yenileyin.");
        document.body.appendChild(script);
    }, []);

    // Dosya seçildiğinde CSV'yi işle
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            const selectedFile = e.target.files[0];
            setFile(selectedFile);
            setUploadError(null);
            
            // @ts-ignore
            const Papa = window.Papa;
            if (!Papa) {
                setUploadError("CSV kütüphanesi hazır değil. Lütfen bekleyin veya sayfayı yenileyin.");
                return;
            }

            // 1. Sadece Başlıkları Oku (ve otomatik eşleştir)
            Papa.parse(selectedFile, {
                header: true,
                skipEmptyLines: true,
                preview: 1,
                transformHeader: (h: string) => h.trim(),
                complete: (results: any) => {
                    const headers: string[] = results.meta.fields || [];
                    setCsvHeaders(headers);
                    
                    // GÜNCELLENDİ (FAZ 8): Akıllı otomatik eşleştirme
                    setMappings({
    phone: headers.find(h => h.toLowerCase().includes('tel') || h.toLowerCase().includes('phone')) || '',
    expiry_date: headers.find(h => h.toLowerCase().includes('tarih') || h.toLowerCase().includes('date')) || '',
    report_name: headers.find(h => h.toLowerCase().includes('rapor ad') || h.toLowerCase().includes('açıklama')) || '',
    drug_name: headers.find(h => h.toLowerCase().includes('ilaç') || h.toLowerCase().includes('detay')) || '',
    barcode: headers.find(h => h.toLowerCase().includes('barkod') || h.toLowerCase().includes('barcode')) || '',
    report_number: headers.find(h => h.toLowerCase().includes('rapor no') || h.toLowerCase().includes('rapor numara')) || '',
    doctor_name: headers.find(h => h.toLowerCase().includes('doktor') || h.toLowerCase().includes('hekim')) || '',
    patient_name: headers.find(h => h.toLowerCase().includes('hasta') || h.toLowerCase().includes('ad soyad') || h.toLowerCase().includes('isim')) || '',
    
    // YENİ: Hatırlatma süresi tahmini
    reminder_days_before: headers.find(h => h.toLowerCase().includes('hatırlat') || h.toLowerCase().includes('süre') || h.toLowerCase().includes('gün')) || '',
});
                }
            });

            // 2. Tüm Veriyi Oku
            Papa.parse(selectedFile, {
                header: true,
                skipEmptyLines: true,
                transformHeader: (h: string) => h.trim(),
                complete: (results: any) => {
                    setCsvData(results.data);
                }
            });
        }
    };
    
    // Eşleştirme <select> değişikliklerini state'e kaydet
    const handleMappingChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setMappings({ ...mappings, [e.target.name]: e.target.value });
    };
    
    // Veriyi Backend'e Yükle
    const handleUpload = async () => {
        // GÜNCELLENDİ (FAZ 8): Validasyon güncellendi
        if (!file || csvData.length === 0 || !mappings.phone || !mappings.expiry_date || !mappings.drug_name || !mappings.barcode || !mappings.report_name) {
            setUploadError('Lütfen bir dosya seçin ve Zorunlu (*) alanları (Telefon, Bitiş Tarihi, İlaç Adı, Barkod, Rapor Adı) eşleştirin.');
            return;
        }
        
        setIsProcessing(true);
        setUploadError(null);

        try {
            // Veriyi ve Eşleştirme bilgisini (mappings) backend'e gönder
            // Bu rota ReportController@bulkUpload fonksiyonunu tetikler
            const response = await axios.post('/api/reports/bulk-upload', {
                data: csvData,
                mappings: mappings
            });
            
            alert(response.data.message || 'Raporlar başarıyla yüklendi!');
            onUploadSuccess(); // Ana sayfadaki listeyi yenile
            
        } catch (err: any) {
            // Hata mesajını console.log yerine Log.error ile yazmak daha iyi
            console.error("Toplu Rapor Yükleme Hatası:", err.response?.data || err.message);
            const errorMsg = err.response?.data?.error || 'Yükleme sırasında bir sunucu hatası oluştu.';
            setUploadError(errorMsg);
        } finally {
            setIsProcessing(false);
        }
    };
    
    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-gray-800 rounded-2xl shadow-2xl w-full max-w-3xl border border-gray-700"> {/* max-w-3xl olarak genişletildi */}
                <div className="flex items-center justify-between p-6 border-b border-gray-700">
                    <h3 className="font-bold text-white text-xl">Toplu Rapor Yükle (CSV/Excel)</h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-white"><X className="w-5 h-5" /></button>
                </div>
                
                <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
                    {uploadError && (
                        <div className="bg-red-900/50 text-red-300 p-3 rounded-lg text-sm flex gap-2">
                            <AlertCircle className="w-5 h-5 flex-shrink-0" /> {uploadError}
                        </div>
                    )}
                    
                    <p className="text-gray-300">
                        Eczane otomasyon yazılımınızdan aldığınız CSV dosyasını seçin. Sistem, "FAZ 5" mantığıyla her satırı yeni bir rapor ve o rapora bağlı yeni bir ilaç olarak ekleyecektir.
                    </p>
                    
                    <div>
                        <label htmlFor="csvFile" className="block text-sm font-medium text-gray-300 mb-2">1. CSV Dosyasını Seçin</label>
                        <input 
                            type="file" 
                            id="csvFile"
                            accept=".csv, application/vnd.ms-excel, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                            onChange={handleFileChange}
                            disabled={isPapaLoading}
                            className="w-full text-sm text-gray-300 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-700 cursor-pointer disabled:opacity-50"
                        />
                        {isPapaLoading && <p className="text-xs text-blue-400 mt-1">Yükleme modülü hazırlanıyor...</p>}
                    </div>
                    
                    {/* Sütun Eşleştirme Alanı */}
                    {csvHeaders.length > 0 && (
                        <div className="bg-gray-900 p-6 rounded-lg border border-gray-700">
                            <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                                <ListChecks className="w-5 h-5 text-blue-400" />
                                2. Sütunları Eşleştirin
                            </h4>
                            <p className="text-sm text-gray-400 mb-4">Lütfen CSV dosyanızdaki sütun başlıklarını sistemdeki alanlarla eşleştirin.</p>
                            
                            {/* GÜNCELLENDİ (FAZ 8): 3 sütunlu grid yapısı */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                {/* --- ZORUNLU ALANLAR --- */}
                                <div>
                                    <label htmlFor="map_phone" className="block text-sm font-medium text-gray-300 mb-2">Hasta Telefon No <span className="text-red-500">*</span></label>
                                    <select 
                                        name="phone" 
                                        id="map_phone" 
                                        value={mappings.phone}
                                        onChange={handleMappingChange}
                                        className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white"
                                    >
                                        <option value="" disabled>Seçin...</option>
                                        {csvHeaders.map(h => <option key={h} value={h}>{h}</option>)}
                                    </select>
                                </div>
                                <div>
    <label htmlFor="map_patient_name" className="block text-sm font-medium text-gray-300 mb-2">Hasta Adı Soyadı (Opsiyonel)</label>
    <select 
        name="patient_name" 
        id="map_patient_name" 
        value={mappings.patient_name}
        onChange={handleMappingChange}
        className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white"
    >
        <option value="">Seçin (Otomatik Oluştur)</option>
        {csvHeaders.map(h => <option key={h} value={h}>{h}</option>)}
    </select>
</div>
                                <div>
                                    <label htmlFor="map_report_name" className="block text-sm font-medium text-gray-300 mb-2">Rapor Adı <span className="text-red-500">*</span></label>
                                    <select 
                                        name="report_name" 
                                        id="map_report_name" 
                                        value={mappings.report_name}
                                        onChange={handleMappingChange}
                                        className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white"
                                    >
                                        <option value="" disabled>Seçin...</option>
                                        {csvHeaders.map(h => <option key={h} value={h}>{h}</option>)}
                                    </select>
                                </div>
                                 <div>
                                    <label htmlFor="map_drug_name" className="block text-sm font-medium text-gray-300 mb-2">İlaç Adı <span className="text-red-500">*</span></label>
                                    <select 
                                        name="drug_name" 
                                        id="map_drug_name" 
                                        value={mappings.drug_name}
                                        onChange={handleMappingChange}
                                        className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white"
                                    >
                                        <option value="" disabled>Seçin...</option>
                                        {csvHeaders.map(h => <option key={h} value={h}>{h}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label htmlFor="map_barcode" className="block text-sm font-medium text-gray-300 mb-2">İlaç Barkodu <span className="text-red-500">*</span></label>
                                    <select 
                                        name="barcode" 
                                        id="map_barcode" 
                                        value={mappings.barcode}
                                        onChange={handleMappingChange}
                                        className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white"
                                    >
                                        <option value="" disabled>Seçin...</option>
                                        {csvHeaders.map(h => <option key={h} value={h}>{h}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label htmlFor="map_expiry_date" className="block text-sm font-medium text-gray-300 mb-2">İlaç Bitiş Tarihi <span className="text-red-500">*</span></label>
                                    <select 
                                        name="expiry_date" 
                                        id="map_expiry_date" 
                                        value={mappings.expiry_date}
                                        onChange={handleMappingChange}
                                        className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white"
                                    >
                                        <option value="" disabled>Seçin...</option>
                                        {csvHeaders.map(h => <option key={h} value={h}>{h}</option>)}
                                    </select>
                                </div>
                                <div className="md:col-span-3"><hr className="border-gray-700"/></div>
                                
                                {/* --- OPSİYONEL ALANLAR --- */}
                                <div>
                                    <label htmlFor="map_report_number" className="block text-sm font-medium text-gray-300 mb-2">Rapor Numarası (Ops.)</label>
                                    <select 
                                        name="report_number" 
                                        id="map_report_number" 
                                        value={mappings.report_number}
                                        onChange={handleMappingChange}
                                        className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white"
                                    >
                                        <option value="">Seçin...</option>
                                        {csvHeaders.map(h => <option key={h} value={h}>{h}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label htmlFor="map_reminder" className="block text-sm font-medium text-gray-300 mb-2">Hatırlatma Süresi (Gün - Ops.)</label>
                                    <select 
                                        name="reminder_days_before" 
                                        id="map_reminder" 
                                        value={mappings.reminder_days_before}
                                        onChange={handleMappingChange}
                                        className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white"
                                    >
                                        <option value="">Seçin (Varsayılan: 3 gün)</option>
                                        {csvHeaders.map(h => <option key={h} value={h}>{h}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label htmlFor="map_doctor_name" className="block text-sm font-medium text-gray-300 mb-2">Doktor Adı (Ops.)</label>
                                    <select 
                                        name="doctor_name" 
                                        id="map_doctor_name" 
                                        value={mappings.doctor_name}
                                        onChange={handleMappingChange}
                                        className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white"
                                    >
                                        <option value="">Seçin...</option>
                                        {csvHeaders.map(h => <option key={h} value={h}>{h}</option>)}
                                    </select>
                                </div>
                            </div>
                        </div>
                    )}
                    
                    <button
                        onClick={handleUpload}
                        disabled={isProcessing || !file || !mappings.phone || !mappings.expiry_date || !mappings.drug_name || !mappings.barcode || !mappings.report_name}
                        className="w-full py-3 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white rounded-xl font-semibold transition-all flex items-center justify-center gap-2"
                    >
                        {isProcessing ? <Loader className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
                        {isProcessing ? 'Yükleniyor...' : `${csvData.length} Rapor Satırını Yükle`}
                    </button>
                </div>
            </div>
        </div>
    );
}