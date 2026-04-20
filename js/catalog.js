import { db } from './database.js';

let currentCategoryId = null;

document.addEventListener('DOMContentLoaded', async function() {
    
    const urlParams = new URLSearchParams(window.location.search);
    const categoryId = urlParams.get('category');
    
    if (categoryId) {
        currentCategoryId = parseInt(categoryId);
        const category = await db.categories.getById(currentCategoryId);
        if (!category) {
            currentCategoryId = null;
        }
    }
    
    await loadCategoryTree();
});

async function loadCategoryTree() {
    const categoryTree = document.getElementById('category-tree');
    const allCategories = await db.categories.getAll();
    
    
    categoryTree.innerHTML = '';
    
    
    const rootCategories = allCategories.filter(cat => cat.parent_id === null);
    
    
    for (const rootCat of rootCategories) {
        const categoryItem = await createCategoryItem(rootCat, 0);
        categoryTree.appendChild(categoryItem);
    }
}

async function createCategoryItem(category, level) {
    const template = document.getElementById('category-item-template');
    const categoryItem = template.content.cloneNode(true);
    
    const item = categoryItem.querySelector('.category-item');
    const header = categoryItem.querySelector('.category-header');
    const arrow = categoryItem.querySelector('.category-arrow');
    const name = categoryItem.querySelector('.category-name');
    const count = categoryItem.querySelector('.category-count');
    const childrenContainer = categoryItem.querySelector('.category-children');
    
    
    name.textContent = category.name;
    
    
    const allCategories = await db.categories.getAll();
    const children = allCategories.filter(cat => cat.parent_id === category.id);
    
    
    const productCount = await getProductCountInCategory(category.id);
    count.textContent = productCount;
    
    
    if (productCount === 0) {
        count.style.display = 'none';
    }
    
    if (children.length > 0) {
        
        arrow.style.display = 'inline-block';
        header.classList.add('has-children');
        
        
        header.addEventListener('click', function(e) {
            e.stopPropagation();
            const isExpanded = arrow.classList.contains('expanded');
            if (isExpanded) {
                arrow.classList.remove('expanded');
                childrenContainer.classList.remove('expanded');
            } else {
                arrow.classList.add('expanded');
                childrenContainer.classList.add('expanded');
            }
        });
        
        
        for (const childCategory of children) {
            const childItem = await createCategoryItem(childCategory, level + 1);
            childrenContainer.appendChild(childItem);
        }
    } else {
        
        arrow.style.display = 'none';
        
        
        header.addEventListener('click', function() {
            window.location.href = `search.html?category=${category.id}`;
        });
    }
    
    return categoryItem;
}

async function getProductCountInCategory(categoryId) {
    
    const descendantIds = await getCategoryDescendants(categoryId);
    
    
    const allProducts = await db.products.getAll();
    const productCount = allProducts.filter(product => 
        descendantIds.includes(product.category_id)
    ).length;
    
    return productCount;
}

async function getCategoryDescendants(categoryId) {
    return await db.categories.getDescendants(categoryId);
}