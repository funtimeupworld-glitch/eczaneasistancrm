import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Tags, Loader, AlertCircle, Plus, Trash } from 'lucide-react';

// Backend'den gelen kategori objesinin tipi
interface Category {
  id: number;
  name: string;
}

export function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [newCategoryName, setNewCategoryName] = useState("");
  
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 1. Kategorileri Yükle (GET /api/categories)
  const fetchCategories = async () => {
    setIsLoading(true);
    setError(null); // Hata mesajını temizle
    try {
      const response = await axios.get('/api/categories');
      
      // --- DÖNEN İMLEÇ DÜZELTMESİ ---
      const categoriesData = Array.isArray(response.data) 
          ? response.data 
          : (response.data.data || []);
      // --- DÜZELTME BİTİŞİ ---

      setCategories(categoriesData);

    } catch (err: any) {
      console.error("Kategoriler yüklenemedi:", err);
      setError(err.response?.data?.error || 'Kategoriler yüklenemedi.');
    } finally {
      setIsLoading(false);
    }
  };

  // Sayfa açıldığında kategorileri yükle
  useEffect(() => {
    fetchCategories();
  }, []);

  // 2. Yeni Kategori Ekle (POST /api/categories)
  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return; // Boşsa ekleme

    setIsSaving(true);
    setError(null);
    try {
      await axios.post('/api/categories', {
        name: newCategoryName,
      });
      setNewCategoryName(""); 
      await fetchCategories(); // Listeyi yenile
      
    } catch (err: any) {
      setError(err.response?.data?.errors?.name[0] || 'Kategori eklenirken bir hata oluştu.');
    } finally {
      setIsSaving(false);
    }
  };

  // 3. Kategoriyi Sil (DELETE /api/categories/:id)
  const handleDeleteCategory = async (categoryId: number) => {
    // window.confirm() kaldırıldı, bu ortamda çalışmaz.
    console.log(`Kategori silme (ID: ${categoryId}). UI modalı gerekli.`);
    setError(null);
    try {
      await axios.delete(`/api/categories/${categoryId}`);
      await fetchCategories(); // Listeyi yenile
    } catch (err: any) {
      setError(err.response?.data?.error || 'Kategori silinirken bir hata oluştu.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-8 flex items-center gap-3">
        <Tags className="w-7 h-7" />
        Müşteri Kategorileri
      </h1>
      
      <p className="text-gray-400 mb-6">
        Müşterilerinizi gruplamak için özel kategoriler oluşturun (örn: "Diyabet Hastaları", "Cilt Bakım Müşterisi", "Raporlu Hastalar").
        Bu kategorileri daha sonra kampanya gönderimlerinde filtrelemek için kullanabilirsiniz.
      </p>

      {/* Hata Mesajı Alanı */}
      {error && (
        <div className="bg-red-900/50 border border-red-700 text-red-300 p-4 rounded-lg flex items-start gap-3 mb-6">
          <AlertCircle className="w-6 h-6 flex-shrink-0 mt-1" />
          <p>{error}</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Sol Taraf: Yeni Kategori Ekleme Formu */}
        <div className="bg-gray-800 p-6 rounded-lg border border-gray-700">
          <h2 className="text-xl font-semibold mb-4">Yeni Kategori Ekle</h2>
          <form onSubmit={handleAddCategory} className="flex gap-3">
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="Kategori Adı (örn: Diyabet Hastaları)"
              className="flex-grow p-3 rounded bg-gray-700 border border-gray-600 text-white focus:ring-blue-500 focus:border-blue-500"
              disabled={isSaving}
            />
            <button
              type="submit"
              className="flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded transition duration-200 disabled:opacity-50"
              disabled={isSaving || !newCategoryName.trim()}
            >
              {isSaving ? <Loader className="w-5 h-5 animate-spin" /> : <Plus className="w-5 h-5" />}
            </button>
          </form>
        </div>

        {/* Sağ Taraf: Mevcut Kategoriler Listesi */}
        <div className="bg-gray-800 p-6 rounded-lg border border-gray-700">
          <h2 className="text-xl font-semibold mb-4">Mevcut Kategoriler</h2>
          {isLoading ? (
            <div className="flex items-center justify-center h-full text-gray-400">
              <Loader className="w-5 h-5 animate-spin mr-2" /> Yükleniyor...
            </div>
          ) : categories.length === 0 && !error ? ( // !error eklendi
            <p className="text-gray-400">Henüz hiç kategori oluşturulmamış.</p>
          ) : (
            <div className="space-y-3 max-h-64 overflow-y-auto pr-2">
              {categories.map((category) => (
                <div
                  key={category.id}
                  className="flex items-center justify-between p-3 bg-gray-700 rounded-lg"
                >
                  <span className="text-white font-medium">{category.name}</span>
                  <button
                    onClick={() => handleDeleteCategory(category.id)}
                    className="p-1 text-red-400 hover:text-red-300 hover:bg-red-800/50 rounded"
                    title="Kategoriyi Sil"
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