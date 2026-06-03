'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { sessionService } from '@/services/sessionService';
import { wineService } from '@/services/wineService';
import { Session, CartItem, SessionSample, PaymentMethod, CustomerDetails } from '@/types/session';
import { Wine } from '@/types/wine';
import { Dialog } from '@headlessui/react';
import CartSidebar from '@/components/CartSidebar';
import toast from 'react-hot-toast';
import SessionSummaryModal from '@/components/SessionSummaryModal';
import SessionSamplesModal, { SampleSelection } from '@/components/SessionSamplesModal';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import Title from '@/components/Title';

export default function SessionPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [producers, setProducers] = useState<string[]>([]);
  const [selectedProducer, setSelectedProducer] = useState<string | null>(null);
  const [wines, setWines] = useState<Wine[]>([]);
  const [selectedWine, setSelectedWine] = useState<Wine | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [customPrice, setCustomPrice] = useState<number | null>(null);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isAddingWine, setIsAddingWine] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [showCustomerDetails, setShowCustomerDetails] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [showSamples, setShowSamples] = useState(false);
  const [showAllCarts, setShowAllCarts] = useState(false);
  const [showSessionTotal, setShowSessionTotal] = useState(false);
  const hiddenHomeProducers = ['0A SOURCE', 'BRASSERIE DES RIEUX', '0A CIRCUS', '0L LC', 'CUBI', 'PRODUITS DE TERROIRS', '0B LC'];
  const hiddenCircusProducers = ['0A SOURCE', 'BRASSERIE DES RIEUX', '0L LC', 'CUBI', 'PRODUITS DE TERROIRS', '0B LC'];
  const giteSourceProducers = ['0A SOURCE', 'SAUCISSON', 'DOMAINE LES TERRIERS'];
  const marketProducers = ['BRASSERIE DES RIEUX', 'PRODUITS DE TERROIRS', '0B LC', "L'HARMONIEUX", 'SAUCISSON'];

  useEffect(() => {
    loadSession();
    loadProducers();
  }, [params.id]);

  const formatDate = (date: any) => {
    if (!date) return '';
    const dateObj = date instanceof Date ? date : date.toDate();
    return format(dateObj, "dd MMMM yyyy 'à' HH'h'mm", { locale: fr });
  };

  const loadSession = async () => {
    try {
      const sessionData = await sessionService.getSession(params.id);
      console.log('Session loaded:', sessionData);
      // S'assurer que la session est active si elle n'est pas explicitement fermée
      if (sessionData && sessionData.closedAt === undefined) {
        sessionData.active = true;
      }
      setSession(sessionData);
      setSessionId(sessionData.id);
    } catch (error) {
      console.error('Error loading session:', error);
      toast.error('Erreur lors du chargement de la session');
    } finally {
      setLoading(false);
    }
  };

  const loadProducers = async () => {
    try {
      const allWines = await wineService.getAllWines();
      const producerSet = new Set<string>();
      allWines.forEach(wine => producerSet.add(wine.producer));
      const sessionData = await sessionService.getSession(params.id);
      const filteredProducers = Array.from(producerSet).filter(producer => {
        const normalizedProducer = producer.toUpperCase();
        if (sessionData.location?.type === 'gite_source') {
          return giteSourceProducers.includes(normalizedProducer);
        }
        if (!sessionData.location?.type || sessionData.location.type === 'market') {
          return marketProducers.includes(normalizedProducer);
        }
        if (sessionData.location?.type === 'circus') {
          return !hiddenCircusProducers.includes(normalizedProducer);
        }
        return sessionData.location?.type !== 'home' || !hiddenHomeProducers.includes(normalizedProducer);
      });
      const priorityProducers = [
        'OB LC',
        'BRASSERIE DES RIEUX',
        'PRODUITS DE TERROIRS',
        '0A SOURCE'
      ];
      
      const uniqueProducers = filteredProducers;
      setProducers(uniqueProducers.sort((a, b) => {
        // Si les deux producteurs sont prioritaires, on les trie par ordre alphabétique
        const aIsPriority = priorityProducers.includes(a);
        const bIsPriority = priorityProducers.includes(b);
        
        if (aIsPriority && bIsPriority) {
          return a.localeCompare(b);
        }
        // Si a est prioritaire, il va en premier
        if (aIsPriority) return -1;
        // Si b est prioritaire, il va en premier
        if (bIsPriority) return 1;
        // Sinon, tri alphabétique normal
        return a.localeCompare(b);
      }));
    } catch (error) {
      console.error('Error loading producers:', error);
      toast.error('Erreur lors du chargement des producteurs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedProducer) {
      loadWinesByProducer(selectedProducer);
    }
  }, [selectedProducer]);

  const loadWinesByProducer = async (producer: string) => {
    try {
      setLoading(true);
      const producerWines = await wineService.getWinesByProducer(producer);
      const validWines = (producerWines || []).filter((wine) => Boolean(wine?.name));
      setWines(validWines.sort((a, b) => (a.name || '').localeCompare(b.name || '')));
    } catch (error) {
      console.error('Error loading wines:', error);
      toast.error('Erreur lors du chargement des vins');
    } finally {
      setLoading(false);
    }
  };

  const handleWineClick = (wine: Wine) => {
    setSelectedWine(wine);
    setQuantity(1);
    setCustomPrice(wine.price);
    setIsAddingWine(true);
  };

  const handleAddWine = () => {
    if (!selectedWine) return;

    const newItem: CartItem = {
      wine: selectedWine,
      quantity: quantity,
      price: customPrice || selectedWine.price,
    };

    setCartItems([...cartItems, newItem]);
    setIsAddingWine(false);
    setIsCartOpen(true); // Ouvre le sidecart après l'ajout
    toast.success('Vin ajouté au panier');
  };

  const handleCustomerDetailsSubmit = async (details: CustomerDetails) => {
    try {
      const customerName = details.firstName || details.lastName
        ? `${details.firstName} ${details.lastName}`.trim()
        : 'Inconnu';

      const cart = await sessionService.createCart(
        sessionId!,
        customerName,
        cartItems,
        details.paymentMethod,
        details
      );
      toast.success('Panier créé avec succès');
      setCartItems([]);
      setShowCustomerDetails(false);
      await loadSession();
      setSelectedProducer(null); // Réinitialiser le producteur sélectionné
      setWines([]); // Réinitialiser la liste des vins
      loadProducers(); // Recharger la liste des producteurs
    } catch (error) {
      console.error('Error creating cart:', error);
      toast.error('Erreur lors de la création du panier');
    }
  };

  const handleDeleteCart = async (cartId: string) => {
    try {
      if (!sessionId) return;
      
      if (confirm('Êtes-vous sûr de vouloir supprimer ce panier ?')) {
        await sessionService.deleteCart(sessionId, cartId);
        await loadSession();
        toast.success('Panier supprimé avec succès');
      }
    } catch (error) {
      console.error('Error deleting cart:', error);
      toast.error('Erreur lors de la suppression du panier');
    }
  };

  const handleCloseSession = async () => {
    try {
      if (!sessionId) return;
      
      if (confirm('Êtes-vous sûr de vouloir clôturer cette session ?')) {
        await sessionService.closeSession(sessionId);
        toast.success('Session clôturée avec succès');
        router.push('/management/sessions');
      }
    } catch (error) {
      console.error('Error closing session:', error);
      toast.error('Erreur lors de la clôture de la session');
    }
  };

  const handleReopenSession = async () => {
    try {
      if (!sessionId) return;
      
      if (confirm('Êtes-vous sûr de vouloir réouvrir cette session ?')) {
        await sessionService.reopenSession(sessionId);
        await loadSession(); // Recharge les données de la session
        toast.success('Session réouverte avec succès');
      }
    } catch (error) {
      console.error('Error reopening session:', error);
      toast.error('Erreur lors de la réouverture de la session');
    }
  };

  const getPaymentMethodLabel = (method: string): string => {
    const labels: Record<string, string> = {
      cash: 'Espèces',
      check: 'Chèque',
      transfer: 'Virement',
      paylib: 'Paylib',
      card: 'CB',
    };
    return labels[method] || method;
  };

  const onSave = async (wines: SampleSelection[]) => {
    try {
      const samples: SessionSample[] = wines.map(wine => ({
        wineId: wine.id,
        producerId: wine.producer,
        purchasePriceHT: wine.price,
        name: wine.name,
        quantity: wine.quantity || 1,
      }));
      await sessionService.updateSession(sessionId!, { samples });
      setSession(prev => prev ? { ...prev, samples } : null);
      toast.success('Échantillons enregistrés avec succès');
    } catch (error) {
      console.error('Erreur lors de la mise à jour des échantillons:', error);
      toast.error('Erreur lors de la mise à jour des échantillons');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-600">Chargement...</div>
      </div>
    );
  }

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-gray-50 relative">
      {/* Bouton flottant pour remonter en haut */}
      <button
        onClick={scrollToTop}
        className="md:hidden fixed bottom-4 right-4 bg-emerald-600 text-white rounded-full p-3 shadow-lg hover:bg-emerald-700 z-50"
        aria-label="Remonter en haut"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
        </svg>
      </button>

      <div className="max-w-7xl mx-auto px-4 pt-3 pb-1">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-2">
          <button
            onClick={() => router.push('/management/sessions')}
            className="text-gray-600 hover:text-gray-800 flex items-center mb-2 md:mb-0"
          >
            ← Retour aux sessions
          </button>

          <div className="w-full md:w-auto">
            {/* Menu Desktop */}
            <div className="hidden md:flex space-x-2">
              <button
                onClick={() => setShowSamples(true)}
                className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-md hover:bg-emerald-700"
              >
                Échantillons
              </button>
              <button
                onClick={() => setShowSummary(true)}
                className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-md hover:bg-emerald-700"
              >
                Résumé de vente
              </button>

              {session?.active ? (
                <>
                  <button
                    onClick={() => setIsCartOpen(true)}
                    className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-md hover:bg-emerald-700"
                  >
                    Panier ({cartItems.length})
                  </button>
                  <button
                    onClick={handleCloseSession}
                    className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700"
                  >
                    Clôturer la session
                  </button>
                </>
              ) : (
                <button
                  onClick={handleReopenSession}
                  className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-md hover:bg-emerald-700"
                >
                  Réouvrir la session
                </button>
              )}
            </div>

            {/* Menu Mobile */}
            <div className="md:hidden grid grid-cols-2 gap-2">
              <button
                onClick={() => setShowSamples(true)}
                className="px-3 py-2 text-sm font-medium text-white bg-emerald-600 rounded-md hover:bg-emerald-700"
              >
                Échantillons
              </button>
              <button
                onClick={() => setShowSummary(true)}
                className="px-3 py-2 text-sm font-medium text-white bg-emerald-600 rounded-md hover:bg-emerald-700"
              >
                Résumé
              </button>
              {session?.active ? (
                <>
                  <button
                    onClick={() => setIsCartOpen(true)}
                    className="px-3 py-2 text-sm font-medium text-white bg-emerald-600 rounded-md hover:bg-emerald-700"
                  >
                    Panier ({cartItems.length})
                  </button>
                  <button
                    onClick={handleCloseSession}
                    className="px-3 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700"
                  >
                    Clôturer
                  </button>
                </>
              ) : (
                <button
                  onClick={handleReopenSession}
                  className="col-span-2 px-3 py-2 text-sm font-medium text-white bg-emerald-600 rounded-md hover:bg-emerald-700"
                >
                  Réouvrir la session
                </button>
              )}
            </div>
          </div>
        </div>

        {session && (
          <>
            <SessionSummaryModal
              isOpen={showSummary}
              onClose={() => setShowSummary(false)}
              carts={session.carts || []}
              location={session.location}
              session={session}
            />

            <SessionSamplesModal
              isOpen={showSamples}
              onClose={() => setShowSamples(false)}
              onSave={onSave}
              selectedSamples={session?.samples?.map(sample => ({
                id: sample.wineId,
                name: sample.name,
                producer: sample.producerId,
                price: sample.purchasePriceHT,
                vintage: 0,  // Ces champs sont requis par le type Wine
                stock: 0,    // mais ne sont pas utilisés dans ce contexte
                description: '',
                createdAt: new Date(),
                updatedAt: new Date(),
                quantity: sample.quantity || 1,
              })) || []}
            />
          </>
        )}

        {/* Lieu de vente supprimé car déjà présent dans le titre */}

        <div className="flex-1">
          <div className="container mx-auto px-4 pt-2">
            <div className="flex justify-between items-center mb-6">
              <Title className="text-2xl font-bold !text-black">
                Session: {session?.location?.name}
              </Title>
              <button
                type="button"
                onClick={() => setShowSessionTotal(!showSessionTotal)}
                className="text-xl font-semibold text-emerald-600 -mr-2 whitespace-nowrap"
              >
                Total: {showSessionTotal ? `${session?.total?.toFixed(2) || '0.00'} €` : '*****'}
              </button>
            </div>

            {/* Liste des paniers - visible uniquement quand aucun producteur n'est sélectionné */}
            {!selectedProducer && <div className="space-y-4 mt-4">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold !text-black">Paniers de la session</h2>
                {session?.carts && session.carts.length > 2 && (
                  <button
                    onClick={() => setShowAllCarts(!showAllCarts)}
                    className="text-emerald-600 hover:text-emerald-700 text-sm font-medium"
                  >
                    {showAllCarts ? 'Masquer les anciens paniers' : `Afficher tous les paniers (${session.carts.length})`}
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {session?.carts?.sort((a, b) => {
                  const dateA = a.createdAt instanceof Date ? a.createdAt : new Date(a.createdAt);
                  const dateB = b.createdAt instanceof Date ? b.createdAt : new Date(b.createdAt);
                  return dateB.getTime() - dateA.getTime();
                })
                .slice(0, showAllCarts ? undefined : 2)
                .map((cart) => (
                  <div
                    key={cart.id}
                    className="bg-white rounded-lg shadow p-4 hover:shadow-lg transition-shadow"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h3 className="font-medium !text-black">{cart.name}</h3>
                        {cart.customerDetails?.phone && (
                          <div className="text-xs text-gray-500">
                            {cart.customerDetails.phone}
                          </div>
                        )}
                      </div>
                      <div className="flex items-start gap-2">
                        <div className="flex flex-col items-end">
                          <div className="flex items-center gap-2">
                            <span className="text-emerald-600 font-medium">
                              {cart.total?.toFixed(2)}€
                            </span>
                            {session?.active && (
                              <button
                                onClick={() => handleDeleteCart(cart.id)}
                                className="text-gray-400 hover:text-red-500 transition-colors"
                                title="Supprimer le panier"
                              >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                  <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                                </svg>
                              </button>
                            )}
                          </div>
                          <span className="text-xs text-emerald-500">
                            {getPaymentMethodLabel(cart.paymentMethod)}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="text-sm text-gray-600 space-y-1">
                      {cart.items?.map((item) => (
                        <div key={item.wineId} className="flex justify-between">
                          <span>{item.wineName}</span>
                          <span className="text-gray-500">
                            {item.quantity}x {(item.priceAtSale ?? 0).toFixed(2)}€
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="text-xs text-gray-400 mt-2">
                      {cart.createdAt ? formatDate(cart.createdAt) : '-'}
                    </div>
                  </div>
                ))}
              </div>
            </div>}

            {/* Espace de séparation */}
            <div className="my-8"></div>

            {/* Sélection des vins - uniquement visible si la session est active */}
            {session?.active && (
              <div>
                <h2 className="text-xl font-semibold mb-4 text-gray-900">Ajouter des vins</h2>
                {!selectedProducer ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    {producers.map((producer) => (
                      <button
                        key={producer}
                        onClick={() => setSelectedProducer(producer)}
                        className="p-8 bg-emerald-600 text-white rounded-lg shadow hover:shadow-lg transition-shadow flex items-center justify-center text-center font-medium"
                      >
                        {producer}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div>
                    <div className="flex items-center mb-6">
                      <button
                        onClick={() => setSelectedProducer(null)}
                        className="text-emerald-600 hover:text-emerald-700 mr-4"
                      >
                        ← Retour aux domaines
                      </button>
                      <h2 className="text-xl font-semibold text-gray-900 !text-black">
                        {selectedProducer}
                      </h2>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                      {wines.map((wine) => (
                        <button
                          key={wine.id}
                          onClick={() => handleWineClick(wine)}
                          className="p-4 bg-white rounded-lg shadow hover:shadow-md transition-shadow text-left border-2 border-emerald-100 hover:border-emerald-200"
                        >
                          <div className="font-medium text-emerald-800">{wine.name}</div>
                          <div className="text-sm text-emerald-600">
                            {wine.vintage} - {wine.price}€
                          </div>
                          <div className="text-sm text-emerald-600">
                            Stock: {wine.stock}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <Dialog
            open={isAddingWine}
            onClose={() => setIsAddingWine(false)}
            className="fixed inset-0 z-10 overflow-y-auto"
          >
            <div className="min-h-screen px-4 text-center">
              <Dialog.Overlay className="fixed inset-0 bg-black opacity-30" />

              <span
                className="inline-block h-screen align-middle"
                aria-hidden="true"
              >
                &#8203;
              </span>

              <div className="inline-block w-full max-w-md p-6 my-8 overflow-hidden text-left align-middle transition-all transform bg-white shadow-xl rounded-2xl">
                <Dialog.Title
                  as="h3"
                  className="text-lg font-medium text-gray-900 !text-black"
                >
                  {selectedWine?.name}
                </Dialog.Title>

                <div className="mt-4 space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-emerald-700 mb-2">
                      Quantité
                    </label>
                    <div className="flex rounded-md shadow-sm">
                      {[1, 2, 3, 4, 5, 6, 12].map((num) => (
                        <button
                          key={num}
                          onClick={() => setQuantity(num)}
                          className={`px-3 py-2 text-sm flex-1 ${
                            quantity === num
                              ? 'bg-emerald-600 text-white'
                              : 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                          } ${num === 1 ? 'rounded-l-md' : ''} ${
                            num === 12 ? 'rounded-r-md' : ''
                          }`}
                        >
                          x{num}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-emerald-700 mb-2">
                      Prix
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={customPrice || ''}
                      onChange={(e) => setCustomPrice(parseFloat(e.target.value))}
                      className="mt-1 block w-full rounded-md border-emerald-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 text-gray-900"
                      autoFocus={false}
                    />
                  </div>

                  <div className="mt-4 text-right font-medium text-emerald-700">
                    Total : {((customPrice || 0) * quantity).toFixed(2)}€
                  </div>
                </div>

                <div className="mt-6 flex justify-end space-x-3">
                  <button
                    onClick={() => setIsAddingWine(false)}
                    className="px-4 py-2 text-sm font-medium text-emerald-700 bg-emerald-100 rounded-md hover:bg-emerald-200"
                  >
                    Annuler
                  </button>
                  <button
                    onClick={handleAddWine}
                    className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-md hover:bg-emerald-700"
                  >
                    Ajouter
                  </button>
                </div>
              </div>
            </div>
          </Dialog>

          <CartSidebar
            isOpen={isCartOpen}
            setIsOpen={setIsCartOpen}
            items={cartItems}
            onRemoveItem={(wineId) =>
              setCartItems(cartItems.filter((item) => item.wine.id !== wineId))
            }
            onCreateSession={(customerDetails) => handleCustomerDetailsSubmit(customerDetails)}
          />
        </div>
      </div>
    </div>
  );
}
