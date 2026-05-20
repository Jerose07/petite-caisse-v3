import { Dialog } from '@headlessui/react';
import { Wine } from "@/types/wine";
import { useEffect, useState } from 'react';
import { wineService } from '@/services/wineService';
import toast from 'react-hot-toast';

export interface SampleSelection extends Wine {
  quantity: number;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSave: (samples: SampleSelection[]) => void;
  selectedSamples?: SampleSelection[];
}

export default function SessionSamplesModal({
  isOpen,
  onClose,
  onSave,
  selectedSamples = []
}: Props) {
  const [loading, setLoading] = useState(true);
  const [winesByProducer, setWinesByProducer] = useState<{ [producer: string]: Wine[] }>({});

  useEffect(() => {
    loadWines();
  }, []);

  const loadWines = async () => {
    try {
      setLoading(true);
      const allWines = await wineService.getAll();
      
      // Grouper les vins par producteur
      const grouped = allWines.reduce((acc, wine) => {
        if (!acc[wine.producer]) {
          acc[wine.producer] = [];
        }
        acc[wine.producer].push(wine);
        return acc;
      }, {} as { [producer: string]: Wine[] });

      // Trier les producteurs par ordre alphabétique
      const sortedGrouped = Object.fromEntries(
        Object.entries(grouped).sort(([a], [b]) => a.localeCompare(b))
      );

      setWinesByProducer(sortedGrouped);
    } catch (error) {
      console.error('Erreur lors du chargement des vins:', error);
      toast.error('Erreur lors du chargement des vins');
    } finally {
      setLoading(false);
    }
  };

  const toggleWine = (wine: Wine) => {
    const exists = selectedSamples.some(s => s.id === wine.id);
    if (exists) {
      onSave(selectedSamples.filter(s => s.id !== wine.id));
    } else {
      onSave([
        ...selectedSamples,
        {
          ...wine,
          quantity: 1,
        },
      ]);
    }
  };

  const updateQuantity = (wineId: string, quantity: number) => {
    if (quantity <= 0) {
      onSave(selectedSamples.filter(s => s.id !== wineId));
      return;
    }

    onSave(selectedSamples.map(sample =>
      sample.id === wineId ? { ...sample, quantity } : sample
    ));
  };

  const handleSave = () => {
    onSave(selectedSamples);
    onClose();
  };

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      className="relative z-50"
    >
      <div className="fixed inset-0 bg-black/30" aria-hidden="true" />
      <div className="fixed inset-0 flex items-center justify-center p-4">
        <Dialog.Panel className="mx-auto max-w-3xl w-full bg-white rounded-lg shadow-xl">
          <div className="p-6">
            <Dialog.Title className="text-lg font-medium mb-4">
              Échantillons
            </Dialog.Title>

            {loading ? (
              <div className="text-center py-4">Chargement...</div>
            ) : (
              <div className="space-y-6 max-h-[60vh] overflow-y-auto">
                {Object.entries(winesByProducer).map(([producer, wines]) => (
                  <div key={producer}>
                    <h3 className="font-medium text-gray-900 mb-2">
                      {producer}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {wines.map((wine) => {
                        const selectedSample = selectedSamples.find(s => s.id === wine.id);
                        const isSelected = Boolean(selectedSample);
                        return (
                          <div
                            key={wine.id}
                            className={`flex items-center justify-between p-2 rounded-md text-left ${
                              isSelected
                                ? 'bg-emerald-600 text-white'
                                : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => toggleWine(wine)}
                              className="flex-1 text-left"
                            >
                              {wine.name}
                            </button>
                            {isSelected && (
                              <div className="flex items-center gap-2 ml-3">
                                <button
                                  type="button"
                                  onClick={() => updateQuantity(wine.id, (selectedSample?.quantity || 1) - 1)}
                                  className="w-7 h-7 rounded bg-white text-emerald-700 font-bold"
                                >
                                  -
                                </button>
                                <span className="min-w-[1.5rem] text-center font-medium">
                                  {selectedSample?.quantity || 1}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => updateQuantity(wine.id, (selectedSample?.quantity || 1) + 1)}
                                  className="w-7 h-7 rounded bg-white text-emerald-700 font-bold"
                                >
                                  +
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end space-x-2 mt-6 pt-4 border-t border-gray-200">
              <button
                type="button"
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                onClick={onClose}
              >
                Annuler
              </button>
              <button
                type="button"
                className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-md hover:bg-emerald-700"
                onClick={handleSave}
              >
                Enregistrer
              </button>
            </div>
          </div>
        </Dialog.Panel>
      </div>
    </Dialog>
  );
}
