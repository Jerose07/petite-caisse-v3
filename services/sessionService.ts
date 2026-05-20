import { db } from '@/lib/firebase';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  addDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  DocumentReference,
} from 'firebase/firestore';
import { Session, Cart, CartItem, Location, PaymentMethod, CustomerDetails } from '@/types/session';
import { wineService } from './wineService';

const SESSIONS_COLLECTION = 'sessions';
const CARTS_COLLECTION = 'carts';
const LOCATIONS_COLLECTION = 'locations';

export const sessionService = {
  async getAllLocations(): Promise<Location[]> {
    const locationsRef = collection(db, LOCATIONS_COLLECTION);
    const snapshot = await getDocs(locationsRef);
    return snapshot.docs.map((doc) => ({
      id: doc.id,
      name: doc.data().name || '',
      fuelCost: Number(doc.data().fuelCost) || 0,
      type: doc.data().type || 'market',
      createdAt: doc.data().createdAt?.toDate() || new Date(),
    }));
  },

  async createLocation(name: string, fuelCost: number = 0, type: Location['type'] = 'market'): Promise<Location> {
    const locationsRef = collection(db, LOCATIONS_COLLECTION);
    const docRef = await addDoc(locationsRef, {
      name,
      fuelCost,
      type,
      createdAt: serverTimestamp(),
    });
    return {
      id: docRef.id,
      name,
      fuelCost,
      type,
      createdAt: new Date(),
    };
  },

  async updateLocation(id: string, updates: Partial<Location>): Promise<void> {
    const locationRef = doc(db, LOCATIONS_COLLECTION, id);
    console.log('Updating location in service:', updates);
    
    const updateData = {
      ...(updates.name && { name: updates.name }),
      ...(typeof updates.fuelCost === 'number' && { fuelCost: updates.fuelCost }),
      ...(updates.type && { type: updates.type }),
      updatedAt: serverTimestamp(),
    };
    
    console.log('Final update data:', updateData);
    await updateDoc(locationRef, updateData);
  },

  async deleteLocation(id: string): Promise<void> {
    const locationRef = doc(db, LOCATIONS_COLLECTION, id);
    await deleteDoc(locationRef);
  },

  async getActiveSession(): Promise<Session | null> {
    try {
      const sessionsRef = collection(db, SESSIONS_COLLECTION);
      const q = query(sessionsRef, where('status', '==', 'active'));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        return null;
      }

      const doc = querySnapshot.docs[0];
      return {
        id: doc.id,
        ...doc.data(),
      } as Session;
    } catch (error) {
      console.error('Error getting active session:', error);
      throw error;
    }
  },

  async createSession(locationId?: string): Promise<Session> {
    try {
      // Vérifier s'il y a déjà une session active
      const activeSession = await this.getActiveSession();
      if (activeSession) {
        // Si une session est active, on la met à jour en "closed"
        const sessionRef = doc(db, SESSIONS_COLLECTION, activeSession.id);
        await updateDoc(sessionRef, {
          status: 'closed',
          closedAt: serverTimestamp(),
        });
      }

      // Créer une nouvelle session
      const sessionsRef = collection(db, SESSIONS_COLLECTION);
      const newSession = {
        createdAt: serverTimestamp(),
        status: 'active',
        ...(locationId ? { locationId } : {}), // N'inclure locationId que s'il est défini
      };

      const docRef = await addDoc(sessionsRef, newSession);
      return {
        id: docRef.id,
        ...newSession,
      } as Session;
    } catch (error) {
      console.error('Error creating session:', error);
      throw error;
    }
  },

  async getSession(sessionId: string): Promise<Session> {
    try {
      const sessionDoc = await getDoc(doc(db, SESSIONS_COLLECTION, sessionId));
      if (!sessionDoc.exists()) {
        throw new Error('Session not found');
      }

      const sessionData = sessionDoc.data();
      const locationDoc = await getDoc(doc(db, LOCATIONS_COLLECTION, sessionData.locationId));
      const locationData = locationDoc.data();

      // Récupérer les paniers
      const cartsSnapshot = await getDocs(collection(db, SESSIONS_COLLECTION, sessionId, CARTS_COLLECTION));
      const carts = cartsSnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          createdAt: data.createdAt?.toDate() || new Date()
        };
      });

      // Calculer le total de la session à partir des paniers
      const sessionTotal = carts.reduce((sum, cart) => sum + (cart.total || 0), 0);

      // Mettre à jour le total dans Firestore si nécessaire
      if (sessionTotal !== sessionData.total) {
        await updateDoc(doc(db, SESSIONS_COLLECTION, sessionId), {
          total: sessionTotal
        });
      }

      return {
        id: sessionDoc.id,
        location: locationData ? {
          id: locationDoc.id,
          ...locationData,
          createdAt: locationData.createdAt?.toDate() || new Date()
        } : undefined,
        carts: carts as Cart[],
        ...sessionData,
        total: sessionTotal, // Utiliser le total calculé
        createdAt: sessionData.createdAt?.toDate() || new Date(),
        closedAt: sessionData.closedAt?.toDate()
      } as Session;
    } catch (error) {
      console.error('Error getting session:', error);
      throw error;
    }
  },

  async getSessionById(id: string): Promise<Session> {
    return this.getSession(id);
  },

  async getAllSessions(): Promise<Session[]> {
    try {
      const sessionsRef = collection(db, SESSIONS_COLLECTION);
      const querySnapshot = await getDocs(sessionsRef);
      
      const sessions = await Promise.all(
        querySnapshot.docs.map(async (sessionDoc) => {
          const sessionData = sessionDoc.data();
          
          // Récupérer le lieu
          let location;
          if (sessionData.locationId) {
            const locationRef = doc(db, LOCATIONS_COLLECTION, sessionData.locationId);
            const locationDoc = await getDoc(locationRef);
            if (locationDoc.exists()) {
              location = {
                id: locationDoc.id,
                ...locationDoc.data()
              };
            }
          }

          // Récupérer les paniers
          const cartsRef = collection(sessionDoc.ref, CARTS_COLLECTION);
          const cartsSnapshot = await getDocs(cartsRef);
          const carts = cartsSnapshot.docs.map(cartDoc => ({
            id: cartDoc.id,
            ...cartDoc.data()
          }));

          // Calculer le total
          const total = carts.reduce((sum, cart) => sum + (cart.total || 0), 0);

          return {
            id: sessionDoc.id,
            ...sessionData,
            location,
            carts,
            total
          } as Session;
        })
      );

      return sessions.sort((a, b) => {
        const dateA = a.createdAt?.toDate?.() || new Date(0);
        const dateB = b.createdAt?.toDate?.() || new Date(0);
        return dateB.getTime() - dateA.getTime();
      });
    } catch (error) {
      console.error('Error getting all sessions:', error);
      throw error;
    }
  },

  async createCart(
    sessionId: string,
    name: string,
    items: CartItem[],
    paymentMethod: PaymentMethod,
    customerDetails?: CustomerDetails
  ): Promise<Cart> {
    try {
      const cartRef = collection(db, SESSIONS_COLLECTION, sessionId, CARTS_COLLECTION);

      const sanitizedCustomerDetails = customerDetails
        ? {
            firstName: customerDetails.firstName,
            lastName: customerDetails.lastName,
            phone: customerDetails.phone,
            paymentMethod: customerDetails.paymentMethod,
            ...(customerDetails.email ? { email: customerDetails.email } : {}),
          }
        : null;

      const cartData = {
        name,
        items: items.map(item => ({
          wineId: item.wine.id,
          wineName: item.wine.name,
          quantity: item.quantity,
          priceAtSale: item.price // Utiliser le prix modifié
        })),
        total: items.reduce((sum, item) => sum + item.quantity * item.price, 0), // Utiliser le prix modifié
        createdAt: serverTimestamp(),
        paymentMethod,
        customerDetails: sanitizedCustomerDetails,
      };

      const docRef = await addDoc(cartRef, cartData);

      // Mettre à jour le total de la session
      const sessionRef = doc(db, SESSIONS_COLLECTION, sessionId);
      const sessionDoc = await getDoc(sessionRef);
      if (sessionDoc.exists()) {
        const sessionData = sessionDoc.data();
        const currentTotal = sessionData.total || 0;
        await updateDoc(sessionRef, {
          total: currentTotal + cartData.total
        });
      }

      return {
        id: docRef.id,
        name: cartData.name,
        items: cartData.items,
        total: cartData.total,
        paymentMethod: cartData.paymentMethod,
        customerDetails: (customerDetails || null) as any,
        createdAt: new Date(),
      } as Cart;
    } catch (error) {
      console.error('Error creating cart:', error);
      throw error;
    }
  },

  async addToCart(
    sessionId: string,
    cartId: string,
    wineId: string,
    quantity: number
  ): Promise<void> {
    try {
      const cartRef = doc(
        db,
        SESSIONS_COLLECTION,
        sessionId,
        CARTS_COLLECTION,
        cartId
      );
      const cartDoc = await getDoc(cartRef);

      if (!cartDoc.exists()) {
        throw new Error('Cart not found');
      }

      const cart = cartDoc.data() as Cart;
      const items = cart.items || [];
      const existingItemIndex = items.findIndex(
        (item) => item.wineId === wineId
      );

      if (existingItemIndex >= 0) {
        items[existingItemIndex].quantity += quantity;
      } else {
        items.push({
          wineId,
          quantity,
          addedAt: new Date().toISOString(),
        });
      }

      await updateDoc(cartRef, { items });
    } catch (error) {
      console.error('Error adding to cart:', error);
      throw error;
    }
  },

  async removeFromCart(
    sessionId: string,
    cartId: string,
    wineId: string
  ): Promise<void> {
    try {
      const cartRef = doc(
        db,
        SESSIONS_COLLECTION,
        sessionId,
        CARTS_COLLECTION,
        cartId
      );
      const cartDoc = await getDoc(cartRef);

      if (!cartDoc.exists()) {
        throw new Error('Cart not found');
      }

      const cart = cartDoc.data() as Cart;
      const items = cart.items || [];
      const updatedItems = items.filter((item) => item.wineId !== wineId);

      await updateDoc(cartRef, { items: updatedItems });
    } catch (error) {
      console.error('Error removing from cart:', error);
      throw error;
    }
  },

  async deleteCart(sessionId: string, cartId: string): Promise<void> {
    try {
      // Récupérer le panier pour son total
      const cartRef = doc(db, SESSIONS_COLLECTION, sessionId, CARTS_COLLECTION, cartId);
      const cartDoc = await getDoc(cartRef);
      
      if (!cartDoc.exists()) {
        throw new Error('Cart not found');
      }

      const cartData = cartDoc.data();
      const cartTotal = cartData.total || 0;

      // Supprimer le panier
      await deleteDoc(cartRef);

      // Mettre à jour le total de la session
      const sessionRef = doc(db, SESSIONS_COLLECTION, sessionId);
      const sessionDoc = await getDoc(sessionRef);
      
      if (sessionDoc.exists()) {
        const sessionData = sessionDoc.data();
        const currentTotal = sessionData.total || 0;
        await updateDoc(sessionRef, {
          total: Math.max(0, currentTotal - cartTotal)
        });
      }
    } catch (error) {
      console.error('Error deleting cart:', error);
      throw error;
    }
  },

  async closeSession(sessionId: string): Promise<void> {
    try {
      const sessionRef = doc(db, SESSIONS_COLLECTION, sessionId);
      await updateDoc(sessionRef, {
        status: 'closed',
        closedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error('Error closing session:', error);
      throw error;
    }
  },

  async reopenSession(sessionId: string): Promise<void> {
    try {
      const sessionRef = doc(db, SESSIONS_COLLECTION, sessionId);
      await updateDoc(sessionRef, {
        status: 'active',
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error('Erreur lors de la réouverture de la session:', error);
      throw error;
    }
  },

  async deleteSession(sessionId: string): Promise<void> {
    try {
      const sessionRef = doc(db, SESSIONS_COLLECTION, sessionId);
      
      // Supprimer d'abord tous les paniers de la session
      const cartsRef = collection(sessionRef, CARTS_COLLECTION);
      const cartsSnapshot = await getDocs(cartsRef);
      
      const deletePromises = cartsSnapshot.docs.map(cartDoc => 
        deleteDoc(doc(cartsRef, cartDoc.id))
      );
      await Promise.all(deletePromises);
      
      // Supprimer ensuite la session
      await deleteDoc(sessionRef);
    } catch (error) {
      console.error('Error deleting session:', error);
      throw error;
    }
  },

  async updateSession(sessionId: string, updates: Partial<Session>): Promise<void> {
    try {
      const sessionRef = doc(db, SESSIONS_COLLECTION, sessionId);
      await updateDoc(sessionRef, updates);
    } catch (error) {
      console.error('Error updating session:', error);
      throw error;
    }
  },
};
