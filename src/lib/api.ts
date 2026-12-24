import type {
  Category,
  CreateOrderPayload,
  MenuItem,
  OrderResult,
} from '../types/pos';

const base =
  import.meta.env.VITE_API_BASE_URL ??
  'http://127.0.0.1:4000/api/v1';

type ApiMenuItem = {
  id: number;
  categoryId: number;
  categoryName: string;
  name: string;
  description: string | null;
  price: string | number;
  image: string | null;
  isAvailable: boolean;
  allowDiscount: boolean;
  schemePercentage: string | number;
};

async function request<T>(path: string): Promise<T> {
  const response = await fetch(`${base}${path}`, {
    credentials: 'include',
  });

  if (!response.ok) {
    throw new Error(
      `API request failed: ${response.status} ${path}`,
    );
  }

  return response.json() as Promise<T>;
}

export const posApi = {
  async getCatalog(): Promise<{
    categories: Category[];
    items: MenuItem[];
    shiftOpen: boolean;
  }> {
    const [categories, apiItems] = await Promise.all([
      request<Category[]>('/categories'),
      request<ApiMenuItem[]>('/menu-items'),
    ]);

    const items: MenuItem[] = apiItems.map((item) => ({
      id: item.id,
      category_id: item.categoryId,
      category_name: item.categoryName,
      name: item.name,
      description: item.description ?? '',
      price: Number(item.price),
      image: item.image ?? undefined,
      is_available: item.isAvailable,
      allow_discount: item.allowDiscount,
      scheme_percentage: Number(item.schemePercentage),
    }));

    return {
      categories,
      items,
      shiftOpen: false,
    };
  },

  async createOrder(
    _payload: CreateOrderPayload,
  ): Promise<OrderResult> {
    throw new Error(
      'Live order creation is not implemented yet. No order was submitted.',
    );
  },
};
