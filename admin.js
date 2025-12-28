// Административный скрипт

// Инициализация админ-панели
function initAdminPanel() {
    loadAdminProducts();
    loadAdminOrders();
    setupAdminEventListeners();
    loadAdminContent();
    loadAdminSettings();
}

// Загрузка товаров для админки
function loadAdminProducts() {
    const container = document.getElementById('products-list-admin');
    if (!container) return;
    
    container.innerHTML = '';
    
    if (products.length === 0) {
        container.innerHTML = '<p>Товаров нет</p>';
        return;
    }
    
    products.forEach(product => {
        const productElement = document.createElement('div');
        productElement.className = 'product-item-admin';
        productElement.innerHTML = `
            <div class="product-info-admin">
                <h4>${product.name}</h4>
                <p>${product.category} | ${product.weight} | ${product.price} руб.</p>
            </div>
            <div class="product-actions">
                <button class="edit-product" data-id="${product.id}">
                    <i class="fas fa-edit"></i> Изменить
                </button>
                <button class="delete-product" data-id="${product.id}">
                    <i class="fas fa-trash"></i> Удалить
                </button>
            </div>
        `;
        
        container.appendChild(productElement);
    });
    
    // Обработчики для кнопок
    document.querySelectorAll('.edit-product').forEach(btn => {
        btn.addEventListener('click', function() {
            const productId = parseInt(this.getAttribute('data-id'));
            editProduct(productId);
        });
    });
    
    document.querySelectorAll('.delete-product').forEach(btn => {
        btn.addEventListener('click', function() {
            const productId = parseInt(this.getAttribute('data-id'));
            deleteProduct(productId);
        });
    });
}

// Редактирование товара
function editProduct(productId) {
    const product = products.find(p => p.id === productId);
    if (!product) return;
    
    // Заполнить форму
    document.getElementById('product-modal-title').textContent = 'Редактировать товар';
    
    const form = document.getElementById('product-form');
    form.innerHTML = `
        <div class="form-group">
            <label for="product-name">Название:</label>
            <input type="text" id="product-name" value="${product.name}" required>
        </div>
        
        <div class="form-group">
            <label for="product-category">Категория:</label>
            <select id="product-category" required>
                <option value="cheese" ${product.category === 'cheese' ? 'selected' : ''}>Сыры</option>
                <option value="meat" ${product.category === 'meat' ? 'selected' : ''}>Мясная продукция</option>
                <option value="dessert" ${product.category === 'dessert' ? 'selected' : ''}>Десерты</option>
                <option value="dairy" ${product.category === 'dairy' ? 'selected' : ''}>Молочная продукция</option>
            </select>
        </div>
        
        <div class="form-group">
            <label for="product-description">Описание:</label>
            <textarea id="product-description" rows="3" required>${product.description}</textarea>
        </div>
        
        <div class="form-group">
            <label for="product-weight">Вес:</label>
            <input type="text" id="product-weight" value="${product.weight}" required>
        </div>
        
        <div class="form-group">
            <label for="product-price">Цена (руб.):</label>
            <input type="number" id="product-price" value="${product.price}" min="0" required>
        </div>
        
        <div class="form-group">
            <label for="product-image">URL изображения:</label>
            <input type="text" id="product-image" value="${product.image || ''}" placeholder="https://example.com/image.jpg">
        </div>
        
        <div class="form-group">
            <label>Загрузить изображение:</label>
            <input type="file" id="product-image-upload" accept="image/*">
            <div id="product-image-preview"></div>
        </div>
        
        <input type="hidden" id="product-id" value="${product.id}">
        
        <div class="form-actions">
            <button type="button" class="btn btn-secondary" id="cancel-product">Отмена</button>
            <button type="submit" class="btn btn-primary">Сохранить</button>
        </div>
    `;
    
    // Показать модальное окно
    document.getElementById('product-modal').classList.add('active');
    
    // Обработчик отправки формы
    form.onsubmit = function(e) {
        e.preventDefault();
        saveProduct();
    };
    
    // Обработчик отмены
    document.getElementById('cancel-product').addEventListener('click', function() {
        document.getElementById('product-modal').classList.remove('active');
    });
    
    // Обработчик загрузки изображения
    const imageUpload = document.getElementById('product-image-upload');
    if (imageUpload) {
        imageUpload.addEventListener('change', function(e) {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function(event) {
                    // В реальном проекте здесь нужно загрузить на сервер
                    // Для демо сохраняем как data URL
                    document.getElementById('product-image').value = event.target.result;
                    
                    const preview = document.getElementById('product-image-preview');
                    preview.innerHTML = `<img src="${event.target.result}" alt="Preview" class="image-preview">`;
                };
                reader.readAsDataURL(file);
            }
        });
    }
}

// Удаление товара
function deleteProduct(productId) {
    if (confirm('Вы уверены, что хотите удалить этот товар?')) {
        products = products.filter(p => p.id !== productId);
        localStorage.setItem('products', JSON.stringify(products));
        loadAdminProducts();
        showNotification('Товар удален');
    }
}

// Сохранение товара
function saveProduct() {
    const productId = parseInt(document.getElementById('product-id').value);
    const isNew = !productId;
    
    const product = {
        id: isNew ? (products.length > 0 ? Math.max(...products.map(p => p.id)) + 1 : 1) : productId,
        name: document.getElementById('product-name').value,
        category: document.getElementById('product-category').value,
        description: document.getElementById('product-description').value,
        weight: document.getElementById('product-weight').value,
        price: parseFloat(document.getElementById('product-price').value),
        image: document.getElementById('product-image').value || ''
    };
    
    if (isNew) {
        products.push(product);
    } else {
        const index = products.findIndex(p => p.id === productId);
        if (index !== -1) {
            products[index] = product;
        }
    }
    
    localStorage.setItem('products', JSON.stringify(products));
    document.getElementById('product-modal').classList.remove('active');
    loadAdminProducts();
    loadProductsToPage(); // Обновить отображение на сайте
    showNotification(`Товар "${product.name}" сохранен`);
}

// Загрузка заказов для админки
function loadAdminOrders(filter = 'all') {
    const container = document.getElementById('admin-orders-list');
    if (!container) return;
    
    let filteredOrders = [...orders];
    
    if (filter === 'new') {
        filteredOrders = orders.filter(order => order.status === 'рассмотрен');
    } else if (filter === 'processing') {
        filteredOrders = orders.filter(order => 
            order.status === 'готовим' || order.status === 'везём'
        );
    } else if (filter === 'completed') {
        filteredOrders = orders.filter(order => order.status === 'получите заказ');
    }
    
    container.innerHTML = '';
    
    if (filteredOrders.length === 0) {
        container.innerHTML = '<p>Заказов нет</p>';
        return;
    }
    
    filteredOrders.forEach(order => {
        const date = new Date(order.date).toLocaleDateString('ru-RU');
        const statusText = getStatusText(order.status);
        const statusClass = getStatusClass(order.status);
        
        const orderElement = document.createElement('div');
        orderElement.className = 'admin-order';
        orderElement.innerHTML = `
            <div class="order-header">
                <div>
                    <h4>Заказ №${order.id}</h4>
                    <p class="order-date">${date} | ${order.customerName} | ${order.customerPhone}</p>
                </div>
                <div>
                    <select class="order-status-select" data-id="${order.id}">
                        <option value="рассмотрен" ${order.status === 'рассмотрен' ? 'selected' : ''}>Рассмотрен</option>
                        <option value="готовим" ${order.status === 'готовим' ? 'selected' : ''}>Готовим</option>
                        <option value="готов" ${order.status === 'готов' ? 'selected' : ''}>Готов</option>
                        <option value="везём" ${order.status === 'везём' ? 'selected' : ''}>Везём</option>
                        <option value="получите заказ" ${order.status === 'получите заказ' ? 'selected' : ''}>Можно получить</option>
                    </select>
                </div>
            </div>
            
            <div class="order-items">
                ${order.items.map(item => `
                    <div class="order-item">
                        <span>${item.name} (${item.weight}) × ${item.quantity}</span>
                        <span>${item.price * item.quantity} руб.</span>
                    </div>
                `).join('')}
            </div>
            
            <div class="order-info">
                <p><strong>Способ получения:</strong> ${order.deliveryType === 'pickup' ? 'Самовывоз' : 'Доставка'}</p>
                ${order.deliveryAddress ? `<p><strong>Адрес:</strong> ${order.deliveryAddress}</p>` : ''}
                <p><strong>Способ оплаты:</strong> ${order.paymentMethod === 'qr' ? 'QR-код' : 'Наличные'}</p>
                ${order.comment ? `<p><strong>Комментарий:</strong> ${order.comment}</p>` : ''}
            </div>
            
            <div class="order-total">
                Итого: ${order.total} руб.
            </div>
        `;
        
        container.appendChild(orderElement);
    });
    
    // Обработчики для изменения статуса
    document.querySelectorAll('.order-status-select').forEach(select => {
        select.addEventListener('change', function() {
            const orderId = parseInt(this.getAttribute('data-id'));
            const newStatus = this.value;
            updateOrderStatus(orderId, newStatus);
        });
    });
}

// Обновление статуса заказа
function updateOrderStatus(orderId, newStatus) {
    const orderIndex = orders.findIndex(order => order.id === orderId);
    if (orderIndex !== -1) {
        orders[orderIndex].status = newStatus;
        localStorage.setItem('orders', JSON.stringify(orders));
        showNotification(`Статус заказа №${orderId} изменен на "${getStatusText(newStatus)}"`);
    }
}

// Загрузка контента для админки
function loadAdminContent() {
    const heroTitle = document.getElementById('edit-hero-title');
    const heroContent = document.getElementById('edit-hero-content');
    const aboutTitle = document.getElementById('edit-about-title');
    const aboutContent = document.getElementById('edit-about-content');
    const deliveryInfo = document.getElementById('edit-delivery-info');
    
    if (siteSettings.content) {
        if (heroTitle) heroTitle.value = siteSettings.content.heroTitle || '';
        if (heroContent) heroContent.value = siteSettings.content.heroContent?.replace(/<[^>]*>/g, '') || '';
        if (aboutTitle) aboutTitle.value = siteSettings.content.aboutTitle || '';
        if (aboutContent) aboutContent.value = siteSettings.content.aboutContent?.replace(/<[^>]*>/g, '') || '';
        if (deliveryInfo) deliveryInfo.value = siteSettings.content.deliveryInfo?.replace(/<[^>]*>/g, '') || '';
    }
}

// Загрузка настроек для админки
function loadAdminSettings() {
    const siteName = document.getElementById('site-name');
    const adminEmail = document.getElementById('admin-email');
    const emailNotifications = document.getElementById('email-notifications');
    const freeDeliveryMin = document.getElementById('free-delivery-min');
    
    if (siteName) siteName.value = siteSettings.siteName || 'Сыроварня SOBKO';
    if (adminEmail) adminEmail.value = siteSettings.adminEmail || 'admin@sobko.ru';
    if (emailNotifications) emailNotifications.checked = siteSettings.emailNotifications !== false;
    if (freeDeliveryMin) freeDeliveryMin.value = siteSettings.freeDeliveryMin || 2500;
}

// Настройка обработчиков событий админки
function setupAdminEventListeners() {
    // Переключение вкладок
    document.querySelectorAll('.admin-tab').forEach(tab => {
        tab.addEventListener('click', function() {
            document.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('active'));
            document.querySelectorAll('.admin-tab-content').forEach(c => c.classList.remove('active'));
            
            this.classList.add('active');
            const tabId = this.getAttribute('data-tab');
            document.getElementById(`${tabId}-tab`).classList.add('active');
        });
    });
    
    // Кнопка добавления товара
    const addProductBtn = document.getElementById('add-product-btn');
    if (addProductBtn) {
        addProductBtn.addEventListener('click', function() {
            document.getElementById('product-modal-title').textContent = 'Добавить товар';
            
            const form = document.getElementById('product-form');
            form.innerHTML = `
                <div class="form-group">
                    <label for="product-name">Название:</label>
                    <input type="text" id="product-name" required>
                </div>
                
                <div class="form-group">
                    <label for="product-category">Категория:</label>
                    <select id="product-category" required>
                        <option value="cheese">Сыры</option>
                        <option value="meat">Мясная продукция</option>
                        <option value="dessert">Десерты</option>
                        <option value="dairy">Молочная продукция</option>
                    </select>
                </div>
                
                <div class="form-group">
                    <label for="product-description">Описание:</label>
                    <textarea id="product-description" rows="3" required></textarea>
                </div>
                
                <div class="form-group">
                    <label for="product-weight">Вес:</label>
                    <input type="text" id="product-weight" required>
                </div>
                
                <div class="form-group">
                    <label for="product-price">Цена (руб.):</label>
                    <input type="number" id="product-price" min="0" required>
                </div>
                
                <div class="form-group">
                    <label for="product-image">URL изображения:</label>
                    <input type="text" id="product-image" placeholder="https://example.com/image.jpg">
                </div>
                
                <div class="form-group">
                    <label>Загрузить изображение:</label>
                    <input type="file" id="product-image-upload" accept="image/*">
                    <div id="product-image-preview"></div>
                </div>
                
                <input type="hidden" id="product-id" value="0">
                
                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" id="cancel-product">Отмена</button>
                    <button type="submit" class="btn btn-primary">Добавить</button>
                </div>
            `;
            
            document.getElementById('product-modal').classList.add('active');
            
            form.onsubmit = function(e) {
                e.preventDefault();
                saveProduct();
            };
            
            document.getElementById('cancel-product').addEventListener('click', function() {
                document.getElementById('product-modal').classList.remove('active');
            });
        });
    }
    
    // Применение дизайна
    const applyDesignBtn = document.getElementById('apply-design');
    if (applyDesignBtn) {
        applyDesignBtn.addEventListener('click', function() {
            const primaryColor = document.getElementById('primary-color').value;
            const secondaryColor = document.getElementById('secondary-color').value;
            const accentColor = document.getElementById('accent-color').value;
            const logoText = document.getElementById('logo-text-input').value;
            const logoSubtext = document.getElementById('logo-subtext-input').value;
            const backgroundType = document.getElementById('background-type').value;
            
            // Сохранение цветов
            siteSettings.colors = {
                primary: primaryColor,
                secondary: secondaryColor,
                accent: accentColor
            };
            
            // Сохранение текста
            if (!siteSettings.content) siteSettings.content = {};
            siteSettings.content.siteTitle = logoText;
            siteSettings.content.siteSubtitle = logoSubtext;
            
            // Сохранение фона
            siteSettings.background = backgroundType;
            
            // Применение
            localStorage.setItem('siteSettings', JSON.stringify(siteSettings));
            applySiteSettings();
            
            showNotification('Дизайн применен');
        });
    }
    
    // Цветовые схемы
    document.querySelectorAll('.color-scheme').forEach(scheme => {
        scheme.addEventListener('click', function() {
            document.querySelectorAll('.color-scheme').forEach(s => s.classList.remove('active'));
            this.classList.add('active');
            
            const schemeName = this.getAttribute('data-scheme');
            let primary, secondary, accent;
            
            switch(schemeName) {
                case 'newyear':
                    primary = '#d32f2f';
                    secondary = '#2e7d32';
                    accent = '#ff9800';
                    break;
                case 'cheese':
                    primary = '#ff9800';
                    secondary = '#795548';
                    accent = '#8d6e63';
                    break;
                case 'green':
                    primary = '#4caf50';
                    secondary = '#2e7d32';
                    accent = '#8bc34a';
                    break;
                case 'custom':
                    return; // Оставляем текущие цвета
            }
            
            document.getElementById('primary-color').value = primary;
            document.getElementById('secondary-color').value = secondary;
            document.getElementById('accent-color').value = accent;
        });
    });
    
    // Сохранение контента
    const saveContentBtn = document.getElementById('save-content');
    if (saveContentBtn) {
        saveContentBtn.addEventListener('click', function() {
            if (!siteSettings.content) siteSettings.content = {};
            
            siteSettings.content.heroTitle = document.getElementById('edit-hero-title').value;
            siteSettings.content.heroContent = document.getElementById('edit-hero-content').value;
            siteSettings.content.aboutTitle = document.getElementById('edit-about-title').value;
            siteSettings.content.aboutContent = document.getElementById('edit-about-content').value;
            siteSettings.content.deliveryInfo = document.getElementById('edit-delivery-info').value;
            
            localStorage.setItem('siteSettings', JSON.stringify(siteSettings));
            applySiteSettings();
            
            showNotification('Контент сохранен');
        });
    }
    
    // Фильтр заказов
    const orderFilter = document.getElementById('order-filter');
    if (orderFilter) {
        orderFilter.addEventListener('change', function() {
            loadAdminOrders(this.value);
        });
    }
    
    // Сохранение настроек
    const saveSettingsBtn = document.getElementById('save-settings');
    if (saveSettingsBtn) {
        saveSettingsBtn.addEventListener('click', function() {
            siteSettings.siteName = document.getElementById('site-name').value;
            siteSettings.adminEmail = document.getElementById('admin-email').value;
            siteSettings.emailNotifications = document.getElementById('email-notifications').checked;
            siteSettings.freeDeliveryMin = parseFloat(document.getElementById('free-delivery-min').value);
            
            localStorage.setItem('siteSettings', JSON.stringify(siteSettings));
            
            showNotification('Настройки сохранены');
        });
    }
    
    // Экспорт данных
    const exportProductsBtn = document.getElementById('export-products');
    if (exportProductsBtn) {
        exportProductsBtn.addEventListener('click', function() {
            exportData('products.json', JSON.stringify(products, null, 2));
        });
    }
    
    const exportOrdersBtn = document.getElementById('export-orders');
    if (exportOrdersBtn) {
        exportOrdersBtn.addEventListener('click', function() {
            exportData('orders.json', JSON.stringify(orders, null, 2));
        });
    }
    
    // Backup
    const backupBtn = document.getElementById('backup-data');
    if (backupBtn) {
        backupBtn.addEventListener('click', function() {
            const backup = {
                products: products,
                orders: orders,
                siteSettings: siteSettings,
                timestamp: new Date().toISOString()
            };
            
            exportData('backup.json', JSON.stringify(backup, null, 2));
        });
    }
    
    const restoreBtn = document.getElementById('restore-btn');
    if (restoreBtn) {
        restoreBtn.addEventListener('click', function() {
            document.getElementById('restore-backup').click();
        });
    }
    
    const restoreInput = document.getElementById('restore-backup');
    if (restoreInput) {
        restoreInput.addEventListener('change', function(e) {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function(event) {
                    try {
                        const backup = JSON.parse(event.target.result);
                        
                        if (backup.products) {
                            products = backup.products;
                            localStorage.setItem('products', JSON.stringify(products));
                        }
                        
                        if (backup.orders) {
                            orders = backup.orders;
                            localStorage.setItem('orders', JSON.stringify(orders));
                        }
                        
                        if (backup.siteSettings) {
                            siteSettings = backup.siteSettings;
                            localStorage.setItem('siteSettings', JSON.stringify(siteSettings));
                        }
                        
                        applySiteSettings();
                        loadAdminProducts();
                        loadAdminOrders();
                        
                        showNotification('Данные восстановлены из backup');
                    } catch (error) {
                        showNotification('Ошибка при восстановлении данных', 'error');
                    }
                };
                reader.readAsText(file);
            }
        });
    }
    
    // Синхронизация
    document.querySelectorAll('.sync-option button').forEach(btn => {
        btn.addEventListener('click', function() {
            const option = this.parentElement.querySelector('h4').textContent;
            showSyncInstructions(option);
        });
    });
}

// Экспорт данных
function exportData(filename, data) {
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showNotification(`Данные экспортированы в ${filename}`);
}

// Показать инструкции по синхронизации
function showSyncInstructions(option) {
    const container = document.getElementById('sync-instructions');
    let content = '';
    
    if (option === 'Firebase (рекомендуется)') {
        content = `
            <h3>Настройка Firebase</h3>
            <ol>
                <li>Перейдите на <a href="https://firebase.google.com" target="_blank">firebase.google.com</a></li>
                <li>Создайте новый проект</li>
                <li>В разделе Authentication включите Email/Password</li>
                <li>В разделе Firestore создайте базу данных</li>
                <li>Добавьте следующие коллекции:
                    <ul>
                        <li>products (товары)</li>
                        <li>orders (заказы)</li>
                        <li>users (пользователи)</li>
                        <li>settings (настройки)</li>
                    </ul>
                </li>
                <li>Скопируйте конфигурацию Firebase</li>
                <li>Загрузите файл firebase-config.js в папку сайта</li>
            </ol>
            
            <h4>Пример конфигурации:</h4>
            <div class="code-block">
// firebase-config.js<br>
const firebaseConfig = {<br>
&nbsp;&nbsp;apiKey: "ВАШ_API_KEY",<br>
&nbsp;&nbsp;authDomain: "ВАШ_PROJECT.firebaseapp.com",<br>
&nbsp;&nbsp;projectId: "ВАШ_PROJECT",<br>
&nbsp;&nbsp;storageBucket: "ВАШ_PROJECT.appspot.com",<br>
&nbsp;&nbsp;messagingSenderId: "ВАШ_SENDER_ID",<br>
&nbsp;&nbsp;appId: "ВАШ_APP_ID"<br>
};<br><br>
// Инициализация Firebase<br>
const app = firebase.initializeApp(firebaseConfig);<br>
const db = firebase.firestore();<br>
const auth = firebase.auth();
            </div>
        `;
    } else if (option === 'Свой сервер') {
        content = `
            <h3>Настройка собственного сервера</h3>
            <ol>
                <li>Арендуйте хостинг с поддержкой PHP/Node.js</li>
                <li>Создайте базу данных MySQL</li>
                <li>Установите следующие таблицы:
                    <ul>
                        <li>products (id, name, category, description, weight, price, image)</li>
                        <li>orders (id, date, customer_name, customer_phone, delivery_type, delivery_address, payment_method, status, total, user_id)</li>
                        <li>order_items (id, order_id, product_id, quantity, price)</li>
                        <li>users (id, name, email, phone, password_hash, is_admin)</li>
                        <li>settings (id, key, value)</li>
                    </ul>
                </li>
                <li>Создайте API endpoints:
                    <ul>
                        <li>/api/products - GET/POST/PUT/DELETE</li>
                        <li>/api/orders - GET/POST/PUT</li>
                        <li>/api/users - GET/POST</li>
                        <li>/api/settings - GET/PUT</li>
                    </ul>
                </li>
                <li>Обновите скрипты сайта для работы с API</li>
            </ol>
        `;
    } else if (option === 'Облачное хранилище') {
        content = `
            <h3>Настройка облачной синхронизации</h3>
            <ol>
                <li>Создайте приложение в Google Cloud Console</li>
                <li>Включите Google Drive API</li>
                <li>Создайте OAuth 2.0 credentials</li>
                <li>Создайте файл конфигурации в Google Drive</li>
                <li>Используйте следующий код для синхронизации:</li>
            </ol>
            
            <div class="code-block">
// Пример синхронизации с Google Drive<br>
async function syncWithGoogleDrive() {<br>
&nbsp;&nbsp;try {<br>
&nbsp;&nbsp;&nbsp;&nbsp;// Загрузка данных<br>
&nbsp;&nbsp;&nbsp;&nbsp;const response = await gapi.client.drive.files.get({<br>
&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;fileId: 'FILE_ID',<br>
&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;alt: 'media'<br>
&nbsp;&nbsp;&nbsp;&nbsp;});<br>
&nbsp;&nbsp;&nbsp;&nbsp;<br>
&nbsp;&nbsp;&nbsp;&nbsp;const data = JSON.parse(response.body);<br>
&nbsp;&nbsp;&nbsp;&nbsp;// Обновление локальных данных<br>
&nbsp;&nbsp;&nbsp;&nbsp;localStorage.setItem('products', JSON.stringify(data.products));<br>
&nbsp;&nbsp;&nbsp;&nbsp;localStorage.setItem('settings', JSON.stringify(data.settings));<br>
&nbsp;&nbsp;&nbsp;&nbsp;<br>
&nbsp;&nbsp;&nbsp;&nbsp;showNotification('Данные синхронизированы');<br>
&nbsp;&nbsp;} catch (error) {<br>
&nbsp;&nbsp;&nbsp;&nbsp;console.error('Ошибка синхронизации:', error);<br>
&nbsp;&nbsp;}<br>
}
            </div>
        `;
    }
    
    container.innerHTML = content;
    document.getElementById('sync-modal').classList.add('active');
}