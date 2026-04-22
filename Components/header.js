class Header extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
    }

    getCurrentUser() {
        const userData = sessionStorage.getItem('currentUser');
        if (!userData) return null;
        try {
            const user = JSON.parse(userData);
            // Return only if user has a username (or name)
            if (user && (user.username || user.name)) return user;
            return null;
        } catch (e) {
            return null;
        }
    }

    async updateCartBadge() {
        const user = this.getCurrentUser();
        const badge = this.shadowRoot.getElementById('cart-badge');
        if (!badge) return;

        if (!user) {
            badge.textContent = '0';
            badge.style.backgroundColor = 'gray'; // optional: gray for empty
            return;
        }
        try {
            const response = await fetch(`http://localhost:3000/api/users/${user.id}/cart/count`);
            if (!response.ok) throw new Error();
            const { count } = await response.json();
            badge.textContent = count > 99 ? '99+' : count;
            badge.style.backgroundColor = count > 0 ? 'red' : 'gray'; // red only when >0
        } catch (err) {
            console.error('Failed to update cart badge', err);
            badge.textContent = '?';
        }
    }

    connectedCallback() {
        const currentPage = window.location.pathname.split('/').pop() + window.location.search;

        if (currentPage.includes('product') ||
            currentPage.includes('search') ||
            currentPage.includes('index')) {
            localStorage.setItem('lastPage', currentPage);
        }

        const lastPage = localStorage.getItem('lastPage') || 'index.html';

        const currentUser = this.getCurrentUser();
        const userName = currentUser ? (currentUser.username || currentUser.name) : null;
        const accountLabel = userName ? userName.slice(0, 6) : 'Гость';
        const accountHref = currentUser ? 'account.html' : 'login.html';

        const currentPath = window.location.pathname;
        const isHomePage = currentPath.includes('index.html') || currentPath === '/' || currentPath.includes('index.html');
        const isCatalogPage = currentPath.includes('catalog.html');
        const isCartPage = currentPath.includes('cart.html');
        const isAccountPage = currentPath.includes('account.html') || currentPath.includes('user.html');
        const isProductPage = currentPath.includes('product.html');
        const isSearchPage = currentPath.includes('search.html');

        const getButtonClass = (isActive) => {
            return isActive ? 'interactable-element' : 'interactable-element-hover';
        };

        this.shadowRoot.innerHTML = `
            <style>
                * {
                    font-family: Arial, sans-serif;
                    box-sizing: border-box;
                }
                nav {
                    height: 40px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }


                a {
                    border-radius: 5px;
                }

                ul {
                    padding: 0;
                    margin: 0;
                    width: 100%;
                    list-style: none;
                }

                :host {
                    position: sticky;
                    top: 0;
                    z-index: 1000;
                    background: white;
                    display: block;
                }

                header {
                    margin: 0 auto;
                    padding: 10px;
                    display: flex;
                    justify-content: space-between;
                    border-radius: 0 0px 15px 15px;
                }

                .logo-container {
                    width: 180px;
                    display: flex;
                    justify-content: space-between;
                }

                .logo-container span {
                    width: 100px;
                    height: 40px;
                    display: inline-block;
                    text-align: center;
                    line-height: 20px;
                    color: var(--primary);
                    font-weight: 800;
                    color: #39A7ECff;
                    margin-left: 10px;
                }

                .logo-link {
                    display: inline-block;
                    transition: filter 0.2s ease;
                }

                .logo-link:hover svg {
                    filter: brightness(1.1) saturate(1.2);
                    transition: filter 0.2s ease;
                }

                /* Optional: Add scale effect too */
                .logo-link:hover {
                    transform: scale(1.05);
                    transition: transform 0.2s ease;
                }

                .search-bar {
                    flex: 1;
                    max-width: 500px;
                    margin: 0 20px;
                    display: flex;
                    height: full;
                    align-items: center;
                    border-radius: 20px;
                }

                .search-bar form {
                    display: flex;
                    width: 100%;
                    height: 100%;
                    transition: all 0.1s ease;
                }

                .search-bar input {
                    flex: 1;
                    height: 100%;
                    padding: 0 15px;
                    border: none;
                    border-radius: 20px 0 0 20px;
                    font-size: 14px;
                    outline: none;
                    box-sizing: border-box;
                    transition: all 0.3s ease;
                }

                .search-bar form:focus-within {
                    border-color: #007bff;
                    box-shadow: 0 0 0 2px rgba(0, 123, 255, 0.25);
                }

                .search-bar button {
                    height: 100%;
                    padding: 0 13px 0 10px;
                    background: #007bff;
                    color: white;
                    color: white;
                    border: none;
                    border-radius: 10px 20px 20px 10px;
                    cursor: pointer;
                    transition: background-color 0.1s ease;
                }

                .search-bar button:hover {
                    background: var(--primary);
                }
                
                .nav-links {
                    width: 240px;
                }
                
                .nav-buttons {
                    display: flex;
                    justify-content: space-evenly;
                }

                .nav-button-element {
                    width: 60px;
                    padding: 3px;
                    border-radius: 8px;
                    box-sizing: border-box;
                    transition: all 0.1s ease;
                }

                .nav-button { 
                    display: flex; 
                    flex-direction: column; 
                    align-items: center; 
                    text-decoration: none;
                }

                .font-heading {
                    font: var(--font-heading);
                    color: var(--text);
                }

                .font-subheading {
                    font: var(--font-subheading);
                    color: var(--text);
                }

                .font-content {
                    font: var(--font-content);
                    color: var(--text)
                }

                .font-muted {
                    font: var(--font-muted);
                    color: var(--text-muted);
                }

                .common-container {
                    background: var(--gradient);
                    font: var(--font-content);
                    color: var(--text);
                    box-shadow: var(--shadow-s);
                }

                .common-element {
                    background: var(--bg-light);
                    font: var(--font-content);
                    color: var(--text);
                    transition: all 0.2s ease-in-out;
                    border: solid 1px var(--border);

                    &:hover {
                        box-shadow: var(--shadow-s);
                    }
                }

                .interactable-element {
                    background: var(--bg-light);
                    font: var(--font-content);
                    color: var(--text);
                    box-shadow: var(--shadow-s);
                    transition: all 0.2s ease-in-out;

                    &:hover {
                        box-shadow: var(--shadow-m);
                    }
                }

                .interactable-element-hover:hover {
                    background: var(--bg-light);
                    font: var(--font-content);
                    color: var(--text);
                    box-shadow: var(--shadow-s);
                    transition: all 0.2s ease-in-out;
                    box-shadow: var(--shadow-m);
                }

                .primary-element {
                    background: var(--gradient-pk);
                    font: var(--font-content);
                    color: var(--text-primary);
                    box-shadow: var(--shadow-s);
                    transition: all 0.2s ease-in-out;
                    border: solid 1px var(--border-pk);
                    border-top: solid 1px var(--highlight-pk);

                    &:hover {
                        background: var(--gradient-pk-light);
                        box-shadow: var(--shadow-m);
                        transform: translateY(-2px);
                    }
                }

            </style>
            <header class="common-container">
                <div class="logo-container">
                    <a href="index.html" class="logo-link">
                        <svg width="75" height="40" viewBox="0 0 620 316" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M128.077 11.6189L123.331 0.0361294L336.38 220.777L205.249 199.882L126.62 306.756L123.307 0L128.077 11.6189Z" fill="url(#paint0_linear_0_1)"/>
                            <path d="M31 116.936L71.2451 61.1598C73.1249 58.5548 76.142 57.0113 79.3545 57.0113H91.0254C96.5481 57.0114 101.025 61.4945 101.025 67.0172C101.025 69.1178 100.364 71.1673 99.1348 72.8707L39.8535 155.028L101.098 232.808C104.514 237.147 103.767 243.435 99.4277 246.852L93.4111 251.589C89.072 255.006 82.7848 254.258 79.3682 249.919L31 188.492V240.011H0V57.0113H31V116.936Z" fill="#4096DD"/>
                            <path d="M547 117.936L587.245 62.1598C589.125 59.5548 592.142 58.0113 595.354 58.0113H607.025C612.548 58.0114 617.025 62.4945 617.025 68.0172C617.025 70.1178 616.364 72.1673 615.135 73.8707L555.854 156.028L617.098 233.808C620.514 238.147 619.767 244.435 615.428 247.852L609.411 252.589C605.072 256.006 598.785 255.258 595.368 250.919L547 189.492V241.011H516V58.0113H547V117.936Z" fill="#3DBCED"/>
                            <path d="M490.463 258.011H460.463V116.084L377.614 265.293L349.5 315.925V58.0113C364.471 58.0113 379.441 58.011 379.5 58.0113V200.096L462.349 50.8893L490.463 0.256466V258.011Z" fill="#39A7EC"/>
                            <defs>
                            <linearGradient id="paint0_linear_0_1" x1="113.624" y1="-12.0053" x2="221.73" y2="250.59" gradientUnits="userSpaceOnUse">
                            <stop stop-color="#59F4D3"/>
                            <stop offset="0.509643" stop-color="#36ADF3"/>
                            <stop offset="1" stop-color="#604490"/>
                            </linearGradient>
                            </defs>
                        </svg>
                    </a>
                    <span class="font-subheading">
                        Покупки в один тык!
                    </span>

                </div>

                <div class="search-bar interactable-element">
                    <form action="search.html" method="GET">
                        <input type="search" name="q" placeholder="Искать...">
                        <button type="submit">
                            <svg width="18" height="18" viewBox="0 0 90 98" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M13.9668 9.63232C30.7386 -4.74567 55.9899 -2.80525 70.3682 13.9663C82.9632 28.658 83.036 49.8562 71.5869 64.5532L71.5879 64.5542C71.5857 64.5561 71.5832 64.5582 71.5811 64.5601C71.3587 64.8453 71.1314 65.1275 70.9004 65.4077C70.3589 66.4122 70.4238 67.673 71.1387 68.6274L71.1328 68.6323L88.7061 89.1313C90.1439 90.8085 89.9496 93.3332 88.2725 94.771L86.7539 96.0728C85.0768 97.5104 82.5521 97.317 81.1143 95.6401L63.54 75.1401L63.5342 75.146C62.7002 74.294 61.4639 74.0378 60.3887 74.4194C60.0758 74.6053 59.7619 74.7879 59.4453 74.9644C59.4437 74.9657 59.442 74.9669 59.4404 74.9683L59.4395 74.9673C43.166 84.0365 22.2278 80.7262 9.63281 66.0347C-4.7455 49.2629 -2.80502 24.0106 13.9668 9.63232ZM62.7764 20.4751C51.9926 7.89624 33.0535 6.44039 20.4746 17.2241C7.89582 28.0078 6.44098 46.947 17.2246 59.5259C28.0083 72.1047 46.9475 73.5605 59.5264 62.7769C72.1052 51.9931 73.56 33.054 62.7764 20.4751Z" fill="white"/>
                            </svg>
                        </button>
                    </form>
                </div>

                <nav class="nav-links">
                    <ul class="nav-buttons">
                        <li class="nav-button-element ${getButtonClass(isHomePage || isProductPage || isSearchPage)}">
                            <a href="${lastPage}" class="nav-button" title="Вернуться к просмотру товаров">
                                <svg xmlns="http://www.w3.org/2000/svg" height="22px" viewBox="0 -960 960 960" width="22px" fill="#000000ff"><path d="M200-80q-33 0-56.5-23.5T120-160v-480q0-33 23.5-56.5T200-720h80q0-83 58.5-141.5T480-920q83 0 141.5 58.5T680-720h80q33 0 56.5 23.5T840-640v480q0 33-23.5 56.5T760-80H200Zm0-80h560v-480H200v480Zm280-240q83 0 141.5-58.5T680-600h-80q0 50-35 85t-85 35q-50 0-85-35t-35-85h-80q0 83 58.5 141.5T480-400ZM360-720h240q0-50-35-85t-85-35q-50 0-85 35t-35 85ZM200-160v-480 480Z"/></svg>
                                <span class="nav-label font-content">Товары</span>
                            </a>
                        </li>
                        <li class="nav-button-element ${getButtonClass(isCatalogPage)}">
                        <a href="catalog.html" class="nav-button">
                            <a href="catalog.html" class="nav-button">
                                <svg width="22" height="22" viewBox="0 0 84 104" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <path d="M51.3809 0.0322266C51.4204 0.0303697 51.46 0.0263672 51.5 0.0263672C52.7792 0.0263672 53.8323 0.987299 53.9805 2.22656H54V14.7266H74L74.5146 14.7393C79.7983 15.0071 84 19.3763 84 24.7266V93.7266C84 99.0768 79.7983 103.446 74.5146 103.714L74 103.727H10C4.64975 103.727 0.280544 99.5249 0.0126953 94.2412L0 93.7266V24.7266C0 19.8293 3.52079 15.7568 8.16895 14.8965L50.1631 0.415039C50.4859 0.210197 50.8582 0.0764389 51.2588 0.0380859L51.3701 0L51.3809 0.0322266ZM10 19.7266C7.23857 19.7266 5 21.9651 5 24.7266V93.7266C5 96.488 7.23858 98.7266 10 98.7266H74C76.7614 98.7266 79 96.488 79 93.7266V24.7266C79 21.9651 76.7614 19.7266 74 19.7266H10ZM63 76.7266C64.6569 76.7266 66 78.0697 66 79.7266C66 81.3834 64.6569 82.7266 63 82.7266H23C21.3431 82.7266 20 81.3834 20 79.7266C20 78.0697 21.3431 76.7266 23 76.7266H63ZM63 57.7266C64.6569 57.7266 66 59.0697 66 60.7266C66 62.3834 64.6569 63.7266 63 63.7266H23C21.3431 63.7266 20 62.3834 20 60.7266C20 59.0697 21.3431 57.7266 23 57.7266H63ZM63 38.7266C64.6569 38.7266 66 40.0697 66 41.7266C66 43.3834 64.6569 44.7266 63 44.7266H23C21.3431 44.7266 20 43.3834 20 41.7266C20 40.0697 21.3431 38.7266 23 38.7266H63ZM24 14.7266H49V6.10547L24 14.7266Z" fill="black"/>
                                </svg>
                                <span class="nav-label font-content">Каталог</span>
                            </a>
                        </li>
                        <li class="nav-button-element ${getButtonClass(isCartPage)}" style="position: relative;">
                            <a href="cart.html" class="nav-button">
                                <svg width="22" height="22" viewBox="0 0 32 32">
                                    <path class="cls-1" d="M29.74 8.32A1 1 0 0 0 29 8H13a1 1 0 0 0 0 2h14.91l-.81 9.48a1.87 1.87 0 0 1-2 1.52H12.88a1.87 1.87 0 0 1-2-1.52L10 8.92v-.16L9.33 6.2A3.89 3.89 0 0 0 7 3.52L3.37 2.07a1 1 0 0 0-.74 1.86l3.62 1.45a1.89 1.89 0 0 1 1.14 1.3L8 9.16l.9 10.49a3.87 3.87 0 0 0 4 3.35h.1v2.18a3 3 0 1 0 2 0V23h8v2.18a3 3 0 1 0 2 0V23h.12a3.87 3.87 0 0 0 4-3.35L30 9.08a1 1 0 0 0-.26-.76zM14 29a1 1 0 1 1 1-1 1 1 0 0 1-1 1zm10 0a1 1 0 1 1 1-1 1 1 0 0 1-1 1z"/>
                                    <path class="cls-1" d="M15 18v-5a1 1 0 0 0-2 0v5a1 1 0 0 0 2 0zM20 18v-5a1 1 0 0 0-2 0v5a1 1 0 0 0 2 0zM25 18v-5a1 1 0 0 0-2 0v5a1 1 0 0 0 2 0z"/>
                                </svg>
                                <span class="nav-label font-content">Корзина</span>
                            </a>
                            <span id="cart-badge" style="
                                position: absolute;
                                top: -5px;
                                right: -5px;
                                background-color: red;
                                color: white;
                                border-radius: 50%;
                                padding: 2px 6px;
                                font-size: 10px;
                                font-weight: bold;
                            ">0</span>
                        </li>
                        <li class="nav-button-element ${getButtonClass(isAccountPage)}">
                            <a href="${accountHref}" class="nav-button" id="account-link">
                                <svg width="22" height="22" viewBox="0 0 32 32" style="enable-background:new 0 0 32 32" xml:space="preserve">
                                    <path d="M16 14c-3.86 0-7-3.14-7-7s3.14-7 7-7 7 3.14 7 7-3.14 7-7 7zm0-12c-2.757 0-5 2.243-5 5s2.243 5 5 5 5-2.243 5-5-2.243-5-5-5zM27 32a1 1 0 0 1-1-1v-6.115a6.95 6.95 0 0 0-6.942-6.943h-6.116A6.95 6.95 0 0 0 6 24.885V31a1 1 0 1 1-2 0v-6.115c0-4.93 4.012-8.943 8.942-8.943h6.116c4.93 0 8.942 4.012 8.942 8.943V31a1 1 0 0 1-1 1z"/>
                                </svg>
                                <span class="nav-label font-content">${accountLabel}</span>
                            </a>
                        </li>
                    </ul>
                </nav>
            </header>
        `;
        this.updateCartBadge();
    }
}

window.headerComponent = document.querySelector('header-component');
if (window.headerComponent) {
    window.updateCartBadge = () => window.headerComponent.updateCartBadge();
}

customElements.define('header-component', Header);


