import { db } from './database.js';

let user = null;
let currentProduct = null;
let currentImageIndex = 0;
let productImageUrls = [];
let totalImages = 0;

function getCurrentUser() {
    const userJson = sessionStorage.getItem('currentUser');
    if (!userJson) return null;
    const user = JSON.parse(userJson);
    console.log("userJson:", userJson, "user:", user);
    return user;
}

function getCartArray(user) {
    if (!user) return [];
    if (Array.isArray(user.cart)) return user.cart;
    if (typeof user.cart === 'string') {
        try {
            return JSON.parse(user.cart);
        } catch(e) {
            return [];
        }
    }
    return [];
}

function setCurrentUser(userObj) {
    if (userObj) {
        sessionStorage.setItem('currentUser', JSON.stringify(userObj));
    } else {
        sessionStorage.removeItem('currentUser');
    }
}


document.addEventListener('DOMContentLoaded', async function() {
    user = getCurrentUser();
    if (user && user.id) {
        const freshUser = await db.users.getById(user.id);
        if (freshUser) {
            user = freshUser;
            setCurrentUser(user);
        }
    }
    if (!user) {
        const sessions = await db.sessions.getAll();
        if (sessions && sessions.length > 0) {
            const session = sessions[0];
            const allUsers = await db.users.getAll();
            user = allUsers.find(u => u.username === session.username);
            if (user) setCurrentUser(user);
        }
    }
    const urlParams = new URLSearchParams(window.location.search);
    const productId = urlParams.get('id');
    if (!productId) return;
    const product = await db.products.getById(parseInt(productId));
    currentProduct = product;
    if (user && user.id) {
        await updateLastViewedProducts(product.id);
    }
    const seller = await db.users.getById(product.seller_id);
    showProductInformation(product);
    await showSellerInformation(seller);
    setupProductImages(product);
    await showProductReviews(product);
    await checkAndShowReviewForm(product);
});


async function updateLastViewedProducts(productId) {
    if (!user) return;
    let lastViewed = user.last_viewed_product_ids || [];
    lastViewed = lastViewed.filter(id => id !== productId);
    lastViewed.unshift(productId);
    const MAX_LAST_VIEWED = 20;
    if (lastViewed.length > MAX_LAST_VIEWED) lastViewed = lastViewed.slice(0, MAX_LAST_VIEWED);
    await db.users.update(user.id, { last_viewed_product_ids: lastViewed });
    user.last_viewed_product_ids = lastViewed;
    setCurrentUser(user);
}


function showProductInformation(product) {
    const productSpecsContainer = document.querySelector(".product-specs");
    const productDescription = document.querySelector(".product-description");
    productSpecsContainer.innerHTML = '<p class="font-subheading">Характеристики</p>'; 

    const specifications = product.specifications || {};
    
    db.specifications.getAll().then(allCriteria => {
        Object.entries(specifications).forEach(([key, value]) => {
            if (key === 'price' || key === 'delivery_time') return;
            const criterion = allCriteria.find(c => c.name === key);
            if (!criterion) return;
            const displayName = criterion.display_name;
            const unit = criterion.unit || '';
            const displayValue = typeof value === 'number' ? `${value} ${unit}`.trim() : value;
            const specItem = document.createElement('div');
            specItem.className = "product-specs__spec";
            specItem.innerHTML = `
                <span class="product-specs__spec-name">${displayName}</span>
                <span class="product-specs__spec-value">${displayValue}</span>
            `;
            productSpecsContainer.appendChild(specItem);
        });
    }).catch(console.error);

    const productName = document.querySelector('.product-purchase__name');
    productName.textContent = product.name;

    const productPrice = document.querySelector('.product-purchase__price');
    productPrice.textContent = `${product.price} ₽`;

    const mainRatingValue = document.querySelector('.product-rating__value');
    const ratingCount = document.querySelector('.product-rating__count');
    const salesCount = document.querySelector('.product-rating__sales');

    const rating = product.rating || {};
    if (rating.totalReviews > 0) {
        mainRatingValue.textContent = `⭐ ${rating.averageRating.toFixed(1)}`;
        ratingCount.textContent = `💬 ${rating.totalReviews}`;
        salesCount.textContent = `🛒 ${product.sales || 0}`;
    } else {
        mainRatingValue.textContent = `⭐ -`;
        ratingCount.textContent = `💬 0`;
        salesCount.textContent = `🛒 ${product.sales || 0}`;
    }

    const cartButton = document.querySelector('.product-purchase__cart-btn');
    const isInCart = user && user.cart_ids && user.cart_ids.includes(product.id);
    if (isInCart) {
        cartButton.textContent = '✓ В корзине';
        cartButton.classList.add('common-element');
        cartButton.classList.remove('primary-element');
        cartButton.style.backgroundColor = '#d4edda';
        cartButton.style.color = '#155724';
        cartButton.disabled = true;
    } else {
        const deliveryDays = product.specifications?.delivery_time || 3;
        const deliveryDate = calculateDeliveryDate(deliveryDays);
        cartButton.textContent = `Доставка ${deliveryDate}`;
        cartButton.classList.add('primary-element');
        cartButton.disabled = false;
    }
    cartButton.onclick = () => addToCart(product.id);
    updateCartButton(product.id);

    const favouriteButton = document.querySelector('.product-purchase__favourite-btn');
    updateFavouriteButtonState(favouriteButton, product.id);
    favouriteButton.onclick = async () => {
        await toggleFavourite(product.id);
        updateFavouriteButtonState(favouriteButton, product.id);
    };

    productDescription.textContent = product.description || '';
}

async function addToCart(productId) {
    if (!user) {
        console.error("INVALID USER:", user);
        return;
    }

    let currentCart = getCartArray(user);
    const existing = currentCart.find(i => i.productId === productId);

    if (existing) {
        existing.quantity += 1;
    } else {
        currentCart.push({ productId, quantity: 1 });
    }

    await db.users.update(user.id, { cart: currentCart });

    user = await db.users.getById(user.id);
    if (user && typeof user.cart === 'string') user.cart = JSON.parse(user.cart);
    sessionStorage.setItem('currentUser', JSON.stringify(user));
    if (window.updateCartBadge) window.updateCartBadge();
    updateCartButton(productId);
}

function updateFavouriteButtonState(btn, productId) {
    if (!user || !user.favourite_product_ids || !user.favourite_product_ids.includes(productId)) {
        btn.classList.remove("product-purchase__favourite-btn--active");
    } else {
        btn.classList.add("product-purchase__favourite-btn--active");
    }
}

async function toggleFavourite(productId) {
    if (!user) return;
    let favs = [...(user.favourite_product_ids || [])];
    if (favs.includes(productId)) {
        favs = favs.filter(id => id !== productId);
    } else {
        favs.push(productId);
    }
    await db.users.update(user.id, { favourite_product_ids: favs });
    user = await db.users.getById(user.id);
    setCurrentUser(user);
}

function calculateDeliveryDate(deliveryDays) {
    const today = new Date();
    const deliveryDate = new Date(today);
    deliveryDate.setDate(today.getDate() + deliveryDays);
    const months = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
    return `${deliveryDate.getDate()} ${months[deliveryDate.getMonth()]}`;
}

async function showSellerInformation(seller) {
    console.log('Seller data from API:', seller);
    const sellerName = document.querySelector('.seller-section__name');
    const sellerRatings = document.querySelectorAll('.seller-section__rating-value');
    const sellerProductIds = seller.seller_product_ids || [];
    console.log("sellerProductIds:", sellerProductIds);
    const allProducts = await db.products.getAll();
    const sellerProducts = allProducts.filter(p => sellerProductIds.includes(p.id));
    const template = document.getElementById('product-card-template');
    const container = document.querySelector('.seller-section__products');
    container.innerHTML = '';

    sellerName.textContent = seller.username;

    let avgRating = 0, totalReviews = 0, totalSales = 0;

    sellerProducts.forEach(p => {
        avgRating += p.rating?.averageRating || 0;
        totalReviews += p.rating?.totalReviews || 0;
        totalSales += p.sales || 0;
    });

    avgRating = sellerProducts.length
        ? (avgRating / sellerProducts.length).toFixed(1)
        : 0;
    sellerRatings[0].textContent = `⭐ ${avgRating}`;
    sellerRatings[1].textContent = `💬 ${totalReviews}`;
    sellerRatings[2].textContent = `🛒 ${totalSales}`;

    sellerProducts.forEach(product => {
        const card = createProductCard(product, template);
        container.appendChild(card);
    });
}

function createProductCard(product, template) {
    const card = template.content.cloneNode(true);
    const img = card.querySelector('.product-card__image');
    if (product.images?.length) img.src = `images/${product.images[0]}`;
    else img.src = 'images/placeholder.png';
    img.alt = product.name;

    const ratingVal = card.querySelector('.product-rating__value');
    const ratingCnt = card.querySelector('.product-rating__count');
    if (product.rating?.totalReviews > 0) {
        ratingVal.textContent = product.rating.averageRating.toFixed(1);
        ratingCnt.textContent = product.rating.totalReviews;
    } else {
        ratingVal.textContent = '-';
        ratingCnt.textContent = '0';
    }
    card.querySelector('.product-card__price').textContent = `${product.price} ₽`;
    card.querySelector('.product-card__name').textContent = product.name;
    const deliveryDays = product.specifications?.delivery_time || 3;
    const deliveryDate = calculateDeliveryDate(deliveryDays);
    const cartBtn = card.querySelector('.product-card__cart-btn');
    cartBtn.textContent = deliveryDate;
    cartBtn.title = `Доставка ${deliveryDate}`;
    card.querySelector('.product-card').addEventListener('click', () => {
        window.location.href = `product.html?id=${product.id}`;
    });
    return card;
}

function setupProductImages(product) {
    const previewsContainer = document.querySelector('.image-gallery__image-previews');
    const mainImage = document.querySelector('.image-gallery__main-image');
    const images = product.images || [];
    productImageUrls = images.map(img => `images/${img}`);
    totalImages = images.length;
    currentImageIndex = 0;
    previewsContainer.innerHTML = '';

    images.forEach((img, idx) => {
        const container = document.createElement('div');
        container.classList.add('image-gallery__image-preview-container', 'common-element');
        if (idx === 0) container.classList.add('primary-element');
        container.innerHTML = `<img class="image-gallery__image-preview" src="images/${img}" onerror="this.src='images/placeholder.png'">`;
        container.addEventListener('click', () => updateCurrentImage(idx));
        previewsContainer.appendChild(container);
    });

    const leftArea = document.querySelector('.image-gallery__click-area--left');
    const rightArea = document.querySelector('.image-gallery__click-area--right');
    if (leftArea) leftArea.onclick = () => updateCurrentImage((currentImageIndex - 1 + totalImages) % totalImages);
    if (rightArea) rightArea.onclick = () => updateCurrentImage((currentImageIndex + 1) % totalImages);
    updateCurrentImage(0);
}

function updateCurrentImage(index) {
    if (totalImages === 0) return;
    const previews = document.querySelectorAll('.image-gallery__image-preview-container');
    if (previews[currentImageIndex]) previews[currentImageIndex].classList.remove('primary-element');
    if (previews[index]) {
        previews[index].classList.add('primary-element');
        const mainImg = document.querySelector('.image-gallery__main-image');
        mainImg.style.opacity = '0.5';
        setTimeout(() => {
            mainImg.src = productImageUrls[index];
            mainImg.style.opacity = '1';
            currentImageIndex = index;
        }, 100);
    }
}


async function showProductReviews(product) {
    const rating = product.rating || {};
    const avg = rating.averageRating || 0;
    const delivery = rating.criteriaAverages?.delivery || 0;
    const ease = rating.criteriaAverages?.easeOfUse || 0;
    const quality = rating.criteriaAverages?.quality || 0;

    const mainContainer = document.querySelector('.reviews-header__main-rating');
    const additional = document.querySelectorAll('.reviews-header__additional-rating');
    mainContainer.innerHTML = '<span class="reviews-header__rating-title">Общий рейтинг</span>';
    mainContainer.appendChild(createStarRating(avg));
    const mainVal = document.createElement('span');
    mainVal.className = 'reviews-header__rating-value font-subheading';
    mainVal.textContent = `${avg.toFixed(1)} / 5`;
    mainContainer.appendChild(mainVal);

    const criteriaNames = ['Доставка', 'Удобство использования', 'Соотношение цена/качество'];
    const criteriaValues = [delivery, ease, quality];
    additional.forEach((container, idx) => {
        container.innerHTML = `<span class="reviews-header__rating-title">${criteriaNames[idx]}</span>`;
        container.appendChild(createStarRating(criteriaValues[idx]));
        const valSpan = document.createElement('span');
        valSpan.className = 'reviews-header__rating-value font-subheading';
        valSpan.textContent = `${criteriaValues[idx].toFixed(1)} / 5`;
        container.appendChild(valSpan);
    });

    showRatingDistribution(product);
    await renderProductReviews(product);
}

function createStarRating(rating) {
    const starsDiv = document.createElement('div');
    starsDiv.className = 'star-rating';
    for (let i = 1; i <= 5; i++) {
        const star = document.createElement('div');
        star.className = 'star-rating__star';
        const bg = document.createElement('div');
        bg.className = 'star-rating__background';
        const fillContainer = document.createElement('div');
        fillContainer.className = 'star-rating__fill-container';
        const fill = document.createElement('div');
        fill.className = 'star-rating__fill';
        fillContainer.appendChild(fill);
        if (rating >= i) fillContainer.style.width = '100%';
        else if (rating > i-1) fillContainer.style.width = `${(rating - (i-1)) * 100}%`;
        else fillContainer.style.width = '0%';
        star.appendChild(bg);
        star.appendChild(fillContainer);
        starsDiv.appendChild(star);
    }
    return starsDiv;
}

function showRatingDistribution(product) {
    const distribution = product.rating?.ratingDistribution || [0,0,0,0,0];
    const total = distribution.reduce((a,b)=>a+b,0);
    const container = document.querySelector('.rating-distribution');
    if (!container) return;
    container.innerHTML = '';
    const labels = ['5 звезд', '4 звезды', '3 звезды', '2 звезды', '1 звезда'];
    distribution.forEach((count, idx) => {
        const percent = total ? (count/total)*100 : 0;
        const row = document.createElement('div');
        row.className = 'distribution-row';
        row.innerHTML = `
            <span class="distribution-label">${labels[idx]}</span>
            <div class="distribution-bar-container"><div class="distribution-bar" style="width:${percent}%"></div></div>
            <span class="distribution-count font-muted">${count}</span>
        `;
        container.appendChild(row);
    });
}

async function renderProductReviews(product) {
    const reviews = await db.reviews.getByProductId(product.id);
    const container = document.querySelector('.reviews');
    const template = document.getElementById('review-card-template');
    container.innerHTML = '';
    if (!reviews || reviews.length === 0) {
        container.innerHTML = `<div class="no-reviews-message common-container"><div class="no-reviews-content"><span class="no-reviews-icon">💬</span><span class="no-reviews-text">У этого товара пока нет отзывов. Будьте первым!</span></div></div>`;
        return;
    }
    for (const review of reviews.sort((a,b)=>new Date(b.created_at)-new Date(a.created_at))) {
        const reviewUser = await db.users.getById(review.user_id);
        const card = template.content.cloneNode(true);
        const userPhoto = card.querySelector('.review-card__user-photo');
        userPhoto.src = reviewUser?.photo ? `images/${reviewUser.photo}` : 'images/placeholder.png';
        card.querySelector('.review-card__user-name').textContent = reviewUser?.username || 'Пользователь';
        const stats = card.querySelectorAll('.review-card__user-purchase-stat');
        stats[0].textContent = `🛒 ${reviewUser?.bought_product_ids?.length || 0}`;
        stats[1].textContent = `💬 ${reviewUser?.reviewed_product_ids?.length || 0}`;
        card.querySelector('.review-card__review-date').textContent = formatReviewDate(review.created_at);
        const ratingValues = card.querySelectorAll('.review-card__rating-value');
        ratingValues[0].textContent = `⭐ ${review.rating}`;
        ratingValues[1].textContent = `⭐ ${review.criteria_ratings?.delivery || 0}`;
        ratingValues[2].textContent = `⭐ ${review.criteria_ratings?.easeOfUse || 0}`;
        ratingValues[3].textContent = `⭐ ${review.criteria_ratings?.quality || 0}`;
        card.querySelector('.review-card__review-text').textContent = review.text;
        if (user && review.user_id === user.id) {
            const actions = document.createElement('div');
            actions.className = 'review-card__actions';
            actions.innerHTML = `<button class="review-card__action-btn review-card__action-btn--delete" data-review-id="${review.id}">Удалить отзыв</button>`;
            card.querySelector('.review-card').appendChild(actions);
            actions.querySelector('button').addEventListener('click', (e) => {
                e.stopPropagation();
                deleteReview(review.id);
            });
        }
        container.appendChild(card);
    }
}

async function deleteReview(reviewId) {
    if (!confirm('Вы уверены, что хотите удалить этот отзыв?')) return;
    const review = await db.reviews.getById(reviewId);
    if (!review) return;
    if (user && review.user_id !== user.id) {
        showNotification('Вы не можете удалить чужой отзыв', 'error');
        return;
    }
    await db.reviews.delete(reviewId);
    if (user && user.reviewed_product_ids) {
        const newReviewed = user.reviewed_product_ids.filter(id => id !== review.product_id);
        await db.users.update(user.id, { reviewed_product_ids: newReviewed });
        user = await db.users.getById(user.id);
        setCurrentUser(user);
    }
    await updateProductRating();
    await renderProductReviews(currentProduct);
    await checkAndShowReviewForm(currentProduct);
    showNotification('Отзыв удален', 'success');
}

function formatReviewDate(dateString) {
    const d = new Date(dateString);
    const months = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()} г.`;
}

async function checkAndShowReviewForm(product) {
    const container = document.getElementById('add-review-container');
    console.log('checkAndShowReviewForm called', { productId: product.id, user });
    if (!user) {
        console.log('No user, hiding');
        container.style.display = 'none';
        return;
    }

    const freshUser = await db.users.getById(user.id);
    if (freshUser) {
        user = freshUser;
        setCurrentUser(user);
        console.log('Refreshed user:', user);
    }
    const boughtIds = user.bought_product_ids || [];
    console.log('User bought IDs:', boughtIds);
    if (!boughtIds.includes(product.id)) {
        console.log('Product not bought, hiding');
        container.style.display = 'none';
        return;
    }
    const existing = await db.reviews.getByUserAndProduct(user.id, product.id);
    if (existing) {
        console.log('Review already exists, hiding');
        container.style.display = 'none';
        return;
    }
    console.log('All checks passed, showing review form');
    container.style.display = 'block';
    setupReviewForm();
}

function setupReviewForm() {
    const form = document.getElementById('add-review-form');
    const textarea = document.getElementById('review-text');
    const charCount = document.querySelector('.review-form__char-count');
    setupStarRatings();
    textarea.addEventListener('input', () => {
        const len = textarea.value.length;
        charCount.textContent = `${len}/1000`;
        charCount.style.color = len > 1000 ? 'var(--danger)' : 'var(--text-secondary)';
    });
    form.addEventListener('submit', handleReviewSubmit);
}

function setupStarRatings() {
    const inputs = document.querySelectorAll('.star-rating-input');
    inputs.forEach(input => {
        const stars = input.querySelectorAll('.star');
        const valueDisplay = input.querySelector('.star-rating-input__value');
        stars.forEach(star => {
            star.onclick = () => {
                const val = parseInt(star.dataset.value);
                stars.forEach((s,idx) => {
                    if (idx < val) s.classList.add('active');
                    else s.classList.remove('active');
                });
                valueDisplay.textContent = val;
                input.dataset.selectedValue = val;
            };
            star.onmouseover = () => {
                const hover = parseInt(star.dataset.value);
                stars.forEach((s,idx) => {
                    s.style.color = idx < hover ? 'oklch(85% 0.25 95)' : 'var(--border-muted)';
                });
            };
            star.onmouseout = () => {
                const selected = parseInt(input.dataset.selectedValue || 0);
                stars.forEach((s,idx) => {
                    s.style.color = idx < selected ? 'oklch(85% 0.25 95)' : 'var(--border-muted)';
                });
            };
        });
    });
}

async function handleReviewSubmit(e) {
    e.preventDefault();
    const text = document.getElementById('review-text').value.trim();
    if (!text) { showNotification('Пожалуйста, напишите текст отзыва', 'error'); return; }
    if (text.length > 1000) { showNotification('Текст не должен превышать 1000 символов', 'error'); return; }
    const starInputs = document.querySelectorAll('.star-rating-input');
    let allRated = true;
    const ratings = {};
    starInputs.forEach(inp => {
        const val = parseInt(inp.dataset.selectedValue || 0);
        const criteria = inp.dataset.criteria;
        if (val === 0) allRated = false;
        if (criteria === 'overall') ratings.rating = val;
        else ratings[criteria] = val;
    });
    if (!allRated) { showNotification('Оцените все критерии', 'error'); return; }
    const reviewData = {
        product_id: currentProduct.id,
        user_id: user.id,
        rating: ratings.rating,
        criteria_ratings: {
            delivery: ratings.delivery || 0,
            easeOfUse: ratings.easeOfUse || 0,
            quality: ratings.quality || 0
        },
        text: text,
        created_at: new Date().toISOString()
    };
    try {
        await db.reviews.create(reviewData);
        const newReviewed = [...(user.reviewed_product_ids || []), currentProduct.id];
        await db.users.update(user.id, { reviewed_product_ids: newReviewed });
        user = await db.users.getById(user.id);
        setCurrentUser(user);
        await updateProductRating();
        showNotification('Спасибо за ваш отзыв!', 'success');
        document.getElementById('add-review-form').reset();
        resetStarRatings();
        document.getElementById('add-review-container').style.display = 'none';
        await renderProductReviews(currentProduct);
    } catch (err) {
        console.error(err);
        showNotification('Ошибка при сохранении отзыва', 'error');
    }
}

async function changeCartQuantity(productId, delta) {
    if (!user) return;

    let cart = [...(user.cart || [])];

    const index = cart.findIndex(i => i.productId === productId);

    if (index === -1) return;

    cart[index].quantity += delta;

    if (cart[index].quantity <= 0) {
        cart.splice(index, 1);
    }

    await db.users.update(user.id, { cart });

    user = await db.users.getById(user.id);
    sessionStorage.setItem('currentUser', JSON.stringify(user));

    updateCartButton(productId);
    if (window.updateCartBadge) window.updateCartBadge();
}

function resetStarRatings() {
    const inputs = document.querySelectorAll('.star-rating-input');
    inputs.forEach(inp => {
        inp.querySelectorAll('.star').forEach(s => s.classList.remove('active'));
        inp.querySelector('.star-rating-input__value').textContent = '0';
        inp.dataset.selectedValue = '0';
    });
}

async function updateProductRating() {
    const reviews = await db.reviews.getByProductId(currentProduct.id);
    if (reviews.length === 0) return;
    
    let totalRating = 0, totalDelivery = 0, totalEase = 0, totalQuality = 0;
    const dist = [0,0,0,0,0];
    for (const r of reviews) {
        totalRating += r.rating;
        totalDelivery += r.criteria_ratings?.delivery || 0;
        totalEase += r.criteria_ratings?.easeOfUse || 0;
        totalQuality += r.criteria_ratings?.quality || 0;
        if (r.rating >= 1 && r.rating <= 5) dist[5 - r.rating]++;
    }
    const newRating = {
        averageRating: totalRating / reviews.length,
        totalReviews: reviews.length,
        ratingDistribution: dist,
        criteriaAverages: {
            delivery: totalDelivery / reviews.length,
            easeOfUse: totalEase / reviews.length,
            quality: totalQuality / reviews.length
        }
    };
    await db.products.update(currentProduct.id, { rating: newRating });
    currentProduct = await db.products.getById(currentProduct.id);
    await showProductReviews(currentProduct);
}


function showNotification(message, type) {
    const existing = document.querySelector('.notification');
    if (existing) existing.remove();
    const notif = document.createElement('div');
    notif.className = `notification notification--${type}`;
    notif.innerHTML = `<span class="notification__icon">${getIcon(type)}</span><span class="notification__message">${message}</span><button class="notification__close">✕</button>`;
    document.body.appendChild(notif);
    setTimeout(() => notif.classList.add('show'), 10);
    const timer = setTimeout(() => hideNotification(notif), 5000);
    notif.querySelector('.notification__close').onclick = () => { clearTimeout(timer); hideNotification(notif); };
}
function getIcon(type) { return { success:'✅', error:'❌', warning:'⚠️', info:'ℹ️' }[type] || 'ℹ️'; }
function hideNotification(notif) { notif.classList.remove('show'); setTimeout(() => notif.remove(), 300); }
function updateCartButton(productId) {
    const btn = document.querySelector('.product-purchase__cart-btn');
    if (!btn) return;

    const cartItems = getCartArray(user);
    const cartItem = cartItems.find(i => i.productId === productId);

    
    if (!cartItem) {
        const deliveryDays = currentProduct.specifications?.delivery_time || 3;

        btn.innerHTML = `Доставка ${calculateDeliveryDate(deliveryDays)}`;
        btn.classList.add('primary-element');
        btn.classList.remove('common-element');
        btn.disabled = false;

        btn.onclick = () => addToCart(productId);
        return;
    }

    
    btn.classList.remove('primary-element');
    btn.classList.add('common-element');

    btn.innerHTML = `
        <button class="cart-minus">−</button>
        <span class="cart-qty">${cartItem.quantity}</span>
        <button class="cart-plus">+</button>
    `;

    btn.disabled = false;

    btn.querySelector('.cart-plus').onclick = (e) => {
        e.stopPropagation();
        changeCartQuantity(productId, 1);
    };

    btn.querySelector('.cart-minus').onclick = (e) => {
        e.stopPropagation();
        changeCartQuantity(productId, -1);
    };
}


if (!document.querySelector('#no-reviews-styles')) {
    const style = document.createElement('style');
    style.id = 'no-reviews-styles';
    style.textContent = `.no-reviews-message{padding:40px 20px;text-align:center;background:var(--background-primary);border-radius:16px}.no-reviews-content{display:flex;flex-direction:column;align-items:center;gap:16px}.no-reviews-icon{font-size:48px;opacity:0.5}.no-reviews-text{font-size:1.1rem;color:var(--text-secondary)}`;
    document.head.appendChild(style);
}