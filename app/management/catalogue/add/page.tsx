'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { WineFormData } from '@/types/wine';
import { wineService } from '@/services/wineService';
import toast from 'react-hot-toast';

export default function AddWinePage() {
  const router = useRouter();
  const [formData, setFormData] = useState<WineFormData>({
    name: '',
    producer: '',
    vintage: new Date().getFullYear(),
    price: 0,
    purchasePrice: 0,
    stock: 0,
    description: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Normalisation du nom du producteur en majuscules
      const normalizedData = {
        ...formData,
        producer: formData.producer.toUpperCase()
      };
      await wineService.createWine(normalizedData);
      toast.success('Vin ajouté avec succès');
      router.push('/management/catalogue');
    } catch (error) {
      toast.error('Erreur lors de l\'ajout du vin');
    }
  };

  return (
    <div className="min-h-screen bg-emerald-50 p-4">
      <div className="max-w-3xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <button
            onClick={() => router.back()}
            className="text-emerald-600 hover:text-emerald-800 flex items-center"
          >
            ← Retour
          </button>
          <h1 className="text-2xl font-bold text-emerald-800">
            Ajouter un Vin
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow-sm">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-emerald-700 mb-1">
                Nom du vin
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full rounded-md border-emerald-200 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 text-gray-900 placeholder-gray-400"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-emerald-700 mb-1">
                Producteur
              </label>
              <input
                type="text"
                required
                value={formData.producer}
                onChange={(e) => setFormData({ ...formData, producer: e.target.value })}
                className="w-full rounded-md border-emerald-200 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 text-gray-900 placeholder-gray-400"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-emerald-700 mb-1">
                  Millésime
                </label>
                <input
                  type="number"
                  required
                  value={formData.vintage}
                  onChange={(e) => setFormData({ ...formData, vintage: parseInt(e.target.value) })}
                  className="w-full rounded-md border-emerald-200 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 text-gray-900 placeholder-gray-400"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-emerald-700 mb-1">
                  Prix de vente
                </label>
                <input
                  type="number"
                  required
                  step="0.01"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) })}
                  className="w-full rounded-md border-emerald-200 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 text-gray-900 placeholder-gray-400"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-emerald-700 mb-1">
                  Prix d'achat
                </label>
                <input
                  type="number"
                  required
                  step="0.01"
                  value={formData.purchasePrice}
                  onChange={(e) => setFormData({ ...formData, purchasePrice: parseFloat(e.target.value) })}
                  className="w-full rounded-md border-emerald-200 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 text-gray-900 placeholder-gray-400"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-emerald-700 mb-1">
                  Stock
                </label>
                <input
                  type="number"
                  required
                  value={formData.stock}
                  onChange={(e) => setFormData({ ...formData, stock: parseInt(e.target.value) })}
                  className="w-full rounded-md border-emerald-200 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 text-gray-900 placeholder-gray-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-emerald-700 mb-1">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full rounded-md border-emerald-200 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 text-gray-900 placeholder-gray-400"
                rows={3}
              />
            </div>
          </div>

          <div className="mt-6 flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-600 text-white rounded-md hover:bg-emerald-700 transition-colors duration-200"
            >
              Ajouter
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
