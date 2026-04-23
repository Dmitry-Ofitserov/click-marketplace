import { db } from './database.js';

let currentUser = null;

// Infinite scroll variables
let allProductsCache = [];
let recommendedProductsCache = [];
let otherProductsCache = [];
let currentList = null;        // 'recommended' or 'other'
let recommendedPage = 0;
let otherPage = 0;
let recommendedLoading = false;
let recommendedHasMore = true;
let recommendedCategoryIds = [];

document.addEventListener('DOMContentLoaded', async function() {
    try {
        const allCategories = await db.categories.getAll();
        const subCategories = allCategories.filter(category => {
            if (category.parent_id === null) return false;
            const parent = allCategories.find(cat => cat.id === category.parent_id);
            return parent && parent.parent_id === null;
        });
        
        const popularCategories = await getPopularCategories(subCategories);
        await showPopularCategories(popularCategories);

        currentUser = getCurrentUser();
        
        await showViewedProducts(currentUser);
        
        await initRecommendedProducts();
    } catch (error) {
        console.error('Error loading page:', error);
    }
});

function getCurrentUser() {
    const userJson = sessionStorage.getItem('currentUser');
    return userJson ? JSON.parse(userJson) : null;
}

async function getPopularCategories(subCategories) {
    let popularCategories = [...subCategories].sort((a, b) => b.sales - a.sales);
    popularCategories = popularCategories.slice(0, 6).sort(() => Math.random() - 0.5).slice(0, 3);
    
    const popularCategoriesWithProducts = await Promise.all(popularCategories.map(async (category) => {
        let popularProducts = await db.products.search('', { categoryId: category.id });
        popularProducts = popularProducts.sort((a, b) => b.sales - a.sales);
        popularProducts = popularProducts.slice(0, 8).sort(() => Math.random() - 0.5).slice(0, 4);
        return {
            ...category,
            products: popularProducts,
        };
    }));
    
    return popularCategoriesWithProducts;
}

async function showPopularCategories(popularCategories) {
    const popularCategoriesContainer = document.getElementById('popular-categories-container');
    popularCategoriesContainer.innerHTML = '';

    const template = document.getElementById('category-card-template');

    popularCategories.forEach(category => {
        const categoryCard = template.content.cloneNode(true);
        const categoryName = categoryCard.querySelector('.category-card__name');
        const categoryProducts = categoryCard.querySelector('.category-card__products-container');

        categoryName.textContent = category.name;

        if (category.products && category.products.length > 0) {
            category.products.forEach(product => {
                const productElement = createProductElement(product);
                categoryProducts.appendChild(productElement);
            });
        }

        popularCategoriesContainer.appendChild(categoryCard);
    });
}

function createProductElement(product) {
    const a = document.createElement('a');
    a.className = 'category-card__product';
    a.href = `product.html?id=${product.id}`;

    const imageUrl = product.images && product.images.length > 0 
        ? `images/${product.images[0]}`
        : `images/placeholder.jpg`;

    const ratingValue = product.rating?.averageRating || 0;
    const ratingCount = product.rating?.totalReviews || 0;
    
    a.innerHTML = `
        <div class="product-card__image-container">
            <img class="product-card__image" src="${imageUrl}" alt="${product.name}" onerror="this.src='images/placeholder.png'">
            <div class="product-rating-overlay interactable-element">
                <span class="product-rating__star font-muted">⭐</span>
                <span class="product-rating__value font-muted">${ratingValue}</span>
                <span class="product-rating__st font-muted">💬</span>
                <span class="product-rating__count font-muted">${ratingCount}</span>
            </div>
        </div>
    `;
    return a;
}

async function showViewedProducts(currentUser) {
    const viewedProductsContainer = document.getElementById('viewed-products-container');
    viewedProductsContainer.innerHTML = '';

    if (!currentUser) {
        viewedProductsContainer.innerHTML = `
            <p class="font-subheading" style="text-align: center; width: 100%;">Войдите, чтобы сохранять просмотренные товары!</p>
        `;
        return;
    }

    const template = document.getElementById('product-card-template');
    const viewedProductIds = currentUser.last_viewed_product_ids?.slice(0, 2) || [];
    
    if (viewedProductIds.length === 0) {
        viewedProductsContainer.innerHTML = `
            <p class="font-subheading" style="text-align:center; width:100%">Здесь будут просмотренные вами товары!</p>
        `;
        return;
    }
    
    const allProducts = await db.products.getAll();
    const viewedProducts = allProducts.filter(product => viewedProductIds.includes(product.id));

    viewedProducts.forEach(product => {
        const productCard = template.content.cloneNode(true);
        const cardLink = productCard.querySelector('.product-card');
        if (cardLink) cardLink.href = `product.html?id=${product.id}`;
        const productImage = productCard.querySelector('.product-card__image');

        if (product.images && product.images.length > 0) {
            productImage.src = `images/${product.images[0]}`;
        } else {
            productImage.src = 'images/placeholder.png';
        }
        productImage.alt = product.name;

        const ratingValue = productCard.querySelector('.product-rating__value');
        const ratingCount = productCard.querySelector('.product-rating__count');

        if (product.rating && product.rating.totalReviews > 0) {
            ratingValue.textContent = product.rating.averageRating.toFixed(1);
            ratingCount.textContent = `${product.rating.totalReviews}`;
        } else {
            ratingValue.textContent = "-";
            ratingCount.textContent = "0";
        }

        const productPrice = productCard.querySelector('.product-card__price');
        productPrice.textContent = `${product.price || 0} ₽`;

        const productName = productCard.querySelector('.product-card__name');
        productName.textContent = product.name;

        const cartButton = productCard.querySelector('.product-card__cart-btn');
        const deliveryDate = calculateDeliveryDate(product.specifications?.delivery_time || 3);
        cartButton.textContent = deliveryDate;
        cartButton.title = `Доставка ${deliveryDate}`;

        viewedProductsContainer.appendChild(productCard);
    });
}

function calculateDeliveryDate(deliveryDays) {
    const today = new Date();
    const deliveryDate = new Date(today);
    deliveryDate.setDate(today.getDate() + deliveryDays);

    const months = [
        'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
        'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'
    ];

    const day = deliveryDate.getDate();
    const month = months[deliveryDate.getMonth()];

    return `${day} ${month}`;
}

// ========== TWO‑STAGE INFINITE SCROLL ==========

async function initRecommendedProducts() {
    const container = document.getElementById('recommended-products-container');
    if (!container) return;
    
    container.innerHTML = '';
    
    // Reset all state
    allProductsCache = [];
    recommendedProductsCache = [];
    otherProductsCache = [];
    recommendedPage = 0;
    otherPage = 0;
    recommendedHasMore = true;
    recommendedLoading = false;
    currentList = 'recommended';
    
    // Determine recommended categories from user's last viewed
    if (currentUser && currentUser.last_viewed_category_ids && currentUser.last_viewed_category_ids.length > 0) {
        recommendedCategoryIds = currentUser.last_viewed_category_ids.slice(0, 5);
    } else {
        recommendedCategoryIds = [];
    }
    
    console.log('Init recommended with categories:', recommendedCategoryIds);
    
    // Load all products once, sort by sales
    let allProducts = await db.products.getAll();
    allProducts.sort((a, b) => (b.sales || 0) - (a.sales || 0));
    
    if (recommendedCategoryIds.length > 0) {
        recommendedProductsCache = allProducts.filter(p => recommendedCategoryIds.includes(p.category_id));
        otherProductsCache = allProducts.filter(p => !recommendedCategoryIds.includes(p.category_id));
    } else {
        recommendedProductsCache = [];
        otherProductsCache = allProducts;
    }
    
    console.log(`Recommended products: ${recommendedProductsCache.length}, Other products: ${otherProductsCache.length}`);
    
    // Load first batch
    await loadMoreRecommendedProducts();
    
    // Setup scroll listener
    setupInfiniteScroll();
}

async function loadMoreRecommendedProducts() {
    if (recommendedLoading || !recommendedHasMore) return;
    
    recommendedLoading = true;
    showLoadingIndicator(true);
    
    try {
        const limit = 6;
        let batch = [];
        
        if (currentList === 'recommended') {
            const offset = recommendedPage * limit;
            batch = recommendedProductsCache.slice(offset, offset + limit);
            if (batch.length === 0 && otherProductsCache.length > 0) {
                // Switch to other products
                currentList = 'other';
                console.log('Finished recommended, now loading other products');
                batch = otherProductsCache.slice(0, limit);
                otherPage = 1;
            } else {
                recommendedPage++;
            }
        } else {
            const offset = otherPage * limit;
            batch = otherProductsCache.slice(offset, offset + limit);
            otherPage++;
        }
        
        if (batch.length === 0) {
            recommendedHasMore = false;
            showLoadingIndicator(false);
            return;
        }
        
        const container = document.getElementById('recommended-products-container');
        const template = document.getElementById('product-card-template');
        
        for (const product of batch) {
            const productCard = await createProductCard(product, template);
            container.appendChild(productCard);
        }
        
        // Check if more available
        if (currentList === 'recommended') {
            if (recommendedPage * limit >= recommendedProductsCache.length && otherProductsCache.length === 0) {
                recommendedHasMore = false;
            }
        } else {
            if (otherPage * limit >= otherProductsCache.length) {
                recommendedHasMore = false;
            }
        }
        
    } catch (error) {
        console.error('Error loading recommended products:', error);
        recommendedHasMore = false;
    } finally {
        recommendedLoading = false;
        showLoadingIndicator(false);
    }
}

function setupInfiniteScroll() {
    const checkScroll = () => {
        if (recommendedLoading || !recommendedHasMore) return;
        
        const scrollPosition = window.innerHeight + window.scrollY;
        const threshold = document.body.scrollHeight - 500;
        
        if (scrollPosition >= threshold) {
            loadMoreRecommendedProducts();
        }
    };
    
    window.addEventListener('scroll', checkScroll);
    setTimeout(checkScroll, 500);
}

function showLoadingIndicator(show) {
    let indicator = document.getElementById('recommended-loading-indicator');
    
    if (show && !indicator) {
        indicator = document.createElement('div');
        indicator.id = 'recommended-loading-indicator';
        indicator.style.cssText = `
            text-align: center;
            padding: 20px;
            color: #666;
        `;
        indicator.innerHTML = `
            <div style="
                border: 4px solid #f3f3f3;
                border-top: 4px solid #007bff;
                border-radius: 50%;
                width: 40px;
                height: 40px;
                animation: spin 1s linear infinite;
                margin: 0 auto 10px;
            "></div>
            <p>Загрузка рекомендаций...</p>
        `;
        
        if (!document.getElementById('infinite-scroll-styles')) {
            const style = document.createElement('style');
            style.id = 'infinite-scroll-styles';
            style.textContent = `
                @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
            `;
            document.head.appendChild(style);
        }
        
        const container = document.getElementById('recommended-products-container');
        if (container && container.parentNode) {
            container.parentNode.appendChild(indicator);
        }
    } else if (!show && indicator) {
        indicator.remove();
    }
}

async function createProductCard(product, template) {
    const productCard = template.content.cloneNode(true);

    const cardLink = productCard.querySelector('.product-card');
    if (cardLink) cardLink.href = `product.html?id=${product.id}`;
    
    const productImage = productCard.querySelector('.product-card__image');
    if (product.images && product.images.length > 0) {
        productImage.src = `images/${product.images[0]}`;
    } else {
        productImage.src = 'images/placeholder.png';
    }
    productImage.alt = product.name;

    const ratingValue = productCard.querySelector('.product-rating__value');
    const ratingCount = productCard.querySelector('.product-rating__count');
    
    if (product.rating && product.rating.totalReviews > 0) {
        ratingValue.textContent = product.rating.averageRating.toFixed(1);
        ratingCount.textContent = `${product.rating.totalReviews}`;
    } else {
        ratingValue.textContent = "-";
        ratingCount.textContent = "0";
    }

    const productPrice = productCard.querySelector('.product-card__price');
    productPrice.textContent = `${product.price || 0} ₽`;

    const productName = productCard.querySelector('.product-card__name');
    productName.textContent = product.name;

    const cartButton = productCard.querySelector('.product-card__cart-btn');
    const deliveryDate = calculateDeliveryDate(product.specifications?.delivery_time || 3);
    cartButton.textContent = deliveryDate;
    cartButton.title = `Доставка ${deliveryDate}`;
    
    const cardElement = productCard.querySelector('.product-card');
    cardElement.addEventListener('click', () => {
        window.location.href = `product.html?id=${product.id}`;
    });
    
    return productCard;
}