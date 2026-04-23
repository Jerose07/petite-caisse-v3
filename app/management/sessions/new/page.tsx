'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { sessionService } from '@/services/sessionService';
import { Location } from '@/types/session';
import toast from 'react-hot-toast';

export default function NewSessionPage() {
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    loadLocations();
  }, []);

  const loadLocations = async () => {
    try {
      const locationsData = await sessionService.getAllLocations();
      setLocations(locationsData);
    } catch (error) {
      console.error('Error loading locations:', error);
      toast.error('Erreur lors du chargement des lieux');
    } finally {
      setLoading(false);
    }
  };

  const handleLocationSelect = async (locationId?: string) => {
    try {
      setLoading(true);
      const session = await sessionService.createSession(locationId);
      toast.success('Session créée avec succès');
      router.push(`/management/sessions/${session.id}`);
    } catch (error) {
      console.error('Error creating session:', error);
      toast.error('Erreur lors de la création de la session');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-600">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <button
            onClick={() => router.push('/management/sessions')}
            className="text-gray-600 hover:text-gray-800 flex items-center"
          >
            ← Retour aux sessions
          </button>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-6">
            Nouvelle session de vente
          </h1>

          <div className="space-y-4">
            <h2 className="text-lg font-medium text-gray-700 mb-4">
              Choisissez un lieu de vente
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {locations.map((location) => (
                <button
                  key={location.id}
                  onClick={() => handleLocationSelect(location.id)}
                  className="p-6 text-left border-2 border-emerald-100 rounded-lg hover:border-emerald-200 hover:bg-emerald-50"
                >
                  <h3 className="font-medium text-emerald-800">{location.name}</h3>
                </button>
              ))}

              <button
                onClick={() => handleLocationSelect()}
                className="p-6 text-left border-2 border-dashed border-emerald-200 rounded-lg hover:border-emerald-300 hover:bg-emerald-50"
              >
                <h3 className="font-medium text-emerald-600">
                  Ignorer le lieu de vente
                </h3>
                <p className="text-sm text-emerald-500 mt-1">
                  Créer une session sans lieu spécifique
                </p>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
