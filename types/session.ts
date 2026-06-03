import { Wine } from './wine';

export interface Location {
  id: string;
  name: string;
  createdAt: Date;
  fuelCost: number;
  type?: 'market' | 'home' | 'gite_source' | 'circus';
}

export interface CustomerDetails {
  firstName: string;
  lastName: string;
  phone: string;
  email?: string;
  paymentMethod: PaymentMethod;
}

export interface CartItem {
  wine: Wine;
  quantity: number;
  price: number;
}

export type PaymentMethod = 'cash' | 'check' | 'transfer' | 'paylib' | 'card';

export interface Cart {
  id: string;
  items: {
    wineId: string;
    wineName: string;
    quantity: number;
    priceAtSale: number;
  }[];
  name: string;
  total: number;
  createdAt: Date;
  paymentMethod: PaymentMethod;
  customerDetails?: CustomerDetails;
}

export interface SessionSample {
  wineId: string;
  producerId: string;
  name: string;
  purchasePriceHT: number;
  quantity?: number;
}

export interface Session {
  id: string;
  locationId?: string;
  location?: Location;
  createdAt: Date;
  closedAt?: Date;
  active: boolean;
  carts?: Cart[];
  samples?: SessionSample[];
  total?: number;
}

export type SessionFormData = Omit<Session, 'id' | 'carts' | 'samples' | 'total' | 'createdAt'>;
export type CartFormData = Omit<Cart, 'id' | 'total' | 'createdAt'>;
