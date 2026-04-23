import { db } from './database.js';


let currentUser = null;
let selectedCategoryId = null;
let uploadedImages = [];
let categoryCriteria = [];

document.addEventListener('DOMContentLoaded', async function () {
    currentUser = await initializeUser();

    if (!currentUser) {
        window.location.href = 'login.html';
        return;
    }

    await initializeForm();
});

// ================= USER =================
async function initializeUser() {
    const storedUser = sessionStorage.getItem('currentUser');
    console.log("storedUser:", storedUser);
    if (!storedUser) return null;

    let parsed;

    try {
        parsed = JSON.parse(storedUser);
    } catch (e) {
        console.error('Bad JSON in storage', e);
        return null;
    }

    try {
        const freshUser = await db.users.getById(parsed.id);

        if (freshUser?.id != null) {
            sessionStorage.setItem('currentUser', JSON.stringify(freshUser));
            return freshUser;
        }
    } catch (err) {
        console.warn('DB user fetch failed, using sessionStorage user', err);
    }

    // 🔥 HARD FIX: ensure id is valid number
    if (parsed?.id != null) {
        parsed.id = Number(parsed.id);
        return parsed;
    }

    return null;
}

// ================= FORM INIT =================
async function initializeForm() {
    await populateCategories();
    setupImageUpload();

    document
        .getElementById('product-category')
        .addEventListener('change', handleCategoryChange);

    document
        .getElementById('add-product-form')
        .addEventListener('submit', handleFormSubmit);

    setupValidation();
}

// ================= CATEGORIES =================
async function populateCategories() {
    const categorySelect = document.getElementById('product-category');
    const categories = await db.categories.getAll();

    categorySelect.innerHTML = '<option value="">Выберите категорию</option>';

    const map = {};
    categories.forEach(c => {
        if (!map[c.parent_id]) map[c.parent_id] = [];
        map[c.parent_id].push(c);
    });

    function build(parent = null, level = 0) {
        (map[parent] || []).forEach(cat => {
            const option = document.createElement('option');
            option.value = cat.id;
            option.textContent = '—'.repeat(level) + (level ? ' ' : '') + cat.name;
            categorySelect.appendChild(option);
            build(cat.id, level + 1);
        });
    }

    build();
}

// ================= CATEGORY CHANGE =================
async function handleCategoryChange(e) {
    selectedCategoryId = e.target.value ? parseInt(e.target.value) : null;
    await loadCategorySpecifications(selectedCategoryId);
}

// ================= SPECIFICATIONS =================
async function loadCategorySpecifications(categoryId) {
    const container = document.getElementById('specifications-container');
    const placeholder = document.getElementById('specifications-placeholder');

    container.innerHTML = '';

    if (!categoryId) {
        container.appendChild(placeholder);
        return;
    }

    const allCriteria = await db.specifications.getAll();
    const categoryIds = await db.categories.getDescendants(categoryId);

    categoryCriteria = allCriteria.filter(c =>
        c.category_ids?.some(id => categoryIds.includes(id))
    );

    if (!categoryCriteria.length) {
        container.innerHTML = 'Нет характеристик';
        return;
    }

    categoryCriteria.forEach(criterion => {
        const div = document.createElement('div');

        const label = document.createElement('label');
        label.textContent = criterion.display_name;

        let input;

        if (criterion.type === 'categorical') {
            input = document.createElement('select');
            criterion.values.forEach(v => {
                const opt = document.createElement('option');
                opt.value = v;
                opt.textContent = v;
                input.appendChild(opt);
            });
        } else {
            input = document.createElement('input');
            input.type = 'number';
        }

        input.name = criterion.name;
        input.required = true;

        div.appendChild(label);
        div.appendChild(input);
        container.appendChild(div);
    });
}

// ================= IMAGE UPLOAD (unchanged mostly) =================
function setupImageUpload() {
    const uploadArea = document.getElementById('image-upload-area');
    const fileInput = document.getElementById('image-upload-input');

    if (!uploadArea || !fileInput) {
        console.error('Upload elements not found!');
        return;
    }

    // click
    uploadArea.addEventListener('click', () => fileInput.click());

    // file select
    fileInput.addEventListener('change', e => {
        console.log('FILES SELECTED:', e.target.files);
        handleImageFiles(e.target.files);
    });

    // drag over
    uploadArea.addEventListener('dragover', e => {
        e.preventDefault();
        uploadArea.style.border = '2px dashed green';
    });

    // drag leave
    uploadArea.addEventListener('dragleave', () => {
        uploadArea.style.border = '';
    });

    // drop
    uploadArea.addEventListener('drop', e => {
        e.preventDefault();
        uploadArea.style.border = '';

        console.log('FILES DROPPED:', e.dataTransfer.files);
        handleImageFiles(e.dataTransfer.files);
    });
}

function handleImageFiles(files) {
    if (!files || files.length === 0) return;

    const fileArray = [...files];

    const max = 5;

    const allowed = fileArray
        .slice(0, max - uploadedImages.length)
        .filter(f => f.type.startsWith('image/'));

    uploadedImages.push(...allowed);

    console.log('uploadedImages:', uploadedImages);

    renderPreviews();
}

// ================= FORM SUBMIT =================
async function handleFormSubmit(e) {
    e.preventDefault();

    if (!currentUser) {
        showNotification('Вы не авторизованы', 'error');
        return;
    }

    if (!uploadedImages.length) {
        showNotification('Добавьте изображения', 'warning');
        return;
    }

    const formData = new FormData(e.target);

    // 1. Collect product data WITHOUT images
    const productData = {
        name: formData.get('name'),
        category_id: parseInt(selectedCategoryId),
        seller_id: Number(currentUser.id),
        description: formData.get('description'),
        price: parseFloat(formData.get('price')),
        images: [], // empty initially
        rating: {},
        specifications: {},
        sales: 0
    };

    // Add specifications
    categoryCriteria.forEach(c => {
        const val = formData.get(c.name);
        if (val) {
            productData.specifications[c.name] =
                c.type === 'numerical' ? parseFloat(val) : val;
        }
    });

    try {
        // Step 1: Create product (no images)
        const res = await fetch('http://localhost:3000/api/products', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(productData)
        });
        if (!res.ok) throw new Error('Failed to create product');
        const newProduct = await res.json();
        const productId = newProduct.id;

        // Step 2: Upload real images
        if (uploadedImages.length) {
            const uploadFormData = new FormData();
            uploadedImages.forEach(file => {
                uploadFormData.append('images', file);
            });
            const uploadRes = await fetch(`http://localhost:3000/api/products/${productId}/upload`, {
                method: 'POST',
                body: uploadFormData
            });
            if (!uploadRes.ok) throw new Error('Image upload failed');
            const uploadResult = await uploadRes.json();
            console.log('Uploaded images:', uploadResult.images);
        }

        // Step 3: Link product to seller (optional – you already have seller_id in product)
        await fetch(`http://localhost:3000/api/users/${currentUser.id}/seller_product_ids`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ value: productId })
        });

        showNotification('Товар добавлен!', 'success');
        setTimeout(() => {
            window.location.href = `product.html?id=${productId}`;
        }, 1000);
    } catch (err) {
        console.error(err);
        showNotification('Ошибка при добавлении', 'error');
    }
}

// ================= VALIDATION (kept simple) =================
function setupValidation() {
    document.querySelectorAll('input, select').forEach(i => {
        i.addEventListener('blur', () => {
            if (i.required && !i.value) {
                i.classList.add('error');
            } else {
                i.classList.remove('error');
            }
        });
    });
}

// ================= NOTIFICATIONS =================
function showNotification(msg, type = 'info') {
    alert(msg); // keep simple (your UI code can stay)
}

function renderPreviews() {
    const grid = document.getElementById('image-preview-grid');
    const placeholder = document.getElementById('image-upload-placeholder');

    if (!grid) return;

    grid.innerHTML = '';

    uploadedImages.forEach((file, index) => {
        const reader = new FileReader();

        reader.onload = (e) => {
            const div = document.createElement('div');
            div.className = 'image-preview-card';

            div.innerHTML = `
                <img src="${e.target.result}" style="width:100px;height:100px;object-fit:cover;">
                <button type="button">✕</button>
            `;

            div.querySelector('button').addEventListener('click', () => {
                uploadedImages.splice(index, 1);
                renderPreviews();
            });

            grid.appendChild(div);
        };

        reader.readAsDataURL(file);
    });

    if (placeholder) {
        placeholder.style.display = uploadedImages.length ? 'none' : 'block';
    }
}