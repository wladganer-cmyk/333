// Глобальные переменные
let cart = JSON.parse(localStorage.getItem('cart')) || [];
let currentUser = JSON.parse(localStorage.getItem('currentUser')) || null;
let orders = JSON.parse(localStorage.getItem('orders')) || [];
let products = JSON.parse(localStorage.getItem('products')) || getDefaultProducts();
let siteSettings = JSON.parse(localStorage.getItem('siteSettings')) || getDefaultSettings();
let editingProductId = null;
let useFirebase = false;
let syncManager = null;

// Основная инициализация
document.addEventListener('DOMContentLoaded', function() {
    initSite();
    setupEventListeners();
    checkUser();
    loadProducts();
    updateCart();
    loadOrderHistory();
    updateDeliveryDates();
    initBackground();
});

// Инициализация сайта
async function initSite() {
    // Инициализировать фон
    initBackground();
    
    // Попытка инициализировать Firebase
    await initFirebase();
    
    // Применить сохраненные настройки
    applySiteSettings();
    
    // Загрузить товары на страницу
    loadProductsToPage();
    
    // Настроить формы модальных окон
    setupModalForms();
    
    // Показать главную страницу
    showSection('home');
}

// Инициализация фона
function initBackground() {
    const backgroundType = siteSettings.background || 'snow';
    changeBackgroundType(backgroundType);
}

// Изменение типа фона
function changeBackgroundType(type = null) {
    const bgType = type || document.getElementById('background-type')?.value || 'snow';
    
    // Сохранить в настройках
    siteSettings.background = bgType;
    localStorage.setItem('siteSettings', JSON.stringify(siteSettings));
    
    // Удалить предыдущие классы фона
    document.body.classList.remove('background-snow', 'background-cheese', 'background-none');
    
    // Добавить новый класс фона
    document.body.classList.add(`background-${bgType}`);
    
    // Обновить снежинки
    if (bgType === 'snow') {
        createSnowflakes();
    } else {
        const snowContainer = document.getElementById('snow-background');
        if (snowContainer) snowContainer.innerHTML = '';
    }
    
    // Обновить сырный фон
    if (bgType === 'cheese' && !document.querySelector('.cheese-background')) {
        const cheeseBg = document.createElement('div');
        cheeseBg.className = 'cheese-background';
        document.body.appendChild(cheeseBg);
    } else if (bgType !== 'cheese') {
        const cheeseBg = document.querySelector('.cheese-background');
        if (cheeseBg) cheeseBg.remove();
    }
}

// Загрузка аналитики
function loadAnalytics() {
    const startDate = document.getElementById('analytics-start')?.value;
    const endDate = document.getElementById('analytics-end')?.value;
    
    // Фильтрация заказов по дате
    let filteredOrders = [...orders];
    
    if (startDate && endDate) {
        filteredOrders = orders.filter(order => {
            const orderDate = new Date(order.date);
            const start = new Date(startDate);
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            return orderDate >= start && orderDate <= end;
        });
    }
    
    // Общая статистика
    const totalOrders = filteredOrders.length;
    const totalRevenue = filteredOrders.reduce((sum, order) => sum + order.total, 0);
    
    // Уникальные клиенты
    const uniqueCustomers = [...new Set(filteredOrders.map(order => order.customerPhone))];
    
    // Подсчет товаров
    let productStats = {};
    let totalProductsSold = 0;
    
    filteredOrders.forEach(order => {
        order.items.forEach(item => {
            totalProductsSold += item.quantity;
            
            if (!productStats[item.name]) {
                productStats[item.name] = {
                    name: item.name,
                    quantity: 0,
                    revenue: 0
                };
            }
            productStats[item.name].quantity += item.quantity;
            productStats[item.name].revenue += item.price * item.quantity;
        });
    });
    
    // Обновление статистики
    document.getElementById('total-orders').textContent = totalOrders;
    document.getElementById('total-revenue').textContent = totalRevenue.toFixed(2) + ' руб';
    document.getElementById('total-customers').textContent = uniqueCustomers.length;
    document.getElementById('total-products').textContent = totalProductsSold;
    
    // Популярные товары
    const popularProducts = Object.values(productStats)
        .sort((a, b) => b.quantity - a.quantity)
        .slice(0, 10);
    
    const popularProductsHTML = popularProducts.map(product => `
        <div class="popular-item">
            <span class="name">${product.name}</span>
            <span class="count">${product.quantity} шт</span>
        </div>
    `).join('');
    
    document.getElementById('popular-products').innerHTML = popularProductsHTML || '<p>Нет данных</p>';
    
    // Статистика по дням
    const dailyStats = {};
    filteredOrders.forEach(order => {
        const date = new Date(order.date).toLocaleDateString('ru-RU');
        if (!dailyStats[date]) {
            dailyStats[date] = {
                date: date,
                orders: 0,
                revenue: 0
            };
        }
        dailyStats[date].orders++;
        dailyStats[date].revenue += order.total;
    });
    
    const dailyStatsHTML = Object.values(dailyStats)
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .map(stat => `
            <div class="daily-stat">
                <span class="day">${stat.date}</span>
                <span class="orders">${stat.orders} заказов</span>
                <span class="amount">${stat.revenue.toFixed(2)} руб</span>
            </div>
        `).join('');
    
    document.getElementById('daily-stats').innerHTML = dailyStatsHTML || '<p>Нет данных</p>';
    
    // Сводка по клиентам
    const customerStats = {};
    filteredOrders.forEach(order => {
        const key = `${order.customerName} (${order.customerPhone})`;
        if (!customerStats[key]) {
            customerStats[key] = {
                name: order.customerName,
                phone: order.customerPhone,
                orders: 0,
                total: 0,
                lastOrder: order.date
            };
        }
        customerStats[key].orders++;
        customerStats[key].total += order.total;
        if (new Date(order.date) > new Date(customerStats[key].lastOrder)) {
            customerStats[key].lastOrder = order.date;
        }
    });
    
    const customersSummaryHTML = Object.values(customerStats)
        .sort((a, b) => b.orders - a.orders)
        .slice(0, 10)
        .map(customer => `
            <div class="customer-item">
                <div class="customer-header">
                    <span class="customer-name">${customer.name}</span>
                    <span class="customer-orders-count">${customer.orders} заказ(ов)</span>
                </div>
                <div class="customer-details">
                    <div>Телефон: ${customer.phone}</div>
                    <div>Общая сумма: ${customer.total.toFixed(2)} руб</div>
                    <div>Последний заказ: ${new Date(customer.lastOrder).toLocaleDateString('ru-RU')}</div>
                </div>
            </div>
        `).join('');
    
    document.getElementById('customers-summary').innerHTML = customersSummaryHTML || '<p>Нет данных о клиентах</p>';
    
    // Общая сводка по товарам
    const productsSummary = Object.values(productStats)
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 15);
    
    const productsSummaryHTML = productsSummary.map(product => `
        <div class="product-summary-item">
            <span class="name">${product.name}</span>
            <span class="quantity">${product.quantity} шт</span>
            <span class="revenue">${product.revenue.toFixed(2)} руб</span>
        </div>
    `).join('');
    
    document.getElementById('products-summary').innerHTML = productsSummaryHTML || '<p>Нет данных о товарах</p>';
}

// Показать подробную аналитику по товарам
function showAllProductsSummary() {
    let productStats = {};
    
    orders.forEach(order => {
        order.items.forEach(item => {
            if (!productStats[item.name]) {
                productStats[item.name] = {
                    name: item.name,
                    quantity: 0,
                    revenue: 0,
                    orders: 0
                };
            }
            productStats[item.name].quantity += item.quantity;
            productStats[item.name].revenue += item.price * item.quantity;
            productStats[item.name].orders++;
        });
    });
    
    const allProducts = Object.values(productStats)
        .sort((a, b) => b.revenue - a.revenue);
    
    const detailsHTML = `
        <div class="analytics-details">
            <h3>Полная статистика по всем товарам</h3>
            <div class="products-total-stats">
                <div class="total-card">
                    <h4>Всего товаров в базе:</h4>
                    <div class="total-value">${products.length}</div>
                </div>
                <div class="total-card">
                    <h4>Товаров продано:</h4>
                    <div class="total-value">${allProducts.length}</div>
                </div>
                <div class="total-card">
                    <h4>Общее количество продаж:</h4>
                    <div class="total-value">${allProducts.reduce((sum, p) => sum + p.quantity, 0)} шт</div>
                </div>
                <div class="total-card">
                    <h4>Общая выручка:</h4>
                    <div class="total-value">${allProducts.reduce((sum, p) => sum + p.revenue, 0).toFixed(2)} руб</div>
                </div>
            </div>
            
            <div class="products-detailed-list">
                <h4>Детальная статистика по каждому товару:</h4>
                <table class="products-table">
                    <thead>
                        <tr>
                            <th>Товар</th>
                            <th>Продано, шт</th>
                            <th>Количество заказов</th>
                            <th>Выручка, руб</th>
                            <th>Средняя цена за шт, руб</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${allProducts.map(product => `
                            <tr>
                                <td>${product.name}</td>
                                <td>${product.quantity}</td>
                                <td>${product.orders}</td>
                                <td>${product.revenue.toFixed(2)}</td>
                                <td>${(product.revenue / product.quantity).toFixed(2)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
            
            <div class="action-buttons">
                <button class="btn btn-primary" onclick="exportProductsStats()">
                    <i class="fas fa-download"></i> Экспорт в Excel
                </button>
                <button class="btn btn-secondary" onclick="printProductsStats()">
                    <i class="fas fa-print"></i> Печать отчета
                </button>
            </div>
        </div>
    `;
    
    document.getElementById('analytics-details').innerHTML = detailsHTML;
    document.getElementById('analytics-modal').classList.add('active');
}

// Экспорт статистики по товарам
function exportProductsStats() {
    let productStats = {};
    
    orders.forEach(order => {
        order.items.forEach(item => {
            if (!productStats[item.name]) {
                productStats[item.name] = {
                    name: item.name,
                    quantity: 0,
                    revenue: 0,
                    orders: 0
                };
            }
            productStats[item.name].quantity += item.quantity;
            productStats[item.name].revenue += item.price * item.quantity;
            productStats[item.name].orders++;
        });
    });
    
    const allProducts = Object.values(productStats)
        .sort((a, b) => b.revenue - a.revenue);
    
    // Создание CSV
    let csv = 'Товар,Продано (шт),Количество заказов,Выручка (руб),Средняя цена (руб)\n';
    
    allProducts.forEach(product => {
        const avgPrice = product.revenue / product.quantity;
        csv += `"${product.name}",${product.quantity},${product.orders},${product.revenue.toFixed(2)},${avgPrice.toFixed(2)}\n`;
    });
    
    // Добавить итоги
    const totalQuantity = allProducts.reduce((sum, p) => sum + p.quantity, 0);
    const totalRevenue = allProducts.reduce((sum, p) => sum + p.revenue, 0);
    const totalOrders = new Set(orders.flatMap(o => o.items.map(i => i.name))).size;
    
    csv += `\nИтого:,${totalQuantity},${totalOrders},${totalRevenue.toFixed(2)},-\n`;
    
    // Создание и скачивание файла
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `статистика_товаров_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showNotification('Статистика экспортирована в CSV файл');
}

// Печать отчета
function printProductsStats() {
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
        <html>
            <head>
                <title>Статистика продаж - Сыроварня SOBKO</title>
                <style>
                    body { font-family: Arial, sans-serif; margin: 20px; }
                    h1 { color: #d32f2f; }
                    table { width: 100%; border-collapse: collapse; margin: 20px 0; }
                    th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                    th { background-color: #f5f5f5; }
                    .total { font-weight: bold; background-color: #f9f9f9; }
                    @media print {
                        body { margin: 0; }
                        .no-print { display: none; }
                    }
                </style>
            </head>
            <body>
                <h1>Статистика продаж - Сыроварня SOBKO</h1>
                <p>Отчет сгенерирован: ${new Date().toLocaleDateString('ru-RU')}</p>
                
                <h2>Общая статистика</h2>
                <p>Всего заказов: ${orders.length}</p>
                <p>Общая выручка: ${orders.reduce((sum, o) => sum + o.total, 0).toFixed(2)} руб</p>
                <p>Уникальных клиентов: ${new Set(orders.map(o => o.customerPhone)).size}</p>
                
                <h2>Статистика по товарам</h2>
    `);
    
    let productStats = {};
    orders.forEach(order => {
        order.items.forEach(item => {
            if (!productStats[item.name]) {
                productStats[item.name] = {
                    name: item.name,
                    quantity: 0,
                    revenue: 0,
                    orders: 0
                };
            }
            productStats[item.name].quantity += item.quantity;
            productStats[item.name].revenue += item.price * item.quantity;
            productStats[item.name].orders++;
        });
    });
    
    const allProducts = Object.values(productStats)
        .sort((a, b) => b.revenue - a.revenue);
    
    printWindow.document.write(`
        <table>
            <thead>
                <tr>
                    <th>Товар</th>
                    <th>Продано, шт</th>
                    <th>Кол-во заказов</th>
                    <th>Выручка, руб</th>
                    <th>Средняя цена, руб</th>
                </tr>
            </thead>
            <tbody>
    `);
    
    allProducts.forEach(product => {
        const avgPrice = product.revenue / product.quantity;
        printWindow.document.write(`
            <tr>
                <td>${product.name}</td>
                <td>${product.quantity}</td>
                <td>${product.orders}</td>
                <td>${product.revenue.toFixed(2)}</td>
                <td>${avgPrice.toFixed(2)}</td>
            </tr>
        `);
    });
    
    const totalQuantity = allProducts.reduce((sum, p) => sum + p.quantity, 0);
    const totalRevenue = allProducts.reduce((sum, p) => sum + p.revenue, 0);
    
    printWindow.document.write(`
            <tr class="total">
                <td><strong>ИТОГО:</strong></td>
                <td><strong>${totalQuantity}</strong></td>
                <td><strong>${allProducts.length}</strong></td>
                <td><strong>${totalRevenue.toFixed(2)}</strong></td>
                <td></td>
            </tr>
        </tbody>
        </table>
        
        <div class="no-print" style="margin-top: 30px;">
            <button onclick="window.print()">Печать</button>
            <button onclick="window.close()">Закрыть</button>
        </div>
        
        <script>
            window.onload = function() {
                // Автоматическая печать
                setTimeout(() => {
                    window.print();
                }, 500);
            };
        </script>
    </body>
    </html>
    `);
    
    printWindow.document.close();
}

// Обновление дат доставки
function updateDeliveryDates() {
    const container = document.getElementById('delivery-dates');
    const cartContainer = document.getElementById('next-delivery-dates');
    
    if (!container && !cartContainer) return;
    
    const today = new Date();
    const dates = [];
    
    // Найти ближайшие 4 пятницы
    for (let i = 0; i < 28; i++) {
        const date = new Date(today);
        date.setDate(today.getDate() + i);
        if (date.getDay() === 5) { // 5 = пятница
            dates.push(new Date(date));
            if (dates.length >= 4) break;
        }
    }
    
    const datesHTML = dates.map(date => {
        const isToday = date.toDateString() === today.toDateString();
        const day = date.getDate();
        const month = date.toLocaleDateString('ru-RU', { month: 'long' });
        const weekday = date.toLocaleDateString('ru-RU', { weekday: 'long' });
        
        return `
            <div class="delivery-date ${isToday ? 'today' : ''}">
                <div class="day">${day}</div>
                <div class="month">${month}</div>
                <div class="weekday">${weekday}</div>
            </div>
        `;
    }).join('');
    
    if (container) {
        container.innerHTML = `
            <div class="delivery-dates-list">
                ${datesHTML}
            </div>
        `;
    }
    
    if (cartContainer) {
        const nextFriday = dates[0];
        if (nextFriday) {
            const formattedDate = nextFriday.toLocaleDateString('ru-RU', {
                day: 'numeric',
                month: 'long',
                weekday: 'long'
            });
            cartContainer.innerHTML = `
                <p><strong>Ближайшая доставка:</strong> ${formattedDate}</p>
            `;
        }
    }
}

// Фильтрация заказов в админке
function filterAdminOrders(filter) {
    const filteredOrders = [...orders];
    let result = filteredOrders;
    
    const today = new Date();
    const weekAgo = new Date();
    weekAgo.setDate(today.getDate() - 7);
    
    switch(filter) {
        case 'today':
            result = filteredOrders.filter(order => {
                const orderDate = new Date(order.date);
                return orderDate.toDateString() === today.toDateString();
            });
            break;
        case 'week':
            result = filteredOrders.filter(order => {
                const orderDate = new Date(order.date);
                return orderDate >= weekAgo;
            });
            break;
        case 'new':
            result = filteredOrders.filter(order => order.status === 'рассмотрен');
            break;
        case 'processing':
            result = filteredOrders.filter(order => 
                order.status === 'готовим' || order.status === 'готов'
            );
            break;
        case 'delivery':
            result = filteredOrders.filter(order => order.status === 'везём');
            break;
        case 'completed':
            result = filteredOrders.filter(order => order.status === 'получите заказ');
            break;
    }
    
    // Сортировка по дате (новые сверху)
    result.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    loadAdminOrdersList(result);
}

// Загрузка списка заказов для админки
function loadAdminOrdersList(ordersList = orders) {
    const container = document.getElementById('admin-orders-list');
    if (!container) return;
    
    container.innerHTML = '';
    
    if (ordersList.length === 0) {
        container.innerHTML = '<p>Заказов нет</p>';
        return;
    }
    
    // Группировка заказов по клиентам для сводки
    const customerOrders = {};
    
    ordersList.forEach(order => {
        const customerKey = `${order.customerName}|${order.customerPhone}`;
        if (!customerOrders[customerKey]) {
            customerOrders[customerKey] = {
                name: order.customerName,
                phone: order.customerPhone,
                orders: [],
                totalOrders: 0,
                totalAmount: 0
            };
        }
        customerOrders[customerKey].orders.push(order);
        customerOrders[customerKey].totalOrders++;
        customerOrders[customerKey].totalAmount += order.total;
    });
    
    // Сначала показываем сводку по клиентам
    let html = `
        <div class="customers-summary-section">
            <h4><i class="fas fa-users"></i> Сводка по клиентам (${Object.keys(customerOrders).length} клиентов)</h4>
            <div class="customers-summary-list">
    `;
    
    Object.values(customerOrders)
        .sort((a, b) => b.totalAmount - a.totalAmount)
        .forEach(customer => {
            html += `
                <div class="customer-summary-item">
                    <div class="customer-summary-header">
                        <span class="customer-name">${customer.name}</span>
                        <span class="customer-phone">${customer.phone}</span>
                        <span class="customer-stats">
                            <span class="orders-count">${customer.totalOrders} заказ(ов)</span>
                            <span class="total-amount">${customer.totalAmount.toFixed(2)} руб</span>
                        </span>
                    </div>
                    <button class="btn btn-small" onclick="toggleCustomerOrders('${customer.name}', '${customer.phone}')">
                        <i class="fas fa-chevron-down"></i> Показать заказы
                    </button>
                    <div class="customer-orders-details" id="orders-${customer.name}-${customer.phone}" style="display: none;">
                        ${customer.orders.map(order => `
                            <div class="customer-order-item">
                                <div class="order-info">
                                    <span>Заказ #${order.id}</span>
                                    <span>${new Date(order.date).toLocaleDateString('ru-RU')}</span>
                                    <span>${order.total} руб</span>
                                    <span class="status-badge ${getStatusClass(order.status)}">${getStatusText(order.status)}</span>
                                </div>
                                <div class="order-items">
                                    ${order.items.map(item => `
                                        <div class="order-item">
                                            <span>${item.name} (${item.weight}) × ${item.quantity}</span>
                                            <span>${item.price * item.quantity} руб</span>
                                        </div>
                                    `).join('')}
                                </div>
                                <select class="order-status-select" onchange="updateOrderStatus(${order.id}, this.value)" style="margin-top: 10px;">
                                    <option value="рассмотрен" ${order.status === 'рассмотрен' ? 'selected' : ''}>Рассмотрен</option>
                                    <option value="готовим" ${order.status === 'готовим' ? 'selected' : ''}>Готовим</option>
                                    <option value="готов" ${order.status === 'готов' ? 'selected' : ''}>Готов</option>
                                    <option value="везём" ${order.status === 'везём' ? 'selected' : ''}>Везём</option>
                                    <option value="получите заказ" ${order.status === 'получите заказ' ? 'selected' : ''}>Можно получить</option>
                                </select>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        });
    
    html += `
            </div>
        </div>
        
        <div class="all-orders-section">
            <h4><i class="fas fa-list"></i> Все заказы (${ordersList.length})</h4>
    `;
    
    // Затем показываем все заказы по отдельности
    ordersList.forEach(order => {
        const date = new Date(order.date).toLocaleDateString('ru-RU', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
        
        html += `
            <div class="admin-order">
                <div class="order-header">
                    <div>
                        <h4>Заказ №${order.id}</h4>
                        <p class="order-date">${date}</p>
                        <p><strong>Клиент:</strong> ${order.customerName}</p>
                        <p><strong>Телефон:</strong> ${order.customerPhone}</p>
                    </div>
                    <div>
                        <select class="order-status-select" onchange="updateOrderStatus(${order.id}, this.value)">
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
                    <p><strong>Способ оплаты:</strong> ${order.paymentMethod === 'qr' ? 'QR-код' : order.paymentMethod === 'cash' ? 'Наличные' : 'Карта'}</p>
                    ${order.comment ? `<p><strong>Комментарий:</strong> ${order.comment}</p>` : ''}
                </div>
                
                <div class="order-total">
                    Итого: ${order.total} руб.
                </div>
            </div>
        `;
    });
    
    html += `</div>`;
    container.innerHTML = html;
}

// Переключение показа заказов клиента
function toggleCustomerOrders(name, phone) {
    const elementId = `orders-${name}-${phone}`;
    const element = document.getElementById(elementId);
    const button = event.target.closest('button');
    
    if (element.style.display === 'none') {
        element.style.display = 'block';
        button.innerHTML = '<i class="fas fa-chevron-up"></i> Скрыть заказы';
    } else {
        element.style.display = 'none';
        button.innerHTML = '<i class="fas fa-chevron-down"></i> Показать заказы';
    }
}

// Экспорт заказов
function exportOrders() {
    const csv = convertOrdersToCSV(orders);
    downloadCSV(csv, `заказы_${new Date().toISOString().split('T')[0]}.csv`);
    showNotification('Заказы экспортированы в CSV файл');
}

function convertOrdersToCSV(ordersList) {
    let csv = 'ID,Дата,Клиент,Телефон,Способ получения,Адрес,Способ оплаты,Статус,Товары,Общая сумма\n';
    
    ordersList.forEach(order => {
        const items = order.items.map(item => 
            `${item.name} (${item.weight}) x${item.quantity}`
        ).join('; ');
        
        const row = [
            order.id,
            new Date(order.date).toLocaleDateString('ru-RU'),
            `"${order.customerName}"`,
            order.customerPhone,
            order.deliveryType === 'pickup' ? 'Самовывоз' : 'Доставка',
            order.deliveryAddress || '',
            order.paymentMethod === 'qr' ? 'QR-код' : order.paymentMethod === 'cash' ? 'Наличные' : 'Карта',
            getStatusText(order.status),
            `"${items}"`,
            order.total.toFixed(2)
        ].join(',');
        
        csv += row + '\n';
    });
    
    return csv;
}

function downloadCSV(csv, filename) {
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// ... остальной код остается таким же как в предыдущих версиях ...

// Фильтрация заказов в админке
function filterAdminOrders(filter) {
    loadAdminOrders(filter);
}

// Обновление статуса заказа
function updateOrderStatus(orderId, newStatus) {
    const orderIndex = orders.findIndex(order => order.id === orderId);
    if (orderIndex !== -1) {
        orders[orderIndex].status = newStatus;
        localStorage.setItem('orders', JSON.stringify(orders));
        showNotification(`Статус заказа №${orderId} изменен на "${getStatusText(newStatus)}"`);
        
        // Обновить историю заказов, если пользователь на странице заказов
        if (document.getElementById('orders-section').classList.contains('active') && currentUser) {
            loadOrderHistory();
        }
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

// Сохранение настроек
function saveSettings() {
    siteSettings.siteName = document.getElementById('site-name').value;
    siteSettings.adminEmail = document.getElementById('admin-email').value;
    siteSettings.emailNotifications = document.getElementById('email-notifications').checked;
    siteSettings.freeDeliveryMin = parseFloat(document.getElementById('free-delivery-min').value);
    
    localStorage.setItem('siteSettings', JSON.stringify(siteSettings));
    
    showNotification('Настройки сохранены');
}

// Функция для показа админ-панели
function showAdminSection() {
    if (currentUser && currentUser.email === 'admin@sobko.ru') {
        showSection('admin');
    } else {
        showNotification('Доступ только для администратора!', 'error');
        showLoginModal();
    }
}