import { PaymentMethod } from '@/types/session';
import { Dialog } from '@headlessui/react';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { useEffect, useState } from 'react';
import { wineService } from '@/services/wineService';
import { Wine } from '@/types/wine';

interface Location {
  fuelCost: number;
}

interface CartItem {
  wineId: string;
  wineName: string;
  quantity: number;
  priceAtSale: number;
}

interface Cart {
  total: number;
  items?: CartItem[];
  metadata?: {
    paymentMethod?: PaymentMethod;
  };
  paymentMethod?: PaymentMethod;
}

interface SessionSummaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  carts: Cart[];
  location?: Location | null;
  session: any;
}

export default function SessionSummaryModal({
  isOpen,
  onClose,
  carts,
  location,
  session,
}: SessionSummaryModalProps) {
  const [wines, setWines] = useState<Wine[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadWines();
  }, []);

  const loadWines = async () => {
    try {
      console.log('Chargement des vins...');
      const allWines = await wineService.getAll();
      console.log('Vins chargés:', allWines.length);
      console.log('Premier vin:', allWines[0]);
      setWines(allWines);
      setLoading(false);
    } catch (error) {
      console.error('Error loading wines:', error);
      setLoading(false);
    }
  };

  console.log('Carts received:', carts);

  // Calculer les totaux par mode de paiement
  const paymentTotals = (carts || []).reduce((acc, cart) => {
    console.log('Full cart data:', JSON.stringify(cart, null, 2));
    
    if (cart.total) {
      // On cherche la méthode de paiement dans les différentes possibilités
      let method: PaymentMethod = 'cash';
      if (cart.metadata?.paymentMethod) {
        method = cart.metadata.paymentMethod;
      } else if (cart.paymentMethod) {
        method = cart.paymentMethod;
      }
      console.log('Using payment method:', method);
      acc[method] = (acc[method] || 0) + cart.total;
    }
    return acc;
  }, {
    cash: 0,
    check: 0,
    transfer: 0,
    paylib: 0,
    card: 0
  } as { [key in PaymentMethod]: number });

  // Fonction pour obtenir le producteur d'un item
  const getProducerForItem = (item: CartItem): string | undefined => {
    const wine = wines.find(w => w.id === item.wineId);
    return wine?.producer;
  };

  console.log('Payment totals:', paymentTotals);

  // Calculer les totaux par vin et séparer les bouteilles des produits de terroir
  const wineTotals = {} as { [key: string]: { total: number; quantity: number; name: string } };
  let totalBottles = 0;
  let totalTerroirProducts = 0;
  let totalSaucisson = 0;

  (carts || []).forEach((cart) => {
    console.log('Cart items:', cart.items);
    cart.items?.forEach((item) => {
      console.log('Item:', item);
      if (!wineTotals[item.wineId]) {
        wineTotals[item.wineId] = { total: 0, quantity: 0, name: item.wineName };
      }
      wineTotals[item.wineId].total += item.priceAtSale * item.quantity;
      wineTotals[item.wineId].quantity += item.quantity;

      // Compter séparément les bouteilles et les produits de terroir
      const producer = getProducerForItem(item);
      const normalizedProducer = producer?.trim().toUpperCase();
      if (normalizedProducer === 'SAUCISSON') {
        totalSaucisson += item.quantity;
      } else if (normalizedProducer === 'PRODUITS DE TERROIRS') {
        totalTerroirProducts += item.quantity;
      } else {
        totalBottles += item.quantity;
      }
    });
  });

  // Calculer le total général
  const grandTotal = Object.values(paymentTotals).reduce((sum, total) => sum + total, 0) as number;

  

  const getWinePurchasePrice = (wineName: string) => {
    console.log('Recherche du prix d\'achat pour:', wineName);
    console.log('Liste des vins disponibles:', wines.map(w => w.name));
    const wine = wines.find(w => w.name === wineName);
    console.log('Vin trouvé:', wine);
    return wine?.purchasePrice || 0;
  };

  const calculatePurchaseTotalTTC = () => {
    return (carts || []).reduce((acc, cart) => {
      return acc + (cart.items || []).reduce((cartTotal: number, item: CartItem) => {
        const prixAchatTTC = (getWinePurchasePrice(item.wineName) || 0) * 1.2;
        return cartTotal + (prixAchatTTC * (item.quantity || 0));
      }, 0);
    }, 0);
  };

  const calculateCBFees = () => {
    if (!hasCardPayments()) return 0;
    // Prendre en compte tous les types de paiements par carte
    const cardTotal = (paymentTotals?.card || 0) + (paymentTotals?.paylib || 0);
    // Les frais sont de 1.75% du montant
    return (cardTotal * 1.75) / 100;
  };

  const calculateUrssafFees = () => {
    // Les frais URSSAF sont de 12.7% du montant total des ventes
    return ((grandTotal || 0) * 12.7) / 100;
  };

  const calculateUrssafFeesWithoutCash = () => {
    // Montant total sans les paiements en espèces
    const totalWithoutCash = (grandTotal || 0) - (paymentTotals?.cash || 0);
    // Les frais URSSAF sont de 12.7% du montant hors espèces
    return (totalWithoutCash * 12.7) / 100;
  };

  const calculateSamplesTotalTTC = () => {
    if (!session?.samples?.length) {
      console.log('Pas d\'échantillons dans la session');
      return 0;
    }

    const total = session.samples.reduce((total: number, sample: any) => {
      // On utilise getWinePurchasePrice qui retourne le prix d'achat du catalogue
      const purchasePriceHT = getWinePurchasePrice(sample.name);
      console.log(`Sample ${sample.name}:`);
      console.log(`- Prix d'achat HT du catalogue: ${purchasePriceHT}`);
      console.log(`- Prix de vente TTC: ${sample.purchasePriceHT}`);
      console.log(`- Quantité: ${sample.quantity || 1}`);

      // Prix TTC = Prix d'achat HT * 1.2
      const purchasePriceTTC = purchasePriceHT * 1.2;
      console.log(`- Prix d'achat TTC: ${purchasePriceTTC}`);

      // On déduit le prix d'achat TTC
      return total - (purchasePriceTTC * (sample.quantity || 1));
    }, 0);

    console.log('Total TTC des échantillons (déduit):', total);
    return Math.abs(total);
  };

  const hasCardPayments = () => {
    return (paymentTotals.card || 0) + (paymentTotals.paylib || 0) > 0;
  };

  const formatPrice = (price: number) => {
    if (isNaN(price)) return '0,00 €';
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
    }).format(price);
  };

  const getPaymentMethodLabel = (method: PaymentMethod): string => {
    const labels: Record<PaymentMethod, string> = {
      cash: 'Espèces',
      check: 'Chèques',
      transfer: 'Virements',
      paylib: 'Paylib',
      card: 'CB',
    };
    return labels[method] || method;
  };

  const totalAmount = grandTotal;
  const purchaseTotalTTC = calculatePurchaseTotalTTC();
  const salesCoefficient = totalAmount > 0 ? (purchaseTotalTTC / totalAmount) * 100 : 0;
  const cartItems = (carts || []).reduce<CartItem[]>((acc, cart) => acc.concat(cart.items || []), []);

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      className="fixed inset-0 z-50 overflow-y-auto"
    >
      <div className="min-h-screen px-4 text-center">
        <Dialog.Overlay className="fixed inset-0 bg-black opacity-30" />

        <span className="inline-block h-screen align-middle" aria-hidden="true">
          &#8203;
        </span>

        <div className="inline-block w-full max-w-4xl p-6 my-8 overflow-hidden text-left align-middle transition-all transform bg-white shadow-xl rounded-2xl">
          <div>
            <Dialog.Title as="h3" className="text-lg font-medium leading-6 text-gray-900 mb-4">
              Résumé des ventes
            </Dialog.Title>

            {/* Version Mobile */}
            <div className="md:hidden">
              <div className="flex justify-between items-start mb-6">
                <div className="space-y-2">
                  <div className="text-emerald-600 font-medium">
                    Bouteilles : {totalBottles}
                  </div>
                  {totalTerroirProducts > 0 && (
                    <div className="text-emerald-600 font-medium">
                      Produits Terroirs : {totalTerroirProducts}
                    </div>
                  )}
                  {totalSaucisson > 0 && (
                    <div className="text-emerald-600 font-medium">
                      Saucisson : {totalSaucisson}
                    </div>
                  )}
                </div>
                <div className="flex flex-col items-end gap-2">
                  {paymentTotals['card'] > 0 && (
                    <div className="text-emerald-600 font-medium whitespace-nowrap">
                      CB : {formatPrice(paymentTotals['card'])}
                    </div>
                  )}
                  {paymentTotals['check'] > 0 && (
                    <div className="text-emerald-600 font-medium whitespace-nowrap">
                      Chèques : {formatPrice(paymentTotals['check'])}
                    </div>
                  )}
                  {paymentTotals['cash'] > 0 && (
                    <div className="text-emerald-600 font-medium whitespace-nowrap">
                      Espèces : {formatPrice(paymentTotals['cash'])}
                    </div>
                  )}
                  {paymentTotals['paylib'] > 0 && (
                    <div className="text-emerald-600 font-medium whitespace-nowrap">
                      Paylib : {formatPrice(paymentTotals['paylib'])}
                    </div>
                  )}
                  {paymentTotals['transfer'] > 0 && (
                    <div className="text-emerald-600 font-medium whitespace-nowrap">
                      Virement : {formatPrice(paymentTotals['transfer'])}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Version Desktop */}
            <div className="hidden md:flex gap-4 items-center text-sm mb-6">
              <div className="flex gap-4">
                <span className="text-emerald-600 font-medium">
                  Bouteilles : {totalBottles}
                </span>
                {totalTerroirProducts > 0 && (
                  <span className="text-emerald-600 font-medium">
                    Produits Terroirs : {totalTerroirProducts}
                  </span>
                )}
                {totalSaucisson > 0 && (
                  <span className="text-emerald-600 font-medium">
                    Saucisson : {totalSaucisson}
                  </span>
                )}
              </div>
              {paymentTotals['card'] > 0 && (
                <span className="text-emerald-600 font-medium whitespace-nowrap">
                  CB : {formatPrice(paymentTotals['card'])}
                </span>
              )}
              {paymentTotals['check'] > 0 && (
                <span className="text-emerald-600 font-medium whitespace-nowrap">
                  Chèques : {formatPrice(paymentTotals['check'])}
                </span>
              )}
              {paymentTotals['cash'] > 0 && (
                <span className="text-emerald-600 font-medium whitespace-nowrap">
                  Espèces : {formatPrice(paymentTotals['cash'])}
                </span>
              )}
              {paymentTotals['paylib'] > 0 && (
                <span className="text-emerald-600 font-medium whitespace-nowrap">
                  Paylib : {formatPrice(paymentTotals['paylib'])}
                </span>
              )}
              {paymentTotals['transfer'] > 0 && (
                <span className="text-emerald-600 font-medium whitespace-nowrap">
                  Virement : {formatPrice(paymentTotals['transfer'])}
                </span>
              )}
            </div>

            <div className="mt-6">
              <h4 className="font-medium text-emerald-800 mb-2">Détail des ventes</h4>
              <div className="bg-white shadow-sm rounded-lg overflow-hidden">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-emerald-50">
                    <tr>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-emerald-800 uppercase tracking-wider">
                        Vin
                      </th>
                      <th scope="col" className="px-3 py-3 text-center text-xs font-medium text-emerald-800 uppercase tracking-wider">
                        Quantité
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {Object.entries(wineTotals).map(([wineId, item]) => (
                      <tr key={wineId}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {item.name}
                        </td>
                        <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-900 text-center">
                          {item.quantity}
                        </td>
                      </tr>
                    ))}
                    {Object.keys(wineTotals).length === 0 && (
                      <tr>
                        <td colSpan={2} className="px-6 py-4 text-center text-sm text-gray-500">
                          Aucune vente enregistrée
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-6">
              <h4 className="font-medium text-emerald-800 mb-2">Rentabilité des ventes</h4>
              <div className="bg-emerald-50 rounded-lg p-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="text-sm text-emerald-700">
                      Total des ventes TTC
                    </div>
                    <div className="text-sm text-emerald-700">
                      Prix d'achat TTC
                    </div>
                    <div className="text-sm text-emerald-700">
                      Coefficient de vente
                    </div>
                    <div className="text-sm font-medium text-emerald-800">
                      Marge brute
                    </div>
                    {location && (
                      <div className="text-sm text-red-700">
                        Frais d'essence
                      </div>
                    )}
                    {hasCardPayments() && (
                      <div className="text-sm text-red-700">
                        Frais SumUp (1,75%)
                      </div>
                    )}
                    <div className="text-sm text-red-700 whitespace-nowrap">
                      URSSAF 12,7%
                    </div>
                    {session?.samples?.length > 0 && (
                      <div className="text-sm text-red-700">
                        Échantillons
                      </div>
                    )}
                    <div className="text-sm font-medium text-emerald-800">
                      Marge nette
                    </div>
                    <div className="pt-2 mt-2 border-t border-emerald-200 text-sm font-medium text-emerald-800">
                      Marge nette hors espèces
                    </div>
                  </div>
                  <div className="space-y-2 text-right">
                    <div className="text-sm text-emerald-700 whitespace-nowrap">
                      {formatPrice(totalAmount)}
                    </div>
                    <div className="text-sm text-emerald-700 whitespace-nowrap">
                      {formatPrice(purchaseTotalTTC)}
                    </div>
                    <div className="text-sm text-emerald-700 whitespace-nowrap">
                      {salesCoefficient.toFixed(2)}%
                    </div>
                    <div className="text-sm font-medium text-emerald-800 whitespace-nowrap">
                      {formatPrice(totalAmount - purchaseTotalTTC)}
                    </div>
                    {location && (
                      <div className="text-sm text-red-700 whitespace-nowrap">
                        -{formatPrice(location.fuelCost)}
                      </div>
                    )}
                    {hasCardPayments() && (
                      <div className="text-sm text-red-700 whitespace-nowrap">
                        -{formatPrice(calculateCBFees())}
                      </div>
                    )}
                    <div className="text-sm text-red-700 whitespace-nowrap">
                      -{formatPrice(calculateUrssafFees())}
                    </div>
                    {session?.samples?.length > 0 && (
                      <div className="text-sm text-red-700 whitespace-nowrap">
                        -{formatPrice(calculateSamplesTotalTTC())}
                      </div>
                    )}
                    <div className="text-sm font-medium text-emerald-800 whitespace-nowrap">
                      {formatPrice(
                        totalAmount - 
                        purchaseTotalTTC - 
                        (location?.fuelCost || 0) -
                        calculateCBFees() -
                        calculateUrssafFees() -
                        calculateSamplesTotalTTC()
                      )}€
                    </div>
                    <div className="pt-2 mt-2 border-t border-emerald-200 text-sm font-medium text-emerald-800 whitespace-nowrap">
                      {formatPrice(
                        totalAmount - 
                        purchaseTotalTTC - 
                        (location?.fuelCost || 0) -
                        calculateCBFees() -
                        calculateUrssafFeesWithoutCash() -
                        calculateSamplesTotalTTC()
                      )}€
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-md hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-emerald-500"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
