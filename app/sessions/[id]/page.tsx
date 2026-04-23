'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { sessionService } from '@/services/sessionService';
import { wineService } from '@/services/wineService';
import { Session, Cart } from '@/types/session';
import { Wine } from '@/types/wine';
import toast from 'react-hot-toast';

export default function SessionPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [wines, setWines] = useState<Wine[]>([]);
  const [selectedWine, setSelectedWine] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [cartName, setCartName] = useState<string>('');

  useEffect(() => {
    loadSession();
    loadWines();
  }, [params.id]);

  const loadSession = async () => {
    try {
      const sessionData = await sessionService.getSession(params.id);
      setSession(sessionData);
    } catch (error) {
      toast.error('Erreur lors du chargement de la session');
      router.push('/management/sessions');
    }
  };

  const loadWines = async () => {
    try {
      const wineList = await wineService.getAllWines();
      setWines(wineList);
    } catch (error) {
      toast.error('Erreur lors du chargement du catalogue');
    }
  };

  const handleCreateCart = async () => {
    if (!cartName.trim()) {
      toast.error('Veuillez entrer un nom pour le panier');
      return;
    }

    try {
      const cart = await sessionService.createCart(params.id, cartName.trim());
      toast.success('Panier créé avec succès');
      setCartName('');
      router.push(`/management/sessions/${params.id}?cartId=${cart.id}`);
    } catch (error) {
      toast.error('Erreur lors de la création du panier');
    }
  };

  const handleAddToCart = async (cartId: string) => {
    if (!selectedWine) {
      toast.error('Veuillez sélectionner un vin');
      return;
    }

    if (quantity < 1) {
      toast.error('La quantité doit être supérieure à 0');
      return;
    }

    try {
      await sessionService.addToCart(params.id, cartId, selectedWine, quantity);
      toast.success('Vin ajouté au panier');
      setSelectedWine('');
      setQuantity(1);
      loadSession();
    } catch (error) {
      toast.error('Erreur lors de l\'ajout au panier');
    }
  };

  const handleRemoveFromCart = async (cartId: string, wineId: string) => {
    try {
      await sessionService.removeFromCart(params.id, cartId, wineId);
      toast.success('Vin retiré du panier');
      loadSession();
    } catch (error) {
      toast.error('Erreur lors du retrait du vin');
    }
  };

  const handleCloseSession = async () => {
    try {
      await sessionService.closeSession(params.id);
      toast.success('Session clôturée avec succès');
      router.push('/management/sessions');
    } catch (error) {
      toast.error('Erreur lors de la clôture de la session');
    }
  };

  const calculateCartTotal = (cart: Cart) => {
    return cart.items?.reduce((total, item) => {
      const wine = wines.find((w) => w.id === item.wineId);
      return total + (wine ? (item.quantity * (item.price || wine.sellingPrice)) : 0);
    }, 0) || 0;
  };

  if (!session) {
    return <div>Chargement...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <button
            onClick={() => router.push('/management/sessions')}
            className="text-gray-600 hover:text-gray-800 flex items-center"
          >
            ← Retour au tableau de bord
          </button>

          <button
            onClick={() => router.push(`/management/sessions/${params.id}`)}
            className="flex items-center px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-md hover:bg-emerald-700"
          >
            Nouveau panier
          </button>
        </div>

        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold text-emerald-800">
              Session de vente
            </h1>
            <div className="text-xl font-semibold text-emerald-600">
              Total: {session.carts?.reduce((total, cart) => total + calculateCartTotal(cart), 0).toFixed(2)}€
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h2 className="text-lg font-semibold text-emerald-700 mb-4">
                Paniers de la session
              </h2>
              {session?.carts?.map((cart) => (
                <button
                  key={cart.id}
                  onClick={() => router.push(`/management/sessions/${params.id}?cartId=${cart.id}`)}
                  className="w-full text-left bg-gray-50 rounded-lg p-4 mb-4 hover:bg-gray-100 transition-colors duration-200"
                >
                  <h3 className="font-medium text-emerald-800 mb-2">
                    {cart.name}
                  </h3>
                  <div className="space-y-2">
                    {cart.items?.map((item) => (
                      <div
                        key={item.wineId}
                        className="flex justify-between items-center"
                      >
                        <span className="text-gray-700">
                          {wines.find((w) => w.id === item.wineId)?.name} x{' '}
                          {item.quantity}
                        </span>
                        <span className="text-emerald-600">
                          {item.price || wines.find((w) => w.id === item.wineId)?.sellingPrice || 0}€
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 text-right font-medium text-emerald-700">
                    Total: {calculateCartTotal(cart).toFixed(2)}€
                  </div>
                </button>
              ))}
            </div>

            <div>
              <h2 className="text-lg font-semibold text-emerald-700 mb-4">
                Ajouter un nouveau panier
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Nom du panier
                  </label>
                  <input
                    type="text"
                    value={cartName}
                    onChange={(e) => setCartName(e.target.value)}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500"
                    placeholder="Nom du panier"
                  />
                </div>
                <button
                  onClick={handleCreateCart}
                  className="w-full px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-md hover:bg-emerald-700"
                >
                  Créer un nouveau panier
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="text-right">
          <button
            onClick={handleCloseSession}
            className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700"
          >
            Clôturer la session
          </button>
        </div>
      </div>
    </div>
  );
}
