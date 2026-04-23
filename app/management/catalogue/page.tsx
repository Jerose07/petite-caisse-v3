'use client';

import { useState, useEffect } from 'react';
import { Wine } from '@/types/wine';
import { wineService } from '@/services/wineService';
import toast from 'react-hot-toast';
import { useRouter } from 'next/navigation';

export default function CataloguePage() {
  const [wines, setWines] = useState<Wine[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    loadWines();
  }, []);

  const loadWines = async () => {
    try {
      const data = await wineService.getAllWines();
      setWines(data);
    } catch (error) {
      toast.error('Erreur lors du chargement des vins');
    } finally {
      setLoading(false);
    }
  };

  // Grouper les vins par producteur
  const producers = [...new Set(wines.map(wine => wine.producer.toUpperCase()))].sort();

  if (loading) {
    return (
      <div className="min-h-screen bg-emerald-50 p-4">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-2xl font-bold text-emerald-800 mb-4">Chargement...</h1>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-emerald-50 p-4">
      <div className="max-w-7xl mx-auto">
        <button
          onClick={() => router.push('/management')}
          className="text-emerald-600 hover:text-emerald-800 mb-2 flex items-center"
        >
          ← Retour
        </button>

        <div className="flex justify-between items-center mb-8">
          <h1 className="text-2xl font-bold text-emerald-800">
            Catalogue des Vins
          </h1>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {producers.map((producer) => (
            <button
              key={producer}
              onClick={() => router.push(`/management/catalogue/${encodeURIComponent(producer)}`)}
              className="bg-white p-6 rounded-xl shadow-sm hover:shadow-md transition-all duration-200 border border-emerald-100 hover:border-emerald-200 text-left group"
            >
              <h3 className="text-lg font-medium text-emerald-800 group-hover:text-emerald-600 transition-colors">
                {producer}
              </h3>
              <p className="text-sm text-emerald-600 mt-2">
                {wines.filter(w => w.producer.toUpperCase() === producer).length} vins
              </p>
            </button>
          ))}
        </div>

        {/* Bouton d'ajout flottant */}
        <button
          onClick={() => router.push('/management/catalogue/add')}
          className="fixed bottom-6 right-6 w-14 h-14 bg-emerald-600 text-white rounded-full shadow-lg hover:bg-emerald-700 flex items-center justify-center text-2xl transition-colors duration-200"
          aria-label="Ajouter un vin"
        >
          +
        </button>
      </div>
    </div>
  );
}
