// Конфигурация Firebase
const firebaseConfig = {
    apiKey: "ВАШ_API_KEY",
    authDomain: "ВАШ_PROJECT.firebaseapp.com",
    projectId: "ВАШ_PROJECT",
    storageBucket: "ВАШ_PROJECT.appspot.com",
    messagingSenderId: "ВАШ_SENDER_ID",
    appId: "ВАШ_APP_ID"
};

// Инициализация Firebase
const app = firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();
const storage = firebase.storage();

// Функция синхронизации
class SyncManager {
    constructor() {
        this.isOnline = navigator.onLine;
        this.pendingChanges = [];
        this.init();
    }
    
    init() {
        // Проверка соединения
        window.addEventListener('online', () => this.handleOnline());
        window.addEventListener('offline', () => this.handleOffline());
        
        // Авторизация анонимного пользователя
        this.authAnonymously();
    }
    
    // Анонимная авторизация
    async authAnonymously() {
        try {
            await auth.signInAnonymously();
            console.log('Анонимная авторизация успешна');
            this.setupListeners();
        } catch (error) {
            console.error('Ошибка авторизации:', error);
        }
    }
    
    // Настройка слушателей Firestore
    setupListeners() {
        // Слушатель для товаров
        db.collection('products').onSnapshot((snapshot) => {
            const products = [];
            snapshot.forEach(doc => {
                products.push({ id: doc.id, ...doc.data() });
            });
            
            // Обновить локальные данные
            localStorage.setItem('products', JSON.stringify(products));
            
            // Обновить страницу
            if (typeof loadProductsToPage === 'function') {
                loadProductsToPage();
            }
            
            // Обновить админ-панель
            if (typeof loadAdminProducts === 'function') {
                loadAdminProducts();
            }
        });
        
        // Слушатель для настроек
        db.collection('settings').doc('site').onSnapshot((doc) => {
            if (doc.exists) {
                const settings = doc.data();
                localStorage.setItem('siteSettings', JSON.stringify(settings));
                
                // Обновить настройки на странице
                if (typeof applySiteSettings === 'function') {
                    applySiteSettings();
                }
            }
        });
        
        // Слушатель для заказов (только для администратора)
        if (currentUser?.email === 'admin@sobko.ru') {
            db.collection('orders').onSnapshot((snapshot) => {
                const orders = [];
                snapshot.forEach(doc => {
                    orders.push({ id: doc.id, ...doc.data() });
                });
                
                localStorage.setItem('orders', JSON.stringify(orders));
                
                // Обновить историю заказов
                if (typeof loadOrderHistory === 'function') {
                    loadOrderHistory();
                }
                
                // Обновить админ-панель
                if (typeof loadAdminOrders === 'function') {
                    loadAdminOrders();
                }
            });
        }
    }
    
    // Синхронизация товаров
    async syncProducts() {
        try {
            const productsRef = db.collection('products');
            const snapshot = await productsRef.get();
            
            if (snapshot.empty) {
                // Если коллекция пуста, загрузить данные по умолчанию
                const defaultProducts = getDefaultProducts();
                const batch = db.batch();
                
                defaultProducts.forEach(product => {
                    const docRef = productsRef.doc(product.id.toString());
                    batch.set(docRef, {
                        name: product.name,
                        category: product.category,
                        description: product.description,
                        weight: product.weight,
                        price: product.price,
                        image: product.image || '',
                        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                    });
                });
                
                await batch.commit();
                console.log('Товары загружены в Firebase');
            }
        } catch (error) {
            console.error('Ошибка синхронизации товаров:', error);
        }
    }
    
    // Синхронизация настроек
    async syncSettings() {
        try {
            const settingsRef = db.collection('settings').doc('site');
            const doc = await settingsRef.get();
            
            if (!doc.exists) {
                // Если настроек нет, загрузить по умолчанию
                const defaultSettings = getDefaultSettings();
                await settingsRef.set({
                    ...defaultSettings,
                    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                });
                console.log('Настройки загружены в Firebase');
            }
        } catch (error) {
            console.error('Ошибка синхронизации настроек:', error);
        }
    }
    
    // Сохранение товара
    async saveProduct(product) {
        try {
            const productData = {
                name: product.name,
                category: product.category,
                description: product.description,
                weight: product.weight,
                price: product.price,
                image: product.image || '',
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            };
            
            if (product.id) {
                await db.collection('products').doc(product.id.toString()).update(productData);
            } else {
                const docRef = await db.collection('products').add(productData);
                product.id = docRef.id;
            }
            
            return product;
        } catch (error) {
            console.error('Ошибка сохранения товара:', error);
            throw error;
        }
    }
    
    // Удаление товара
    async deleteProduct(productId) {
        try {
            await db.collection('products').doc(productId.toString()).delete();
        } catch (error) {
            console.error('Ошибка удаления товара:', error);
            throw error;
        }
    }
    
    // Сохранение настроек
    async saveSiteSettings(settings) {
        try {
            await db.collection('settings').doc('site').set({
                ...settings,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
        } catch (error) {
            console.error('Ошибка сохранения настроек:', error);
            throw error;
        }
    }
    
    // Создание заказа
    async createOrder(order) {
        try {
            const orderData = {
                ...order,
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            };
            
            const docRef = await db.collection('orders').add(orderData);
            order.id = docRef.id;
            
            // Отправить уведомление администратору
            await this.sendAdminNotification(order);
            
            return order;
        } catch (error) {
            console.error('Ошибка создания заказа:', error);
            throw error;
        }
    }
    
    // Обновление статуса заказа
    async updateOrderStatus(orderId, status) {
        try {
            await db.collection('orders').doc(orderId.toString()).update({
                status: status,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
        } catch (error) {
            console.error('Ошибка обновления статуса заказа:', error);
            throw error;
        }
    }
    
    // Отправка уведомления администратору
    async sendAdminNotification(order) {
        try {
            await db.collection('notifications').add({
                type: 'new_order',
                orderId: order.id,
                customerName: order.customerName,
                total: order.total,
                read: false,
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });
        } catch (error) {
            console.error('Ошибка отправки уведомления:', error);
        }
    }
    
    // Загрузка изображения
    async uploadImage(file, path) {
        try {
            const storageRef = storage.ref();
            const imageRef = storageRef.child(`${path}/${Date.now()}_${file.name}`);
            const snapshot = await imageRef.put(file);
            const downloadURL = await snapshot.ref.getDownloadURL();
            return downloadURL;
        } catch (error) {
            console.error('Ошибка загрузки изображения:', error);
            throw error;
        }
    }
    
    // Обработка онлайн/оффлайн
    handleOnline() {
        this.isOnline = true;
        console.log('Соединение восстановлено');
        this.syncPendingChanges();
    }
    
    handleOffline() {
        this.isOnline = false;
        console.log('Потеряно соединение с интернетом');
    }
    
    // Синхронизация отложенных изменений
    async syncPendingChanges() {
        while (this.pendingChanges.length > 0) {
            const change = this.pendingChanges.shift();
            try {
                await change();
            } catch (error) {
                console.error('Ошибка синхронизации отложенного изменения:', error);
                this.pendingChanges.unshift(change); // Вернуть в очередь
                break;
            }
        }
    }
    
    // Добавить изменение в очередь
    queueChange(changeFunction) {
        this.pendingChanges.push(changeFunction);
        if (this.isOnline) {
            this.syncPendingChanges();
        }
    }
}

// Создание экземпляра синхронизации
const syncManager = new SyncManager();