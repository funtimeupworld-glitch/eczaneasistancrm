import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useOutletContext } from 'react-router-dom';
import { Package, Loader, AlertCircle, Plus, Edit, Trash, X, Save, Search, Upload, Barcode, DollarSign, ListChecks } from 'lucide-react';
// HATA DÜZELTMESİ: 'import * as Papa from ...' satırı TAMAMEN KALDIRILDI.
// Kütüphane aşağıda 'useEffect' içinde yüklenecek.

// --- Context Tipleri (Standart) ---
interface UserInterface { name: string; }
type DashboardContext = {
    user: UserInterface | null;
}
// --- Bitiş ---

interface Product {
    id: number;
    name: string;
    barcode: string | null;
    stock_quantity: number;
    price: number | null;
    source: string;
}

// Form verisi için tip (Yeni/Düzenle)
type ProductFormData = {
    name: string;
    barcode: string;
    stock_quantity: number;
    price: number | string; // Fiyat string olarak da gelebilir
    source: string;
};

export function ProductsPage() {
    const { user } = useOutletContext<DashboardContext>();
    
    const [products, setProducts] = useState<Product[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    
    const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    // HATA DÜZELTMESİ: PapaParse kütüphanesinin yüklenme durumunu takip et
    const [isPapaLoading, setIsPapaLoading] = useState(true);

    const [editingProduct, setEditingProduct] = useState<Product | null>(null);
    const [formData, setFormData] = useState<ProductFormData>({
        name: '', barcode: '', stock_quantity: 0, price: '', source: 'manual'
    });

    // --- HATA DÜZELTMESİ: PapaParse Kütüphanesini Güvenli Yükleme ---
    useEffect(() => {
        // Bu script'in zaten yüklenip yüklenmediğini kontrol et
        // @ts-ignore
        if (window.Papa) {
            setIsPapaLoading(false);
            return;
        }

        const script = document.createElement('script');
        script.id = 'papaparse-script'; // Tekrar eklenmesini önlemek için ID
        script.src = "https://cdnjs.cloudflare.com/ajax/libs/PapaParse/5.4.1/papaparse.min.js";
        script.async = true;
        
        script.onload = () => {
            console.log("PapaParse başarıyla yüklendi.");
            setIsPapaLoading(false);
        };
        
        script.onerror = () => {
            console.error("PapaParse yüklenemedi!");
            setError("Toplu yükleme modülü yüklenemedi. Sayfayı yenileyin.");
            setIsPapaLoading(false);
        };
        
        document.body.appendChild(script);

    }, []); // Sadece bir kez çalış


    // Ürünleri Çek (ve Arama Yap)
    const fetchProducts = async () => {
        setIsLoading(true);
        setError(null);
        try {
            const response = await axios.get('/api/products', {
                params: { search: searchTerm } // Arama parametresi
            });
            
            // DÖNEN İMLEÇ DÜZELTMESİ: Verinin dizi veya nesne olmasına karşı koruma
            const productsData = Array.isArray(response.data) 
                ? response.data 
                : (response.data.data || []);
            
            setProducts(productsData);

        } catch (err: any) {
            console.error("Ürün listesi çekilemedi:", err);
            setError('Ürün listesi çekilemedi.');
        } finally {
            setIsLoading(false);
        }
    };

    // Sayfa yüklendiğinde ve arama terimi değiştiğinde veriyi çek
    useEffect(() => {
        if (user) {
            const delayDebounceFn = setTimeout(() => {
                fetchProducts();
            }, 300); // Kullanıcı yazmayı bıraktıktan 300ms sonra ara
            
            return () => clearTimeout(delayDebounceFn);
        }
    }, [user, searchTerm]);

    // Modal Açma/Kapama
    const handleOpenModal = (product: Product | null = null) => {
        if (product) {
            setEditingProduct(product);
            setFormData({ 
                name: product.name, 
                barcode: product.barcode || '', 
                stock_quantity: product.stock_quantity, 
                price: product.price || '', 
                source: product.source
            });
        } else {
            setEditingProduct(null);
            setFormData({ name: '', barcode: '', stock_quantity: 0, price: '', source: 'manual' });
        }
        setIsModalOpen(true);
        setError(null);
    };
    const handleCloseModal = () => setIsModalOpen(false);

    // Form Değişiklikleri
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    // Kaydet (Yeni veya Güncelle)
    const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    
    try {
        
        // Fiyatı sayıya çevir veya null yap
        const dataToSave = {
            ...formData,
            // NOT: TS uyumu için String() metodunu kullanıyorum
            price: formData.price ? parseFloat(formData.price.toString()) : null,
            stock_quantity: parseInt(formData.stock_quantity.toString(), 10)
        };

        if (editingProduct) {
            // Güncelleme (PUT)
            await axios.put(`/api/products/${editingProduct.id}`, dataToSave);
            // setProducts mantığı yerine, listeyi baştan çekiyoruz (daha güvenli)
            
        } else {
            // Yeni Ürün Oluşturma (POST)
            await axios.post('/api/products', dataToSave);
        }
        
        // --- KRİTİK EKSİK ADIM ---
        // Yeni listeyi Back-end'den çekerek Front-end'i güncel tut.
        await fetchProducts(); // <--- Listenin güncellenmesi için buraya eklendi!
        // --- BİTİŞ ---
        
        handleCloseModal(); // Modalı kapat
    } catch (err: any) {
         console.error("Kaydetme hatası:", err.response);
         setError(err.response?.data?.message || 'Ürün kaydedilemedi.');
    } finally {
        setIsSaving(false);
    }
};

    // Silme
    const handleDelete = async (productId: number) => {
        // window.confirm() kaldırıldı.
        console.log(`Silme onayı istendi (ID: ${productId}). Bu ortamda UI modalı gerekir.`);
        
        try {
            await axios.delete(`/api/products/${productId}`);
            setProducts(products.filter(p => p.id !== productId));
        } catch (err: any) {
            setError('Ürün silinemedi.');
        }
    };
    
    // Toplu Yükleme Modalını Aç/Kapa
    const handleOpenUploadModal = () => setIsUploadModalOpen(true);
    const handleCloseUploadModal = () => setIsUploadModalOpen(false);

    return (
        <div className="max-w-7xl mx-auto">
            <div className="flex justify-between items-center mb-8">
                <h1 className="text-3xl font-bold flex items-center gap-3">
                    <Package className="w-7 h-7" />
                    Stok Yönetimi
                </h1>
                <div className="flex gap-3">
                    <button
                        onClick={handleOpenUploadModal}
                        disabled={isPapaLoading} // HATA DÜZELTMESİ: Kütüphane yüklenene kadar butonu kilitle
                        className="flex items-center gap-2 bg-gray-600 hover:bg-gray-500 text-white font-bold py-2 px-4 rounded-lg transition duration-200 disabled:opacity-50"
                    >
                        <Upload className="w-5 h-5" />
                        {isPapaLoading ? 'Yükleniyor...' : 'Toplu Yükle (CSV)'}
                    </button>
                    <button
                        onClick={() => handleOpenModal(null)}
                        className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg transition duration-200"
                    >
                        <Plus className="w-5 h-5" />
                        Manuel Ürün Ekle
                    </button>
                </div>
            </div>

            {/* Arama Çubuğu */}
            <div className="relative mb-6">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input 
                    type="text"
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    placeholder="İlaç adı veya barkod ile ara..."
                    className="w-full bg-gray-800 text-white rounded-xl pl-12 pr-4 py-4 border border-gray-700 focus:ring-blue-500"
                />
            </div>

            {error && (
                <div className="bg-red-900/50 border border-red-700 text-red-300 p-4 rounded-lg flex gap-3 mb-6">
                    <AlertCircle className="w-5 h-5" /> {error}
                </div>
            )}
            
            {/* Ürün Listesi */}
            <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
                <table className="min-w-full divide-y divide-gray-700">
                    <thead className="bg-gray-700/50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Ürün Adı</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Barkod</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Stok Adedi</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Fiyat (TL)</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-300 uppercase">İşlemler</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-700">
                        {isLoading ? (
                            <tr><td colSpan={5} className="text-center p-8 text-gray-400"><Loader className="w-6 h-6 animate-spin mx-auto" /></td></tr>
                        ) : products.length === 0 ? (
                            <tr><td colSpan={5} className="text-center p-8 text-gray-400">
                                {searchTerm ? 'Aramanızla eşleşen ürün bulunamadı.' : 'Kayıtlı ürün bulunamadı.'}
                            </td></tr>
                        ) : (
                            products.map((product) => (
                                <tr key={product.id} className="hover:bg-gray-700/50">
                                    <td className="px-6 py-4 text-sm font-medium text-white">{product.name}</td>
                                    <td className="px-6 py-4 text-sm text-gray-300 font-mono">{product.barcode || '-'}</td>
                                    <td className="px-6 py-4 text-sm text-blue-400 font-bold">{product.stock_quantity} adet</td>
                                    <td className="px-6 py-4 text-sm text-gray-300">{product.price ? `₺${product.price}` : '-'}</td>
                                    <td className="px-6 py-4 text-right text-sm space-x-2">
                                        <button onClick={() => handleOpenModal(product)} className="p-2 text-yellow-400 hover:text-yellow-300"><Edit className="w-4 h-4" /></button>
                                        <button onClick={() => handleDelete(product.id)} className="p-2 text-red-500 hover:text-red-400"><Trash className="w-4 h-4" /></button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Modal: Yeni/Düzenle */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-gray-800 rounded-2xl shadow-2xl w-full max-w-lg border border-gray-700">
                        <div className="flex items-center justify-between p-6 border-b border-gray-700">
                            <h3 className="font-bold text-white text-xl">
                                {editingProduct ? 'Ürünü Düzenle' : 'Yeni Ürün Ekle'}
                            </h3>
                            <button onClick={handleCloseModal} className="text-gray-400 hover:text-white"><X className="w-5 h-5" /></button>
                        </div>
                        
                        <form onSubmit={handleSave} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
                            {error && (
                                <div className="bg-red-900/50 text-red-300 p-3 rounded-lg text-sm flex gap-2">
                                    <AlertCircle className="w-5 h-5" /> {error}
                                </div>
                            )}
                            <div>
                                <label htmlFor="name" className="block text-sm font-medium text-gray-300 mb-2">Ürün Adı</label>
                                <input type="text" name="name" id="name" value={formData.name} onChange={handleChange} required className="w-full bg-gray-700 text-white rounded-xl p-3 border border-gray-600 focus:ring-blue-500" />
                            </div>
                            <div>
                                <label htmlFor="barcode" className="block text-sm font-medium text-gray-300 mb-2">Barkod</label>
                                <input type="text" name="barcode" id="barcode" value={formData.barcode} onChange={handleChange} placeholder="Opsiyonel" className="w-full bg-gray-700 text-white rounded-xl p-3 border border-gray-600 focus:ring-blue-500" />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label htmlFor="stock_quantity" className="block text-sm font-medium text-gray-300 mb-2">Stok Adedi</label>
                                    <input type="number" name="stock_quantity" id="stock_quantity" value={formData.stock_quantity} onChange={handleChange} required className="w-full bg-gray-700 text-white rounded-xl p-3 border border-gray-600 focus:ring-blue-500" />
                                </div>
                                <div>
                                    <label htmlFor="price" className="block text-sm font-medium text-gray-300 mb-2">Fiyat (₺)</label>
                                    <input type="number" step="0.01" name="price" id="price" value={formData.price} onChange={handleChange} placeholder="Opsiyonel" className="w-full bg-gray-700 text-white rounded-xl p-3 border border-gray-600 focus:ring-blue-500" />
                                </div>
                            </div>
                            
                            <button
                                type="submit"
                                disabled={isSaving}
                                className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl font-semibold transition-all flex items-center justify-center gap-2"
                            >
                                {isSaving ? <Loader className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                                {isSaving ? 'Kaydediliyor...' : 'Kaydet'}
                            </button>
                        </form>
                    </div>
                </div>
            )}
            
            {/* Toplu Yükleme Modalı */}
            {isUploadModalOpen && (
                 <UploadModal 
                    onClose={handleCloseUploadModal} 
                    onUploadSuccess={() => {
                        fetchProducts(); // Liste yenilensin
                        handleCloseUploadModal();
                    }}
                />
            )}
        </div>
    );
}


// --- YENİ: Sütun Eşleştirmeli Toplu Yükleme Modalı (Aşama 4) ---
interface UploadModalProps {
    onClose: () => void;
    onUploadSuccess: () => void;
}

function UploadModal({ onClose, onUploadSuccess }: UploadModalProps) {
    const [file, setFile] = useState<File | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [uploadError, setUploadError] = useState<string | null>(null);
    
    // CSV'den okunan başlıklar
    const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
    // Eşleştirme state'i
    const [mappings, setMappings] = useState({
        name: '',
        barcode: '',
        stock: '',
        price: '', // <-- EKSİK OLAN PRICE ALANI BURAYA EKLENDİ
    });
    // CSV'den okunan tam veri
    const [csvData, setCsvData] = useState<any[]>([]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            const selectedFile = e.target.files[0];
            setFile(selectedFile);
            setUploadError(null);
            
            // HATA DÜZELTMESİ: 'Papa' yerine 'window.Papa' kullan
            // @ts-ignore
            const Papa = window.Papa;
            if (!Papa) {
                setUploadError("CSV okuyucu kütüphanesi yüklenemedi. Sayfayı yenileyip tekrar deneyin.");
                return;
            }

            // PapaParse ile CSV başlıklarını oku
            Papa.parse(selectedFile, {
                header: true,
                skipEmptyLines: true,
                preview: 1, // Sadece ilk satırı (başlık) oku
                transformHeader: (h: string) => h.trim(), // Başlıklardaki boşlukları temizle
                complete: (results: any) => {
                    const headers = results.meta.fields || [];
                    setCsvHeaders(headers);
                    // Otomatik eşleştirme yapmayı dene
                    setMappings({
                        name: headers.find((h: string) => h.toLowerCase().includes('ad') || h.toLowerCase().includes('name')) || '',
                        barcode: headers.find((h: string) => h.toLowerCase().includes('barkod') || h.toLowerCase().includes('barcode')) || '',
                        stock: headers.find((h: string) => h.toLowerCase().includes('stok') || h.toLowerCase().includes('miktar')) || ''
                    });
                }
            });

            // PapaParse ile CSV'nin tamamını oku
            Papa.parse(selectedFile, {
                header: true,
                skipEmptyLines: true,
                transformHeader: (h: string) => h.trim(), // Başlıklardaki boşlukları temizle
                complete: (results: any) => {
                    setCsvData(results.data);
                }
            });
        }
    };
    
    const handleMappingChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setMappings({ ...mappings, [e.target.name]: e.target.value });
    };
    
    // Veriyi Backend'e Yükle
    const handleUpload = async () => {
        if (!file || csvData.length === 0 || !mappings.name || !mappings.stock) {
            setUploadError('Lütfen bir dosya seçin ve "Ürün Adı" ile "Stok Adedi" sütunlarını eşleştirin.');
            return;
        }
        
        setIsProcessing(true);
        setUploadError(null);

        try {
            // Veriyi ve Eşleştirme bilgisini backend'e gönder
            const response = await axios.post('/api/products/bulk-upload', {
                data: csvData,
                mappings: mappings
            });
            console.log(response.data.message || 'Ürünler başarıyla yüklendi!');
            onUploadSuccess();
        } catch (err: any) {
            setUploadError(err.response?.data?.message || 'Yükleme sırasında bir sunucu hatası oluştu.');
        } finally {
            setIsProcessing(false);
        }
    };
    
    // Bu modal için şablon indirme yok, çünkü eczacı kendi otomasyonunun çıktısını kullanacak.

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-gray-800 rounded-2xl shadow-2xl w-full max-w-2xl border border-gray-700">
                <div className="flex items-center justify-between p-6 border-b border-gray-700">
                    <h3 className="font-bold text-white text-xl">Toplu Stok Yükle (CSV)</h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-white"><X className="w-5 h-5" /></button>
                </div>
                
                <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
                    {uploadError && (
                        <div className="bg-red-900/50 text-red-300 p-3 rounded-lg text-sm flex gap-2">
                            <AlertCircle className="w-5 h-5 flex-shrink-0" /> {uploadError}
                        </div>
                    )}
                    
                    <p className="text-gray-300">
                        Eczane otomasyon yazılımınızdan (Farmakom, RxMedia, İlbe vb.) aldığınız CSV veya Excel (CSV olarak kaydedilmiş) dosyasını buraya yükleyin.
                    </p>
                    
                    <div>
                        <label htmlFor="csvFile" className="block text-sm font-medium text-gray-300 mb-2">1. CSV Dosyasını Seçin</label>
                        <input 
                            type="file" 
                            id="csvFile"
                            accept=".csv"
                            onChange={handleFileChange}
                            className="w-full text-sm text-gray-300 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-700 cursor-pointer"
                        />
                    </div>
                    
                    {/* Sütun Eşleştirme Alanı */}
                    {csvHeaders.length > 0 && (
                        <div className="bg-gray-900 p-6 rounded-lg border border-gray-700">
                            <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                                <ListChecks className="w-5 h-5 text-blue-400" />
                                2. Sütunları Eşleştirin
                            </h4>
                            <p className="text-sm text-gray-400 mb-4">Lütfen CSV dosyanızdaki sütun başlıklarını sistemdeki alanlarla eşleştirin.</p>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label htmlFor="map_name" className="block text-sm font-medium text-gray-300 mb-2">Ürün Adı <span className="text-red-500">*</span></label>
                                    <select 
                                        name="name" 
                                        id="map_name" 
                                        value={mappings.name}
                                        onChange={handleMappingChange}
                                        className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white"
                                    >
                                        <option value="" disabled>Seçin...</option>
                                        {csvHeaders.map(h => <option key={h} value={h}>{h}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label htmlFor="map_barcode" className="block text-sm font-medium text-gray-300 mb-2">Barkod (Opsiyonel)</label>
                                    <select 
                                        name="barcode" 
                                        id="map_barcode" 
                                        value={mappings.barcode}
                                        onChange={handleMappingChange}
                                        className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white"
                                    >
                                        <option value="">Seçin...</option>
                                        {csvHeaders.map(h => <option key={h} value={h}>{h}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label htmlFor="map_stock" className="block text-sm font-medium text-gray-300 mb-2">Stok Adedi <span className="text-red-500">*</span></label>
                                    <select 
                                        name="stock" 
                                        id="map_stock" 
                                        value={mappings.stock}
                                        onChange={handleMappingChange}
                                        className="w-full p-2 bg-gray-700 border border-gray-600 rounded text-white"
                                    >
                                        <option value="" disabled>Seçin...</option>
                                        {csvHeaders.map(h => <option key={h} value={h}>{h}</option>)}
                                    </select>
                                </div>
                                <div>
    <label htmlFor="map_price" className="block text-sm font-medium text-gray-300 mb-2">Fiyat (Opsiyonel)</label>
    <select 
        name="price" // <-- name'in "price" olduğundan emin olun
        id="map_price" 
        value={mappings.price}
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
                        disabled={isProcessing || !file || !mappings.name || !mappings.stock}
                        className="w-full py-3 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white rounded-xl font-semibold transition-all flex items-center justify-center gap-2"
                    >
                        {isProcessing ? <Loader className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
                        {isProcessing ? 'Yükleniyor...' : `${csvData.length} Ürünü Yükle`}
                    </button>
                </div>
            </div>
        </div>
    );
}