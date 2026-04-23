const API_BASE = 'http://localhost:3000/api';

export const db = {
    categories: {
        getAll: async () => {
            const res = await fetch(`${API_BASE}/categories`);
            return res.json();
        },
        getById: async (id) => {
            const res = await fetch(`${API_BASE}/categories/${id}`);
            return res.json();
        },
        getDescendants: async (id) => {
            const res = await fetch(`${API_BASE}/categories/${id}/descendants`);
            return res.json();
        }
    },
    
    products: {
        getAll: async () => {
            const res = await fetch(`${API_BASE}/products`);
            return res.json();
        },
        getById: async (id) => {
            const res = await fetch(`${API_BASE}/products/${id}`);
            return res.json();
        },
        search: async (searchQuery, filters = {}) => {
            const params = new URLSearchParams();
            if (searchQuery) params.append('q', searchQuery);
            
            if (filters.categoryId) {
                const descendants = await db.categories.getDescendants(filters.categoryId);
                params.append('categoryIds', descendants.join(','));
            }
            
            if (filters.minPrice) params.append('minPrice', filters.minPrice);
            if (filters.maxPrice) params.append('maxPrice', filters.maxPrice);
            
            const res = await fetch(`${API_BASE}/products/search?${params}`);
            return res.json();
        },
        update: async (id, data) => {
            const res = await fetch(`${API_BASE}/products/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            return res.json();
        },
        create: async (data) => {
            const res = await fetch(`${API_BASE}/products`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            return res.json();
        }
    },
    
    users: {
        getAll: async () => {
            const res = await fetch(`${API_BASE}/users`);
            return res.json();
        },
        getById: async (id) => {
            const res = await fetch(`${API_BASE}/users/${id}`);
            return res.json();
        },
        create: async (data) => {
            const res = await fetch(`${API_BASE}/users`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            return res.json();
        },
        update: async (id, data) => {
            const res = await fetch(`${API_BASE}/users/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            return res.json();
        }
    },
    
    sessions: {
        getAll: async () => {
            const res = await fetch(`${API_BASE}/sessions`);
            return res.json();
        }
    },

    specifications: {
        getAll: async () => {
            const res = await fetch(`${API_BASE}/specifications`);
            return res.json();
        }
    },

    reviews: {
        getAll: async () => {
            const res = await fetch(`${API_BASE}/reviews`);
            return res.json();
        },
        getById: async (id) => {
            const res = await fetch(`${API_BASE}/reviews/${id}`);
            return res.json();
        },
        getByProductId: async (productId) => {
            const res = await fetch(`${API_BASE}/reviews/product/${productId}`);
            return res.json();
        },
        getByUserAndProduct: async (userId, productId) => {
            // Fallback: fetch all and filter (or create dedicated endpoint)
            const all = await db.reviews.getAll();
            return all.find(r => r.user_id === userId && r.product_id === productId);
        },
        create: async (data) => {
            const res = await fetch(`${API_BASE}/reviews`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            return res.json();
        },
        delete: async (id) => {
            await fetch(`${API_BASE}/reviews/${id}`, { method: 'DELETE' });
        }
    }
};