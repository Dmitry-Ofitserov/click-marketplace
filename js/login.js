import { db } from './database.js';

function setCurrentUser(user) {
    sessionStorage.setItem('currentUser', JSON.stringify(user));
}

function setupTabs() {
    document.querySelectorAll('.multi-tab-login__tab').forEach(button => {
        button.addEventListener('click', () => {
            const tabs = document.querySelectorAll('.multi-tab-login__tab');
            const tabNumber = button.dataset.tab;
            const multiTabLogin = document.querySelector('.multi-tab-login');
            const forms = document.querySelectorAll('.multi-tab-login__form-wrapper');
            const tabToActivate = multiTabLogin.querySelector(`.multi-tab-login__form-wrapper[data-tab="${tabNumber}"]`);

            tabs.forEach(btn => {
                btn.classList.remove("multi-tab-login__tab--active", "interactable-element");
                btn.classList.add("common-element");
            });
            forms.forEach(form => {
                form.classList.remove('multi-tab-login__form-wrapper--active');
            });

            button.classList.add('multi-tab-login__tab--active', 'interactable-element');
            button.classList.remove('common-element');
            tabToActivate.classList.add('multi-tab-login__form-wrapper--active');
        });
    });
}

document.addEventListener('DOMContentLoaded', () => {
    setupTabs();

    const formContainer = document.querySelector('.multi-tab-login');
    formContainer.addEventListener('submit', async (e) => {
        e.preventDefault();
        const activeForm = document.querySelector('.multi-tab-login__form-wrapper--active');
        if (!activeForm) return;

        if (activeForm.dataset.tab === "1") {
            // Registration
            const name = document.getElementById('signup-name');
            const email = document.getElementById('signup-email');
            const password = document.getElementById('signup-password');
            const repeatPassword = document.getElementById('signup-repeat-password');

            const nameError = document.getElementById('signup-name-error');
            const emailError = document.getElementById('signup-email-error');
            const passwordError = document.getElementById('signup-password-error');
            const repeatPasswordError = document.getElementById('signup-repeat-password-error');

            nameError.textContent = getNameErrors(name);
            emailError.textContent = getEmailErrors(email);
            passwordError.textContent = getPasswordErrors(password);
            repeatPasswordError.textContent = getRepeatPasswordErrors(repeatPassword, password);

            const allInputs = [name, email, password, repeatPassword];
            allInputs.forEach(input => {
                input.addEventListener('input', () => {
                    if (input.parentElement.classList.contains('multi-tab-login__input-wrapper--incorrect')) {
                        input.parentElement.classList.remove('multi-tab-login__input-wrapper--incorrect');
                    }
                });
            });

            if (!nameError.textContent && !emailError.textContent && !passwordError.textContent && !repeatPasswordError.textContent) {
                const nameExists = await checkNameExistence(name.value);
                const emailExists = await checkEmailExistence(email.value);
                if (nameExists) {
                    nameError.textContent = 'Пользователь с данным именем уже существует.';
                    name.parentElement.classList.add('multi-tab-login__input-wrapper--incorrect');
                }
                if (emailExists) {
                    emailError.textContent = 'Пользователь с данной почтой уже существует.';
                    email.parentElement.classList.add('multi-tab-login__input-wrapper--incorrect');
                }
                if (!nameExists && !emailExists) {
                    const newUser = await registerUser(name.value, password.value, email.value);
                    if (newUser && newUser.id) {
                        await createSession(newUser);
                        showSuccessMessage(activeForm, true);
                    } else {
                        // Fallback: try to authenticate the new user
                        const loggedInUser = await authenticateUser(name.value, password.value);
                        if (loggedInUser) {
                            await createSession(loggedInUser);
                            showSuccessMessage(activeForm, true);
                        } else {
                            showNotification('Ошибка при создании пользователя', 'error');
                        }
                    }
                }
            }
        } else {
            // Login
            const name = document.getElementById('login-name');
            const password = document.getElementById('login-password');
            const nameError = document.getElementById('login-name-error');
            const passwordError = document.getElementById('login-password-error');

            nameError.textContent = getNameErrors(name);
            passwordError.textContent = getPasswordErrors(password);

            const allInputs = [name, password];
            allInputs.forEach(input => {
                input.addEventListener('input', () => {
                    if (input.parentElement.classList.contains('multi-tab-login__input-wrapper--incorrect')) {
                        input.parentElement.classList.remove('multi-tab-login__input-wrapper--incorrect');
                    }
                });
            });

            if (!nameError.textContent && !passwordError.textContent) {
                const user = await authenticateUser(name.value, password.value);
                if (!user) {
                    nameError.textContent = 'Пользователь с данным именем и/или паролем не найден!';
                    name.parentElement.classList.add('multi-tab-login__input-wrapper--incorrect');
                    password.parentElement.classList.add('multi-tab-login__input-wrapper--incorrect');
                } else {
                    await createSession(user);
                    showSuccessMessage(activeForm, false);
                }
            }
        }
    });
});

// ----- Validation functions (unchanged) -----
function getNameErrors(name) {
    if (!name.value.trim()) {
        name.parentElement.classList.add('multi-tab-login__input-wrapper--incorrect');
        return 'Необходимо указать логин!';
    }
    name.parentElement.classList.remove('multi-tab-login__input-wrapper--incorrect');
    return '';
}

function getEmailErrors(email) {
    const emailValue = email.value.trim();
    const emailRegex = /^[a-zA-Z0-9]+(\.[a-zA-Z0-9]+)*@[a-zA-Z0-9]+(\.[a-zA-Z0-9]+){0,2}$/;
    const validDomains = [
        'gmail.com', 'yandex.ru', 'mail.ru', 'rambler.ru',
        'yahoo.com', 'outlook.com', 'hotmail.com', 'icloud.com',
        'protonmail.com', 'zoho.com', 'aol.com', 'live.com',
        'me.com', 'bk.ru', 'inbox.ru', 'list.ru'
    ];

    if (!emailValue) {
        email.parentElement.classList.add('multi-tab-login__input-wrapper--incorrect');
        return 'Необходимо указать электронную почту!';
    }
    if (!emailRegex.test(emailValue)) {
        email.parentElement.classList.add('multi-tab-login__input-wrapper--incorrect');
        return 'Некорректный формат email! Пример: user@gmail.com';
    }
    if (emailValue.includes('..')) {
        email.parentElement.classList.add('multi-tab-login__input-wrapper--incorrect');
        return 'Email не должен содержать две точки подряд';
    }
    if (emailValue.startsWith('.') || emailValue.endsWith('.')) {
        email.parentElement.classList.add('multi-tab-login__input-wrapper--incorrect');
        return 'Email не должен начинаться или заканчиваться точкой';
    }

    const domainPart = emailValue.split('@')[1].toLowerCase();
    const domainName = domainPart.split('.')[0];
    if (domainName.length < 3) {
        email.parentElement.classList.add('multi-tab-login__input-wrapper--incorrect');
        return 'Некорректное доменное имя в email';
    }
    if (/^[0-9]+$/.test(domainName)) {
        email.parentElement.classList.add('multi-tab-login__input-wrapper--incorrect');
        return 'Доменное имя не может состоять только из цифр';
    }

    const useStrictDomainCheck = true;
    if (useStrictDomainCheck) {
        const isCommonDomain = validDomains.some(domain => domainPart === domain || domainPart.endsWith('.' + domain));
        if (!isCommonDomain) {
            const tld = domainPart.split('.').pop();
            const commonTLDs = ['com', 'ru', 'net', 'org', 'io', 'edu', 'gov', 'info', 'biz'];
            if (!commonTLDs.includes(tld)) {
                email.parentElement.classList.add('multi-tab-login__input-wrapper--incorrect');
                return 'Пожалуйста, используйте популярные домены (gmail.com, yandex.ru, mail.ru и т.д.)';
            }
            if (domainPart.length > 50) {
                email.parentElement.classList.add('multi-tab-login__input-wrapper--incorrect');
                return 'Слишком длинный домен в email';
            }
        }
    }

    const localPart = emailValue.split('@')[0];
    if (localPart.length > 64) {
        email.parentElement.classList.add('multi-tab-login__input-wrapper--incorrect');
        return 'Слишком длинное имя пользователя в email';
    }
    if (localPart.includes(' ')) {
        email.parentElement.classList.add('multi-tab-login__input-wrapper--incorrect');
        return 'Email не должен содержать пробелы';
    }

    email.parentElement.classList.remove('multi-tab-login__input-wrapper--incorrect');
    return '';
}

function getPasswordErrors(password) {
    if (!password.value) {
        password.parentElement.classList.add('multi-tab-login__input-wrapper--incorrect');
        return 'Как же вы зайдете без пароля?';
    }
    if (password.value.length < 5) {
        password.parentElement.classList.add('multi-tab-login__input-wrapper--incorrect');
        return 'Пароль должен состоять хотя бы из 5 символов!';
    }
    password.parentElement.classList.remove('multi-tab-login__input-wrapper--incorrect');
    return '';
}

function getRepeatPasswordErrors(repeatPassword, password) {
    if (!repeatPassword.value) {
        repeatPassword.parentElement.classList.add('multi-tab-login__input-wrapper--incorrect');
        return 'Подтвердите пароль!';
    }
    if (repeatPassword.value !== password.value) {
        repeatPassword.parentElement.classList.add('multi-tab-login__input-wrapper--incorrect');
        return 'Пароли не совпадают!';
    }
    repeatPassword.parentElement.classList.remove('multi-tab-login__input-wrapper--incorrect');
    return '';
}

// ----- Database operations -----
async function checkNameExistence(username) {
    const users = await db.users.getAll();
    return users.some(u => u.username === username);
}

async function checkEmailExistence(email) {
    const users = await db.users.getAll();
    return users.some(u => u.email === email);
}

async function registerUser(username, password, email) {
    const newUser = {
        username,
        password,
        email,
        last_viewed_product_ids: [],
        last_viewed_category_ids: [],
        favourite_product_ids: [],
        seller_product_ids: [],
        bought_product_ids: [],
        reviewed_product_ids: [],
        cart: [] // use 'cart' JSONB, not 'cart_ids'
    };
    const created = await db.users.create(newUser);
    return created; // should have id
}

async function authenticateUser(username, password) {
    try {
        const response = await fetch('http://localhost:3000/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        if (!response.ok) return null;
        const user = await response.json();
        console.log('Login response user:', user); // Check if id and username exist
        return user;
    } catch (err) {
        console.error('Login error:', err);
        return null;
    }
}

async function createSession(user) {
    // Store the full user object (must include id, username, etc.)
    sessionStorage.setItem('currentUser', JSON.stringify(user));
}

function showSuccessMessage(activeForm, isRegistration) {
    const successMessage = isRegistration ? "Регистрация выполнена успешно!" : "Вход выполнен успешно!";
    const loginWindow = document.querySelector(".multi-tab-login");
    loginWindow.innerHTML = `
        <div class="multi-tab-login__logo-wrapper" style="margin-bottom: 20px;">
            <svg width="100" height="50" viewBox="0 0 620 316" fill="none" xmlns="http://www.w3.org/2000/svg">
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
        </div>
        <h1 class="font-heading" style="color: #155724; margin-bottom: 10px;">${successMessage}</h1>
        <div class="font-subheading" style="margin-bottom: 30px; text-align: center;">
            Вы будете перенаправлены на главную страницу через 
            <span id="countdownTimer" style="font-weight: bold;">5</span> 
            секунд
        </div>
    `;

    let seconds = 5;
    const countdownElement = document.getElementById('countdownTimer');
    const timer = setInterval(() => {
        seconds--;
        if (countdownElement) countdownElement.textContent = seconds;
        if (seconds <= 0) {
            clearInterval(timer);
            window.location.href = 'index.html';
        }
    }, 1000);
}

// Simple notification for errors (add if not present)
function showNotification(message, type) {
    alert(message); // simple fallback; you can replace with your styled notification
}