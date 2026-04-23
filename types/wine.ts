export interface Wine {
  id: string;
  name: string;
  producer: string;
  vintage: number;
  price: number;
  purchasePrice?: number; // Prix d'achat optionnel pour la compatibilité avec les données existantes
  stock: number;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

export type WineFormData = Omit<Wine, 'id' | 'createdAt' | 'updatedAt'>;

export interface WineTableItem extends Wine {
  isEditing?: boolean;
}
