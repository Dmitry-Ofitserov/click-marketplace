import { db } from './database.js';

let currentUser = null;

document.addEventListener('DOMContentLoaded', async function() {
    console.log('Account page loaded');
    
    const storedUser = sessionStorage.getItem('currentUser');
    console.log('Stored user:', storedUser);
    
    if (!storedUser) {
        console.error('No user in sessionStorage, redirecting to login');
        window.location.href = 'login.html';
        return;
    }

    try {
        currentUser = JSON.parse(storedUser);
        console.log('Parsed user:', currentUser);
    } catch (e) {
        console.error('Failed to parse user', e);
        window.location.href = 'login.html';
        return;
    }

    try {
        const freshUser = await db.users.getById(currentUser.id);
        if (freshUser) {
            currentUser = freshUser;
            sessionStorage.setItem('currentUser', JSON.stringify(currentUser));
            console.log('User refreshed from server:', currentUser);
        }
    } catch (err) {
        console.warn('Could not refresh user data', err);
    }

    const logoutButton = document.querySelector('.user-profile__logout-button');
    if (logoutButton) {
        logoutButton.addEventListener('click', async function() {
            sessionStorage.removeItem('currentUser');
            window.location.href = 'login.html';
        });
    }

    await initializeUserPage();
});

async function initializeUserPage() {
    loadUserProfile();
    await loadFavouriteProducts();
    await loadBoughtProducts();
    await loadSellingProducts();
}

function loadUserProfile() {
    const userPhoto = document.querySelector('.user-profile__photo');
    const userName = document.querySelector('.user-profile__name');
    const boughtCount = document.getElementById('bought-count');
    const reviewsCount = document.getElementById('reviews-count');
    const favoritesCount = document.getElementById('favorites-count');

    if (userPhoto && currentUser.photo) {
        userPhoto.src = `images/${currentUser.photo}`;
    }
    if (userName) {
        userName.textContent = currentUser.username || currentUser.name || 'Пользователь';
    }

    const boughtProductCount = currentUser.bought_product_ids?.length || 0;
    const reviewedProductCount = currentUser.reviewed_product_ids?.length || 0;
    const favoriteProductCount = currentUser.favourite_product_ids?.length || 0;

    if (boughtCount) boughtCount.textContent = boughtProductCount;
    if (reviewsCount) reviewsCount.textContent = reviewedProductCount;
    if (favoritesCount) favoritesCount.textContent = favoriteProductCount;
}

async function loadFavouriteProducts() {
    const container = document.getElementById('favourite-products');
    if (!container) return;

    const favIds = currentUser.favourite_product_ids || [];
    if (favIds.length === 0) {
        showEmptyState(container, 'Нет избранных товаров');
        return;
    }

    container.innerHTML = '';
    const allProducts = await db.products.getAll();
    const favProducts = allProducts.filter(p => favIds.includes(p.id));

    for (const product of favProducts) {
        const card = await createProductCard(product);
        container.appendChild(card);
    }
    if (favProducts.length === 0) showEmptyState(container, 'Нет избранных товаров');
}

async function loadBoughtProducts() {
    const container = document.getElementById('bought-products');
    if (!container) return;

    const boughtIds = currentUser.bought_product_ids || [];
    if (boughtIds.length === 0) {
        showEmptyState(container, 'Нет купленных товаров');
        return;
    }

    container.innerHTML = '';
    const allProducts = await db.products.getAll();
    const boughtProducts = allProducts.filter(p => boughtIds.includes(p.id));

    for (const product of boughtProducts) {
        const card = await createProductCard(product);
        container.appendChild(card);
    }
    if (boughtProducts.length === 0) showEmptyState(container, 'Нет купленных товаров');
}

async function loadSellingProducts() {
    const container = document.getElementById('selling-products');
    if (!container) return;

    const sellingIds = currentUser.seller_product_ids || [];
    if (sellingIds.length === 0) {
        showEmptyState(container, 'Вы еще не продаете товары');
        return;
    }

    container.innerHTML = '';
    const allProducts = await db.products.getAll();
    const sellingProducts = allProducts.filter(p => sellingIds.includes(p.id));

    for (const product of sellingProducts) {
        const card = await createProductCard(product);
        container.appendChild(card);
    }
    if (sellingProducts.length === 0) showEmptyState(container, 'Вы еще не продаете товары');
}

async function createProductCard(product) {
    const template = document.getElementById('product-card-template');
    if (!template) return document.createElement('div');

    const card = template.content.cloneNode(true);
    const productImage = card.querySelector('.product-card__image');
    const ratingValue = card.querySelector('.product-rating__value');
    const ratingCount = card.querySelector('.product-rating__count');
    const productPrice = card.querySelector('.product-card__price');
    const productName = card.querySelector('.product-card__name');
    const cartButton = card.querySelector('.product-card__cart-btn');
    const cardElement = card.querySelector('.product-card');

    if (productImage) {
        productImage.src = (product.images && product.images[0]) ? `images/${product.images[0]}` : 'images/placeholder.png';
        productImage.alt = product.name;
    }

    const rating = product.rating || {};
    if (ratingValue && ratingCount) {
        if (rating.totalReviews > 0) {
            ratingValue.textContent = rating.averageRating?.toFixed(1) || '0.0';
            ratingCount.textContent = rating.totalReviews || '0';
        } else {
            ratingValue.textContent = '-';
            ratingCount.textContent = '0';
        }
    }

    if (productPrice) productPrice.textContent = `${product.price || 0} ₽`;
    if (productName) productName.textContent = product.name;

    const deliveryDays = product.specifications?.delivery_time || 3;
    const deliveryDate = calculateDeliveryDate(deliveryDays);
    if (cartButton) {
        cartButton.textContent = deliveryDate;
        cartButton.title = `Доставка ${deliveryDate}`;
        cartButton.addEventListener('click', (e) => {
            e.stopPropagation();
            console.log('Add to cart:', product.id);
        });
    }

    if (cardElement) {
        cardElement.addEventListener('click', (e) => {
            if (!e.target.closest('.product-card__cart-btn')) {
                window.location.href = `product.html?id=${product.id}`;
            }
        });
    }

    return card;
}

function showEmptyState(container, message) {
    if (!container) return;
    container.innerHTML = '';
    const emptyDiv = document.createElement('div');
    emptyDiv.className = 'user-section__products--empty';
    emptyDiv.textContent = message;
    container.appendChild(emptyDiv);
}

function calculateDeliveryDate(deliveryDays) {
    const today = new Date();
    const deliveryDate = new Date(today);
    deliveryDate.setDate(today.getDate() + deliveryDays);
    const months = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
    return `${deliveryDate.getDate()} ${months[deliveryDate.getMonth()]}`;
}