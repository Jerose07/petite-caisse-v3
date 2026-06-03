'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { sessionService } from '@/services/sessionService';
import { Location } from '@/types/session';
import toast from 'react-hot-toast';

export default function LocationsPage() {
  const [locations, setLocations] = useState<Location[]>([]);
  const [newLocationName, setNewLocationName] = useState('');
  const [newLocationFuelCost, setNewLocationFuelCost] = useState<number>(0);
  const [newLocationType, setNewLocationType] = useState<Location['type']>('market');
  const [editingLocation, setEditingLocation] = useState<Location | null>(null);
  const router = useRouter();

  useEffect(() => {
    loadLocations();
  }, []);

  const loadLocations = async () => {
    try {
      const data = await sessionService.getAllLocations();
      // S'assurer que fuelCost est un nombre
      const locationsWithNumericFuelCost = data.map(location => ({
        ...location,
        fuelCost: Number(location.fuelCost) || 0
      }));
      setLocations(locationsWithNumericFuelCost);
    } catch (error) {
      toast.error('Erreur lors du chargement des lieux');
    }
  };

  const handleCreateLocation = async () => {
    if (!newLocationName.trim()) {
      toast.error('Veuillez entrer un nom de lieu');
      return;
    }

    try {
      await sessionService.createLocation(newLocationName.trim(), newLocationFuelCost, newLocationType);
      toast.success('Lieu ajouté avec succès');
      setNewLocationName('');
      setNewLocationFuelCost(0);
      setNewLocationType('market');
      loadLocations();
    } catch (error) {
      toast.error('Erreur lors de la création du lieu');
    }
  };

  const handleUpdateLocation = async () => {
    if (!editingLocation) return;
    if (!editingLocation.name.trim()) {
      toast.error('Veuillez entrer un nom de lieu');
      return;
    }

    try {
      console.log('Updating location with:', {
        name: editingLocation.name,
        fuelCost: editingLocation.fuelCost,
        type: editingLocation.type || 'market'
      });
      
      await sessionService.updateLocation(editingLocation.id, {
        name: editingLocation.name,
        fuelCost: Number(editingLocation.fuelCost), // Assurons-nous que c'est un nombre
        type: editingLocation.type || 'market'
      });
      toast.success('Lieu modifié avec succès');
      setEditingLocation(null);
      loadLocations();
    } catch (error) {
      console.error('Error updating location:', error);
      toast.error('Erreur lors de la modification du lieu');
    }
  };

  const handleDeleteLocation = async (location: Location) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce lieu ?')) return;

    try {
      await sessionService.deleteLocation(location.id);
      toast.success('Lieu supprimé avec succès');
      loadLocations();
    } catch (error) {
      toast.error('Erreur lors de la suppression du lieu');
    }
  };

  return (
    <div className="min-h-screen bg-emerald-50 p-4">
      <div className="max-w-3xl mx-auto">
        <button
          onClick={() => router.push('/management/sessions')}
          className="text-emerald-600 hover:text-emerald-800 mb-2 flex items-center"
        >
          ← Retour aux sessions
        </button>

        <h1 className="text-2xl font-bold text-emerald-800 mb-8">
          Gestion des Lieux de Vente
        </h1>

        <div className="bg-white p-6 rounded-lg shadow-sm">
          <div className="mb-6">
            <h2 className="text-lg font-medium text-emerald-800 mb-4">
              Ajouter un nouveau lieu
            </h2>
            <div className="space-y-4">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newLocationName}
                  onChange={(e) => setNewLocationName(e.target.value)}
                  placeholder="Nom du lieu"
                  className="flex-1 rounded-md border-emerald-200 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 text-gray-900 placeholder-gray-400"
                />
              </div>
              <div className="flex gap-2">
                <select
                  value={newLocationType}
                  onChange={(e) => setNewLocationType(e.target.value as Location['type'])}
                  className="flex-1 rounded-md border-emerald-200 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 text-gray-900"
                >
                  <option value="market">Marché / Camping</option>
                  <option value="home">Domicile</option>
                  <option value="circus">Circus</option>
                  <option value="gite_source">Gite Source</option>
                </select>
              </div>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={newLocationFuelCost}
                  onChange={(e) => setNewLocationFuelCost(Number(e.target.value))}
                  placeholder="Coût du carburant"
                  min="0"
                  step="1"
                  className="flex-1 rounded-md border-emerald-200 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 text-gray-900 placeholder-gray-400"
                />
                <button
                  onClick={handleCreateLocation}
                  className="px-4 py-2 bg-emerald-600 text-white rounded-md hover:bg-emerald-700 transition-colors duration-200"
                >
                  Ajouter
                </button>
              </div>
            </div>
          </div>

          <div>
            <h2 className="text-lg font-medium text-emerald-800 mb-4">
              Lieux existants
            </h2>
            <div className="divide-y divide-emerald-100">
              {locations.map((location) => (
                <div
                  key={location.id}
                  className="py-3 flex justify-between items-center"
                >
                  {editingLocation?.id === location.id ? (
                    <div className="flex-1 flex flex-col sm:flex-row gap-3 sm:gap-4 sm:items-center">
                      <input
                        type="text"
                        value={editingLocation.name}
                        onChange={(e) => setEditingLocation({
                          ...editingLocation,
                          name: e.target.value
                        })}
                        className="w-full sm:flex-1 rounded-md border-emerald-200 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 text-gray-900 placeholder-gray-400"
                      />
                      <input
                        type="number"
                        value={editingLocation.fuelCost}
                        onChange={(e) => {
                          console.log('New fuel cost:', e.target.value);
                          setEditingLocation({
                            ...editingLocation,
                            fuelCost: Number(e.target.value)
                          });
                        }}
                        min="0"
                        step="1"
                        className="w-full sm:w-32 rounded-md border-emerald-200 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 text-gray-900 placeholder-gray-400"
                      />
                      <select
                        value={editingLocation.type || 'market'}
                        onChange={(e) => setEditingLocation({
                          ...editingLocation,
                          type: e.target.value as Location['type']
                        })}
                        className="w-full sm:w-44 rounded-md border-emerald-200 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 text-gray-900"
                      >
                        <option value="market">Marché / Camping</option>
                        <option value="home">Domicile</option>
                        <option value="circus">Circus</option>
                        <option value="gite_source">Gite Source</option>
                      </select>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <button
                          onClick={handleUpdateLocation}
                          className="w-full sm:w-auto px-3 py-1 bg-emerald-600 text-white text-sm rounded-md hover:bg-emerald-700 transition-colors duration-200"
                        >
                          Enregistrer
                        </button>
                        <button
                          onClick={() => setEditingLocation(null)}
                          className="w-full sm:w-auto px-3 py-1 bg-gray-500 text-white text-sm rounded-md hover:bg-gray-600 transition-colors duration-200"
                        >
                          Annuler
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <span className="text-emerald-800">{location.name}</span>
                      <div className="flex items-center gap-4">
                        <span className="text-sm text-emerald-600">
                          {location.type === 'home' ? 'Domicile' : location.type === 'circus' ? 'Circus' : location.type === 'gite_source' ? 'Gite Source' : 'Marché / Camping'}
                        </span>
                        <span className="text-sm text-emerald-600">
                          Carburant : {location.fuelCost}€
                        </span>
                        <div className="flex gap-2">
                          <button
                            onClick={() => setEditingLocation(location)}
                            className="px-3 py-1 bg-emerald-100 text-emerald-700 text-sm rounded-md hover:bg-emerald-200 transition-colors duration-200"
                          >
                            Modifier
                          </button>
                          <button
                            onClick={() => handleDeleteLocation(location)}
                            className="px-3 py-1 bg-red-100 text-red-700 text-sm rounded-md hover:bg-red-200 transition-colors duration-200"
                          >
                            Supprimer
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              ))}
              {locations.length === 0 && (
                <p className="text-emerald-600 text-center py-4">
                  Aucun lieu enregistré
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
