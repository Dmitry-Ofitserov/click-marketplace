import { db } from './database.js';

document.addEventListener('DOMContentLoaded', async function() {
    const urlParams = new URLSearchParams(window.location.search);
    const searchQuery = urlParams.get('q');
    const categoryId = urlParams.get('category');
    
    const header = document.querySelector('header-component');
    if (header && searchQuery) {
        
        await customElements.whenDefined('header-component');
        const shadowRoot = header.shadowRoot;
        const searchInput = shadowRoot.querySelector('.search-bar input[name="q"]');
        if (searchInput) {
            searchInput.value = searchQuery;
            searchInput.placeholder = searchQuery;
        }
    }

    let products = [];
    if (categoryId && !searchQuery) {
        
        const categoryIdNum = parseInt(categoryId);
        const descendantIds = await getCategoryDescendants(categoryIdNum);
        const allProducts = await db.products.getAll();
        products = allProducts.filter(product => 
            descendantIds.includes(product.category_id)
        );
    } else if (searchQuery) {
        
        const filters = categoryId ? { categoryId: parseInt(categoryId) } : {};
        products = await db.products.search(searchQuery, filters);
    } else {
        
        products = await db.products.getAll();
    }

    window.allProducts = products;
    window.currentFilters = {};
    
    
    const allSpecs = await getAllSpecifications();
    window.allCriteria = allSpecs;
    window.currentSort = 'price_asc';

    await showProducts(products);

    const currentCategory = await findCurrentCategory(products);
    if (currentCategory) {
        await showFilters(currentCategory);
    }

    setupFilterListeners();
    setupSorting();
});


async function getAllSpecifications() {
    
    
    try {
        const res = await fetch('http://localhost:3000/api/specifications');
        return await res.json();
    } catch (e) {
        console.warn('Could not fetch specifications, using empty array', e);
        return [];
    }
}

async function showProducts(products) {
    console.log("Products rendering started!", products);

    const resultsContainer = document.querySelector('.results-container > div:last-child');
    if (!resultsContainer) return;

    resultsContainer.innerHTML = '';

    if (products.length === 0) {
        resultsContainer.innerHTML = `
            <div class="no-results">
                <h3>Товары не найдены!</h3>
                <p>Попробуйте изменить поисковый запрос</p>
            </div>
        `;
        return;
    }

    const template = document.getElementById('product-card-template');

    products.forEach(product => {
        const productCard = template.content.cloneNode(true);

        const cardLink = productCard.querySelector('.product-card');
        if (cardLink) cardLink.href = `product.html?id=${product.id}`;

        const productImage = productCard.querySelector('.product-card__image');
        if (productImage) {
            if (product.images && product.images.length > 0) {
                productImage.src = `images/${product.images[0]}`;
            } else {
                productImage.src = 'images/placeholder.png';
            }
            productImage.alt = product.name;
        }

        const ratingValue = productCard.querySelector('.product-rating__value');
        const ratingCount = productCard.querySelector('.product-rating__count');
        
        const rating = product.rating || {};
        if (rating.totalReviews > 0) {
            if (ratingValue) ratingValue.textContent = `⭐ ${rating.averageRating.toFixed(1)}`;
            if (ratingCount) ratingCount.textContent = `💬 ${rating.totalReviews}`;
        } else {
            if (ratingValue) ratingValue.textContent = '⭐ -';
            if (ratingCount) ratingCount.textContent = '💬 0';
        }

        const productPrice = productCard.querySelector('.product-card__price');
        const price = product.price || product.specifications?.price || 0;
        if (productPrice) productPrice.textContent = `${price} ₽`;

        const productName = productCard.querySelector('.product-card__name');
        if (productName) productName.textContent = product.name;

        const cartButton = productCard.querySelector('.product-card__cart-btn');
        const deliveryDays = product.specifications?.delivery_time || 3;
        const deliveryDate = calculateDeliveryDate(deliveryDays);
        if (cartButton) {
            cartButton.textContent = deliveryDate;
            cartButton.title = `Доставка ${deliveryDate}`;
        }

        const specElements = productCard.querySelectorAll('.product-card__spec');
        const specifications = product.specifications || {};

        const specKeys = Object.keys(specifications).filter(key => key !== 'price' && key !== 'delivery_time');
        
        for (let i = 0; i < 3; i++) {
            const specKey = specKeys[i];
            const specValue = specifications[specKey];
            const specNameEl = specElements[i]?.querySelector('.product-card__spec-name');
            const specValueEl = specElements[i]?.querySelector('.product-card__spec-value');

            if (specKey && specValue !== undefined && specNameEl && specValueEl) {
                let displayName = specKey;
                let formattedValue = specValue;

                const criterion = window.allCriteria?.find(c => c.name === specKey);
                if (criterion) {
                    displayName = criterion.display_name;
                    if (criterion.unit && typeof specValue === 'number') {
                        formattedValue = `${specValue} ${criterion.unit}`;
                    }
                }

                specNameEl.textContent = displayName;
                specValueEl.textContent = formattedValue;
            } else if (specNameEl && specValueEl) {
                specNameEl.textContent = '-';
                specValueEl.textContent = '-';
            }
        }

        const tooltipList = productCard.querySelector('.specs-tooltip__list');
        if (tooltipList) {
            tooltipList.innerHTML = '';
            Object.entries(specifications).forEach(([key, value]) => {
                if (key !== 'price' && key !== 'delivery_time') {
                    const specItem = document.createElement('div');
                    specItem.className = 'specs-tooltip__spec';
                    
                    let displayName = key;
                    let formattedValue = value;
                    
                    const criterion = window.allCriteria?.find(c => c.name === key);
                    if (criterion) {
                        displayName = criterion.display_name;
                        if (criterion.unit && typeof value === 'number') {
                            formattedValue = `${value} ${criterion.unit}`;
                        }
                    }
                    
                    specItem.innerHTML = `
                        <span class="specs-tooltip__spec-name">${displayName}</span>
                        <span class="specs-tooltip__spec-value">${formattedValue}</span>
                    `;
                    tooltipList.appendChild(specItem);
                }
            });
        }

        resultsContainer.appendChild(productCard);
    });

    console.log("Products rendered successfully!");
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

async function findCurrentCategory(products) {
    if (products.length === 0) return null;

    const categoryCounts = {};
    products.forEach(product => {
        const catId = product.category_id;
        categoryCounts[catId] = (categoryCounts[catId] || 0) + 1;
    });

    let mostFrequentCategoryId = null;
    let maxCount = 0;
    Object.entries(categoryCounts).forEach(([categoryId, count]) => {
        if (count > maxCount) {
            maxCount = count;
            mostFrequentCategoryId = parseInt(categoryId);
        }
    });

    if (mostFrequentCategoryId !== null) {
        return await db.categories.getById(mostFrequentCategoryId);
    }
    return null;
}

async function getAllAncestors(categoryId) {
    const ancestors = [];
    let current = await db.categories.getById(categoryId);
    while (current && current.parent_id !== null) {
        ancestors.push(current.parent_id);
        current = await db.categories.getById(current.parent_id);
    }
    return ancestors;
}

async function showFilters(category) {
    console.log('showFilters called with category:', category);
    const filtersAside = document.querySelector('.filters');
    if (!filtersAside) return;

    
    const heading = filtersAside.querySelector('.filters__heading');
    filtersAside.innerHTML = '';
    if (heading) filtersAside.appendChild(heading);

    
    const breadcrumbSection = document.createElement('section');
    breadcrumbSection.className = 'filters__section';
    breadcrumbSection.innerHTML = `
        <div class="filters__header">
            <p class="filters__subheading font-subheading">Категория</p>
        </div>
        <div class="filters__breadcrumb-container">
            <ol class="filters__breadcrumb"></ol>
        </div>
    `;
    filtersAside.appendChild(breadcrumbSection);

    
    const breadcrumb = breadcrumbSection.querySelector('.filters__breadcrumb');
    const categoryHierarchy = [];
    let currentCategory = category;
    while (currentCategory) {
        categoryHierarchy.unshift(currentCategory);
        currentCategory = currentCategory.parent_id !== null ? await db.categories.getById(currentCategory.parent_id) : null;
    }
    breadcrumb.innerHTML = categoryHierarchy.map(cat => `<li><a href="search.html?category=${cat.id}">${cat.name}</a></li>`).join('');
    
    const priceSection = document.createElement('section');
    priceSection.className = 'filters__section';
    priceSection.innerHTML = `
        <div class="filters__header">
            <p class="filters__subheading font-subheading">Цена</p>
        </div>
        <form class="filters__range-selector">
            <span class="font-muted">от</span>
            <input class="filters__range-value common-element" type="number" placeholder="0" aria-label="мин">
            <span class="font-muted">до</span>
            <input class="filters__range-value common-element" type="number" placeholder="9999" aria-label="макс">
        </form>
    `;
    filtersAside.appendChild(priceSection);

    
    const deliverySection = document.createElement('section');
    deliverySection.className = 'filters__section';
    deliverySection.innerHTML = `
        <div class="filters__header">
            <p class="filters__subheading font-subheading">Срок доставки</p>
        </div>
        <form class="filters__range-selector">
            <span class="font-muted">до</span>
            <input class="filters__range-value common-element" type="number" placeholder="7" aria-label="макс">
            <span class="font-muted">дней</span>
        </form>
    `;
    filtersAside.appendChild(deliverySection);

    
    const allCriteria = window.allCriteria || [];
    const descendantIds = getCategoryDescendantsSync(category.id);
    const ancestorIds = await getAllAncestors(category.id);
    const allRelevantCategoryIds = [...new Set([...descendantIds, ...ancestorIds, category.id])];

    const categoryCriteria = allCriteria.filter(criterion => {
        if (criterion.name === 'price' || criterion.name === 'delivery_time') return false;
        if (criterion.category_ids === null) return true;
        if (Array.isArray(criterion.category_ids)) {
            return criterion.category_ids.some(id => allRelevantCategoryIds.includes(id));
        }
        return false;
    });

    const criteriaCounts = await calculateCriteriaCounts(window.allProducts, categoryCriteria);

    for (const criterion of categoryCriteria) {
        const criterionCounts = criteriaCounts[criterion.name];
        const criterionSection = document.createElement('section');
        criterionSection.className = 'filters__section';
        
        if (criterion.type === 'numerical') {
            criterionSection.innerHTML = `
                <div class="filters__header">
                    <h3 class="filters__subheading font-subheading">${criterion.display_name}</h3>
                    <span class="font-muted">${criterionCounts.total}</span>
                </div>
                <form class="filters__range-selector">
                    <span class="font-muted">от</span>
                    <input class="filters__range-value common-element" type="number" placeholder="мин">
                    <span class="font-muted">до</span>
                    <input class="filters__range-value common-element" type="number" placeholder="макс">
                    ${criterion.unit ? `<span class="font-muted">${criterion.unit}</span>` : ''}
                </form>
            `;
        } else if (criterion.type === 'categorical' && criterion.values) {
            const checkboxesHTML = criterion.values.map(value => {
                const count = criterionCounts.values[value] || 0;
                return `
                    <label class="filters__checkbox-label">
                        <input type="checkbox" name="${criterion.name}" value="${value}">
                        <span class="font-muted">${value}</span>
                        <span class="filters__checkbox-count font-muted">${count}</span>
                    </label>
                `;
            }).join('');
            criterionSection.innerHTML = `
                <div class="filters__header">
                    <h3 class="filters__subheading">${criterion.display_name}</h3>
                    <span class="filters__count font-muted">${criterionCounts.total}</span>
                </div>
                <div class="filters__checkbox-group">
                    ${checkboxesHTML}
                </div>
            `;
        }
        filtersAside.appendChild(criterionSection);
    }
}


function getCategoryDescendantsSync(categoryId) {
    if (!window.allCategories) {
        console.warn('Categories not cached');
        return [categoryId];
    }
    const categories = window.allCategories;
    const descendantIds = [categoryId];
    
    function findChildren(parentId) {
        const children = categories.filter(cat => cat.parent_id === parentId);
        children.forEach(child => {
            descendantIds.push(child.id);
            findChildren(child.id);
        });
    }
    findChildren(categoryId);
    return descendantIds;
}

function setupFilterListeners() {
    const filtersContainer = document.querySelector('.filters');
    if (!filtersContainer) return;
    
    filtersContainer.addEventListener('input', function(event) {
        const input = event.target;
        
        if (input.type === 'number') {
            updateNumericalFilter(input);
        } else if (input.type === 'checkbox') {
            updateCategoricalFilter(input);
        }
        
        applyFilters();
    });
}

function updateNumericalFilter(input) {
    const section = input.closest('.filters__section');
    const heading = section.querySelector('.filters__subheading').textContent;
    
    
    if (heading === 'Цена') {
        const inputs = section.querySelectorAll('input[type="number"]');
        const minValue = parseInt(inputs[0]?.value) || 0;
        const maxValue = parseInt(inputs[1]?.value) || Infinity;
        window.currentFilters['price'] = {
            type: 'numerical',
            value: [minValue, maxValue]
        };
        return;
    }
    
    
    const criterion = window.allCriteria.find(c => c.display_name === heading);
    if (!criterion) return;
    
    if (criterion.name === 'delivery_time') {
        const maxValue = parseInt(input.value) || 999999;
        window.currentFilters[criterion.name] = {
            type: 'numerical',
            value: [0, maxValue]
        };
    } else {
        const inputs = section.querySelectorAll('input');
        const minValue = parseInt(inputs[0]?.value) || 0;
        const maxValue = parseInt(inputs[1]?.value) || 999999;
        window.currentFilters[criterion.name] = {
            type: 'numerical',
            value: [minValue, maxValue]
        };
    }
}

function updateCategoricalFilter(input) {
    const section = input.closest('.filters__section');
    const heading = section.querySelector('.filters__subheading').textContent;
    const criterion = window.allCriteria.find(c => c.display_name === heading);
    if (!criterion) return;
    
    const checkboxes = section.querySelectorAll('input[type="checkbox"]');
    const checkedValues = Array.from(checkboxes)
        .filter(checkbox => checkbox.checked)
        .map(checkbox => checkbox.value);
    
    window.currentFilters[criterion.name] = {
        type: 'categorical',
        value: checkedValues
    };
}

function applyFilters() {
    let filteredProducts = window.allProducts.filter(product => {
        for (const [filterKey, filterData] of Object.entries(window.currentFilters)) {
            let productValue;
            
            if (filterKey === 'price') {
                productValue = product.price;
            } else {
                productValue = product.specifications?.[filterKey];
            }
            
            if (filterData.type === 'numerical') {
                const [min, max] = filterData.value;
                if (productValue < min || productValue > max) {
                    return false;
                }
            } else if (filterData.type === 'categorical') {
                if (filterData.value.length > 0 && !filterData.value.includes(productValue)) {
                    return false;
                }
            }
        }
        return true;
    });
    
    window.filteredProducts = filteredProducts;
    applySorting();
    showProducts(filteredProducts);
}

async function calculateCriteriaCounts(products, criteria) {
    const counts = {};

    criteria.forEach(criterion => {
        if (criterion.type === 'numerical') {
            const total = products.filter(product => 
                product.specifications && product.specifications[criterion.name] !== undefined
            ).length;
            counts[criterion.name] = { total };
        } else if (criterion.type === 'categorical') {
            const valueCounts = {};
            (criterion.values || []).forEach(value => {
                valueCounts[value] = products.filter(product =>
                    product.specifications && product.specifications[criterion.name] === value
                ).length;
            });

            const total = products.filter(product => 
                product.specifications && product.specifications[criterion.name] !== undefined
            ).length;

            counts[criterion.name] = { total, values: valueCounts };
        }
    });

    return counts;
}

function setupSorting() {
    const sortButton = document.querySelector('.sort-dropdown__button');
    const sortMenu = document.querySelector('.sort-dropdown__menu');
    const sortOptions = document.querySelectorAll('.sort-dropdown__option');

    if (!sortButton) return;

    sortButton.addEventListener('click', function() {
        sortMenu.classList.toggle('show');
    });

    sortOptions.forEach(option => {
        option.addEventListener('click', function() {
            const sortType = this.getAttribute('data-sort');
            window.currentSort = sortType;

            const sortText = this.textContent;
            sortButton.textContent = `Сортировка: ${sortText}`;

            sortMenu.classList.remove('show');

            applySorting();
        });
    });

    document.addEventListener('click', function(event) {
        if (!event.target.closest('.sort-dropdown')) {
            sortMenu.classList.remove('show');
        }
    });
}

function applySorting() {
    let sortFunction;
    switch(window.currentSort) {
        case 'price_asc':
            sortFunction = (a, b) => (a.price || a.specifications?.price || 0) - (b.price || b.specifications?.price || 0);
            break;
        case 'price_desc':
            sortFunction = (a, b) => (b.price || b.specifications?.price || 0) - (a.price || a.specifications?.price || 0);
            break;
        case 'delivery_asc':
            sortFunction = (a, b) => (a.specifications?.delivery_time || 0) - (b.specifications?.delivery_time || 0);
            break;
        default:
            sortFunction = (a, b) => 0;
    }
    
    if (window.filteredProducts && window.filteredProducts.length > 0) {
        window.filteredProducts.sort(sortFunction);
        showProducts(window.filteredProducts);
    } else {
        window.allProducts.sort(sortFunction);
        showProducts(window.allProducts);
    }
}

async function getCategoryDescendants(categoryId) {
    return await db.categories.getDescendants(categoryId);
}