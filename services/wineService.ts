import { db } from '@/lib/firebase';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import { Wine, WineFormData } from '@/types/wine';

const COLLECTION_NAME = 'wines';

export const wineService = {
  async createWine(wine: WineFormData): Promise<Wine> {
    try {
      const winesRef = collection(db, COLLECTION_NAME);
      const docRef = await addDoc(winesRef, {
        ...wine,
        producer: wine.producer.toUpperCase(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const newWine: Wine = {
        id: docRef.id,
        ...wine,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      return newWine;
    } catch (error) {
      console.error('Error creating wine:', error);
      throw error;
    }
  },

  async getWine(id: string): Promise<Wine> {
    try {
      const wineRef = doc(db, COLLECTION_NAME, id);
      const wineDoc = await getDoc(wineRef);

      if (!wineDoc.exists()) {
        throw new Error('Wine not found');
      }

      return {
        id: wineDoc.id,
        ...wineDoc.data(),
      } as Wine;
    } catch (error) {
      console.error('Error getting wine:', error);
      throw error;
    }
  },

  async getAll(): Promise<Wine[]> {
    try {
      const winesRef = collection(db, COLLECTION_NAME);
      const q = query(winesRef, orderBy('producer'));
      const querySnapshot = await getDocs(q);
      
      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      } as Wine));
    } catch (error) {
      console.error('Error getting wines:', error);
      throw error;
    }
  },

  async getAllWines(): Promise<Wine[]> {
    try {
      const winesRef = collection(db, COLLECTION_NAME);
      const q = query(winesRef);
      const querySnapshot = await getDocs(q);

      return querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Wine[];
    } catch (error) {
      console.error('Error getting all wines:', error);
      throw error;
    }
  },

  async updateWine(id: string, wine: Partial<Wine>): Promise<void> {
    try {
      const wineRef = doc(db, COLLECTION_NAME, id);
      await updateDoc(wineRef, {
        ...wine,
        producer: wine.producer?.toUpperCase(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error('Error updating wine:', error);
      throw error;
    }
  },

  async deleteWine(id: string): Promise<void> {
    try {
      const wineRef = doc(db, COLLECTION_NAME, id);
      await deleteDoc(wineRef);
    } catch (error) {
      console.error('Error deleting wine:', error);
      throw error;
    }
  },

  async getWinesByProducer(producer: string): Promise<Wine[]> {
    try {
      const winesRef = collection(db, COLLECTION_NAME);
      const q = query(winesRef, where('producer', '==', producer));
      const querySnapshot = await getDocs(q);

      return querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Wine[];
    } catch (error) {
      console.error('Error getting wines by producer:', error);
      throw error;
    }
  },
};
