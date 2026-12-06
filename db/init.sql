--
-- PostgreSQL database dump
--

-- Dumped from database version 17.5
-- Dumped by pg_dump version 17.5

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: categories; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.categories (
    id integer NOT NULL,
    parent_id integer,
    name character varying(100) NOT NULL,
    slug character varying(100) NOT NULL,
    sales integer DEFAULT 0
);


--
-- Name: categories_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.categories_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: categories_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.categories_id_seq OWNED BY public.categories.id;


--
-- Name: products; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.products (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    category_id integer,
    seller_id integer,
    description text,
    price numeric(10,2) NOT NULL,
    images jsonb DEFAULT '[]'::jsonb,
    rating jsonb DEFAULT '{"totalReviews": 0, "averageRating": 0, "criteriaAverages": {}, "ratingDistribution": [0, 0, 0, 0, 0]}'::jsonb,
    specifications jsonb DEFAULT '{}'::jsonb,
    sales integer DEFAULT 0,
    created_at timestamp without time zone DEFAULT now()
);


--
-- Name: products_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.products_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: products_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.products_id_seq OWNED BY public.products.id;


--
-- Name: reviews; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.reviews (
    id integer NOT NULL,
    product_id integer,
    user_id integer,
    rating integer NOT NULL,
    text character varying(255),
    criteria_ratings jsonb DEFAULT '{"quality": 0, "delivery": 0, "easeOfUse": 0}'::jsonb,
    attachments jsonb DEFAULT '[]'::jsonb,
    created_at timestamp without time zone DEFAULT now()
);


--
-- Name: reviews_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.reviews_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: reviews_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.reviews_id_seq OWNED BY public.reviews.id;


--
-- Name: specifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.specifications (
    id integer NOT NULL,
    name character varying(100) NOT NULL,
    display_name character varying(100) NOT NULL,
    category_ids jsonb DEFAULT '[]'::jsonb,
    type character varying,
    unit character varying,
    "values" jsonb
);


--
-- Name: specifications_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.specifications_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: specifications_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.specifications_id_seq OWNED BY public.specifications.id;


--
-- Name: user_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_sessions (
    id integer NOT NULL,
    user_id integer,
    session_token character varying(255) NOT NULL,
    expires_at timestamp without time zone NOT NULL,
    created_at timestamp without time zone DEFAULT now()
);


--
-- Name: user_sessions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.user_sessions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: user_sessions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.user_sessions_id_seq OWNED BY public.user_sessions.id;


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id integer NOT NULL,
    username character varying(255) NOT NULL,
    password character varying(255) NOT NULL,
    email character varying(100) NOT NULL,
    photo character varying(255),
    last_viewed_product_ids integer[] DEFAULT '{}'::integer[],
    last_viewed_category_ids integer[] DEFAULT '{}'::integer[],
    favourite_product_ids integer[] DEFAULT '{}'::integer[],
    seller_product_ids integer[] DEFAULT '{}'::integer[],
    bought_product_ids integer[] DEFAULT '{}'::integer[],
    reviewed_product_ids integer[] DEFAULT '{}'::integer[],
    cart jsonb DEFAULT '[]'::jsonb
);


--
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.users_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.users_id_seq OWNED BY public.users.id;


--
-- Name: categories id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.categories ALTER COLUMN id SET DEFAULT nextval('public.categories_id_seq'::regclass);


--
-- Name: products id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products ALTER COLUMN id SET DEFAULT nextval('public.products_id_seq'::regclass);


--
-- Name: reviews id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reviews ALTER COLUMN id SET DEFAULT nextval('public.reviews_id_seq'::regclass);


--
-- Name: specifications id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.specifications ALTER COLUMN id SET DEFAULT nextval('public.specifications_id_seq'::regclass);


--
-- Name: user_sessions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_sessions ALTER COLUMN id SET DEFAULT nextval('public.user_sessions_id_seq'::regclass);


--
-- Name: users id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);


--
-- Data for Name: categories; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.categories (id, parent_id, name, slug, sales) FROM stdin;
0	\N	Электроника	electronics	5
1	0	Смартфоны и аксессуары	smartphones-accessories	10
2	1	Смартфоны	smartphones	15
3	1	Чехлы для телефонов	phone-cases	10
5	0	Компьютеры и ноутбуки	computers-laptops	19
6	5	Ноутбуки	laptops	29
7	5	Мониторы	monitors	30
13	\N	Одежда	clothing	19
14	13	Мужская одежда	mens-clothing	18
15	14	Брюки	trousers	29
16	14	Костюмы	suits	39
18	13	Женская одежда	womens-clothing	27
20	18	Блузки	blouses	17
25	\N	Продукты питания	food	41
30	25	Сладости	sweets	51
31	30	Конфеты	candies	59
32	30	Шоколадные батончики	chocolate-bars	94
34	25	Крупы и макароны	cereals-pasta	95
35	34	Макароны	pasta	91
36	34	Гречневая крупа	buckwheat	95
19	18	Джинсы	jeans	142
\.


--
-- Data for Name: products; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.products (id, name, category_id, seller_id, description, price, images, rating, specifications, sales, created_at) FROM stdin;
5	Монитор Dell 27" 4K	7	0	Монитор с разрешением 4K UHD и технологией ComfortView	32999.00	["5_1.jpg", "5_2.jpg", "5_3.jpg"]	{"totalReviews": 1, "averageRating": 4.8, "criteriaAverages": {"quality": 5.0, "delivery": 5.0, "easeOfUse": 4.5}, "ratingDistribution": [17, 4, 1, 2, 4]}	{"color": "Черный", "weight": 5500, "screen_size": 27, "delivery_time": 7}	15	2026-04-13 22:03:13.517571
2	Чехол для iPhone 15 прозрачный	3	0	Прозрачный защитный чехол с усиленными углами	1299.00	["2_1.jpg", "2_2.jpg", "2_3.jpg"]	{"totalReviews": 1, "averageRating": 4.3, "criteriaAverages": {"quality": 4.5, "delivery": 4.0, "easeOfUse": 4.5}, "ratingDistribution": [17, 4, 1, 2, 4]}	{"color": "Прозрачный", "weight": 25, "delivery_time": 2}	12	2026-04-13 22:03:13.517571
0	Смартфон Samsung Galaxy S23	2	0	Флагманский смартфон с камерой 200 МП и процессором Snapdragon 8 Gen 2	89999.00	["0_1.jpg", "0_2.jpg", "0_3.jpg"]	{"totalReviews": 4, "averageRating": 4.75, "criteriaAverages": {"quality": 4, "delivery": 4, "easeOfUse": 4.25}, "ratingDistribution": [3, 1, 0, 0, 0]}	{"ram": 8, "color": "Черный", "weight": 168, "storage": 256, "processor": "Snapdragon 8 Gen 2", "screen_size": 6.1, "battery_life": 22, "delivery_time": 3}	14	2026-04-13 22:03:13.517571
4	Ноутбук ASUS VivoBook 15	6	0	Ультрабук с процессором Intel Core i5 и SSD 512 ГБ	54999.00	["4_1.jpg", "4_2.jpg", "4_3.jpg"]	{"totalReviews": 3, "averageRating": 4.4, "criteriaAverages": {"quality": 4.2, "delivery": 4.3, "easeOfUse": 4.7}, "ratingDistribution": [17, 4, 1, 2, 4]}	{"ram": 8, "color": "Серебряный", "weight": 1700, "storage": 512, "processor": "Intel Core i5", "screen_size": 15.6, "battery_life": 8, "delivery_time": 4}	17	2026-04-13 22:03:13.517571
15	Смартфон Xiaomi Redmi Note 13	2	0	Бюджетный смартфон с AMOLED дисплеем и мощной батареей	24999.00	["15_1.jpg", "15_2.jpg", "15_3.jpg"]	{"totalReviews": 2, "averageRating": 4.4, "criteriaAverages": {"quality": 4.5, "delivery": 4.0, "easeOfUse": 4.5}, "ratingDistribution": [17, 4, 1, 2, 4]}	{"ram": 6, "color": "Серый", "weight": 175, "storage": 128, "processor": "Snapdragon 685", "screen_size": 6.67, "battery_life": 18, "delivery_time": 4}	34	2026-04-13 22:03:13.517571
16	Смартфон Google Pixel 8	2	0	Смартфон с чистой Android и лучшей камерой	69999.00	["16_1.jpg", "16_2.jpg", "16_3.jpg"]	{"totalReviews": 1, "averageRating": 4.8, "criteriaAverages": {"quality": 5.0, "delivery": 5.0, "easeOfUse": 4.5}, "ratingDistribution": [17, 4, 1, 2, 4]}	{"ram": 8, "color": "Черный", "weight": 187, "storage": 256, "processor": "Google Tensor G3", "screen_size": 6.2, "battery_life": 24, "delivery_time": 7}	35	2026-04-13 22:03:13.517571
17	Чехол Samsung Galaxy кожаный	3	0	Кожаный чехол с отделением для карт	1899.00	["17_1.jpg", "17_2.jpg", "17_3.jpg"]	{"totalReviews": 1, "averageRating": 4.3, "criteriaAverages": {"quality": 4.5, "delivery": 4.0, "easeOfUse": 4.5}, "ratingDistribution": [17, 4, 1, 2, 4]}	{"color": "Коричневый", "weight": 45, "delivery_time": 3}	36	2026-04-13 22:03:13.517571
8	Мужские классические брюки	15	1	Классические брюки из смесовой шерсти для офиса	3499.00	["8_1.jpg", "8_2.jpg", "8_3.jpg"]	{"totalReviews": 2, "averageRating": 4.5, "criteriaAverages": {"quality": 4.5, "delivery": 4.5, "easeOfUse": 4.5}, "ratingDistribution": [17, 4, 1, 2, 4]}	{"size": "M", "color": "Черный", "season": "Всесезонный", "weight": 450, "material": "Шерсть", "delivery_time": 2}	18	2026-04-13 22:03:13.517571
19	Ноутбук Apple MacBook Air M2	6	0	Ультратонкий ноутбук с чипом Apple M2	119999.00	["19_1.jpg", "19_2.jpg", "19_3.jpg"]	{"totalReviews": 3, "averageRating": 4.9, "criteriaAverages": {"quality": 5.0, "delivery": 4.8, "easeOfUse": 5.0}, "ratingDistribution": [17, 4, 1, 2, 4]}	{"ram": 8, "color": "Серебряный", "weight": 1240, "storage": 256, "processor": "Apple M2", "screen_size": 13.6, "battery_life": 18, "delivery_time": 5}	19	2026-04-13 22:03:13.517571
20	Монитор Samsung 32" Curved	7	0	Игровой монитор с изогнутым экраном 165Hz	27999.00	["20_1.jpg", "20_2.jpg", "20_3.jpg"]	{"totalReviews": 2, "averageRating": 4.6, "criteriaAverages": {"quality": 4.8, "delivery": 4.5, "easeOfUse": 4.5}, "ratingDistribution": [17, 4, 1, 2, 4]}	{"color": "Черный", "weight": 6200, "screen_size": 32, "delivery_time": 6}	32	2026-04-13 22:03:13.517571
27	Мужские брюки чинос	15	1	Повседневные брюки для неформального стиля	2999.00	["27_1.jpg", "27_2.jpg", "27_3.jpg"]	{"totalReviews": 2, "averageRating": 4.6, "criteriaAverages": {"quality": 4.5, "delivery": 4.5, "easeOfUse": 4.8}, "ratingDistribution": [17, 4, 1, 2, 4]}	{"size": "L", "color": "Бежевый", "season": "Лето", "weight": 420, "material": "Хлопок", "delivery_time": 3}	148	2026-04-13 22:03:13.517571
28	Мужской классический костюм	16	1	Деловой костюм для официальных мероприятий	12999.00	["28_1.jpg", "28_2.jpg", "28_3.jpg"]	{"totalReviews": 3, "averageRating": 4.7, "criteriaAverages": {"quality": 5.0, "delivery": 4.7, "easeOfUse": 4.3}, "ratingDistribution": [17, 4, 1, 2, 4]}	{"size": "M", "color": "Синий", "season": "Всесезонный", "weight": 1800, "material": "Шерсть", "delivery_time": 5}	29	2026-04-13 22:03:13.517571
29	Мужской костюм тройка	16	1	Костюм с жилеткой для особых случаев	18999.00	["29_1.jpg", "29_2.jpg", "29_3.jpg"]	{"totalReviews": 2, "averageRating": 4.9, "criteriaAverages": {"quality": 5.0, "delivery": 5.0, "easeOfUse": 4.5}, "ratingDistribution": [17, 4, 1, 2, 4]}	{"size": "L", "color": "Черный", "season": "Зима", "weight": 2200, "material": "Шерсть", "delivery_time": 7}	93	2026-04-13 22:03:13.517571
36	Женские джинсы фэтти	19	1	Облегающие джинсы с высокой посадкой, удобные для повседневной носки	2799.00	["36_1.jpg", "36_2.jpg", "36_3.jpg"]	{"totalReviews": 18, "averageRating": 4.2, "criteriaAverages": {"quality": 4.3, "delivery": 4.0, "easeOfUse": 4.3}, "ratingDistribution": [8, 6, 2, 1, 1]}	{"size": "S", "color": "Синий", "season": "Всесезонный", "weight": 380, "material": "Джинса", "delivery_time": 3}	42	2026-04-13 22:03:13.517571
37	Джинсы бойфренды	19	1	Свободные джинсы в стиле бойфренд с потертостями	3299.00	["37_1.jpg", "37_2.jpg", "37_3.jpg"]	{"totalReviews": 24, "averageRating": 4.5, "criteriaAverages": {"quality": 4.5, "delivery": 4.4, "easeOfUse": 4.6}, "ratingDistribution": [12, 8, 3, 1, 0]}	{"size": "M", "color": "Серый", "season": "Всесезонный", "weight": 420, "material": "Джинса", "delivery_time": 4}	57	2026-04-13 22:03:13.517571
38	Джинсы с высокой талией	19	1	Джинсы с высокой посадкой и прямым кроем	2999.00	["38_1.jpg", "38_2.jpg", "38_3.jpg"]	{"totalReviews": 15, "averageRating": 4.3, "criteriaAverages": {"quality": 4.4, "delivery": 4.1, "easeOfUse": 4.4}, "ratingDistribution": [7, 5, 2, 1, 0]}	{"size": "XS", "color": "Черный", "season": "Всесезонный", "weight": 390, "material": "Джинса", "delivery_time": 3}	38	2026-04-13 22:03:13.517571
40	Укороченные джинсы	19	1	Джинсы с укороченным кроем для летнего сезона	2499.00	["40_1.jpg", "40_2.jpg", "40_3.jpg"]	{"totalReviews": 12, "averageRating": 4.0, "criteriaAverages": {"quality": 4.0, "delivery": 3.9, "easeOfUse": 4.1}, "ratingDistribution": [5, 4, 2, 1, 0]}	{"size": "S", "color": "Белый", "season": "Лето", "weight": 350, "material": "Джинса", "delivery_time": 3}	28	2026-04-13 22:03:13.517571
41	Джинсы с вышивкой	19	1	Джинсы с декоративной вышивкой на карманах	3799.00	["41_1.jpg", "41_2.jpg", "41_3.jpg"]	{"totalReviews": 22, "averageRating": 4.7, "criteriaAverages": {"quality": 4.7, "delivery": 4.6, "easeOfUse": 4.8}, "ratingDistribution": [14, 6, 2, 0, 0]}	{"size": "M", "color": "Синий", "season": "Всесезонный", "weight": 410, "material": "Джинса", "delivery_time": 4}	49	2026-04-13 22:03:13.517571
9	Женские джинсы скинни	19	1	Облегающие джинсы с высокой посадкой	2799.00	["9_1.jpg", "9_2.jpg", "9_3.jpg"]	{"totalReviews": 1, "averageRating": 5, "criteriaAverages": {"quality": 2, "delivery": 3, "easeOfUse": 2}, "ratingDistribution": [1, 0, 0, 0, 0]}	{"size": "S", "color": "Синий", "season": "Всесезонный", "weight": 380, "material": "Джинса", "delivery_time": 3}	24	2026-04-13 22:03:13.517571
34	Мужской костюм ONYOLK	16	1	Классический костюм для официальных мероприятий	12999.00	["34_1.jpg", "34_2.jpg", "34_3.jpg"]	{"totalReviews": 1, "averageRating": 5, "criteriaAverages": {"quality": 5, "delivery": 5, "easeOfUse": 5}, "ratingDistribution": [1, 0, 0, 0, 0]}	{"size": "M", "color": "Синий", "season": "Всесезонный", "weight": 1800, "material": "Шерсть", "delivery_time": 5}	30	2026-04-13 22:03:13.517571
39	Джинсы клеш	19	1	Джинсы в стиле клеш для создания винтажного образа	3499.00	["39_1.jpg", "39_2.jpg", "39_3.jpg"]	{"totalReviews": 31, "averageRating": 4.6, "criteriaAverages": {"quality": 4.6, "delivery": 4.5, "easeOfUse": 4.7}, "ratingDistribution": [18, 8, 3, 2, 0]}	{"size": "L", "color": "Синий", "season": "Всесезонный", "weight": 450, "material": "Джинса", "delivery_time": 5}	65	2026-04-13 22:03:13.517571
57	Брюки стретч	15	7	Подходят под любую талию	1234.00	["57_1.jpg", "57_2.jpg", "57_3.jpg"]	{}	{}	0	2026-04-23 11:42:45.819567
1	Смартфон Apple iPhone 15	2	0	Новый iPhone с динамическим островом и камерой 48 МП	99999.00	["1_1.jpg", "1_2.jpg", "1_3.jpg"]	{"totalReviews": 3, "averageRating": 5, "criteriaAverages": {"quality": 3.6666666666666665, "delivery": 3.6666666666666665, "easeOfUse": 3.3333333333333335}, "ratingDistribution": [3, 0, 0, 0, 0]}	{"ram": 6, "color": "Синий", "weight": 171, "storage": 128, "processor": "Apple A16 Bionic", "screen_size": 6.1, "battery_life": 20, "delivery_time": 5}	11	2026-04-13 22:03:13.517571
12	Шоколадный батончик Mars	32	2	Классический шоколадный батончик с нугой и карамелью	89.00	["12_1.jpg", "12_2.jpg", "12_3.jpg"]	{"totalReviews": 4, "averageRating": 4.4, "criteriaAverages": {"quality": 4.3, "delivery": 4.3, "easeOfUse": 4.8}, "ratingDistribution": [17, 4, 1, 2, 4]}	{"weight": 51, "country": "Россия", "expiry_date": 270, "delivery_time": 1}	32	2026-04-13 22:03:13.517571
13	Спагетти Barilla	35	2	Итальянские спагетти из твердых сортов пшеницы	199.00	["13_1.jpg", "13_2.jpg", "13_3.jpg"]	{"totalReviews": 2, "averageRating": 4.7, "criteriaAverages": {"quality": 4.5, "delivery": 4.5, "easeOfUse": 5.0}, "ratingDistribution": [17, 4, 1, 2, 4]}	{"weight": 500, "country": "Италия", "expiry_date": 730, "delivery_time": 2}	32	2026-04-13 22:03:13.517571
14	Гречневая крупа Мистраль	36	2	Отборная гречневая крупа ядрица	149.00	["14_1.jpg", "14_2.jpg", "14_3.jpg"]	{"totalReviews": 3, "averageRating": 4.5, "criteriaAverages": {"quality": 4.7, "delivery": 4.3, "easeOfUse": 4.7}, "ratingDistribution": [17, 4, 1, 2, 4]}	{"weight": 800, "country": "Россия", "expiry_date": 365, "delivery_time": 1}	33	2026-04-13 22:03:13.517571
\.


--
-- Data for Name: reviews; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.reviews (id, product_id, user_id, rating, text, criteria_ratings, attachments, created_at) FROM stdin;
0	0	3	5	Отличный телефон! Камера просто супер, батарея держит долго. Очень доволен покупкой.	{"quality": 5, "delivery": 5, "easeOfUse": 5}	["review_0_1.jpg", "review_0_2.jpg"]	2024-01-15 10:30:00
1	0	4	4	Хороший смартфон, но цена завышена. Качество сборки на высоте.	{"quality": 4, "delivery": 4, "easeOfUse": 5}	[]	2024-01-20 14:22:00
2	0	5	5	Лучший Android телефон на рынке! Быстрая доставка, все отлично.	{"quality": 5, "delivery": 5, "easeOfUse": 5}	["review_2_1.jpg"]	2024-01-25 09:15:00
3	1	6	5	Идеальный телефон! iOS работает плавно, камера восхитительна.	{"quality": 5, "delivery": 5, "easeOfUse": 5}	["review_3_1.jpg", "review_3_2.jpg", "review_3_3.jpg"]	2024-02-01 16:45:00
4	1	3	5	Перешел с Android на iOS - не пожалел. Отличное качество!	{"quality": 5, "delivery": 5, "easeOfUse": 4}	[]	2024-02-05 11:20:00
5	2	4	4	Хороший чехол, плотно сидит. Защищает от царапин.	{"quality": 4, "delivery": 4, "easeOfUse": 5}	[]	2024-02-10 13:10:00
8	12	3	5	Вкусный шоколад, как в детстве! Быстрая доставка.	{"quality": 5, "delivery": 5, "easeOfUse": 5}	[]	2024-02-18 12:00:00
9	12	4	4	Хороший шоколад по доступной цене. Рекомендую.	{"quality": 4, "delivery": 4, "easeOfUse": 5}	[]	2024-02-20 14:20:00
10	15	4	4	Хороший телефон за свои деньги. Батарея держит долго, экран яркий.	{"quality": 4, "delivery": 4, "easeOfUse": 4}	["review_10_1.jpg"]	2024-02-22 11:30:00
11	15	5	5	Отличное соотношение цены и качества! Рекомендую всем.	{"quality": 5, "delivery": 5, "easeOfUse": 5}	[]	2024-02-25 14:15:00
12	16	6	5	Лучшая камера среди всех смартфонов! Чистый Android - это удовольствие.	{"quality": 5, "delivery": 5, "easeOfUse": 4}	["review_12_1.jpg", "review_12_2.jpg"]	2024-02-28 09:45:00
13	17	3	4	Качественный кожаный чехол. Удобно носить карты.	{"quality": 4, "delivery": 4, "easeOfUse": 5}	[]	2024-03-01 16:20:00
16	19	6	5	Идеальный ноутбук для работы! M2 chip просто летает.	{"quality": 5, "delivery": 5, "easeOfUse": 5}	["review_16_1.jpg", "review_16_2.jpg", "review_16_3.jpg"]	2024-03-08 10:15:00
17	19	3	5	Перешел с Windows на Mac - не пожалел ни секунды. Качество сборки превосходное.	{"quality": 5, "delivery": 4, "easeOfUse": 5}	[]	2024-03-10 14:40:00
18	19	4	5	Батарея держит целый день работы. Очень легкий и тонкий.	{"quality": 5, "delivery": 5, "easeOfUse": 5}	[]	2024-03-12 11:25:00
19	20	5	4	Отличный игровой монитор. Изогнутый экран добавляет иммерсивности.	{"quality": 4, "delivery": 4, "easeOfUse": 5}	["review_19_1.jpg"]	2024-03-15 13:50:00
20	20	6	5	165 Гц - это небо и земля после 60 Гц. Игры выглядят потрясающе.	{"quality": 5, "delivery": 5, "easeOfUse": 4}	[]	2024-03-18 16:05:00
31	27	5	5	Удобные брюки, идеально для повседневной носки. Качество ткани отличное.	{"quality": 5, "delivery": 5, "easeOfUse": 5}	["review_31_1.jpg"]	2024-04-15 12:20:00
32	27	6	4	Хорошие брюки, но немного длинные. Пришлось укорачивать.	{"quality": 4, "delivery": 4, "easeOfUse": 4}	[]	2024-04-18 09:45:00
33	28	3	5	Отличный костюм для работы. Сидит идеально, качество пошива на уровне.	{"quality": 5, "delivery": 5, "easeOfUse": 4}	["review_33_1.jpg", "review_33_2.jpg"]	2024-04-20 14:10:00
34	28	4	4	Хороший костюм, но доставка задержалась на пару дней.	{"quality": 4, "delivery": 3, "easeOfUse": 5}	[]	2024-04-22 11:35:00
35	28	5	5	Носил на свадьбу - выглядел отлично! Ткань качественная.	{"quality": 5, "delivery": 5, "easeOfUse": 4}	[]	2024-04-25 16:00:00
36	29	6	5	Шикарный костюм! Жилетка отлично дополняет образ.	{"quality": 5, "delivery": 5, "easeOfUse": 4}	["review_36_1.jpg", "review_36_2.jpg", "review_36_3.jpg"]	2024-04-28 13:25:00
37	29	3	5	Идеальный костюм для важных мероприятий. Качество превосходное.	{"quality": 5, "delivery": 5, "easeOfUse": 5}	[]	2024-04-30 10:50:00
42	1	0	5	плохо!	{"quality": 1, "delivery": 1, "easeOfUse": 1}	[]	2026-04-23 08:43:35.436258
43	9	0	5	нормас	{"quality": 2, "delivery": 3, "easeOfUse": 2}	[]	2026-04-23 08:44:28.088841
44	0	7	5	Отзыв на товар: понравился	{"quality": 2, "delivery": 2, "easeOfUse": 2}	[]	2026-04-23 11:46:32.424825
\.


--
-- Data for Name: specifications; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.specifications (id, name, display_name, category_ids, type, unit, "values") FROM stdin;
2	delivery_time	Срок доставки	\N	numerical	дней	\N
3	battery_life	Время работы от аккумулятора	[0, 2, 5, 6, 7]	numerical	часов	\N
4	screen_size	Размер экрана	[2, 3, 5, 6, 7]	numerical	дюймов	\N
5	storage	Объем памяти	[2, 5, 6]	numerical	ГБ	\N
6	ram	Оперативная память	[2, 5, 6]	numerical	ГБ	\N
7	processor	Процессор	[2, 5, 6]	categorical	\N	["Intel Core i3", "Intel Core i5", "Intel Core i7", "Intel Core i9", "AMD Ryzen 3", "AMD Ryzen 5", "AMD Ryzen 7"]
8	color	Цвет	[0, 2, 3, 5, 6, 7, 13, 15, 16, 18, 19, 20]	categorical	\N	["Черный", "Белый", "Синий", "Красный", "Серый", "Золотой", "Серебряный"]
9	size	Размер	[2, 3, 5, 6, 7, 14, 15, 16, 18, 19, 20]	categorical	\N	["XS", "S", "M", "L", "XL", "XXL"]
10	material	Материал	[14, 15, 16, 18, 19, 20]	categorical	\N	["Хлопок", "Полиэстер", "Шерсть", "Лен", "Джинса", "Шелк"]
11	season	Сезон	[13, 14, 15, 16, 18, 19, 20]	categorical	\N	["Лето", "Зима", "Весна/Осень", "Всесезонный"]
12	weight_food	Вес	[25, 30, 31, 32, 34, 35, 36]	numerical	г	\N
13	country	Страна производства	[0, 1, 2, 3, 5, 6, 7, 13, 14, 15, 16, 18, 19, 20, 25, 30, 31, 32, 34, 35, 36]	categorical	\N	["Россия", "Китай", "Турция", "Италия", "Германия"]
14	expiry_date	Срок годности	[25, 30, 31, 32, 34, 35, 36]	numerical	дней	\N
\.


--
-- Data for Name: user_sessions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.user_sessions (id, user_id, session_token, expires_at, created_at) FROM stdin;
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.users (id, username, password, email, photo, last_viewed_product_ids, last_viewed_category_ids, favourite_product_ids, seller_product_ids, bought_product_ids, reviewed_product_ids, cart) FROM stdin;
1	fashion_shop	12345q!	fashion@example.com	user_0.jpg	{1,2,3}	{4,8,12,17,24}	{1,3,5,7,9}	{11,12,13,14,15,16,17,18,19,20}	{21,22,23,24}	{21,23}	[]
2	food_market	12345q!	food@example.com	user_0.jpg	{1,2,3}	{4,8,12,17,24}	{1,3,5,7,9}	{21,22,23,24,25,26,27,28,29,30}	{11,12,13,14}	{11,13}	[]
3	alex_ivanov	12345q!	alex@example.com	user_0.jpg	{1,2,3}	{4,8,12,17,24}	{1,3,5,7,9}	{31,32,33,34,35,36,37,38,39,40}	{11,12,13,14}	{11,13}	[]
4	maria_petrova	12345q!	maria@example.com	user_0.jpg	{1,2,3}	{4,8,12,17,24}	{1,3,5,7,9}	{41,42,43,44,45,46,47,48,49,50}	{11,12,13,14}	{11,13}	[]
5	dmitry_sidorov	12345q!	dmitry@example.com	user_0.jpg	{1,2,3}	{4,8,12,17,24}	{1,3,5,7,9}	{51,52,53,54,55,56,57,58,59,60}	{11,12,13,14}	{11,13}	[]
6	olga_kuznetsova	12345q!	olga@example.com	user_0.jpg	{1,2,3}	{4,8,12,17,24}	{1,3,5,7,9}	{61,62,63,64,65,66,67,68,69,70}	{11,12,13,14}	{11,13}	[]
0	tech	12345q!	tech@example.com	user_0.jpg	{4,2,1,3}	{4,8,12,17,24}	{1,3,5,7,9}	{1,2,3,4,5,6,7,8,9,10,NULL,43,44,45,46,47,48,49,50,51,52,53,54,58}	{11,12,13,14,2,1,9,9,9,9,9,4,4,4,34,58}	{11,13,1,9,58}	[]
7	technology123	12345q!	oficerov58@gmail.com	user_7.jpg	{2,0,12,57,56,55,24,27,21}	{}	{0}	{55,56,57}	{0,0,0,0,12}	{0}	[]
\.


--
-- Name: categories_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.categories_id_seq', 1, false);


--
-- Name: products_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.products_id_seq', 58, true);


--
-- Name: reviews_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.reviews_id_seq', 47, true);


--
-- Name: specifications_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.specifications_id_seq', 1, false);


--
-- Name: user_sessions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.user_sessions_id_seq', 1, false);


--
-- Name: users_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.users_id_seq', 7, true);


--
-- Name: categories categories_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.categories
    ADD CONSTRAINT categories_pkey PRIMARY KEY (id);


--
-- Name: categories categories_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.categories
    ADD CONSTRAINT categories_slug_key UNIQUE (slug);


--
-- Name: products products_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_pkey PRIMARY KEY (id);


--
-- Name: reviews reviews_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT reviews_pkey PRIMARY KEY (id);


--
-- Name: specifications specifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.specifications
    ADD CONSTRAINT specifications_pkey PRIMARY KEY (id);


--
-- Name: specifications specifications_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.specifications
    ADD CONSTRAINT specifications_slug_key UNIQUE (display_name);


--
-- Name: user_sessions user_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_sessions
    ADD CONSTRAINT user_sessions_pkey PRIMARY KEY (id);


--
-- Name: user_sessions user_sessions_session_token_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_sessions
    ADD CONSTRAINT user_sessions_session_token_key UNIQUE (session_token);


--
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: categories categories_parentid_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.categories
    ADD CONSTRAINT categories_parentid_fkey FOREIGN KEY (parent_id) REFERENCES public.categories(id) ON DELETE CASCADE;


--
-- Name: products products_category_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.categories(id) ON DELETE CASCADE;


--
-- Name: products products_seller_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_seller_id_fkey FOREIGN KEY (seller_id) REFERENCES public.users(id);


--
-- Name: reviews reviews_product_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT reviews_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE CASCADE;


--
-- Name: reviews reviews_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT reviews_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: user_sessions user_sessions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_sessions
    ADD CONSTRAINT user_sessions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

