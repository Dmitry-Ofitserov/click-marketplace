class Footer extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
    }

    connectedCallback() {
        this.shadowRoot.innerHTML = `
            <style>
                footer {
                    background: var(--bg-light);
                    border-top: 1px solid var(--border);
                    padding: 48px 0 24px 0;
                    margin-top: 300px;
                }
                
                .footer-container {
                    max-width: 1200px;
                    margin: 0 auto;
                    padding: 0 20px;
                }
                
                .footer-content {
                    display: grid;
                    grid-template-columns: 2fr 1fr 1fr 1fr;
                    gap: 40px;
                    margin-bottom: 40px;
                }
                
                @media (max-width: 768px) {
                    .footer-content {
                        grid-template-columns: 1fr;
                        gap: 32px;
                    }
                }
                
                .footer-section-title {
                    font: var(--font-subheading);
                    color: var(--text);
                    margin-bottom: 16px;
                }
                
                .footer-logo {
                    font: var(--font-heading);
                    color: var(--primary);
                    font-weight: 700;
                    margin-bottom: 16px;
                    display: block;
                }
                
                .footer-description {
                    font: var(--font-content);
                    color: var(--text-muted);
                    line-height: 1.6;
                    margin-bottom: 16px;
                }
                
                .footer-links {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                }
                
                .footer-link {
                    text-decoration: none;
                    color: var(--text);
                    font: var(--font-content);
                    transition: color 0.2s ease;
                }
                
                .footer-link:hover {
                    color: var(--primary);
                }
                
                .contact-info {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                }
                
                .contact-item {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    color: var(--text);
                    font: var(--font-content);
                }
                
                .contact-icon {
                    width: 20px;
                    text-align: center;
                }
                
                .social-links {
                    display: flex;
                    gap: 16px;
                    margin-top: 16px;
                }
                
                .social-link {
                    width: 36px;
                    height: 36px;
                    border-radius: 50%;
                    background: var(--bg-light);
                    border: 1px solid var(--border);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    text-decoration: none;
                    color: var(--text);
                    transition: all 0.2s ease;
                }
                
                .social-link:hover {
                    background: var(--primary);
                    color: white;
                    border-color: var(--primary);
                }
                
                .footer-bottom {
                    border-top: 1px solid var(--border);
                    padding-top: 24px;
                    text-align: center;
                }
                
                .footer-copyright {
                    color: var(--text-muted);
                    font: var(--font-muted);
                }
            </style>
            <footer>
                <div class="footer-container">
                    <div class="footer-content">
                        <!-- Company Info -->
                        <div class="footer-section">
                            <div class="footer-logo">Покупки в один тык!</div>
                            <p class="footer-description">
                                Самый удобный маркетплейс для покупок. 
                                Мы работаем 24/7, чтобы вы могли найти 
                                всё, что нужно.
                            </p>
                            <div class="social-links">
                                <a href="#" class="social-link">VK</a>
                                <a href="#" class="social-link">TG</a>
                                <a href="#" class="social-link">YT</a>
                            </div>
                        </div>
                        
                        <!-- Quick Links -->
                        <div class="footer-section">
                            <p class="footer-section-title">Быстрые ссылки</p>
                            <div class="footer-links">
                                <a href="home.html" class="footer-link">Главная</a>
                                <a href="catalog.html" class="footer-link">Каталог</a>
                                <a href="cart.html" class="footer-link">Корзина</a>
                                <a href="account.html" class="footer-link">Личный кабинет</a>
                                <a href="info.html" class="footer-link">Правовая информация</a>
                            </div>
                        </div>
                        
                        <!-- Categories -->
                        <div class="footer-section">
                            <p class="footer-section-title">Категории</p>
                            <div class="footer-links">
                                <a href="search.html?category=0" class="footer-link">Электроника</a>
                                <a href="search.html?category=13" class="footer-link">Одежда</a>
                                <a href="search.html?category=25" class="footer-link">Продукты</a>
                                <a href="catalog.html" class="footer-link">Все категории</a>
                            </div>
                        </div>
                        
                        <!-- Contact Info -->
                        <div class="footer-section">
                            <p class="footer-section-title">Контакты</p>
                            <div class="contact-info">
                                <div class="contact-item">
                                    <span class="contact-icon">📍</span>
                                    <span>ул. Пушкина, д. 42, Москва</span>
                                </div>
                                <div class="contact-item">
                                    <span class="contact-icon">📞</span>
                                    <span>+7 (800) 555-35-35</span>
                                </div>
                                <div class="contact-item">
                                    <span class="contact-icon">✉️</span>
                                    <span>support@pokupki.tik</span>
                                </div>
                                <div class="contact-item">
                                    <span class="contact-icon">🕒</span>
                                    <span>Круглосуточно</span>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div class="footer-bottom">
                        <div class="footer-copyright">
                            © ${new Date().getFullYear()} ООО "Покупки в один тык". Все права защищены.<br>
                            ИНН 1234567890, ОГРН 1234567890123
                        </div>
                    </div>
                </div>
            </footer>
        `;
    }
}

customElements.define('footer-component', Footer);