import { db } from './database.js';

let currentUser = null;
let cartItems = [];
let isRendering = false;

document.addEventListener('DOMContentLoaded', async () => {
    await initializeUser();
    await loadCartItems();
    setupEventListeners();
});

async function initializeUser() {
    const storedUser = sessionStorage.getItem('currentUser');
    if (!storedUser) {
        window.location.href = 'login.html';
        return;
    }

    currentUser = JSON.parse(storedUser);

    const freshUser = await db.users.getById(currentUser.id);
    if (freshUser) {
        currentUser = freshUser;
        sessionStorage.setItem('currentUser', JSON.stringify(currentUser));
    }

    cartItems = currentUser.cart || [];
}

async function loadCartItems() {
    if (isRendering) return;
    isRendering = true;

    const container = document.getElementById('cart-items');
    const empty = document.getElementById('cart-empty');
    const summary = document.getElementById('cart-summary');

    container.innerHTML = '';
    container.appendChild(empty);

    if (!cartItems.length) {
        empty.style.display = 'flex';
        summary.style.display = 'none';
        isRendering = false;
        return;
    }

    empty.style.display = 'none';
    summary.style.display = 'block';

    const products = await db.products.getAll();

    let totalPrice = 0;
    let totalCount = 0;

    const template = document.getElementById('cart-item-template');

    for (const item of cartItems) {
        const product = products.find(p => p.id === item.productId);
        if (!product) continue;

        const qty = item.quantity;
        const price = Number(product.price || 0);
        const subtotal = price * qty;

        totalPrice += subtotal;
        totalCount += qty;

        const node = template.content.cloneNode(true);

        const root = node.querySelector('.cart-item');
        root.dataset.productId = product.id;

        node.querySelector('.cart-item-image').src =
            product.images?.length ? `images/${product.images[0]}` : 'images/placeholder.png';

        node.querySelector('.cart-item-name').textContent = product.name;
        node.querySelector('.cart-item-price-value').textContent = `${price} ₽`;
        node.querySelector('.cart-item-subtotal').textContent = `${subtotal} ₽`;

        node.querySelector('.cart-item-quantity').textContent = qty;

        const seller = await db.users.getById(product.seller_id);
        node.querySelector('.cart-item-seller').textContent = seller?.username || '';

        const minus = node.querySelector('.qty-minus');
        const plus = node.querySelector('.qty-plus');
        const remove = node.querySelector('.cart-item-remove');

        minus.onclick = () => updateQuantity(product.id, qty - 1);
        plus.onclick = () => updateQuantity(product.id, qty + 1);
        remove.onclick = () => removeFromCart(product.id);

        container.appendChild(node);
    }

    document.getElementById('cart-total-items').textContent = totalCount;
    document.getElementById('cart-total-price').textContent = `${totalPrice} ₽`;

    isRendering = false;
}

async function updateQuantity(productId, qty) {
    if (qty < 1) return removeFromCart(productId);

    const item = cartItems.find(i => i.productId === productId);
    if (!item) return;

    item.quantity = qty;

    await db.users.update(currentUser.id, { cart: cartItems });

    await loadCartItems();
    if (window.updateCartBadge) window.updateCartBadge();
}

function updateSummary() {
    let totalPrice = 0;
    let totalCount = 0;

    document.querySelectorAll('.cart-item').forEach(row => {
        const qty = parseInt(row.querySelector('.cart-item-quantity').textContent);
        const price = parseFloat(row.querySelector('.cart-item-price-value').textContent);

        totalCount += qty;
        totalPrice += price * qty;
    });

    document.getElementById('cart-total-items').textContent = totalCount;
    document.getElementById('cart-total-price').textContent = `${totalPrice} ₽`;
}

async function removeFromCart(productId) {
    cartItems = cartItems.filter(i => i.productId !== productId);

    await db.users.update(currentUser.id, { cart: cartItems });

    await loadCartItems();
    if (window.updateCartBadge) window.updateCartBadge();
}

async function handlePurchase() {
    if (!cartItems.length) {
        alert('Корзина пуста');
        return;
    }

    const newBoughtIds = [...(currentUser.bought_product_ids || [])];
    for (const item of cartItems) {
        for (let i = 0; i < item.quantity; i++) {
            newBoughtIds.push(item.productId);
        }
    }

    for (const item of cartItems) {
        const product = await db.products.getById(item.productId);
        if (product) {
            const newSales = (product.sales || 0) + item.quantity;
            await db.products.update(item.productId, { sales: newSales });
        }
    }

    await db.users.update(currentUser.id, {
        bought_product_ids: newBoughtIds,
        cart: []
    });

    currentUser = await db.users.getById(currentUser.id);
    sessionStorage.setItem('currentUser', JSON.stringify(currentUser));

    alert('Покупка оформлена!');
    window.location.reload();
}

function setupEventListeners() {
    const buy = document.getElementById('buy-button');
    if (buy) {
        buy.onclick = handlePurchase;
    }
}