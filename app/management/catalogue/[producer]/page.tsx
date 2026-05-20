'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Wine } from '@/types/wine';
import { wineService } from '@/services/wineService';
import toast from 'react-hot-toast';

export default function ProducerWinesPage({ params }: { params: { producer: string } }) {
  const [wines, setWines] = useState<Wine[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingWine, setEditingWine] = useState<Wine | null>(null);
  const router = useRouter();
  const producer = decodeURIComponent(params.producer);

  useEffect(() => {
    loadWines();
  }, [producer]);

  const loadWines = async () => {
    try {
      const allWines = await wineService.getAll();
      const producerWines = allWines
        .filter(wine => wine.producer.toUpperCase() === producer.toUpperCase())
        .map(wine => ({
          ...wine,
          purchasePrice: wine.purchasePrice || 0 // Valeur par défaut si non définie
        }));
      setWines(producerWines);
    } catch (error) {
      toast.error('Erreur lors du chargement des vins');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = async (wine: Wine) => {
    setEditingWine({
      ...wine,
      purchasePrice: wine.purchasePrice || 0 // Valeur par défaut si non définie
    });
  };

  const handleDelete = async (wine: Wine) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce vin ?')) return;

    try {
      await wineService.deleteWine(wine.id);
      toast.success('Vin supprimé avec succès');
      loadWines();
    } catch (error) {
      toast.error('Erreur lors de la suppression');
    }
  };

  const handleUpdate = async (wine: Wine, updates: Partial<Wine>) => {
    try {
      // Normalisation du nom du producteur en majuscules
      const normalizedUpdates = {
        ...updates,
        producer: updates.producer?.toUpperCase() || wine.producer.toUpperCase()
      };
      await wineService.updateWine(wine.id, normalizedUpdates);
      setEditingWine(null);
      toast.success('Vin mis à jour avec succès');
      loadWines();
    } catch (error) {
      toast.error('Erreur lors de la mise à jour');
    }
  };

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
        <div className="flex justify-between items-center mb-6">
          <div>
            <button
              onClick={() => router.back()}
              className="text-emerald-600 hover:text-emerald-800 mb-2 flex items-center"
            >
              ← Retour
            </button>
            <h1 className="text-2xl font-bold text-emerald-800">
              {producer}
            </h1>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="grid grid-cols-1 divide-y divide-emerald-100">
            {wines.map((wine) => (
              <div key={wine.id} className="p-4 hover:bg-emerald-50">
                {editingWine?.id === wine.id ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-emerald-700 mb-1">
                          Nom
                        </label>
                        <input
                          type="text"
                          value={editingWine.name}
                          onChange={(e) => setEditingWine({ ...editingWine, name: e.target.value })}
                          className="w-full rounded-md border-emerald-200 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 text-gray-900 placeholder-gray-400"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-emerald-700 mb-1">
                          Millésime
                        </label>
                        <input
                          type="number"
                          value={editingWine.vintage}
                          onChange={(e) => setEditingWine({ ...editingWine, vintage: parseInt(e.target.value) })}
                          className="w-full rounded-md border-emerald-200 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 text-gray-900 placeholder-gray-400"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-emerald-700 mb-1">
                          Prix de vente
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          value={editingWine.price}
                          onChange={(e) => setEditingWine({ ...editingWine, price: parseFloat(e.target.value) })}
                          className="w-full rounded-md border-emerald-200 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 text-gray-900 placeholder-gray-400"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-emerald-700 mb-1">
                          Prix d'achat
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          value={editingWine.purchasePrice}
                          onChange={(e) => setEditingWine({ ...editingWine, purchasePrice: parseFloat(e.target.value) })}
                          className="w-full rounded-md border-emerald-200 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 text-gray-900 placeholder-gray-400"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-emerald-700 mb-1">
                          Stock
                        </label>
                        <input
                          type="number"
                          value={editingWine.stock}
                          onChange={(e) => setEditingWine({ ...editingWine, stock: parseInt(e.target.value) })}
                          className="w-full rounded-md border-emerald-200 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 text-gray-900 placeholder-gray-400"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-emerald-700 mb-1">
                        Description
                      </label>
                      <textarea
                        value={editingWine.description || ''}
                        onChange={(e) => setEditingWine({ ...editingWine, description: e.target.value })}
                        className="w-full rounded-md border-emerald-200 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 text-gray-900 placeholder-gray-400"
                        rows={2}
                      />
                    </div>
                    <div className="flex justify-end space-x-2">
                      <button
                        onClick={() => setEditingWine(null)}
                        className="px-3 py-1.5 border border-emerald-300 text-emerald-700 rounded-md hover:bg-emerald-50"
                      >
                        Annuler
                      </button>
                      <button
                        onClick={() => handleUpdate(wine, editingWine)}
                        className="px-3 py-1.5 bg-emerald-600 text-white rounded-md hover:bg-emerald-700"
                      >
                        Enregistrer
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <div className="flex-grow">
                      <div className="flex items-baseline">
                        <h3 className="text-lg font-medium text-emerald-800">
                          {wine.name}
                        </h3>
                        <span className="ml-2 text-emerald-600">
                          {wine.vintage}
                        </span>
                      </div>
                      {wine.description && (
                        <p className="text-sm text-emerald-600 mt-1">
                          {wine.description}
                        </p>
                      )}
                      <div className="mt-1 text-sm text-emerald-700">
                        Prix de vente: {wine.price.toFixed(2)} € | Prix d'achat: {(wine.purchasePrice || 0).toFixed(2)} € | Stock: {wine.stock}
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleEdit(wine)}
                        className="text-emerald-600 hover:text-emerald-800"
                      >
                        Modifier
                      </button>
                      <button
                        onClick={() => handleDelete(wine)}
                        className="text-rose-600 hover:text-rose-800"
                      >
                        Supprimer
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {wines.length === 0 && (
          <div className="text-center py-8 text-emerald-600">
            Aucun vin trouvé pour ce producteur
          </div>
        )}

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
