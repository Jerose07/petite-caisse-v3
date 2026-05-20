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

  const handleDeleteProducer = async (producer: string) => {
    const producerWines = wines.filter(wine => wine.producer.toUpperCase() === producer);
    const confirmed = confirm(
      `Attention : vous allez supprimer le producteur "${producer}" et ses ${producerWines.length} référence(s).\n\nCette action est irréversible.\n\nConfirmer la suppression ?`
    );

    if (!confirmed) return;

    try {
      await Promise.all(producerWines.map(wine => wineService.deleteWine(wine.id)));
      toast.success('Producteur supprimé avec succès');
      await loadWines();
    } catch (error) {
      toast.error('Erreur lors de la suppression du producteur');
    }
  };

  // Grouper les vins par producteur
  const producers = Array.from(new Set(wines.map(wine => wine.producer.toUpperCase()))).sort();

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
            <div
              key={producer}
              className="bg-white p-6 rounded-xl shadow-sm hover:shadow-md transition-all duration-200 border border-emerald-100 hover:border-emerald-200 group relative"
            >
              <button
                onClick={() => router.push(`/management/catalogue/${encodeURIComponent(producer)}`)}
                className="w-full text-left pr-8"
              >
                <h3 className="text-lg font-medium text-emerald-800 group-hover:text-emerald-600 transition-colors">
                  {producer}
                </h3>
                <p className="text-sm text-emerald-600 mt-2">
                  {wines.filter(w => w.producer.toUpperCase() === producer).length} vins
                </p>
              </button>
              <button
                type="button"
                onClick={() => handleDeleteProducer(producer)}
                className="absolute top-4 right-4 text-gray-400 hover:text-red-500 transition-colors"
                title="Supprimer le producteur"
                aria-label={`Supprimer le producteur ${producer}`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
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
