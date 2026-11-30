export type ProductStatus = 'DISPONIBLE' | 'RUPTURE' | 'PRODUCTION' | 'ABANDON';

export type OrderStatus =
  | 'CREE'
  | 'ACTIVEE'
  | 'ABANDONNEE'
  | 'EN_PREPARATION'
  | 'EXPEDIEE'
  | 'LIVREE';

export interface Customer {
  id: string;
  nom: string;
  adresse: string;
  email: string;
  telephone: string;
}

export interface Category {
  id: string;
  nom: string;
  description: string;
}

export interface Product {
  id: string;
  nom: string;
  prix: number;
  quantiteEnStock: number;
  etat: ProductStatus;
  categoryId: string;
  categoryName?: string;
}

export interface OrderLine {
  id?: string;
  productId: string;
  quantite: number;
  prixUnitaire: number;
  remise: number;
}

export interface Order {
  id: string;
  customerId: string;
  dateCommande: string;
  dateLivraison: string;
  adresseLivraison: string;
  statut: OrderStatus;
  totalAmount: number;
  orderLines: OrderLine[];
}

export interface WindowAnalytics {
  windowStart: string;
  windowEnd: string;
  orderCount: number;
  totalAmount: number;
}

export interface AnalyticsSummary {
  windowDurationSeconds: number;
  activeWindows: number;
  totalOrdersLast5Min: number;
  totalAmountLast5Min: number;
  latestWindow: {
    orderCount: number;
    totalAmount: number;
    windowStart?: string;
    windowEnd?: string;
  };
}
