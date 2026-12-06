# Клик — маркетплейс товаров

Учебный проект маркетплейса «Покупки в один клик»: витрина товаров с деревом категорий, карточками товара, отзывами, корзиной и личным кабинетом покупателя и продавца. Фронтенд написан на чистом JavaScript (ES-модули и Web Components, без фреймворков), бэкенд — Node.js + Express с PostgreSQL, деплой — Docker Compose одной командой.

![Главная страница](screenshots/01-home.png)

## Возможности

**Покупатель**
- Каталог с иерархией категорий (рекурсивный CTE в PostgreSQL), раскрытие подкатегорий
- Карточка товара: галерея изображений, характеристики, цена, счётчик количества
- Отзывы: оценка по критериям (доставка, удобство, цена/качество), распределение звёзд, публикация и удаление своих отзывов
- Поиск по названию с фильтрами: категория, диапазон цены, срок доставки, характеристики (ОЗУ, диагональ экрана, цвет, размер и др.)
- Корзина: изменение количества, удаление, покупка всех товаров одним заказом
- Личный кабинет: избранное, купленные товары, последние просмотренные
- Регистрация и вход, сессии с токенами и сроком действия

**Продавец**
- Добавление товара с выбором категории и динамическими характеристиками
- Загрузка до 5 изображений товара (drag-and-drop)
- Управление своими товарами в профиле

**Профиль**
- Редактирование имени и загрузка аватара

## Технологии

| Слой | Технологии |
|---|---|
| Фронтенд | HTML5, CSS3, JavaScript (ES-модули, Web Components), Fetch API |
| Бэкенд | Node.js, Express 5, REST API |
| База данных | PostgreSQL 17 (рекурсивные запросы, JSONB) |
| Файлы | multer — загрузка изображений товаров и аватаров |
| Деплой | Docker, docker compose |

## Быстрый старт (Docker)

Требуется только Docker. Команда поднимает PostgreSQL с автоматически загруженной схемой и данными (`db/init.sql`) и сервер приложений:

```bash
docker compose up -d --build
```

Приложение будет доступно на http://localhost:3000.

Полный пересбор с чистой базой:

```bash
docker compose down -v && docker compose up -d --build
```

## Локальный запуск

1. PostgreSQL 17 (пользователь `postgres`, пароль `12345`, порт `5432`)
2. Создать базу и загрузить данные:

   ```bash
   psql -U postgres -c "CREATE DATABASE Marketplace"
   psql -U postgres -d Marketplace -f db/init.sql
   ```

3. Установить зависимости и запустить сервер:

   ```bash
   npm install
   node js/server.js
   ```

4. Открыть http://localhost:3000

Тестовый аккаунт: логин `tech`, пароль `12345q!`.

Параметры подключения к БД читаются из переменных окружения `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE` (значения по умолчанию — локальные).

## Скриншоты

| Страница | Скриншот |
|---|---|
| Главная | ![Главная](screenshots/01-home.png) |
| Каталог по категории | ![Каталог](screenshots/02-catalog.png) |
| Карточка товара | ![Товар](screenshots/03-product.png) |
| Поиск с фильтрами | ![Поиск](screenshots/04-search.png) |
| Вход и регистрация | ![Вход](screenshots/05-login.png) |
| Корзина | ![Корзина](screenshots/06-cart.png) |
| Личный кабинет | ![Профиль](screenshots/07-account.png) |
| Редактирование профиля | ![Профиль](screenshots/08-editProfile.png) |
| Добавление товара | ![Новый товар](screenshots/09-addProduct.png) |
| Правовая информация | ![Инфо](screenshots/10-info.png) |

## Структура проекта

```
├── index.html            # Главная страница
├── catalog.html          # Каталог
├── product.html          # Карточка товара (?id=)
├── search.html           # Поиск и фильтры (?q=)
├── cart.html             # Корзина
├── login.html            # Вход / регистрация
├── account.html          # Личный кабинет
├── editProfile.html      # Редактирование профиля
├── addProduct.html       # Добавление товара
├── info.html             # Правовая информация
├── Components/           # Web Components: шапка и подвал
├── css/                  # Стили страниц
├── js/
│   ├── server.js         # Express-сервер: REST API + раздача статики
│   ├── database.js       # API-клиент фронтенда
│   └── *.js              # Логика страниц
├── images/               # Изображения товаров и аватары
├── db/init.sql           # Дамп БД для инициализации в Docker
├── Dockerfile
└── docker-compose.yml
```

## API

Сервер отдаёт статику и REST API на `/api`:

- `GET/POST/PUT/DELETE /api/products` — товары, поиск `/api/products/search`, постраничная выдача `/api/products/page`
- `GET/POST/PUT/DELETE /api/categories`, `GET /api/categories/:id/descendants` — дерево категорий
- `GET/POST/PUT/DELETE /api/users`, `POST /api/login` — пользователи и авторизация
- `GET/POST/PUT/DELETE /api/reviews` — отзывы
- `GET/POST/DELETE /api/sessions` — сессии
- `POST /api/products/:id/upload`, `POST /api/users/:id/upload` — загрузка изображений
