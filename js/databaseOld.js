class MarketplaceDB {
    constructor() {
        this.state = this.loadInitialState();

        this.lastIds = {
            goods: Math.max(-1, ...this.state.goods.map(item => item.id)),
            users: Math.max(-1, ...this.state.users.map(item => item.id)),
            criteria: Math.max(-1, ...this.state.criteria.map(item => item.id)),
            categories: Math.max(-1, ...this.state.categories.map(item => item.id)),
            reviews: Math.max(-1, ...this.state.reviews.map(item => item.id)),
            sessions: Math.max(-1, ...this.state.sessions.map(item => item.id)),
        };

        this.initializeSampleData();

        this.goods = this.getTableOperations('goods');
        this.users = this.getTableOperations('users');
        this.criteria = this.getTableOperations('criteria');
        this.categories = this.getTableOperations('categories');
        this.reviews = this.getTableOperations('reviews');
        this.sessions = this.getTableOperations('sessions');
    }

    loadInitialState() {
        const state = {};
        for (const tableName of ['goods', 'users', 'criteria', 'categories', 'reviews', 'sessions']) {
            const data = localStorage.getItem(tableName);
            state[tableName] = data ? JSON.parse(data) : [];
        }
        return state;
    }

    saveToStorage(tableName) {
        localStorage.setItem(tableName, JSON.stringify(this.state[tableName]));
    }

    getTableOperations(tableName) {
        return {
            getAll: () => [...this.state[tableName]], 

            getById: (id) => this.state[tableName].find(item => item.id === id),

            search: (searchQuery, filters = {}) => {
                let results = this.state[tableName];

                if (filters.categoryId) {
                    const categoryId = filters.categoryId;
                    const descentantIds = this.getCategoryDescendants(categoryId);

                    results = results.filter(item => descentantIds.includes(item.categoryId));
                    const { categoryId: _, ...otherFilters } = filters;
                    filters = otherFilters;
                }

                if (searchQuery) {
                    results = results.filter(item => 
                        item.name.toLowerCase().includes(searchQuery.toLowerCase())
                    );
                }

                for (const [field, value] of Object.entries(filters)) {
                    results = results.filter(item => {
                        if (!item.specifications) return false;
                        const itemSpecificationValue = item.specifications[field];
                        if (Array.isArray(value)) {
                            return itemSpecificationValue >= value[0] && itemSpecificationValue <= value[1];
                        } else {
                            return itemSpecificationValue === value;
                        }
                    });
                }

                return [...results];
            },

            create: (data) => {
                const newItem = {
                    id: ++this.lastIds[tableName],
                    ...data
                };
                this.state[tableName].push(newItem);
                this.saveToStorage(tableName);
                return newItem;
            },

            update: (id, updates) => {
                const index = this.state[tableName].findIndex(item => item.id === id);
                if (index !== -1) {
                    this.state[tableName][index] = {
                        ...this.state[tableName][index],
                        ...updates
                    };
                    this.saveToStorage(tableName);
                    return this.state[tableName][index];
                }
                return null;
            },

            delete: (id) => {
                this.state[tableName] = this.state[tableName].filter(item => item.id !== id);
                this.saveToStorage(tableName);
            }
        }
    }

    getCategoryDescendants(categoryId) {
        const categories = this.state.categories;
        const categoryIds = [categoryId];

        function findChildren(parentId) {
            const children = categories.filter(category => category.parentId === parentId);
            for (const child of children) {
                categoryIds.push(child.id);
                findChildren(child.id);
            }
        };

        findChildren(categoryId);
        return categoryIds;
    }

    initializeSampleData() {
    if (this.state.sessions.length === 0) {
        this.state.sessions = [];
        this.lastIds.sessions = 0;
        this.saveToStorage('sessions');
    }
    if (this.state.categories.length === 0) {
        this.state.categories = [
            { id: 0, name: 'Электроника', slug: 'electronics', parentId: null, sales: 5},
            { id: 1, name: 'Смартфоны и аксессуары', slug: 'smartphones-accessories', parentId: 0, sales: 10 },
            { id: 2, name: 'Смартфоны', slug: 'smartphones', parentId: 1, sales: 15 },
            { id: 3, name: 'Чехлы для телефонов', slug: 'phone-cases', parentId: 1, sales: 10 },
            { id: 4, name: 'Защитные стекла', slug: 'protective-glass', parentId: 1, sales: 12 },
            
            { id: 5, name: 'Компьютеры и ноутбуки', slug: 'computers-laptops', parentId: 0, sales: 19 },
            { id: 6, name: 'Ноутбуки', slug: 'laptops', parentId: 5, sales: 29 },
            { id: 7, name: 'Мониторы', slug: 'monitors', parentId: 5, sales: 30 },
            { id: 8, name: 'Системные блоки', slug: 'system-units', parentId: 5, sales: 10 },
            
            { id: 9, name: 'Телевизоры и видео техника', slug: 'tvs-video', parentId: 0, sales: 19 },
            { id: 10, name: 'Телевизоры', slug: 'tvs', parentId: 9, sales: 46 },
            { id: 11, name: 'Спутниковое ТВ', slug: 'satellite-tv', parentId: 9, sales: 18 },
            { id: 12, name: 'Пульты дистанционного управления', slug: 'remote-controllers', parentId: 9, sales: 10 },

            
            { id: 13, name: 'Одежда', slug: 'clothing', parentId: null, sales: 19 },
            { id: 14, name: 'Мужская одежда', slug: 'mens-clothing', parentId: 13, sales: 18 },
            { id: 15, name: 'Брюки', slug: 'trousers', parentId: 14, sales: 29 },
            { id: 16, name: 'Костюмы', slug: 'suits', parentId: 14, sales: 39 },
            { id: 17, name: 'Домашняя одежда', slug: 'home-clothes', parentId: 14, sales: 52 },
            
            { id: 18, name: 'Женская одежда', slug: 'womens-clothing', parentId: 13, sales: 27 },
            { id: 19, name: 'Джинсы', slug: 'jeans', parentId: 18, sales: 42 },
            { id: 20, name: 'Блузки', slug: 'blouses', parentId: 18, sales: 17 },
            { id: 21, name: 'Домашняя одежда', slug: 'womens-home-clothes', parentId: 18, sales: 27 },
            
            { id: 22, name: 'Детская одежда', slug: 'childrens-clothing', parentId: 13, sales: 15 },
            { id: 23, name: 'Школьная форма', slug: 'school-uniform', parentId: 22, sales: 11 },
            { id: 24, name: 'Одежда для младенцев', slug: 'baby-clothes', parentId: 22, sales: 13 },

            
            { id: 25, name: 'Продукты питания', slug: 'food', parentId: null, sales: 41 },
            { id: 26, name: 'Горячие напитки', slug: 'hot-drinks', parentId: 25, sales: 52 },
            { id: 27, name: 'Чай', slug: 'tea', parentId: 26, sales: 41 },
            { id: 28, name: 'Кофе', slug: 'coffee', parentId: 26, sales: 96 },
            { id: 29, name: 'Какао', slug: 'cacao', parentId: 26, sales: 12 },
            
            { id: 30, name: 'Сладости', slug: 'sweets', parentId: 25, sales: 51 },
            { id: 31, name: 'Конфеты', slug: 'candies', parentId: 30, sales: 59 },
            { id: 32, name: 'Шоколадные батончики', slug: 'chocolate-bars', parentId: 30, sales: 94 },
            { id: 33, name: 'Мармелад', slug: 'marmalade', parentId: 30, sales: 11 },
            
            { id: 34, name: 'Крупы и макароны', slug: 'cereals-pasta', parentId: 25, sales: 95 },
            { id: 35, name: 'Макароны', slug: 'pasta', parentId: 34, sales: 91 },
            { id: 36, name: 'Гречневая крупа', slug: 'buckwheat', parentId: 34, sales: 95 },
            { id: 37, name: 'Пшено', slug: 'millet', parentId: 34, sales: 91 }
        ];
        this.lastIds.categories = 38;
        this.saveToStorage('categories');
    }

    if (this.state.criteria.length === 0) {
        this.state.criteria = [
            
            { id: 0, name: 'price', type: 'numerical', displayName: 'Цена', unit: 'руб.', categoryIds: null },
            { id: 1, name: 'weight', type: 'numerical', displayName: 'Вес', unit: 'г', categoryIds: null },
            { id: 2, name: 'delivery_time', type: 'numerical', displayName: 'Срок доставки', unit: 'дней', categoryIds: null },
            
            
            { id: 3, name: 'battery_life', type: 'numerical', displayName: 'Время работы от аккумулятора', unit: 'часов', categoryIds: [0, 2, 6] },
            { id: 4, name: 'screen_size', type: 'numerical', displayName: 'Размер экрана', unit: 'дюймов', categoryIds: [2, 6, 7, 10] },
            { id: 5, name: 'storage', type: 'numerical', displayName: 'Объем памяти', unit: 'ГБ', categoryIds: [2, 6] },
            { id: 6, name: 'ram', type: 'numerical', displayName: 'Оперативная память', unit: 'ГБ', categoryIds: [2, 6, 8] },
            { id: 7, name: 'processor', type: 'categorical', displayName: 'Процессор', categoryIds: [2, 6, 8], values: ['Intel Core i3', 'Intel Core i5', 'Intel Core i7', 'Intel Core i9', 'AMD Ryzen 3', 'AMD Ryzen 5', 'AMD Ryzen 7'] },
            { id: 8, name: 'color', type: 'categorical', displayName: 'Цвет', categoryIds: [0, 13], values: ['Черный', 'Белый', 'Синий', 'Красный', 'Серый', 'Золотой', 'Серебряный'] },
            
            
            { id: 9, name: 'size', type: 'categorical', displayName: 'Размер', categoryIds: [13], values: ['XS', 'S', 'M', 'L', 'XL', 'XXL'] },
            { id: 10, name: 'material', type: 'categorical', displayName: 'Материал', categoryIds: [13], values: ['Хлопок', 'Полиэстер', 'Шерсть', 'Лен', 'Джинса', 'Шелк'] },
            { id: 11, name: 'season', type: 'categorical', displayName: 'Сезон', categoryIds: [13], values: ['Лето', 'Зима', 'Весна/Осень', 'Всесезонный'] },
            
            
            { id: 12, name: 'weight', type: 'numerical', displayName: 'Вес', unit: 'г', categoryIds: [25] },
            { id: 13, name: 'country', type: 'categorical', displayName: 'Страна производства', categoryIds: [25], values: ['Россия', 'Китай', 'Турция', 'Италия', 'Германия'] },
            { id: 14, name: 'expiry_date', type: 'numerical', displayName: 'Срок годности', unit: 'дней', categoryIds: [25] }
        ];
        this.lastIds.criteria = 15;
        this.saveToStorage('criteria');
    }

    if (this.state.users.length === 0) {
        this.state.users = [
            { id: 0, username: 'tech_store', password: '12345q!', email: 'tech@example.com', photo: "user_0.jpg", lastViewedProductIds: [1, 2, 3], lastViewedCategories: [4, 8, 12, 17, 24], favouriteProductIds: [1, 3, 5, 7, 9], sellerProductIds: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], boughtProductIds: [11, 12, 13, 14], reviewedProductIds: [11, 13], cartIds: []},
            { id: 1, username: 'fashion_shop', password: '12345q!', email: 'fashion@example.com', photo: "user_0.jpg", lastViewedProductIds: [1, 2, 3], lastViewedCategories: [4, 8, 12, 17, 24], favouriteProductIds: [1, 3, 5, 7, 9], sellerProductIds: [11, 12, 13, 14, 15, 16, 17, 18, 19, 20], boughtProductIds: [21, 22, 23, 24], reviewedProductIds: [21, 23], cartIds: []},
            { id: 2, username: 'food_market', password: '12345q!', email: 'food@example.com', photo: "user_0.jpg", lastViewedProductIds: [1, 2, 3], lastViewedCategories: [4, 8, 12, 17, 24], favouriteProductIds: [1, 3, 5, 7, 9], sellerProductIds: [21, 22, 23, 24, 25, 26, 27, 28, 29, 30], boughtProductIds: [11, 12, 13, 14], reviewedProductIds: [11, 13], cartIds: []},
            { id: 3, username: 'alex_ivanov', password: '12345q!', email: 'alex@example.com', photo: "user_0.jpg", lastViewedProductIds: [1, 2, 3], lastViewedCategories: [4, 8, 12, 17, 24], favouriteProductIds: [1, 3, 5, 7, 9], sellerProductIds: [31, 32, 33, 34, 35, 36, 37, 38, 39, 40], boughtProductIds: [11, 12, 13, 14], reviewedProductIds: [11, 13], cartIds: [] },
            { id: 4, username: 'maria_petrova', password: '12345q!', email: 'maria@example.com', photo: "user_0.jpg", lastViewedProductIds: [1, 2, 3], lastViewedCategories: [4, 8, 12, 17, 24], favouriteProductIds: [1, 3, 5, 7, 9], sellerProductIds: [41, 42, 43, 44, 45, 46, 47, 48, 49, 50], boughtProductIds: [11, 12, 13, 14], reviewedProductIds: [11, 13], cartIds: [] },
            { id: 5, username: 'dmitry_sidorov', password: '12345q!', email: 'dmitry@example.com', photo: "user_0.jpg", lastViewedProductIds: [1, 2, 3], lastViewedCategories: [4, 8, 12, 17, 24], favouriteProductIds: [1, 3, 5, 7, 9], sellerProductIds: [51, 52, 53, 54, 55, 56, 57, 58, 59, 60], boughtProductIds: [11, 12, 13, 14], reviewedProductIds: [11, 13], cartIds: [] },
            { id: 6, username: 'olga_kuznetsova', password: '12345q!', email: 'olga@example.com', photo: "user_0.jpg", lastViewedProductIds: [1, 2, 3], lastViewedCategories: [4, 8, 12, 17, 24], favouriteProductIds: [1, 3, 5, 7, 9], sellerProductIds: [61, 62, 63, 64, 65, 66, 67, 68, 69, 70], boughtProductIds: [11, 12, 13, 14], reviewedProductIds: [11, 13], cartIds: [] }
        ];
        this.lastIds.users = 7;
        this.saveToStorage('users');
    }

    if (this.state.goods.length === 0) {
        
        const productImages = (productId, count) => 
            Array.from({length: count}, (_, i) => `${productId}_${i+1}.jpg`);

        this.state.goods = [
            
            {
                id: 0,
                name: 'Смартфон Samsung Galaxy S23',
                categoryId: 2,
                sellerId: 0,
                description: 'Флагманский смартфон с камерой 200 МП и процессором Snapdragon 8 Gen 2',
                images: productImages(0, 4),
                rating: {
                    averageRating: 4.7,
                    totalReviews: 3,
                    ratingDistribution: [17, 4, 1, 2, 4],
                    criteriaAverages: {
                        delivery: 4.5,
                        easeOfUse: 4.8,
                        quality: 4.8
                    }
                },
                specifications: {
                    price: 89999,
                    weight: 168,
                    delivery_time: 3,
                    battery_life: 22,
                    screen_size: 6.1,
                    storage: 256,
                    ram: 8,
                    processor: 'Snapdragon 8 Gen 2',
                    color: 'Черный'
                },
                sales: 10,
            },
            {
                id: 1,
                name: 'Смартфон Apple iPhone 15',
                categoryId: 2,
                sellerId: 0,
                description: 'Новый iPhone с динамическим островом и камерой 48 МП',
                images: productImages(0, 4),
                rating: {
                    averageRating: 4.9,
                    totalReviews: 3,
                    ratingDistribution: [17, 4, 1, 2, 4],
                    criteriaAverages: {
                        delivery: 5.0,
                        easeOfUse: 4.8,
                        quality: 5.0
                    }
                },
                specifications: {
                    price: 99999,
                    weight: 171,
                    delivery_time: 5,
                    battery_life: 20,
                    screen_size: 6.1,
                    storage: 128,
                    ram: 6,
                    processor: 'Apple A16 Bionic',
                    color: 'Синий'
                },
                sales: 11
            },

            
            {
                id: 2,
                name: 'Чехол для iPhone 15 прозрачный',
                categoryId: 3,
                sellerId: 0,
                description: 'Прозрачный защитный чехол с усиленными углами',
                images: productImages(0, 4),
                rating: {
                    averageRating: 4.3,
                    totalReviews: 1,
                    ratingDistribution: [17, 4, 1, 2, 4],
                    criteriaAverages: {
                        delivery: 4.0,
                        easeOfUse: 4.5,
                        quality: 4.5
                    }
                },
                specifications: {
                    price: 1299,
                    weight: 25,
                    delivery_time: 2,
                    color: 'Прозрачный'
                },
                sales: 12
            },

            
            {
                id: 3,
                name: 'Защитное стекло Samsung Galaxy S23 Ultra',
                categoryId: 4,
                sellerId: 0,
                description: 'Закаленное стекло 9H с олеофобным покрытием',
                images: productImages(0, 4),
                rating: {
                    averageRating: 4.6,
                    totalReviews: 2,
                    ratingDistribution: [17, 4, 1, 2, 4],
                    criteriaAverages: {
                        delivery: 4.5,
                        easeOfUse: 4.0,
                        quality: 5.0
                    }
                },
                specifications: {
                    price: 899,
                    weight: 15,
                    delivery_time: 1,
                    color: 'Прозрачный'
                },
                sales: 13
            },

            
            {
                id: 4,
                name: 'Ноутбук ASUS VivoBook 15',
                categoryId: 6,
                sellerId: 0,
                description: 'Ультрабук с процессором Intel Core i5 и SSD 512 ГБ',
                images: productImages(0, 4),
                rating: {
                    averageRating: 4.4,
                    totalReviews: 3,
                    ratingDistribution: [17, 4, 1, 2, 4],
                    criteriaAverages: {
                        delivery: 4.3,
                        easeOfUse: 4.7,
                        quality: 4.2
                    }
                },
                specifications: {
                    price: 54999,
                    weight: 1700,
                    delivery_time: 4,
                    battery_life: 8,
                    screen_size: 15.6,
                    storage: 512,
                    ram: 8,
                    processor: 'Intel Core i5',
                    color: 'Серебряный'
                },
                sales: 14
            },

            
            {
                id: 5,
                name: 'Монитор Dell 27" 4K',
                categoryId: 7,
                sellerId: 0,
                description: 'Монитор с разрешением 4K UHD и технологией ComfortView',
                images: productImages(5, 3),
                rating: {
                    averageRating: 4.8,
                    totalReviews: 1,
                    ratingDistribution: [17, 4, 1, 2, 4],
                    criteriaAverages: {
                        delivery: 5.0,
                        easeOfUse: 4.5,
                        quality: 5.0
                    }
                },
                specifications: {
                    price: 32999,
                    weight: 5500,
                    delivery_time: 7,
                    screen_size: 27,
                    color: 'Черный'
                },
                sales: 15
            },

            
            {
                id: 6,
                name: 'Игровой компьютер AMD Ryzen 7',
                categoryId: 8,
                sellerId: 0,
                description: 'Мощный игровой ПК с видеокартой RTX 4070',
                images: productImages(5, 4),
                rating: {
                    averageRating: 4.9,
                    totalReviews: 2,
                    ratingDistribution: [17, 4, 1, 2, 4],
                    criteriaAverages: {
                        delivery: 4.5,
                        easeOfUse: 5.0,
                        quality: 5.0
                    }
                },
                specifications: {
                    price: 149999,
                    weight: 12000,
                    delivery_time: 10,
                    storage: 1000,
                    ram: 32,
                    processor: 'AMD Ryzen 7',
                    color: 'Черный'
                },
                sales: 16
            },

            
            {
                id: 7,
                name: 'Телевизор LG OLED 55"',
                categoryId: 10,
                sellerId: 0,
                description: 'OLED телевизор с технологией AI ThinQ и Dolby Vision',
                images: productImages(5, 4),
                rating: {
                    averageRating: 4.7,
                    totalReviews: 4,
                    ratingDistribution: [17, 4, 1, 2, 4],
                    criteriaAverages: {
                        delivery: 4.8,
                        easeOfUse: 4.5,
                        quality: 4.8
                    }
                },
                specifications: {
                    price: 89999,
                    weight: 18500,
                    delivery_time: 6,
                    screen_size: 55,
                    color: 'Черный'
                },
                sales: 17
            },

            {
                id: 32,
                name: 'Спутникова тарелка infoladda',
                categoryId: 11,
                sellerId: 0,
                description: 'Лучший спутник отвечаю!',
                images: productImages(5, 4),
                rating: {
                    averageRating: 4.7,
                    totalReviews: 4,
                    ratingDistribution: [17, 4, 1, 2, 4],
                    criteriaAverages: {
                        delivery: 4.8,
                        easeOfUse: 4.5,
                        quality: 4.8
                    }
                },
                specifications: {
                    price: 89999,
                    weight: 18500,
                    delivery_time: 6,
                    screen_size: 55,
                    color: 'Черный'
                },
                sales: 17
            },

            {
                id: 33,
                name: 'Пульт телевизора LG',
                categoryId: 12,
                sellerId: 0,
                description: 'Лучший пульт отвечаю!',
                images: productImages(5, 4),
                rating: {
                    averageRating: 4.7,
                    totalReviews: 4,
                    ratingDistribution: [17, 4, 1, 2, 4],
                    criteriaAverages: {
                        delivery: 4.8,
                        easeOfUse: 4.5,
                        quality: 4.8
                    }
                },
                specifications: {
                    price: 89999,
                    weight: 18500,
                    delivery_time: 6,
                    screen_size: 55,
                    color: 'Черный'
                },
                sales: 17
            },

            
            {
                id: 8,
                name: 'Мужские классические брюки',
                categoryId: 15,
                sellerId: 1,
                description: 'Классические брюки из смесовой шерсти для офиса',
                images: productImages(8, 3),
                rating: {
                    averageRating: 4.5,
                    totalReviews: 2,
                    ratingDistribution: [17, 4, 1, 2, 4],
                    criteriaAverages: {
                        delivery: 4.5,
                        easeOfUse: 4.5,
                        quality: 4.5
                    }
                },
                specifications: {
                    price: 3499,
                    weight: 450,
                    delivery_time: 2,
                    color: 'Черный',
                    size: 'M',
                    material: 'Шерсть',
                    season: 'Всесезонный'
                },
                sales: 18
            },

            {
                id: 34,
                name: 'Мужской классический костюм',
                categoryId: 16,
                sellerId: 1,
                description: 'Классические брюки из смесовой шерсти для офиса',
                images: productImages(8, 3),
                rating: {
                    averageRating: 4.5,
                    totalReviews: 2,
                    ratingDistribution: [17, 4, 1, 2, 4],
                    criteriaAverages: {
                        delivery: 4.5,
                        easeOfUse: 4.5,
                        quality: 4.5
                    }
                },
                specifications: {
                    price: 3499,
                    weight: 450,
                    delivery_time: 2,
                    color: 'Черный',
                    size: 'M',
                    material: 'Шерсть',
                    season: 'Всесезонный'
                },
                sales: 18
            },

            {
                id: 35,
                name: 'мужской халат',
                categoryId: 17,
                sellerId: 1,
                description: 'Классические брюки из смесовой шерсти для офиса',
                images: productImages(8, 3),
                rating: {
                    averageRating: 4.5,
                    totalReviews: 2,
                    ratingDistribution: [17, 4, 1, 2, 4],
                    criteriaAverages: {
                        delivery: 4.5,
                        easeOfUse: 4.5,
                        quality: 4.5
                    }
                },
                specifications: {
                    price: 3499,
                    weight: 450,
                    delivery_time: 2,
                    color: 'Черный',
                    size: 'M',
                    material: 'Шерсть',
                    season: 'Всесезонный'
                },
                sales: 18
            },
            
            {
                id: 9,
                name: 'Женские джинсы скинни',
                categoryId: 19,
                sellerId: 1,
                description: 'Облегающие джинсы с высокой посадкой',
                images: productImages(9, 3),
                rating: {
                    averageRating: 4.2,
                    totalReviews: 3,
                    ratingDistribution: [17, 4, 1, 2, 4],
                    criteriaAverages: {
                        delivery: 4.0,
                        easeOfUse: 4.3,
                        quality: 4.3
                    }
                },
                specifications: {
                    price: 2799,
                    weight: 380,
                    delivery_time: 3,
                    color: 'Синий',
                    size: 'S',
                    material: 'Джинса',
                    season: 'Всесезонный'
                },
                sales: 19
            },

            
            {
                id: 10,
                name: 'Зеленый чай Ahmad Tea',
                categoryId: 27,
                sellerId: 2,
                description: 'Высококачественный зеленый чай в пакетиках',
                images: productImages(10, 2),
                rating: {
                    averageRating: 4.6,
                    totalReviews: 2,
                    ratingDistribution: [17, 4, 1, 2, 4],
                    criteriaAverages: {
                        delivery: 4.5,
                        easeOfUse: 5.0,
                        quality: 4.5
                    }
                },
                specifications: {
                    price: 499,
                    weight: 100,
                    delivery_time: 1,
                    country: 'Китай',
                    expiry_date: 365
                },
                sales: 12
            },

            
            {
                id: 11,
                name: 'Кофе в зернах Lavazza',
                categoryId: 28,
                sellerId: 2,
                description: 'Итальянский кофе в зернах средней обжарки',
                images: productImages(10, 2),
                rating: {
                    averageRating: 4.8,
                    totalReviews: 1,
                    ratingDistribution: [17, 4, 1, 2, 4],
                    criteriaAverages: {
                        delivery: 5.0,
                        easeOfUse: 4.5,
                        quality: 5.0
                    }
                },
                specifications: {
                    price: 899,
                    weight: 1000,
                    delivery_time: 2,
                    country: 'Италия',
                    expiry_date: 180
                },
                sales: 21
            },

            
            {
                id: 12,
                name: 'Шоколадный батончик Mars',
                categoryId: 32,
                sellerId: 2,
                description: 'Классический шоколадный батончик с нугой и карамелью',
                images: productImages(10, 2),
                rating: {
                    averageRating: 4.4,
                    totalReviews: 4,
                    ratingDistribution: [17, 4, 1, 2, 4],
                    criteriaAverages: {
                        delivery: 4.3,
                        easeOfUse: 4.8,
                        quality: 4.3
                    }
                },
                specifications: {
                    price: 89,
                    weight: 51,
                    delivery_time: 1,
                    country: 'Россия',
                    expiry_date: 270
                },
                sales: 31
            },

            
            {
                id: 13,
                name: 'Спагетти Barilla',
                categoryId: 35,
                sellerId: 2,
                description: 'Итальянские спагетти из твердых сортов пшеницы',
                images: productImages(10, 2),
                rating: {
                    averageRating: 4.7,
                    totalReviews: 2,
                    ratingDistribution: [17, 4, 1, 2, 4],
                    criteriaAverages: {
                        delivery: 4.5,
                        easeOfUse: 5.0,
                        quality: 4.5
                    }
                },
                specifications: {
                    price: 199,
                    weight: 500,
                    delivery_time: 2,
                    country: 'Италия',
                    expiry_date: 730
                },
                sales: 32
            },

            
            {
                id: 14,
                name: 'Гречневая крупа Мистраль',
                categoryId: 36,
                sellerId: 2,
                description: 'Отборная гречневая крупа ядрица',
                images: productImages(10, 2),
                rating: {
                    averageRating: 4.5,
                    totalReviews: 3,
                    ratingDistribution: [17, 4, 1, 2, 4],
                    criteriaAverages: {
                        delivery: 4.3,
                        easeOfUse: 4.7,
                        quality: 4.7
                    }
                },
                specifications: {
                    price: 149,
                    weight: 800,
                    delivery_time: 1,
                    country: 'Россия',
                    expiry_date: 365
                },
                sales: 33
            },

            {
                id: 15,
                name: 'Смартфон Xiaomi Redmi Note 13',
                categoryId: 2,
                sellerId: 0,
                description: 'Бюджетный смартфон с AMOLED дисплеем и мощной батареей',
                images: productImages(0, 3),
                rating: {
                    averageRating: 4.4,
                    totalReviews: 2,
                    ratingDistribution: [17, 4, 1, 2, 4],
                    criteriaAverages: {
                        delivery: 4.0,
                        easeOfUse: 4.5,
                        quality: 4.5
                    }
                },
                specifications: {
                    price: 24999,
                    weight: 175,
                    delivery_time: 4,
                    battery_life: 18,
                    screen_size: 6.67,
                    storage: 128,
                    ram: 6,
                    processor: 'Snapdragon 685',
                    color: 'Серый'
                },
                sales: 34
            },
            {
                id: 16,
                name: 'Смартфон Google Pixel 8',
                categoryId: 2,
                sellerId: 0,
                description: 'Смартфон с чистой Android и лучшей камерой',
                images: productImages(0, 4),
                rating: {
                    averageRating: 4.8,
                    totalReviews: 1,
                    ratingDistribution: [17, 4, 1, 2, 4],
                    criteriaAverages: {
                        delivery: 5.0,
                        easeOfUse: 4.5,
                        quality: 5.0
                    }
                },
                specifications: {
                    price: 69999,
                    weight: 187,
                    delivery_time: 7,
                    battery_life: 24,
                    screen_size: 6.2,
                    storage: 256,
                    ram: 8,
                    processor: 'Google Tensor G3',
                    color: 'Черный'
                },
                sales: 35
            },

            
            {
                id: 17,
                name: 'Чехол Samsung Galaxy кожаный',
                categoryId: 3,
                sellerId: 0,
                description: 'Кожаный чехол с отделением для карт',
                images: productImages(0, 2),
                rating: {
                    averageRating: 4.3,
                    totalReviews: 1,
                    ratingDistribution: [17, 4, 1, 2, 4],
                    criteriaAverages: {
                        delivery: 4.0,
                        easeOfUse: 4.5,
                        quality: 4.5
                    }
                },
                specifications: {
                    price: 1899,
                    weight: 45,
                    delivery_time: 3,
                    color: 'Коричневый'
                },
                sales: 36
            },

            
            {
                id: 18,
                name: 'Защитное стекло iPhone 15 Pro Max',
                categoryId: 4,
                sellerId: 0,
                description: '3D защитное стекло с рамкой',
                images: productImages(0, 2),
                rating: {
                    averageRating: 4.5,
                    totalReviews: 2,
                    ratingDistribution: [17, 4, 1, 2, 4],
                    criteriaAverages: {
                        delivery: 4.5,
                        easeOfUse: 4.0,
                        quality: 5.0
                    }
                },
                specifications: {
                    price: 1299,
                    weight: 20,
                    delivery_time: 2,
                    color: 'Черный'
                },
                sales: 38
            },

            
            {
                id: 19,
                name: 'Ноутбук Apple MacBook Air M2',
                categoryId: 6,
                sellerId: 0,
                description: 'Ультратонкий ноутбук с чипом Apple M2',
                images: productImages(0, 4),
                rating: {
                    averageRating: 4.9,
                    totalReviews: 3,
                    ratingDistribution: [17, 4, 1, 2, 4],
                    criteriaAverages: {
                        delivery: 4.8,
                        easeOfUse: 5.0,
                        quality: 5.0
                    }
                },
                specifications: {
                    price: 119999,
                    weight: 1240,
                    delivery_time: 5,
                    battery_life: 18,
                    screen_size: 13.6,
                    storage: 256,
                    ram: 8,
                    processor: 'Apple M2',
                    color: 'Серебряный'
                },
                sales: 19
            },

            
            {
                id: 20,
                name: 'Монитор Samsung 32" Curved',
                categoryId: 7,
                sellerId: 0,
                description: 'Игровой монитор с изогнутым экраном 165Hz',
                images: productImages(5, 3),
                rating: {
                    averageRating: 4.6,
                    totalReviews: 2,
                    ratingDistribution: [17, 4, 1, 2, 4],
                    criteriaAverages: {
                        delivery: 4.5,
                        easeOfUse: 4.5,
                        quality: 4.8
                    }
                },
                specifications: {
                    price: 27999,
                    weight: 6200,
                    delivery_time: 6,
                    screen_size: 32,
                    color: 'Черный'
                },
                sales: 32
            },

            
            {
                id: 21,
                name: 'Офисный компьютер Intel Core i3',
                categoryId: 8,
                sellerId: 0,
                description: 'Надежный ПК для офисной работы',
                images: productImages(5, 3),
                rating: {
                    averageRating: 4.2,
                    totalReviews: 1,
                    ratingDistribution: [17, 4, 1, 2, 4],
                    criteriaAverages: {
                        delivery: 4.0,
                        easeOfUse: 4.5,
                        quality: 4.0
                    }
                },
                specifications: {
                    price: 34999,
                    weight: 8000,
                    delivery_time: 8,
                    storage: 512,
                    ram: 8,
                    processor: 'Intel Core i3',
                    color: 'Черный'
                },
                sales: 93
            },

            
            {
                id: 22,
                name: 'Телевизор Samsung QLED 65"',
                categoryId: 10,
                sellerId: 0,
                description: 'QLED телевизор с технологией Quantum HDR',
                images: productImages(5, 4),
                rating: {
                    averageRating: 4.7,
                    totalReviews: 3,
                    ratingDistribution: [17, 4, 1, 2, 4],
                    criteriaAverages: {
                        delivery: 4.7,
                        easeOfUse: 4.3,
                        quality: 5.0
                    }
                },
                specifications: {
                    price: 129999,
                    weight: 23400,
                    delivery_time: 7,
                    screen_size: 65,
                    color: 'Серебряный'
                },
                sales: 74
            },

            
            {
                id: 23,
                name: 'Спутниковая антенна Триколор',
                categoryId: 11,
                sellerId: 0,
                description: 'Комплект спутникового ТВ с установкой',
                images: productImages(5, 3),
                rating: {
                    averageRating: 4.3,
                    totalReviews: 2,
                    ratingDistribution: [17, 4, 1, 2, 4],
                    criteriaAverages: {
                        delivery: 4.0,
                        easeOfUse: 4.0,
                        quality: 5.0
                    }
                },
                specifications: {
                    price: 8999,
                    weight: 8500,
                    delivery_time: 5,
                    color: 'Белый'
                },
                sales: 56
            },
            {
                id: 24,
                name: 'Ресивер НТВ+',
                categoryId: 11,
                sellerId: 0,
                description: 'Цифровой ресивер для спутникового телевидения',
                images: productImages(5, 2),
                rating: {
                    averageRating: 4.0,
                    totalReviews: 1,
                    ratingDistribution: [17, 4, 1, 2, 4],
                    criteriaAverages: {
                        delivery: 4.0,
                        easeOfUse: 3.5,
                        quality: 4.5
                    }
                },
                specifications: {
                    price: 4999,
                    weight: 1200,
                    delivery_time: 3,
                    color: 'Черный'
                },
                sales: 448
            },

            
            {
                id: 25,
                name: 'Универсальный пульт Samsung',
                categoryId: 12,
                sellerId: 0,
                description: 'Пульт ДУ для телевизоров Samsung',
                images: productImages(5, 2),
                rating: {
                    averageRating: 4.5,
                    totalReviews: 2,
                    ratingDistribution: [17, 4, 1, 2, 4],
                    criteriaAverages: {
                        delivery: 4.5,
                        easeOfUse: 4.5,
                        quality: 4.5
                    }
                },
                specifications: {
                    price: 1299,
                    weight: 150,
                    delivery_time: 2,
                    color: 'Черный'
                },
                sales: 94
            },
            {
                id: 26,
                name: 'Пульт LG Magic Remote',
                categoryId: 12,
                sellerId: 0,
                description: 'Умный пульт с функцией голосового управления',
                images: productImages(5, 2),
                rating: {
                    averageRating: 4.8,
                    totalReviews: 1,
                    ratingDistribution: [17, 4, 1, 2, 4],
                    criteriaAverages: {
                        delivery: 5.0,
                        easeOfUse: 4.5,
                        quality: 5.0
                    }
                },
                specifications: {
                    price: 3499,
                    weight: 180,
                    delivery_time: 4,
                    color: 'Серебряный'
                },
                sales: 74
            },

            
            {
                id: 27,
                name: 'Мужские брюки чинос',
                categoryId: 15,
                sellerId: 1,
                description: 'Повседневные брюки для неформального стиля',
                images: productImages(9, 3),
                rating: {
                    averageRating: 4.6,
                    totalReviews: 2,
                    ratingDistribution: [17, 4, 1, 2, 4],
                    criteriaAverages: {
                        delivery: 4.5,
                        easeOfUse: 4.8,
                        quality: 4.5
                    }
                },
                specifications: {
                    price: 2999,
                    weight: 420,
                    delivery_time: 3,
                    color: 'Бежевый',
                    size: 'L',
                    material: 'Хлопок',
                    season: 'Лето'
                },
                sales: 148
            },

            
            {
                id: 28,
                name: 'Мужской классический костюм',
                categoryId: 16,
                sellerId: 1,
                description: 'Деловой костюм для официальных мероприятий',
                images: productImages(9, 4),
                rating: {
                    averageRating: 4.7,
                    totalReviews: 3,
                    ratingDistribution: [17, 4, 1, 2, 4],
                    criteriaAverages: {
                        delivery: 4.7,
                        easeOfUse: 4.3,
                        quality: 5.0
                    }
                },
                specifications: {
                    price: 12999,
                    weight: 1800,
                    delivery_time: 5,
                    color: 'Синий',
                    size: 'M',
                    material: 'Шерсть',
                    season: 'Всесезонный'
                },
                sales: 29
            },
            {
                id: 29,
                name: 'Мужской костюм тройка',
                categoryId: 16,
                sellerId: 1,
                description: 'Костюм с жилеткой для особых случаев',
                images: productImages(9, 4),
                rating: {
                    averageRating: 4.9,
                    totalReviews: 2,
                    ratingDistribution: [17, 4, 1, 2, 4],
                    criteriaAverages: {
                        delivery: 5.0,
                        easeOfUse: 4.5,
                        quality: 5.0
                    }
                },
                specifications: {
                    price: 18999,
                    weight: 2200,
                    delivery_time: 7,
                    color: 'Черный',
                    size: 'L',
                    material: 'Шерсть',
                    season: 'Зима'
                },
                sales: 93
            },

            
            {
                id: 30,
                name: 'Мужской домашний костюм',
                categoryId: 17,
                sellerId: 1,
                description: 'Удобный костюм для дома из мягкого хлопка',
                images: productImages(9, 3),
                rating: {
                    averageRating: 4.4,
                    totalReviews: 2,
                    ratingDistribution: [17, 4, 1, 2, 4],
                    criteriaAverages: {
                        delivery: 4.0,
                        easeOfUse: 5.0,
                        quality: 4.5
                    }
                },
                specifications: {
                    price: 3499,
                    weight: 650,
                    delivery_time: 2,
                    color: 'Серый',
                    size: 'XL',
                    material: 'Хлопок',
                    season: 'Всесезонный'
                },
                sales: 19
            },
            {
                id: 31,
                name: 'Мужские домашние шорты',
                categoryId: 17,
                sellerId: 1,
                description: 'Легкие шорты для сна и отдыха дома',
                images: productImages(9, 2),
                rating: {
                    averageRating: 4.2,
                    totalReviews: 1,
                    ratingDistribution: [17, 4, 1, 2, 4],
                    criteriaAverages: {
                        delivery: 4.0,
                        easeOfUse: 4.5,
                        quality: 4.0
                    }
                },
                specifications: {
                    price: 1499,
                    weight: 280,
                    delivery_time: 1,
                    color: 'Синий',
                    size: 'M',
                    material: 'Хлопок',
                    season: 'Лето'
                },
                sales: 92
            },


             {
        id: 36,
        name: 'Женские джинсы фэтти',
        categoryId: 19,
        sellerId: 1,
        description: 'Облегающие джинсы с высокой посадкой, удобные для повседневной носки',
        images: productImages(9, 3),
        rating: {
            averageRating: 4.2,
            totalReviews: 18,
            ratingDistribution: [8, 6, 2, 1, 1],
            criteriaAverages: {
                delivery: 4.0,
                easeOfUse: 4.3,
                quality: 4.3
            }
        },
        specifications: {
            price: 2799,
            weight: 380,
            delivery_time: 3,
            color: 'Синий',
            size: 'S',
            material: 'Джинса',
            season: 'Всесезонный'
        },
        sales: 42
    },
    {
        id: 37,
        name: 'Джинсы бойфренды',
        categoryId: 19,
        sellerId: 1,
        description: 'Свободные джинсы в стиле бойфренд с потертостями',
        images: productImages(9, 4),
        rating: {
            averageRating: 4.5,
            totalReviews: 24,
            ratingDistribution: [12, 8, 3, 1, 0],
            criteriaAverages: {
                delivery: 4.4,
                easeOfUse: 4.6,
                quality: 4.5
            }
        },
        specifications: {
            price: 3299,
            weight: 420,
            delivery_time: 4,
            color: 'Серый',
            size: 'M',
            material: 'Джинса',
            season: 'Всесезонный'
        },
        sales: 57
    },
    {
        id: 38,
        name: 'Джинсы с высокой талией',
        categoryId: 19,
        sellerId: 1,
        description: 'Джинсы с высокой посадкой и прямым кроем',
        images: productImages(9, 3),
        rating: {
            averageRating: 4.3,
            totalReviews: 15,
            ratingDistribution: [7, 5, 2, 1, 0],
            criteriaAverages: {
                delivery: 4.1,
                easeOfUse: 4.4,
                quality: 4.4
            }
        },
        specifications: {
            price: 2999,
            weight: 390,
            delivery_time: 3,
            color: 'Черный',
            size: 'XS',
            material: 'Джинса',
            season: 'Всесезонный'
        },
        sales: 38
    },
    {
        id: 39,
        name: 'Джинсы клеш',
        categoryId: 19,
        sellerId: 1,
        description: 'Джинсы в стиле клеш для создания винтажного образа',
        images: productImages(9, 4),
        rating: {
            averageRating: 4.6,
            totalReviews: 31,
            ratingDistribution: [18, 8, 3, 2, 0],
            criteriaAverages: {
                delivery: 4.5,
                easeOfUse: 4.7,
                quality: 4.6
            }
        },
        specifications: {
            price: 3499,
            weight: 450,
            delivery_time: 5,
            color: 'Синий',
            size: 'L',
            material: 'Джинса',
            season: 'Всесезонный'
        },
        sales: 65
    },
    {
        id: 40,
        name: 'Укороченные джинсы',
        categoryId: 19,
        sellerId: 1,
        description: 'Джинсы с укороченным кроем для летнего сезона',
        images: productImages(9, 3),
        rating: {
            averageRating: 4.0,
            totalReviews: 12,
            ratingDistribution: [5, 4, 2, 1, 0],
            criteriaAverages: {
                delivery: 3.9,
                easeOfUse: 4.1,
                quality: 4.0
            }
        },
        specifications: {
            price: 2499,
            weight: 350,
            delivery_time: 3,
            color: 'Белый',
            size: 'S',
            material: 'Джинса',
            season: 'Лето'
        },
        sales: 28
    },
    {
        id: 41,
        name: 'Джинсы с вышивкой',
        categoryId: 19,
        sellerId: 1,
        description: 'Джинсы с декоративной вышивкой на карманах',
        images: productImages(9, 4),
        rating: {
            averageRating: 4.7,
            totalReviews: 22,
            ratingDistribution: [14, 6, 2, 0, 0],
            criteriaAverages: {
                delivery: 4.6,
                easeOfUse: 4.8,
                quality: 4.7
            }
        },
        specifications: {
            price: 3799,
            weight: 410,
            delivery_time: 4,
            color: 'Синий',
            size: 'M',
            material: 'Джинса',
            season: 'Всесезонный'
        },
        sales: 49
    }

        ];
        this.lastIds.goods = 42;
        this.saveToStorage('goods');
    }

    
    if (this.state.reviews.length === 0) {
        const reviewImages = (reviewId, count) => 
            Array.from({length: count}, (_, i) => `review_${reviewId}_${i+1}.jpg`);

        this.state.reviews = [
            
            {
                id: 0,
                productId: 0,
                userId: 3,
                rating: 5,
                text: 'Отличный телефон! Камера просто супер, батарея держит долго. Очень доволен покупкой.',
                criteriaRatings: {
                    delivery: 5,
                    easeOfUse: 5,
                    quality: 5
                },
                attachments: reviewImages(0, 2),
                createdAt: '2024-01-15T10:30:00Z'
            },
            {
                id: 1,
                productId: 0,
                userId: 4,
                rating: 4,
                text: 'Хороший смартфон, но цена завышена. Качество сборки на высоте.',
                criteriaRatings: {
                    delivery: 4,
                    easeOfUse: 5,
                    quality: 4
                },
                attachments: [],
                createdAt: '2024-01-20T14:22:00Z'
            },
            {
                id: 2,
                productId: 0,
                userId: 5,
                rating: 5,
                text: 'Лучший Android телефон на рынке! Быстрая доставка, все отлично.',
                criteriaRatings: {
                    delivery: 5,
                    easeOfUse: 5,
                    quality: 5
                },
                attachments: reviewImages(2, 1),
                createdAt: '2024-01-25T09:15:00Z'
            },

            
            {
                id: 3,
                productId: 1,
                userId: 6,
                rating: 5,
                text: 'Идеальный телефон! iOS работает плавно, камера восхитительна.',
                criteriaRatings: {
                    delivery: 5,
                    easeOfUse: 5,
                    quality: 5
                },
                attachments: reviewImages(3, 3),
                createdAt: '2024-02-01T16:45:00Z'
            },
            {
                id: 4,
                productId: 1,
                userId: 3,
                rating: 5,
                text: 'Перешел с Android на iOS - не пожалел. Отличное качество!',
                criteriaRatings: {
                    delivery: 5,
                    easeOfUse: 4,
                    quality: 5
                },
                attachments: [],
                createdAt: '2024-02-05T11:20:00Z'
            },

            
            {
                id: 5,
                productId: 2,
                userId: 4,
                rating: 4,
                text: 'Хороший чехол, плотно сидит. Защищает от царапин.',
                criteriaRatings: {
                    delivery: 4,
                    easeOfUse: 5,
                    quality: 4
                },
                attachments: [],
                createdAt: '2024-02-10T13:10:00Z'
            },

            {
                id: 6,
                productId: 3,
                userId: 5,
                rating: 5,
                text: 'Отличное стекло, легко клеится. Полная защита экрана.',
                criteriaRatings: {
                    delivery: 5,
                    easeOfUse: 4,
                    quality: 5
                },
                attachments: [],
                createdAt: '2024-02-12T15:30:00Z'
            },
            {
                id: 7,
                productId: 3,
                userId: 6,
                rating: 4,
                text: 'Качество хорошее, но сложно клеить без пузырей.',
                criteriaRatings: {
                    delivery: 4,
                    easeOfUse: 3,
                    quality: 5
                },
                attachments: [],
                createdAt: '2024-02-14T10:45:00Z'
            },

            
            {
                id: 8,
                productId: 12,
                userId: 3,
                rating: 5,
                text: 'Вкусный шоколад, как в детстве! Быстрая доставка.',
                criteriaRatings: {
                    delivery: 5,
                    easeOfUse: 5,
                    quality: 5
                },
                attachments: [],
                createdAt: '2024-02-18T12:00:00Z'
            },
            {
                id: 9,
                productId: 12,
                userId: 4,
                rating: 4,
                text: 'Хороший шоколад по доступной цене. Рекомендую.',
                criteriaRatings: {
                    delivery: 4,
                    easeOfUse: 5,
                    quality: 4
                },
                attachments: [],
                createdAt: '2024-02-20T14:20:00Z'
            },
            {
                id: 10,
                productId: 15,
                userId: 4,
                rating: 4,
                text: 'Хороший телефон за свои деньги. Батарея держит долго, экран яркий.',
                criteriaRatings: {
                    delivery: 4,
                    easeOfUse: 4,
                    quality: 4
                },
                attachments: reviewImages(10, 1),
                createdAt: '2024-02-22T11:30:00Z'
            },
            {
                id: 11,
                productId: 15,
                userId: 5,
                rating: 5,
                text: 'Отличное соотношение цены и качества! Рекомендую всем.',
                criteriaRatings: {
                    delivery: 5,
                    easeOfUse: 5,
                    quality: 5
                },
                attachments: [],
                createdAt: '2024-02-25T14:15:00Z'
            },

            
            {
                id: 12,
                productId: 16,
                userId: 6,
                rating: 5,
                text: 'Лучшая камера среди всех смартфонов! Чистый Android - это удовольствие.',
                criteriaRatings: {
                    delivery: 5,
                    easeOfUse: 4,
                    quality: 5
                },
                attachments: reviewImages(12, 2),
                createdAt: '2024-02-28T09:45:00Z'
            },

            
            {
                id: 13,
                productId: 17,
                userId: 3,
                rating: 4,
                text: 'Качественный кожаный чехол. Удобно носить карты.',
                criteriaRatings: {
                    delivery: 4,
                    easeOfUse: 5,
                    quality: 4
                },
                attachments: [],
                createdAt: '2024-03-01T16:20:00Z'
            },

            
            {
                id: 14,
                productId: 18,
                userId: 4,
                rating: 5,
                text: 'Отличное стекло, идеально подошло. Защита на высоте.',
                criteriaRatings: {
                    delivery: 5,
                    easeOfUse: 4,
                    quality: 5
                },
                attachments: [],
                createdAt: '2024-03-03T12:10:00Z'
            },
            {
                id: 15,
                productId: 18,
                userId: 5,
                rating: 4,
                text: 'Хорошее защитное стекло, но сложновато клеить.',
                criteriaRatings: {
                    delivery: 4,
                    easeOfUse: 3,
                    quality: 4
                },
                attachments: [],
                createdAt: '2024-03-05T15:30:00Z'
            },

            
            {
                id: 16,
                productId: 19,
                userId: 6,
                rating: 5,
                text: 'Идеальный ноутбук для работы! M2 chip просто летает.',
                criteriaRatings: {
                    delivery: 5,
                    easeOfUse: 5,
                    quality: 5
                },
                attachments: reviewImages(16, 3),
                createdAt: '2024-03-08T10:15:00Z'
            },
            {
                id: 17,
                productId: 19,
                userId: 3,
                rating: 5,
                text: 'Перешел с Windows на Mac - не пожалел ни секунды. Качество сборки превосходное.',
                criteriaRatings: {
                    delivery: 4,
                    easeOfUse: 5,
                    quality: 5
                },
                attachments: [],
                createdAt: '2024-03-10T14:40:00Z'
            },
            {
                id: 18,
                productId: 19,
                userId: 4,
                rating: 5,
                text: 'Батарея держит целый день работы. Очень легкий и тонкий.',
                criteriaRatings: {
                    delivery: 5,
                    easeOfUse: 5,
                    quality: 5
                },
                attachments: [],
                createdAt: '2024-03-12T11:25:00Z'
            },

            
            {
                id: 19,
                productId: 20,
                userId: 5,
                rating: 4,
                text: 'Отличный игровой монитор. Изогнутый экран добавляет иммерсивности.',
                criteriaRatings: {
                    delivery: 4,
                    easeOfUse: 5,
                    quality: 4
                },
                attachments: reviewImages(19, 1),
                createdAt: '2024-03-15T13:50:00Z'
            },
            {
                id: 20,
                productId: 20,
                userId: 6,
                rating: 5,
                text: '165 Гц - это небо и земля после 60 Гц. Игры выглядят потрясающе.',
                criteriaRatings: {
                    delivery: 5,
                    easeOfUse: 4,
                    quality: 5
                },
                attachments: [],
                createdAt: '2024-03-18T16:05:00Z'
            },

            
            {
                id: 21,
                productId: 21,
                userId: 3,
                rating: 4,
                text: 'Хороший компьютер для офиса. Быстро работает с документами.',
                criteriaRatings: {
                    delivery: 4,
                    easeOfUse: 5,
                    quality: 4
                },
                attachments: [],
                createdAt: '2024-03-20T09:30:00Z'
            },

            
            {
                id: 22,
                productId: 22,
                userId: 4,
                rating: 5,
                text: 'Картинка нереальная! QLED технология действительно работает.',
                criteriaRatings: {
                    delivery: 5,
                    easeOfUse: 4,
                    quality: 5
                },
                attachments: reviewImages(22, 2),
                createdAt: '2024-03-22T15:20:00Z'
            },
            {
                id: 23,
                productId: 22,
                userId: 5,
                rating: 4,
                text: 'Отличный телевизор, но цена кусается. Качество изображения топ.',
                criteriaRatings: {
                    delivery: 4,
                    easeOfUse: 5,
                    quality: 4
                },
                attachments: [],
                createdAt: '2024-03-25T12:45:00Z'
            },
            {
                id: 24,
                productId: 22,
                userId: 6,
                rating: 5,
                text: 'Смотрели футбол - ощущение как на стадионе! Рекомендую.',
                criteriaRatings: {
                    delivery: 5,
                    easeOfUse: 4,
                    quality: 5
                },
                attachments: [],
                createdAt: '2024-03-28T18:10:00Z'
            },

            
            {
                id: 25,
                productId: 23,
                userId: 3,
                rating: 4,
                text: 'Установили быстро, сигнал стабильный. Много каналов.',
                criteriaRatings: {
                    delivery: 4,
                    easeOfUse: 4,
                    quality: 5
                },
                attachments: [],
                createdAt: '2024-04-01T14:30:00Z'
            },
            {
                id: 26,
                productId: 23,
                userId: 4,
                rating: 4,
                text: 'Хороший комплект, но установка заняла больше времени чем обещали.',
                criteriaRatings: {
                    delivery: 3,
                    easeOfUse: 4,
                    quality: 4
                },
                attachments: [],
                createdAt: '2024-04-03T11:15:00Z'
            },

            
            {
                id: 27,
                productId: 24,
                userId: 5,
                rating: 4,
                text: 'Ресивер работает стабильно, интерфейс немного устаревший.',
                criteriaRatings: {
                    delivery: 4,
                    easeOfUse: 3,
                    quality: 4
                },
                attachments: [],
                createdAt: '2024-04-05T16:50:00Z'
            },

            
            {
                id: 28,
                productId: 25,
                userId: 6,
                rating: 5,
                text: 'Отлично работает с моим телевизором Samsung. Качество кнопок хорошее.',
                criteriaRatings: {
                    delivery: 5,
                    easeOfUse: 5,
                    quality: 5
                },
                attachments: [],
                createdAt: '2024-04-08T10:25:00Z'
            },
            {
                id: 29,
                productId: 25,
                userId: 3,
                rating: 4,
                text: 'Хороший пульт, но батарейки быстро сели.',
                criteriaRatings: {
                    delivery: 4,
                    easeOfUse: 4,
                    quality: 4
                },
                attachments: [],
                createdAt: '2024-04-10T13:40:00Z'
            },

            
            {
                id: 30,
                productId: 26,
                userId: 4,
                rating: 5,
                text: 'Умный пульт! Голосовое управление работает отлично.',
                criteriaRatings: {
                    delivery: 5,
                    easeOfUse: 4,
                    quality: 5
                },
                attachments: [],
                createdAt: '2024-04-12T15:55:00Z'
            },

            
            {
                id: 31,
                productId: 27,
                userId: 5,
                rating: 5,
                text: 'Удобные брюки, идеально для повседневной носки. Качество ткани отличное.',
                criteriaRatings: {
                    delivery: 5,
                    easeOfUse: 5,
                    quality: 5
                },
                attachments: reviewImages(31, 1),
                createdAt: '2024-04-15T12:20:00Z'
            },
            {
                id: 32,
                productId: 27,
                userId: 6,
                rating: 4,
                text: 'Хорошие брюки, но немного длинные. Пришлось укорачивать.',
                criteriaRatings: {
                    delivery: 4,
                    easeOfUse: 4,
                    quality: 4
                },
                attachments: [],
                createdAt: '2024-04-18T09:45:00Z'
            },

            
            {
                id: 33,
                productId: 28,
                userId: 3,
                rating: 5,
                text: 'Отличный костюм для работы. Сидит идеально, качество пошива на уровне.',
                criteriaRatings: {
                    delivery: 5,
                    easeOfUse: 4,
                    quality: 5
                },
                attachments: reviewImages(33, 2),
                createdAt: '2024-04-20T14:10:00Z'
            },
            {
                id: 34,
                productId: 28,
                userId: 4,
                rating: 4,
                text: 'Хороший костюм, но доставка задержалась на пару дней.',
                criteriaRatings: {
                    delivery: 3,
                    easeOfUse: 5,
                    quality: 4
                },
                attachments: [],
                createdAt: '2024-04-22T11:35:00Z'
            },
            {
                id: 35,
                productId: 28,
                userId: 5,
                rating: 5,
                text: 'Носил на свадьбу - выглядел отлично! Ткань качественная.',
                criteriaRatings: {
                    delivery: 5,
                    easeOfUse: 4,
                    quality: 5
                },
                attachments: [],
                createdAt: '2024-04-25T16:00:00Z'
            },

            
            {
                id: 36,
                productId: 29,
                userId: 6,
                rating: 5,
                text: 'Шикарный костюм! Жилетка отлично дополняет образ.',
                criteriaRatings: {
                    delivery: 5,
                    easeOfUse: 4,
                    quality: 5
                },
                attachments: reviewImages(36, 3),
                createdAt: '2024-04-28T13:25:00Z'
            },
            {
                id: 37,
                productId: 29,
                userId: 3,
                rating: 5,
                text: 'Идеальный костюм для важных мероприятий. Качество превосходное.',
                criteriaRatings: {
                    delivery: 5,
                    easeOfUse: 5,
                    quality: 5
                },
                attachments: [],
                createdAt: '2024-04-30T10:50:00Z'
            },

            
            {
                id: 38,
                productId: 30,
                userId: 4,
                rating: 4,
                text: 'Удобный домашний костюм. Ткань мягкая, не мнется.',
                criteriaRatings: {
                    delivery: 4,
                    easeOfUse: 5,
                    quality: 4
                },
                attachments: [],
                createdAt: '2024-05-02T15:15:00Z'
            },
            {
                id: 39,
                productId: 30,
                userId: 5,
                rating: 5,
                text: 'Очень комфортно дома. Ношу каждый день, не выцветает.',
                criteriaRatings: {
                    delivery: 5,
                    easeOfUse: 5,
                    quality: 5
                },
                attachments: [],
                createdAt: '2024-05-05T12:40:00Z'
            },

            
            {
                id: 40,
                productId: 31,
                userId: 6,
                rating: 4,
                text: 'Удобные шорты для дома. Легкие, дышащие.',
                criteriaRatings: {
                    delivery: 4,
                    easeOfUse: 5,
                    quality: 4
                },
                attachments: [],
                createdAt: '2024-05-08T17:05:00Z'
            }
        ];
        this.lastIds.reviews = 10;
        this.saveToStorage('reviews');
    }
}
}

window.db = new MarketplaceDB();