import express from 'express';
import { Pool } from 'pg';
import cors from 'cors';
import { fileURLToPath } from 'url';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = 3000;

const uploadDir = path.join(__dirname, '..', 'images');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        cb(null, `temp_${Date.now()}_${file.originalname}`);
    }
});
const upload = multer({ storage });

const pool = new Pool({
    user: process.env.PGUSER || 'postgres',
    host: process.env.PGHOST || 'localhost',
    database: process.env.PGDATABASE || 'Marketplace',
    password: process.env.PGPASSWORD || '12345',
    port: parseInt(process.env.PGPORT || '5432', 10),
});

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..')));
app.use((req, res, next) => {
    console.log('Request:', req.method, req.url);
    next();
});

// ============ CATEGORIES ============
app.get('/api/categories', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM categories ORDER BY id');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/categories/:id', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM categories WHERE id = $1', [req.params.id]);
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/categories/:id/descendants', async (req, res) => {
    try {
        const sql = `
            WITH RECURSIVE category_tree AS (
                SELECT id FROM categories WHERE id = $1
                UNION ALL
                SELECT c.id FROM categories c
                JOIN category_tree ct ON c.parent_id = ct.id
            )
            SELECT id FROM category_tree
        `;
        const result = await pool.query(sql, [parseInt(req.params.id)]);
        res.json(result.rows.map(row => row.id));
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/categories', async (req, res) => {
    try {
        const { name, slug, parent_id, sales } = req.body;
        const result = await pool.query(
            `INSERT INTO categories (name, slug, parent_id, sales) VALUES ($1, $2, $3, $4) RETURNING *`,
            [name, slug, parent_id, sales || 0]
        );
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.put('/api/categories/:id', async (req, res) => {
    try {
        const { name, slug, parent_id, sales } = req.body;
        const result = await pool.query(
            `UPDATE categories SET name=$1, slug=$2, parent_id=$3, sales=$4 WHERE id=$5 RETURNING *`,
            [name, slug, parent_id, sales, req.params.id]
        );
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/categories/:id', async (req, res) => {
    try {
        await pool.query('DELETE FROM categories WHERE id = $1', [req.params.id]);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});


app.get('/api/products/search', async (req, res) => {
    try {
        const { q, categoryIds, minPrice, maxPrice } = req.query;
        console.log('Search params:', { q, categoryIds, minPrice, maxPrice });
        
        let sql = 'SELECT * FROM products WHERE 1=1';
        const params = [];
        let paramCounter = 1;
        
        if (q) {
            sql += ` AND LOWER(name) LIKE LOWER($${paramCounter++})`;
            params.push(`%${q}%`);
        }
        
        if (categoryIds) {
            const ids = categoryIds.split(',').map(id => parseInt(id));
            const placeholders = ids.map(() => `$${paramCounter++}`).join(',');
            sql += ` AND category_id IN (${placeholders})`;
            params.push(...ids);
        }
        
        if (minPrice) {
            sql += ` AND price >= $${paramCounter++}`;
            params.push(parseFloat(minPrice));
        }
        
        if (maxPrice) {
            sql += ` AND price <= $${paramCounter++}`;
            params.push(parseFloat(maxPrice));
        }
        
        console.log('SQL:', sql);
        console.log('Params:', params);
        
        const result = await pool.query(sql, params);
        res.json(result.rows);
    } catch (err) {
        console.error('SEARCH ERROR:', err);
        res.status(500).json({ error: err.message });
    }
});


app.get('/api/products/:id', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM products WHERE id = $1', [req.params.id]);
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/products', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM products');
        res.json(result.rows);
    } catch (err) {
        console.error('PRODUCT CREATE ERROR:', err);
        res.status(500).json({ error: err.message, detail: err });
    }
});

// Paginated products endpoint
app.get('/api/products/page', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 6;
        const offset = parseInt(req.query.offset) || 0;
        let categoryIds = req.query.categoryIds ? req.query.categoryIds.split(',').map(id => parseInt(id)) : null;
        
        let sql = 'SELECT * FROM products';
        const params = [];
        
        if (categoryIds && categoryIds.length > 0) {
            // Filter out invalid IDs
            categoryIds = categoryIds.filter(id => !isNaN(id));
            if (categoryIds.length > 0) {
                const placeholders = categoryIds.map((_, i) => `$${i + 1}`).join(',');
                sql += ` WHERE category_id IN (${placeholders})`;
                params.push(...categoryIds);
            }
        }
        
        // Use a column that definitely exists – change 'id' if needed
        sql += ` ORDER BY id DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
        params.push(limit, offset);
        
        const result = await pool.query(sql, params);
        res.json(result.rows);
    } catch (err) {
        console.error('Pagination error:', err);
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/products', async (req, res) => {
    try {
        let {
            name,
            category_id,
            seller_id,
            description,
            price,
            images,
            rating,
            specifications,
            sales
        } = req.body;

        const result = await pool.query(
            `INSERT INTO products
            (name, category_id, seller_id, description, price, images, rating, specifications, sales)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
            RETURNING *`,
            [
                name,
                Number(category_id),
                Number(seller_id),
                description,
                Number(price),
                JSON.stringify(images ?? []),
                JSON.stringify(rating ?? {
                    totalReviews: 0,
                    averageRating: 0,
                    criteriaAverages: {},
                    ratingDistribution: [0, 0, 0, 0, 0]
                }),
                JSON.stringify(specifications ?? {}),
                sales ?? 0
            ]
        );

        res.json(result.rows[0]);
    } catch (err) {
        console.error('PRODUCT CREATE ERROR:', err);
        res.status(500).json({ error: err.message });
    }
});

app.put('/api/products/:id', async (req, res) => {
    try {
        const productId = req.params.id;
        const updates = req.body;
        const allowedFields = ['name', 'category_id', 'seller_id', 'description', 'price', 'images', 'rating', 'specifications', 'sales'];
        const setClauses = [];
        const values = [];
        let paramCounter = 1;
        for (const field of allowedFields) {
            if (updates[field] !== undefined) {
                setClauses.push(`${field} = $${paramCounter++}`);
                if (['images', 'rating', 'specifications'].includes(field)) {
                    values.push(JSON.stringify(updates[field]));
                } else {
                    values.push(updates[field]);
                }
            }
        }
        if (setClauses.length === 0) return res.status(400).json({ error: 'No fields to update' });
        values.push(productId);
        const query = `UPDATE products SET ${setClauses.join(', ')} WHERE id = $${paramCounter} RETURNING *`;
        const result = await pool.query(query, values);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Product not found' });
        res.json(result.rows[0]);
    } catch (err) {
        console.error('PUT /api/products error:', err);
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/products/:id/upload', upload.array('images', 10), async (req, res) => {
    const productId = parseInt(req.params.id);
    if (isNaN(productId)) {
        return res.status(400).json({ error: 'Invalid product ID' });
    }

    const files = req.files;
    if (!files || files.length === 0) {
        return res.status(400).json({ error: 'No files uploaded' });
    }

    const imageNames = [];
    for (let i = 0; i < files.length; i++) {
        const oldPath = files[i].path;
        const ext = path.extname(files[i].originalname);
        const newName = `${productId}_${i + 1}.jpg`;
        const newPath = path.join(uploadDir, newName);

        fs.renameSync(oldPath, newPath);
        imageNames.push(newName);
    }

    const current = await pool.query('SELECT images FROM products WHERE id = $1', [productId]);
    let currentImages = current.rows[0]?.images || [];
    const updatedImages = [...currentImages, ...imageNames];
    await pool.query('UPDATE products SET images = $1 WHERE id = $2', [JSON.stringify(updatedImages), productId]);

    res.json({ success: true, images: updatedImages });
});

app.delete('/api/products/:id', async (req, res) => {
    try {
        await pool.query('DELETE FROM products WHERE id = $1', [req.params.id]);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ============ USERS ============
app.get('/api/users', async (req, res) => {
    try {
        const result = await pool.query('SELECT id, username, email, photo FROM users');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/users/:id', async (req, res) => {
    const userId = parseInt(req.params.id);
    if (isNaN(userId)) {
        return res.status(400).json({ error: 'Invalid user ID' });
    }
    try {
        const result = await pool.query(
            `SELECT id, username, email, photo, 
                    last_viewed_product_ids, last_viewed_category_ids, 
                    favourite_product_ids, seller_product_ids, 
                    bought_product_ids, reviewed_product_ids, cart
             FROM users WHERE id = $1`,
            [userId]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }
        res.json(result.rows[0]);
    } catch (err) {
        console.error('GET /api/users/:id error:', err);
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/users/:id/cart/count', async (req, res) => {
    try {
        const userId = parseInt(req.params.id);
        const result = await pool.query('SELECT cart FROM users WHERE id = $1', [userId]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'User not found' });
        let cart = result.rows[0].cart;
        // Ensure cart is an array
        if (!cart || typeof cart === 'string') {
            cart = [];
        }
        // If it's a JSON object, try to convert
        if (!Array.isArray(cart)) {
            if (typeof cart === 'object') {
                cart = Object.values(cart);
            } else {
                cart = [];
            }
        }
        const totalCount = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);
        res.json({ count: totalCount });
    } catch (err) {
        console.error('Cart count error:', err);
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/users', async (req, res) => {
    try {
        const { 
            username, password, email, photo, 
            last_viewed_product_ids, last_viewed_category_ids, 
            favourite_product_ids, seller_product_ids, 
            bought_product_ids, reviewed_product_ids, cart 
        } = req.body;

        const result = await pool.query(
            `INSERT INTO users (
                username, password, email, photo, 
                last_viewed_product_ids, last_viewed_category_ids, 
                favourite_product_ids, seller_product_ids, 
                bought_product_ids, reviewed_product_ids, cart
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING *`,
            [
                username, password, email, photo,
                last_viewed_product_ids || [],
                last_viewed_category_ids || [],
                favourite_product_ids || [],
                seller_product_ids || [],
                bought_product_ids || [],
                reviewed_product_ids || [],
                cart || []
            ]
        );
        res.json(result.rows[0]);
    } catch (err) {
        console.error('POST /api/users error:', err);
        res.status(500).json({ error: err.message });
    }
});

app.put('/api/users/:id', async (req, res) => {
    try {
        const userId = req.params.id;
        const updates = req.body;
        console.log("updating user:", userId, "updates:", updates, typeof updates);

        const allowedFields = [
            'username', 'password', 'email', 'photo',
            'last_viewed_product_ids', 'last_viewed_category_ids',
            'favourite_product_ids', 'seller_product_ids',
            'bought_product_ids', 'reviewed_product_ids', 'cart'
        ];
        
        const setClauses = [];
        const values = [];
        let paramCounter = 1;
        
        for (const field of allowedFields) {
            if (updates[field] !== undefined) {
                setClauses.push(`${field} = $${paramCounter++}`);

                if (field === 'cart') {
                    values.push(JSON.stringify(updates[field]));
                } else {
                    values.push(updates[field]);
                }
            }
        }
        
        if (setClauses.length === 0) {
            return res.status(400).json({ error: 'No fields to update' });
        }
        
        values.push(userId);
        const query = `UPDATE users SET ${setClauses.join(', ')} WHERE id = $${paramCounter} RETURNING *`;
        console.log("query:", query, "values:", values);
        const result = await pool.query(query, values);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }
        res.json(result.rows[0]);
    } catch (err) {
        console.error('PUT /api/users error:', err);
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/users/:id/upload', upload.single('photo'), async (req, res) => {
    const userId = parseInt(req.params.id);
    if (isNaN(userId)) {
        return res.status(400).json({ error: 'Invalid user ID' });
    }
    if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
    }

    const oldPath = req.file.path;
    const ext = path.extname(req.file.originalname);
    const newFileName = `user_${userId}.jpg`;  // force .jpg for consistency
    const newPath = path.join(uploadDir, newFileName);

    // Rename file
    fs.renameSync(oldPath, newPath);

    // Update user's photo column
    await pool.query('UPDATE users SET photo = $1 WHERE id = $2', [newFileName, userId]);

    res.json({ success: true, photo: newFileName });
});

app.delete('/api/users/:id', async (req, res) => {
    try {
        await pool.query('DELETE FROM users WHERE id = $1', [req.params.id]);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const result = await pool.query(
            `SELECT id, username, email, photo, 
                    last_viewed_product_ids, last_viewed_category_ids, 
                    favourite_product_ids, seller_product_ids, 
                    bought_product_ids, reviewed_product_ids, cart
             FROM users 
             WHERE username = $1 AND password = $2`,
            [username, password]
        );
        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        res.json(result.rows[0]);
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/users/:id/:arrayName', async (req, res) => {
    try {
        const { id, arrayName } = req.params;
        const { value } = req.body;
        const allowedArrays = ['last_viewed_product_ids', 'last_viewed_category_ids', 'favourite_product_ids', 'seller_product_ids', 'bought_product_ids', 'reviewed_product_ids', 'cart_ids'];
        if (!allowedArrays.includes(arrayName)) {
            return res.status(400).json({ error: 'Invalid array name' });
        }
        await pool.query(
            `UPDATE users SET ${arrayName} = array_append(${arrayName}, $1) WHERE id = $2`,
            [value, id]
        );
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/users/:id/:arrayName/:value', async (req, res) => {
    try {
        const { id, arrayName, value } = req.params;
        const allowedArrays = ['last_viewed_product_ids', 'last_viewed_category_ids', 'favourite_product_ids', 'seller_product_ids', 'bought_product_ids', 'reviewed_product_ids', 'cart_ids'];
        if (!allowedArrays.includes(arrayName)) {
            return res.status(400).json({ error: 'Invalid array name' });
        }
        await pool.query(
            `UPDATE users SET ${arrayName} = array_remove(${arrayName}, $1) WHERE id = $2`,
            [parseInt(value), id]
        );
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ============ SESSIONS ============
app.get('/api/sessions', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM user_sessions WHERE expires_at > NOW()');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/sessions', async (req, res) => {
    try {
        const { user_id, session_token, expires_at } = req.body;
        const result = await pool.query(
            `INSERT INTO user_sessions (user_id, session_token, expires_at) VALUES ($1, $2, $3) RETURNING *`,
            [user_id, session_token, expires_at]
        );
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/sessions/:token', async (req, res) => {
    try {
        await pool.query('DELETE FROM user_sessions WHERE session_token = $1', [req.params.token]);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ============ REVIEWS ============
app.get('/api/reviews', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM reviews');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get single review by ID
app.get('/api/reviews/:id', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM reviews WHERE id = $1', [req.params.id]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Review not found' });
        res.json(result.rows[0]);
    } catch (err) {
        console.error('GET /api/reviews/:id error:', err);
        res.status(500).json({ error: err.message });
    }
});

// Delete review
app.delete('/api/reviews/:id', async (req, res) => {
    try {
        const result = await pool.query('DELETE FROM reviews WHERE id = $1 RETURNING *', [req.params.id]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Review not found' });
        res.json({ success: true, deleted: result.rows[0] });
    } catch (err) {
        console.error('DELETE /api/reviews/:id error:', err);
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/reviews/product/:productId', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM reviews WHERE product_id = $1', [req.params.productId]);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/reviews', async (req, res) => {
    try {
        const { product_id, user_id, rating, text, criteria_ratings, attachments } = req.body;
        console.log('POST /api/reviews received:', { product_id, user_id, rating, text, criteria_ratings, attachments });
        
        const result = await pool.query(
            `INSERT INTO reviews (product_id, user_id, rating, text, criteria_ratings, attachments) 
             VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
            [product_id, user_id, rating, text, JSON.stringify(criteria_ratings || {}), JSON.stringify(attachments || [])]
        );
        console.log('Review inserted:', result.rows[0]);
        res.json(result.rows[0]);
    } catch (err) {
        console.error('POST /api/reviews ERROR:', err);
        res.status(500).json({ error: err.message, stack: err.stack });
    }
});

app.put('/api/reviews/:id', async (req, res) => {
    try {
        const { rating, text, criteria_ratings, attachments } = req.body;
        const result = await pool.query(
            `UPDATE reviews SET rating=$1, text=$2, criteria_ratings=$3, attachments=$4 WHERE id=$5 RETURNING *`,
            [rating, text, criteria_ratings, attachments, req.params.id]
        );
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/reviews/:id', async (req, res) => {
    try {
        await pool.query('DELETE FROM reviews WHERE id = $1', [req.params.id]);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/specifications', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM specifications ORDER BY id');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'index.html'));
});

app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
});