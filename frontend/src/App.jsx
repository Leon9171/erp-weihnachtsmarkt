import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Coins,
  LayoutGrid,
  LogOut,
  Package2,
  Plus,
  RefreshCw,
  ReceiptText,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import { supabase } from './lib/supabase';

const STORAGE_KEY_ARTICLES = 'erp-weihnachtsmarkt-articles';
const STORAGE_KEY_TOPPINGS = 'erp-weihnachtsmarkt-toppings';
const STORAGE_KEY_ORDERS = 'erp-weihnachtsmarkt-orders';
const STORAGE_KEY_EXPENSES = 'erp-weihnachtsmarkt-expenses';
const STORAGE_KEY_CATEGORIES = 'erp-weihnachtsmarkt-categories';

const getArticleCategories = (articles) =>
  [...new Set(articles.map((article) => article.category?.trim()).filter(Boolean))];

const defaultArticles = [
  { id: 'art-1', name: 'Crepe', price: 4.5, costPrice: 1.7, category: 'Süß', stock: 48 },
  { id: 'art-2', name: 'Waffel', price: 3.8, costPrice: 1.4, category: 'Süß', stock: 36 },
  { id: 'art-3', name: 'Heiße Schokolade', price: 3.2, costPrice: 1.2, category: 'Getränk', stock: 62 },
];

const defaultToppings = [
  { id: 'top-1', name: 'Nutella', price: 1.2, articleId: 'art-1', articleName: 'Crepe' },
  { id: 'top-2', name: 'Erdbeeren', price: 1.5, articleId: 'art-2', articleName: 'Waffel' },
  { id: 'top-3', name: 'Krokant', price: 1.1, articleId: 'art-1', articleName: 'Crepe' },
];

const defaultOrders = [
  {
    id: 'ORD-1001',
    customer: 'Anna M.',
    customerNumber: 'K-1001',
    status: 'offen',
    createdAt: '2026-10-21T09:15:00.000Z',
    total: 11.8,
    items: [{ articleName: 'Crepe', quantity: 2, toppings: ['Nutella', 'Krokant'] }],
  },
  {
    id: 'ORD-1002',
    customer: 'Müller',
    customerNumber: 'K-1002',
    status: 'offen',
    createdAt: '2026-10-21T10:05:00.000Z',
    total: 9.5,
    items: [{ articleName: 'Waffel', quantity: 1, toppings: ['Erdbeeren'] }],
  },
];

const defaultExpenses = [
  { id: 'exp-1', title: 'Mehl und Zutaten', category: 'Material', amount: 120, occurredOn: '2026-10-21', note: 'Grundstoffe für Crepes' },
  { id: 'exp-2', title: 'Gas & Betrieb', category: 'Betriebskosten', amount: 80, occurredOn: '2026-10-22', note: 'Heizung und Betrieb' },
];

const formatMoney = (value) =>
  new Intl.NumberFormat('de-DE', {
    style: 'currency',
    currency: 'EUR',
  }).format(Number(value || 0));

function useStoredState(key, fallback) {
  const [state, setState] = useState(() => {
    const stored = localStorage.getItem(key);
    if (!stored) {
      return fallback;
    }

    try {
      return JSON.parse(stored);
    } catch {
      return fallback;
    }
  });

  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(state));
  }, [key, state]);

  return [state, setState];
}

function PageHeader({ title, showBack = false }) {
  return (
    <div className={`page-header${showBack ? ' subpage-header' : ''}`}>
      {showBack ? (
        <Link to="/" className="back-link">
          <ArrowLeft size={18} /> Zurück
        </Link>
      ) : null}
      <div>
        <h1>{title}</h1>
      </div>
      <ReloadButton />
    </div>
  );
}

function ReloadButton() {
  return (
    <button
      type="button"
      className="reload-page-button"
      aria-label="Seite neu laden"
      title="Seite neu laden"
      onClick={() => window.location.reload()}
    >
      <RefreshCw size={16} />
    </button>
  );
}

function DashboardPage({ articles, orders, expenses }) {
  const openOrders = orders.filter(
    (order) =>
      order.status === 'offen' &&
      order.items?.some((item) => item.showInOpenOrders !== false && !item.done)
  );

  const quickLinks = [
    {
      to: '/offene-auftraege',
      title: 'Offene Aufträge',
      description: `${openOrders.length} wartende Bestellungen`,
      accent: 'orange',
      icon: ClipboardList,
    },
    {
      to: '/artikel',
      title: 'Artikel',
      description: `${articles.length} Produkte gepflegt`,
      accent: 'blue',
      icon: Package2,
    },
    {
      to: '/bestellungen',
      title: 'Bestellungen',
      description: 'Neue Bestellung erfassen',
      accent: 'pink',
      icon: ShoppingCart,
    },
    {
      to: '/auftraege-loeschen',
      title: 'Aufträge löschen',
      description: 'Erfasste Bestellungen entfernen',
      accent: 'orange',
      icon: Trash2,
    },
    {
      to: '/ausgaben',
      title: 'Ausgaben',
      description: `${expenses.length} Einträge`,
      accent: 'blue',
      icon: ReceiptText,
    },
    {
      to: '/finanzen',
      title: 'Finanzen',
      description: 'Ertrag und Wirtschaftlichkeit',
      accent: 'green',
      icon: Coins,
    },
  ];

  return (
    <div>
      <PageHeader title="Dashboard" />

      <div className="dashboard-links">
        {quickLinks.map(({ to, title, description, accent, icon: Icon }) => (
          <Link key={title} to={to} className={`dashboard-link ${accent}`}>
            <span className="dashboard-icon">
              <Icon size={20} />
            </span>
            <div>
              <strong>{title}</strong>
              <small>{description}</small>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

function ArticlesPage({ articles, setArticles, toppings, setToppings, categories, setCategories }) {
  const [articleName, setArticleName] = useState('');
  const [articlePrice, setArticlePrice] = useState('');
  const [articleCategory, setArticleCategory] = useState(categories[0] || '');
  const [showInOpenOrders, setShowInOpenOrders] = useState(true);

  const [categoryName, setCategoryName] = useState('');
  const [toppingName, setToppingName] = useState('');
  const [toppingPrice, setToppingPrice] = useState('');
  const [selectedToppingArticleId, setSelectedToppingArticleId] = useState(articles[0]?.id || '');

  useEffect(() => {
    if (!selectedToppingArticleId && articles[0]) {
      setSelectedToppingArticleId(articles[0].id);
    }
  }, [articles, selectedToppingArticleId]);

  useEffect(() => {
    if (!articleCategory && categories[0]) {
      setArticleCategory(categories[0]);
    }
  }, [articleCategory, categories]);

  const addCategory = (event) => {
    event.preventDefault();
    const name = categoryName.trim();
    if (!name || categories.some((category) => category.toLowerCase() === name.toLowerCase())) {
      return;
    }

    setCategories((current) => [...current, name]);
    setArticleCategory(name);
    setCategoryName('');
  };

  const removeCategory = (name) => {
    setCategories((current) => current.filter((category) => category !== name));
    setArticles((current) =>
      current.map((article) => (article.category === name ? { ...article, category: '' } : article))
    );
    setArticleCategory((current) => (current === name ? '' : current));
  };

  const addArticle = (event) => {
    event.preventDefault();
    const name = articleName.trim();
    if (!name) {
      return;
    }

    setArticles((current) => [
      ...current,
      {
        id: `art-${Date.now()}`,
        name,
        price: Number(articlePrice || 0),
        category: articleCategory,
        showInOpenOrders,
      },
    ]);

    setArticleName('');
    setArticlePrice('');
    setShowInOpenOrders(true);
  };

  const removeArticle = (id) => {
    setArticles((current) => current.filter((item) => item.id !== id));
  };

  const toggleArticleOpenOrder = (id, value) => {
    setArticles((current) =>
      current.map((item) => (item.id === id ? { ...item, showInOpenOrders: value } : item))
    );
  };

  const addTopping = (event) => {
    event.preventDefault();
    const name = toppingName.trim();
    const article = articles.find((item) => item.id === selectedToppingArticleId);

    if (!name || !article) {
      return;
    }

    setToppings((current) => [
      ...current,
      {
        id: `top-${Date.now()}`,
        name,
        price: Number(toppingPrice || 0),
        articleId: article.id,
        articleName: article.name,
      },
    ]);

    setToppingName('');
    setToppingPrice('');
  };

  const removeTopping = (id) => {
    setToppings((current) => current.filter((item) => item.id !== id));
  };

  return (
    <div>
      <PageHeader title="Artikel verwalten" showBack />

      <div className="two-column">
        <form className="panel" onSubmit={addCategory}>
          <h2>Kategorie anlegen</h2>
          <label>
            Name
            <input
              value={categoryName}
              onChange={(event) => setCategoryName(event.target.value)}
              placeholder="z. B. Getränke"
              required
            />
          </label>
          <button className="primary" type="submit">
            <Plus size={16} /> Kategorie hinzufügen
          </button>
          {categories.length ? (
            <div className="category-chip-list">
              {categories.map((category) => (
                <span key={category} className="category-chip">
                  {category}
                  <button
                    type="button"
                    onClick={() => removeCategory(category)}
                    aria-label={`Kategorie ${category} löschen`}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          ) : null}
        </form>

        <form className="panel" onSubmit={addArticle}>
          <h2>Neuen Artikel anlegen</h2>
          <div className="form-grid">
            <label>
              Name
              <input value={articleName} onChange={(e) => setArticleName(e.target.value)} placeholder="z. B. Crepe" />
            </label>
            <label>
              Verkaufspreis
              <input type="number" min="0" step="0.1" value={articlePrice} onChange={(e) => setArticlePrice(e.target.value)} placeholder="4.50" />
            </label>
            <label>
              Kategorie
              <select value={articleCategory} onChange={(event) => setArticleCategory(event.target.value)}>
                <option value="">Allgemein</option>
                {categories.map((category) => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </label>
          </div>
          <label className="article-open-order-toggle">
            <input
              type="checkbox"
              checked={showInOpenOrders}
              onChange={(event) => setShowInOpenOrders(event.target.checked)}
            />
            In offenen Aufträgen anzeigen
          </label>
          <button className="primary" type="submit">
            <Plus size={16} /> Artikel hinzufügen
          </button>
        </form>

        <form className="panel" onSubmit={addTopping}>
          <h2>Topping anlegen</h2>
          <div className="form-grid">
            <label>
              Artikel
              <select value={selectedToppingArticleId} onChange={(e) => setSelectedToppingArticleId(e.target.value)}>
                {articles.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Name
              <input value={toppingName} onChange={(e) => setToppingName(e.target.value)} placeholder="z. B. Nutella" />
            </label>
            <label>
              Preis
              <input type="number" min="0" step="0.1" value={toppingPrice} onChange={(e) => setToppingPrice(e.target.value)} placeholder="1.20" />
            </label>
          </div>
          <button className="primary" type="submit">
            <Plus size={16} /> Topping hinzufügen
          </button>
        </form>
      </div>

      <div className="two-column list-blocks">
        <div className="panel">
          <h2>Artikel</h2>
          <div className="list">
            {articles.map((article) => (
              <div key={article.id} className="list-item">
                <div>
                  <strong>{article.name}</strong>
                  <small>{article.category || 'Allgemein'}</small>
                  <label className="article-open-order-toggle">
                    <input
                      type="checkbox"
                      checked={article.showInOpenOrders !== false}
                      onChange={(event) => toggleArticleOpenOrder(article.id, event.target.checked)}
                    />
                    In offenen Aufträgen anzeigen
                  </label>
                </div>
                <div className="list-meta">
                  <span>{formatMoney(article.price)}</span>
                  <button
                    type="button"
                    className="icon-button"
                    onClick={() => removeArticle(article.id)}
                    aria-label={`${article.name} löschen`}
                    title="Artikel löschen"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="panel">
          <h2>Toppings</h2>
          <div className="list">
            {toppings.map((topping) => (
              <div key={topping.id} className="list-item">
                <div>
                  <strong>{topping.name}</strong>
                  <small>{topping.articleName || 'Allgemein'}</small>
                </div>
                <div className="list-meta">
                  <span>{formatMoney(topping.price)}</span>
                  <button
                    type="button"
                    className="icon-button"
                    onClick={() => removeTopping(topping.id)}
                    aria-label={`${topping.name} löschen`}
                    title="Topping löschen"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function getNextOrderNumber(existingOrders) {
  const usedNumbers = new Set(
    existingOrders
      .map((order) => String(order.id || '').match(/^(?:ORD-)?(\d+)$/i))
      .filter(Boolean)
      .map((match) => Number(match[1]))
  );
  let nextNumber = 1;
  while (usedNumbers.has(nextNumber)) {
    nextNumber += 1;
  }

  return `ORD-${nextNumber}`;
}

function OrdersPage({ articles, toppings, categories, orders, setOrders }) {
  const [customerNumber, setCustomerNumber] = useState('');
  const [customerNumberError, setCustomerNumberError] = useState('');
  const [quantities, setQuantities] = useState({});
  const [legacyProducts, setLegacyProducts] = useState([]);
  const [isOrderListOpen, setIsOrderListOpen] = useState(false);
  const [editingOrderId, setEditingOrderId] = useState(null);
  const [saveMessage, setSaveMessage] = useState('');
  const [receipt, setReceipt] = useState(null);
  const catalog = useMemo(
    () =>
      articles.flatMap((article) => {
        const articleToppings = toppings.filter((topping) => topping.articleId === article.id);
        const category = article.category || 'Allgemein';

        if (articleToppings.length) {
          return articleToppings.map((topping) => ({
            key: `${article.id}::${topping.id}`,
            articleId: article.id,
            articleName: article.name,
            name: topping.name,
            toppings: [topping.name],
            price: Number(article.price || 0) + Number(topping.price || 0),
            category,
            showInOpenOrders: article.showInOpenOrders !== false,
          }));
        }

        return [{
          key: `${article.id}::base`,
          articleId: article.id,
          articleName: article.name,
          name: article.name,
          toppings: [],
          price: Number(article.price || 0),
          category,
          showInOpenOrders: article.showInOpenOrders !== false,
        }];
      }),
    [articles, toppings]
  );
  const products = [...catalog, ...legacyProducts];
  const positions = products
    .filter((product) => Number(quantities[product.key] || 0) > 0)
    .map((product) => ({
      ...product,
      quantity: Number(quantities[product.key]),
    }));
  const groupedProducts = useMemo(() => {
    const groups = new Map();
    products.forEach((product) => {
      if (!groups.has(product.category)) groups.set(product.category, []);
      groups.get(product.category).push(product);
    });
    return [...groups.entries()];
  }, [catalog, legacyProducts]);
  const setProductQuantity = (key, quantity) => {
    setQuantities((current) => {
      const next = { ...current };
      if (quantity > 0) {
        next[key] = quantity;
      } else {
        delete next[key];
      }
      return next;
    });
  };

  const orderTotal = positions.reduce((sum, position) => sum + position.price * position.quantity, 0);
  const editingOrder = orders.find((order) => order.id === editingOrderId) || null;
  const displayedOrderNumber = editingOrder?.id || getNextOrderNumber(orders);
  const requiresCustomerNumber = positions.some((position) => position.showInOpenOrders);

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!positions.length) {
      return;
    }

    if (requiresCustomerNumber && !customerNumber) {
      setCustomerNumberError('Bitte wähle eine Kundennummer aus.');
      return;
    }

    const items = positions.map((position) => {
      const existingItem = editingOrder?.items.find(
        (item) =>
          item.articleName === position.articleName &&
          [...(item.toppings || [])].sort().join('|') === [...position.toppings].sort().join('|') &&
          (item.showInOpenOrders !== false) === position.showInOpenOrders
      );

      return {
        articleName: position.articleName,
        quantity: position.quantity,
        toppings: position.toppings,
        showInOpenOrders: position.showInOpenOrders,
        done: Boolean(existingItem?.done),
      };
    });

    if (editingOrder) {
      const updatedOrder = {
        ...editingOrder,
        customer: customerNumber.trim() || 'K-000',
        customerNumber: customerNumber.trim() || 'K-000',
        status: items.length > 0 && items.every((item) => item.done) ? 'erledigt' : 'offen',
        total: Number(orderTotal.toFixed(2)),
        items,
      };

      setOrders((current) =>
        current.map((order) => (order.id === editingOrder.id ? updatedOrder : order))
      );
      setSaveMessage(`Bestellung ${editingOrder.id} wurde aktualisiert.`);
      setEditingOrderId(null);
      setCustomerNumber('');
      setCustomerNumberError('');
      setQuantities({});
      setLegacyProducts([]);
      return;
    }

    const newOrder = {
      id: getNextOrderNumber(orders),
      customer: customerNumber.trim() || 'K-000',
      customerNumber: customerNumber.trim() || 'K-000',
      status: 'offen',
      paymentConfirmed: false,
      createdAt: new Date().toISOString(),
      total: Number(orderTotal.toFixed(2)),
      items,
    };

    setOrders((current) => [newOrder, ...current]);
    setReceipt(newOrder);
    setCustomerNumber('');
    setCustomerNumberError('');
    setQuantities({});
    setLegacyProducts([]);
  };

  const editExistingOrder = (order) => {
    setEditingOrderId(order.id);
    setCustomerNumber(order.customerNumber || '');
    setCustomerNumberError('');
    const nextLegacyProducts = [];
    const nextQuantities = {};
    order.items.forEach((item, index) => {
      const itemToppings = item.toppings || [];
      let product = catalog.find(
        (entry) =>
          entry.articleName === item.articleName &&
          [...entry.toppings].sort().join('|') === [...itemToppings].sort().join('|')
      );

      if (!product) {
        const article = articles.find((entry) => entry.name === item.articleName);
        const toppingTotal = itemToppings.reduce((sum, toppingName) => {
          const topping = toppings.find((entry) => entry.name === toppingName);
          return sum + Number(topping?.price || 0);
        }, 0);
        product = {
          key: `legacy-${order.id}-${index}`,
          articleId: article?.id || '',
          articleName: item.articleName,
          name: itemToppings.length ? itemToppings.join(', ') : item.articleName,
          toppings: itemToppings,
          price: Number(article?.price || 0) + toppingTotal,
          category: article?.category || 'Bestehende Positionen',
          showInOpenOrders: item.showInOpenOrders !== false,
        };
        nextLegacyProducts.push(product);
      }

      nextQuantities[product.key] = (nextQuantities[product.key] || 0) + Math.max(1, Number(item.quantity || 1));
    });
    setLegacyProducts(nextLegacyProducts);
    setQuantities(nextQuantities);
    setIsOrderListOpen(false);
    setSaveMessage('');
  };

  const cancelOrderEdit = () => {
    setEditingOrderId(null);
    setCustomerNumber('');
    setCustomerNumberError('');
    setQuantities({});
    setLegacyProducts([]);
  };

  const confirmPayment = () => {
    const items = receipt.items.map((item) =>
      item.showInOpenOrders === false ? { ...item, done: true } : item
    );
    const paidOrder = {
      ...receipt,
      paymentConfirmed: true,
      items,
      status: items.every((item) => Boolean(item.done)) ? 'erledigt' : 'offen',
    };

    setOrders((current) =>
      current.map((order) => (order.id === receipt.id ? paidOrder : order))
    );
    setReceipt(null);
  };

  return (
    <div>
      <PageHeader title="Bestellung erfassen" showBack />
      {saveMessage ? <p className="order-save-message" role="status">{saveMessage}</p> : null}

      <form className="panel" onSubmit={handleSubmit}>
        {editingOrder ? <h2>Bestellung {editingOrder.id} bearbeiten</h2> : null}
        <div className="order-number-banner" aria-live="polite">
          <span>Auftragsnummer</span>
          <strong>{displayedOrderNumber}</strong>
        </div>
        <div className="order-catalog">
          {groupedProducts.length ? groupedProducts.map(([category, categoryProducts]) => {
            const articleGroups = new Map();
            categoryProducts.forEach((product) => {
              const key = product.articleId || product.articleName;
              if (!articleGroups.has(key)) articleGroups.set(key, []);
              articleGroups.get(key).push(product);
            });

            return (
              <section key={category} className="order-category-section">
                <h2>{category}</h2>
                {[...articleGroups.values()].map((articleProducts) => (
                  <div key={articleProducts[0].key} className="order-product-group">
                    {articleProducts.length > 1 || articleProducts[0].toppings.length ? (
                      <h3>{articleProducts[0].articleName}</h3>
                    ) : null}
                    <div className="order-product-grid">
                      {articleProducts.map((product) => {
                        const quantity = Number(quantities[product.key] || 0);
                        return (
                          <article key={product.key} className={`order-product-card${quantity ? ' selected' : ''}`}>
                            <div className="order-product-description">
                              <strong>{product.name}</strong>
                            </div>
                            <div className="quantity-stepper" aria-label={`${product.name} Menge`}>
                              <button
                                type="button"
                                onClick={() => setProductQuantity(product.key, quantity - 1)}
                                disabled={!quantity}
                                aria-label={`${product.name} verringern`}
                              >
                                −
                              </button>
                              <span aria-live="polite">{quantity}</span>
                              <button
                                type="button"
                                onClick={() => setProductQuantity(product.key, quantity + 1)}
                                aria-label={`${product.name} erhöhen`}
                              >
                                +
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </section>
            );
          }) : (
            <p className="empty-state">Lege zuerst Artikel und Kategorien unter „Artikel verwalten“ an.</p>
          )}
        </div>

        <section className="customer-number-picker" aria-labelledby="customer-number-heading">
          <h2 id="customer-number-heading">
            Kundennummer{requiresCustomerNumber ? ' *' : ''}
          </h2>
          <p>
            {requiresCustomerNumber
              ? 'Wähle eine Nummer von 1 bis 20.'
              : 'Optional für Artikel ohne offenen Auftrag.'}
          </p>
          <div
            className="customer-number-grid"
            role="group"
            aria-label="Kundennummer auswählen"
            aria-invalid={Boolean(customerNumberError)}
            aria-describedby={customerNumberError ? 'customer-number-error' : undefined}
          >
            {Array.from({ length: 20 }, (_, index) => String(index + 1)).map((number) => (
              <button
                type="button"
                key={number}
                className={`customer-number-option${customerNumber === number ? ' selected' : ''}`}
                aria-pressed={customerNumber === number}
                onClick={() => {
                  setCustomerNumber(number);
                  setCustomerNumberError('');
                }}
              >
                {number}
              </button>
            ))}
            {editingOrder && customerNumber && !/^(?:[1-9]|1\d|20)$/.test(customerNumber) ? (
              <button
                type="button"
                className="customer-number-option legacy selected"
                aria-pressed={true}
                onClick={() => {
                  setCustomerNumber(editingOrder.customerNumber);
                  setCustomerNumberError('');
                }}
              >
                {editingOrder.customerNumber}
              </button>
            ) : null}
          </div>
          {customerNumberError ? (
            <p className="customer-number-error" id="customer-number-error" role="alert">
              {customerNumberError}
            </p>
          ) : null}
        </section>

        <div className="summary-box">
          <strong>Gesamtpreis:</strong> {formatMoney(orderTotal)}
        </div>

        <button className="primary" type="submit">
          <ShoppingCart size={16} /> {editingOrder ? 'Änderungen speichern' : 'Bestellung aufnehmen'}
        </button>
        {editingOrder ? (
          <button type="button" className="secondary-button order-edit-cancel" onClick={cancelOrderEdit}>
            Bearbeitung abbrechen
          </button>
        ) : null}
      </form>

      {receipt ? (
        <div className="receipt-overlay" onClick={() => setReceipt(null)}>
          <div className="receipt-panel" onClick={(event) => event.stopPropagation()}>
            <div className="receipt-header">
              <div>
                <span className="receipt-label">Abrechnung</span>
                <h3>{receipt.id}</h3>
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={() => setReceipt(null)}
                aria-label="Abrechnung schließen"
              >
                ×
              </button>
            </div>

            <div className="receipt-list">
              {receipt.items.map((item, index) => {
                const basePrice = articles.find((entry) => entry.name === item.articleName)?.price || 0;
                const toppingTotal = (item.toppings || []).reduce((sum, toppingName) => {
                  const topping = toppings.find((entry) => entry.name === toppingName);
                  return sum + Number(topping?.price || 0);
                }, 0);

                return (
                  <div key={`${receipt.id}-${index}`} className="receipt-item">
                    <div className="receipt-item-main">
                      <strong>{item.quantity}x {item.articleName}</strong>
                      {item.toppings?.length > 0 ? <small>{item.toppings.join(', ')}</small> : <small>ohne Extras</small>}
                    </div>
                    <span>{formatMoney((basePrice + toppingTotal) * Number(item.quantity || 1))}</span>
                  </div>
                );
              })}
            </div>

            <div className="receipt-total">
              <span>Gesamt</span>
              <strong>{formatMoney(receipt.total)}</strong>
            </div>

            <div className="receipt-actions">
              <button type="button" className="primary" onClick={confirmPayment}>
                bezahlt
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <div className="order-management-actions">
        <button
          type="button"
          className="secondary-button"
          onClick={() => {
            setIsOrderListOpen((isOpen) => !isOpen);
            setSaveMessage('');
          }}
        >
          <ClipboardList size={16} />
          {isOrderListOpen ? 'Bestellungen schließen' : 'Vorhandene Bestellungen bearbeiten'}
        </button>
      </div>

      {isOrderListOpen ? (
        <div className="panel existing-orders-panel">
          <div className="open-orders-section-heading">
            <div>
              <h2>Vorhandene Bestellungen</h2>
              <p>Bestellung auswählen, um Kundennummer oder Positionen zu korrigieren.</p>
            </div>
            <span className="open-orders-count">{orders.length} gesamt</span>
          </div>
          {orders.length ? (
            <div className="list">
              {[...orders].map((order) => (
                <button
                  type="button"
                  key={order.id}
                  className="existing-order-row"
                  onClick={() => editExistingOrder(order)}
                >
                  <span>
                    <strong>{order.customerNumber || 'Keine Kundennummer'}</strong>
                    <small>{order.items?.map((item) => `${item.quantity}× ${item.articleName}`).join(', ')}</small>
                  </span>
                  <span className="existing-order-meta">
                    <strong>{formatMoney(order.total)}</strong>
                    <small>{order.status === 'erledigt' ? 'Erledigt' : 'Offen'}</small>
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <p className="empty-state">Noch keine Bestellungen vorhanden.</p>
          )}
        </div>
      ) : null}
    </div>
  );
}

function DeleteOrdersPage({ orders, setOrders }) {
  const [pendingDeleteId, setPendingDeleteId] = useState(null);

  const deleteOrder = (orderId) => {
    setOrders((current) => current.filter((order) => order.id !== orderId));
    setPendingDeleteId(null);
  };

  return (
    <div>
      <PageHeader title="Aufträge löschen" showBack />
      <div className="panel">
        <div className="open-orders-section-heading">
          <div>
            <h2>Bestellungen</h2>
            <p>Bestellungen werden dauerhaft aus dem gemeinsamen ERP entfernt.</p>
          </div>
          <span className="open-orders-count">{orders.length} gesamt</span>
        </div>
        {orders.length === 0 ? (
          <p className="empty-state">Keine Bestellungen vorhanden.</p>
        ) : (
          <div className="list">
            {orders.map((order) => {
              const date = order.createdAt ? new Date(order.createdAt) : null;
              const formattedDate =
                date && !Number.isNaN(date.getTime())
                  ? date.toLocaleDateString('de-DE')
                  : 'Datum unbekannt';

              return (
                <div key={order.id} className="order-delete-item">
                  <div className="list-item">
                    <div className="order-delete-details">
                      <strong>{order.id}</strong>
                      <span>
                        Kundennummer: {order.customerNumber || '—'} · {formattedDate} · {order.status || 'offen'}
                      </span>
                      <small>
                        {(order.items || [])
                          .map((item) => `${item.quantity}× ${item.articleName}`)
                          .join(', ') || 'Keine Positionen'}
                      </small>
                    </div>
                    <div className="list-meta">
                      <strong>{formatMoney(order.total)}</strong>
                      <button
                        type="button"
                        className="icon-button"
                        onClick={() => setPendingDeleteId(order.id)}
                        aria-label={`Bestellung ${order.id} löschen`}
                        title="Bestellung löschen"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                  {pendingDeleteId === order.id ? (
                    <div className="delete-confirmation" role="alert">
                      <span>Bestellung {order.id} wirklich löschen?</span>
                      <div className="delete-confirm-actions">
                        <button
                          type="button"
                          className="secondary-button"
                          onClick={() => setPendingDeleteId(null)}
                        >
                          Abbrechen
                        </button>
                        <button
                          type="button"
                          className="delete-confirm-button"
                          onClick={() => deleteOrder(order.id)}
                        >
                          Löschen
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function OpenOrdersPage({ orders, setOrders }) {
  const openOrders = orders
    .filter(
      (order) =>
        order.status === 'offen' &&
        order.items?.some((item) => item.showInOpenOrders !== false && !item.done)
    )
    .sort((a, b) => {
      const aCreatedAt = new Date(a.createdAt || '').getTime();
      const bCreatedAt = new Date(b.createdAt || '').getTime();
      const aTimestamp = Number.isNaN(aCreatedAt) ? Number.POSITIVE_INFINITY : aCreatedAt;
      const bTimestamp = Number.isNaN(bCreatedAt) ? Number.POSITIVE_INFINITY : bCreatedAt;
      return aTimestamp - bTimestamp;
    });
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [pendingConfirmation, setPendingConfirmation] = useState(false);
  const [pendingItemAction, setPendingItemAction] = useState(null);

  const selectedOrder = orders.find((order) => order.id === selectedOrderId) || null;

  const toggleItemDone = (orderId, itemIndex) => {
    const targetOrder = orders.find((order) => order.id === orderId);
    const targetItem = targetOrder?.items?.[itemIndex];
    if (!targetOrder || !targetItem) {
      return;
    }

    setPendingItemAction({
      orderId,
      itemIndex,
      nextDone: !Boolean(targetItem.done),
    });
  };

  const confirmItemToggle = () => {
    if (!pendingItemAction) {
      return;
    }

    const { orderId, itemIndex, nextDone } = pendingItemAction;

    setOrders((current) =>
      current.map((order) => {
        if (order.id !== orderId) {
          return order;
        }

        const updatedItems = order.items.map((item, index) => {
          if (index !== itemIndex) {
            return item;
          }

          return { ...item, done: nextDone };
        });

        const allDone = updatedItems.length > 0 && updatedItems.every((item) => Boolean(item.done));

        return {
          ...order,
          items: updatedItems,
          status: allDone ? 'erledigt' : 'offen',
        };
      })
    );

    setPendingItemAction(null);
  };

  const completeOrder = (id) => {
    setOrders((current) =>
      current.map((order) =>
        order.id === id ? { ...order, status: 'erledigt', items: order.items.map((item) => ({ ...item, done: true })) } : order
      )
    );
    setSelectedOrderId(null);
    setPendingConfirmation(false);
  };

  return (
    <div className="open-orders-page">
      <PageHeader title="Offene Aufträge" showBack />
      <div className="panel open-orders-panel">
        <div className="open-orders-section-heading">
          <div>
            <h2>Auftragsübersicht</h2>
            <p>Auftrag auswählen, um Positionen abzuhaken.</p>
          </div>
          <span className="open-orders-count">{openOrders.length} offen</span>
        </div>
        {openOrders.length === 0 ? (
          <div className="open-orders-empty">
            <span><CheckCircle2 size={24} /></span>
            <strong>Alles erledigt</strong>
            <p>Im Moment gibt es keine offenen Aufträge.</p>
          </div>
        ) : (
          <div className="queue-list">
            {openOrders.map((order) => (
              <button
                key={order.id}
                type="button"
                className="queue-item order-select-button"
                onClick={() => {
                  setSelectedOrderId(order.id);
                  setPendingConfirmation(false);
                }}
                aria-label={`Auftrag für Kundennummer ${order.customerNumber || 'nicht angegeben'} öffnen`}
              >
                <span className="queue-identifier">
                  <small>Kundennummer</small>
                  <strong>{order.customerNumber || '—'}</strong>
                </span>
                <span className="queue-order-summary">
                  <small>Bestellt</small>
                  {(order.items || [])
                    .filter((item) => item.showInOpenOrders !== false)
                    .map((item, index) => (
                    <span key={`${order.id}-${index}`} className="queue-order-item">
                      <strong>{item.quantity}× {item.articleName}</strong>
                      {item.toppings?.length ? <small>{item.toppings.join(', ')}</small> : null}
                    </span>
                    ))}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {selectedOrder ? (
        <div className="receipt-overlay" onClick={() => setSelectedOrderId(null)}>
          <div className="order-detail-panel" onClick={(event) => event.stopPropagation()}>
            <div className="receipt-header">
              <div>
                <h3>Bestelldetails</h3>
              </div>
              <button type="button" className="icon-button" onClick={() => setSelectedOrderId(null)}>
                ×
              </button>
            </div>

            <div className="order-detail-meta">
              <span className="order-customer-number">
                <small>Kundennummer</small>
                <strong>{selectedOrder.customerNumber || '—'}</strong>
              </span>
            </div>

            <div className="order-item-list">
              {selectedOrder.items.map((item, index) => ({ item, index }))
                .filter(({ item }) => item.showInOpenOrders !== false)
                .map(({ item, index }) => {
                const isDone = Boolean(item.done);

                return (
                  <button
                    key={`${selectedOrder.id}-${index}`}
                    type="button"
                    className={`order-item-toggle ${isDone ? 'done' : ''}`}
                    onClick={() => toggleItemDone(selectedOrder.id, index)}
                  >
                    <div>
                      <strong>{item.quantity}x {item.articleName}</strong>
                      {item.toppings.length > 0 ? <small>{item.toppings.join(', ')}</small> : <small>ohne Extras</small>}
                    </div>
                    <span>{isDone ? 'erledigt' : 'offen'}</span>
                  </button>
                );
              })}
            </div>

            {pendingItemAction ? (
              <div className="confirm-box">
                <p>
                  {pendingItemAction.nextDone ? 'Position als erledigt markieren?' : 'Position als offen zurücksetzen?'}
                </p>
                <div className="confirm-actions">
                  <button type="button" className="secondary-button" onClick={() => setPendingItemAction(null)}>
                    Abbrechen
                  </button>
                  <button type="button" className="primary" onClick={confirmItemToggle}>
                    {pendingItemAction.nextDone ? 'Ja, erledigt' : 'Ja, zurücksetzen'}
                  </button>
                </div>
              </div>
            ) : pendingConfirmation ? (
              <div className="confirm-box">
                <p>Auftrag wirklich als erledigt markieren?</p>
                <div className="confirm-actions">
                  <button type="button" className="secondary-button" onClick={() => setPendingConfirmation(false)}>
                    Abbrechen
                  </button>
                  <button type="button" className="primary" onClick={() => completeOrder(selectedOrder.id)}>
                    Ja, erledigt
                  </button>
                </div>
              </div>
            ) : (
              <button type="button" className="primary order-complete-button" onClick={() => setPendingConfirmation(true)}>
                <CheckCircle2 size={15} /> Als erledigt markieren
              </button>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ExpensesPage({ articles, expenses, setExpenses }) {
  const [title, setTitle] = useState('');
  const [articleId, setArticleId] = useState('');
  const [amount, setAmount] = useState('');
  const [occurredOn, setOccurredOn] = useState(new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState('');

  const categoryTotals = useMemo(() => {
    const totals = { 'Wareneinsatz': 0, 'Allgemeine Ausgabe': 0 };

    expenses.forEach((expense) => {
      const key = expense.articleId ? 'Wareneinsatz' : 'Allgemeine Ausgabe';
      totals[key] = (totals[key] || 0) + Number(expense.amount || 0);
    });

    return Object.entries(totals)
      .filter(([, total]) => total > 0)
      .map(([name, total]) => ({ name, total }));
  }, [expenses]);

  const addExpense = (event) => {
    event.preventDefault();
    const nextTitle = title.trim();
    if (!nextTitle || !amount) {
      return;
    }

    const assignedArticle = articles.find((article) => article.id === articleId);
    setExpenses((current) => [
      {
        id: `exp-${Date.now()}`,
        title: nextTitle,
        category: assignedArticle ? 'Wareneinsatz' : 'Allgemeine Ausgabe',
        articleId: assignedArticle?.id || '',
        articleName: assignedArticle?.name || '',
        amount: Number(amount),
        occurredOn,
        note: note.trim(),
      },
      ...current,
    ]);

    setTitle('');
    setArticleId('');
    setAmount('');
    setNote('');
    setOccurredOn(new Date().toISOString().slice(0, 10));
  };

  const removeExpense = (id) => {
    setExpenses((current) => current.filter((expense) => expense.id !== id));
  };

  return (
    <div>
      <PageHeader title="Ausgaben" showBack />

      <div className="two-column">
        <form className="panel expenses-form" onSubmit={addExpense}>
          <h2>Neue Ausgabe erfassen</h2>
          <div className="form-grid">
            <label>
              Bezeichnung
              <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="z. B. Mehl" />
            </label>
            <label>
              Artikel zuordnen (optional)
              <select value={articleId} onChange={(event) => setArticleId(event.target.value)}>
                <option value="">Allgemeine Ausgabe</option>
                {articles.map((article) => (
                  <option key={article.id} value={article.id}>
                    {article.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Betrag
              <input type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="120" />
            </label>
            <label>
              Datum
              <input type="date" value={occurredOn} onChange={(e) => setOccurredOn(e.target.value)} />
            </label>
          </div>

          <label>
            Notiz
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="z. B. Lieferkosten für Zutaten" />
          </label>

          <button className="primary" type="submit">
            <Plus size={16} /> Ausgabe speichern
          </button>
        </form>

        <div className="panel">
          <h2>Ausgabenübersicht</h2>
          {categoryTotals.length === 0 ? (
            <p className="empty-state">Noch keine Ausgaben erfasst.</p>
          ) : (
            <div className="category-list">
              {categoryTotals.map(({ name, total }) => (
                <div key={name} className="list-item compact">
                  <strong>{name}</strong>
                  <span>{formatMoney(total)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="panel">
        <h2>Erfasste Ausgaben</h2>
        {expenses.length === 0 ? (
          <p className="empty-state">Keine Ausgaben vorhanden.</p>
        ) : (
          <div className="list">
            {expenses.map((expense) => (
              <div key={expense.id} className="list-item">
                <div>
                  <strong>{expense.title}</strong>
                  <span>
                  {expense.articleId ? 'Wareneinsatz' : 'Allgemeine Ausgabe'}
                  {expense.articleId && expense.articleName ? ` · ${expense.articleName}` : ''}
                  {' • '}{new Date(expense.occurredOn).toLocaleDateString('de-DE')}
                  </span>
                  {expense.note ? <small>{expense.note}</small> : null}
                </div>
                <div className="list-meta">
                  <span>{formatMoney(expense.amount)}</span>
                  <button
                    type="button"
                    className="icon-button"
                    onClick={() => removeExpense(expense.id)}
                    aria-label={`${expense.title} löschen`}
                    title="Ausgabe löschen"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function FinancePage({ articles, toppings, orders, expenses }) {
  const toppingLookup = useMemo(
    () => new Map(toppings.map((topping) => [topping.name.toLowerCase(), topping])),
    [toppings]
  );

  const itemPerformance = useMemo(() => {
    const metrics = new Map();

    orders.forEach((order) => {
      (order.items || []).forEach((item) => {
        const article = articles.find((entry) => entry.name === item.articleName) || null;
        const quantity = Number(item.quantity || 0);
        const toppingRevenue = (item.toppings || []).reduce((sum, toppingName) => {
          const topping = toppingLookup.get(String(toppingName).toLowerCase());
          return sum + Number(topping?.price || 0);
        }, 0);
        const sellingPrice = Number(article?.price || 0) + toppingRevenue;
        const costPrice = Number(article?.costPrice || 0);

        const row = metrics.get(item.articleName) || {
          name: item.articleName,
          sold: 0,
          revenue: 0,
          cost: 0,
        };

        row.sold += quantity;
        row.revenue += sellingPrice * quantity;
        row.cost += costPrice * quantity;
        metrics.set(item.articleName, row);
      });
    });

    expenses
      .filter((expense) => expense.articleId)
      .forEach((expense) => {
        const article = articles.find((entry) => entry.id === expense.articleId);
        const name = article?.name || expense.articleName || 'Unbekannter Artikel';
        const row = metrics.get(name) || {
          name,
          sold: 0,
          revenue: 0,
          cost: 0,
        };

        row.cost += Number(expense.amount || 0);
        metrics.set(name, row);
      });

    return [...metrics.values()]
      .map((entry) => ({
        ...entry,
        profit: entry.revenue - entry.cost,
        margin: entry.revenue ? ((entry.revenue - entry.cost) / entry.revenue) * 100 : 0,
      }))
      .sort((a, b) => b.profit - a.profit);
  }, [articles, orders, expenses, toppingLookup]);

  const totalRevenue = orders.reduce((sum, order) => sum + Number(order.total || 0), 0);
  const totalCost = itemPerformance.reduce((sum, item) => sum + Number(item.cost || 0), 0);
  const generalExpenses = expenses
    .filter((expense) => !expense.articleId)
    .reduce((sum, expense) => sum + Number(expense.amount || 0), 0);
  const grossProfit = totalRevenue - totalCost;
  const netProfit = grossProfit - generalExpenses;
  const netMargin = totalRevenue ? (netProfit / totalRevenue) * 100 : 0;
  const revenueOrders = [...orders].sort((a, b) => {
    const dateA = new Date(a.createdAt || 0).getTime();
    const dateB = new Date(b.createdAt || 0).getTime();
    return (Number.isNaN(dateB) ? 0 : dateB) - (Number.isNaN(dateA) ? 0 : dateA);
  });

  return (
    <div>
      <PageHeader title="Finanzen" showBack />

      <div className="summary-grid">
        <div className="metric-card blue">
          <span>Gesamtumsatz</span>
          <strong>{formatMoney(totalRevenue)}</strong>
        </div>
        <div className="metric-card blue">
          <span>Wareneinsatz</span>
          <strong>{formatMoney(totalCost)}</strong>
        </div>
        <div className="metric-card green">
          <span>Bruttogewinn</span>
          <strong>{formatMoney(grossProfit)}</strong>
        </div>
        <div className="metric-card orange">
          <span>Ausgaben</span>
          <strong>{formatMoney(generalExpenses)}</strong>
        </div>
        <div className="metric-card blue">
          <span>Nettoergebnis</span>
          <strong>{formatMoney(netProfit)}</strong>
        </div>
        <div className="metric-card green">
          <span>Netto-Marge</span>
          <strong>{netMargin.toFixed(1)}%</strong>
        </div>
      </div>

      <div className="panel order-revenue-panel">
        <div className="open-orders-section-heading">
          <div>
            <h2>Einnahmen nach Bestellung</h2>
            <p>Einzelübersicht der erfassten Bestellungen.</p>
          </div>
          <span className="open-orders-count">{orders.length} Bestellungen</span>
        </div>
        {revenueOrders.length === 0 ? (
          <p className="empty-state">Noch keine Bestellungen vorhanden.</p>
        ) : (
          <div className="order-revenue-list">
            {revenueOrders.map((order) => {
              const date = order.createdAt ? new Date(order.createdAt) : null;
              const formattedDate =
                date && !Number.isNaN(date.getTime())
                  ? new Intl.DateTimeFormat('de-DE', {
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    }).format(date)
                  : 'Datum unbekannt';

              return (
                <div key={order.id} className="order-revenue-row">
                  <div className="order-revenue-details">
                    <div className="order-revenue-heading">
                      <strong>{order.id}</strong>
                      <span>{formatMoney(order.total)}</span>
                    </div>
                    <small>
                      Kundennummer: {order.customerNumber || '—'} <span aria-hidden="true">·</span> {formattedDate}
                    </small>
                    <div className="order-revenue-items">
                      {(order.items || []).map((item, index) => (
                        <span key={`${order.id}-${index}`}>
                          {item.quantity}× {item.articleName}
                          {item.toppings?.length ? ` · ${item.toppings.join(', ')}` : ''}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="two-column">
        <div className="panel">
          <h2>Ausgabenarten</h2>
          {generalExpenses === 0 ? (
            <p className="empty-state">Noch keine allgemeinen Ausgaben erfasst.</p>
          ) : (
            <div className="category-list">
              <div className="list-item compact">
                <strong>Allgemeine Ausgabe</strong>
                <span>{formatMoney(generalExpenses)}</span>
              </div>
            </div>
          )}
        </div>

        <div className="panel">
          <h2>Artikelwirtschaftlichkeit</h2>
          {itemPerformance.length === 0 ? (
            <p className="empty-state">Noch keine Verkäufe erfasst.</p>
          ) : (
            <div className="finance-table">
              <div className="finance-row finance-header">
                <span>Artikel</span>
                <span>Verk.</span>
                <span>Umsatz</span>
                <span>Kosten</span>
                <span>Gewinn</span>
              </div>
              {itemPerformance.map((item) => (
                <div key={item.name} className="finance-row">
                  <span>{item.name}</span>
                  <span>{item.sold}</span>
                  <span>{formatMoney(item.revenue)}</span>
                  <span>{formatMoney(item.cost)}</span>
                  <span className={item.profit >= 0 ? 'profit-positive' : 'profit-negative'}>
                    {formatMoney(item.profit)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);

    const { error: loginError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (loginError) {
      setError('Anmeldung fehlgeschlagen. Prüfe E-Mail-Adresse und Passwort.');
    }

    setIsSubmitting(false);
  };

  return (
    <div className="app-shell auth-shell">
      <main className="content auth-content">
        <div className="auth-brand">
          <div className="brand-mark"><LayoutGrid size={18} /></div>
          <span>ERP Weihnachtsmarkt</span>
          <ReloadButton />
        </div>
        <form className="panel auth-panel" onSubmit={handleSubmit}>
          <h1>Anmelden</h1>
          <p>Mit deinem ERP-Teamkonto anmelden.</p>
          <label>
            E-Mail-Adresse
            <input
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label>
            Passwort
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>
          {error ? <p className="auth-error" role="alert">{error}</p> : null}
          <button className="primary" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Anmeldung läuft …' : 'Anmelden'}
          </button>
        </form>
      </main>
    </div>
  );
}

function PasswordSetupPage({ user }) {
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (password !== passwordConfirmation) {
      setError('Die Passwörter stimmen nicht überein.');
      return;
    }

    setIsSubmitting(true);
    const { error: updateError } = await supabase.auth.updateUser({
      password,
      data: { ...user.user_metadata, erp_password_set: true },
    });

    if (updateError) {
      setError(`Passwort konnte nicht gespeichert werden: ${updateError.message}`);
    }
    setIsSubmitting(false);
  };

  return (
    <div className="app-shell auth-shell">
      <main className="content auth-content">
        <div className="auth-brand">
          <div className="brand-mark"><LayoutGrid size={18} /></div>
          <span>ERP Weihnachtsmarkt</span>
          <ReloadButton />
        </div>
        <form className="panel auth-panel" onSubmit={handleSubmit}>
          <h1>Passwort festlegen</h1>
          <p>Lege ein Passwort für dein ERP-Teamkonto fest.</p>
          <label>
            Neues Passwort
            <input
              type="password"
              autoComplete="new-password"
              minLength={8}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>
          <label>
            Passwort wiederholen
            <input
              type="password"
              autoComplete="new-password"
              minLength={8}
              value={passwordConfirmation}
              onChange={(event) => setPasswordConfirmation(event.target.value)}
              required
            />
          </label>
          {error ? <p className="auth-error" role="alert">{error}</p> : null}
          <button className="primary" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Passwort wird gespeichert …' : 'Passwort speichern'}
          </button>
        </form>
      </main>
    </div>
  );
}

function WorkspaceApp({ session, onSignOut }) {
  const [articles, setArticles] = useStoredState(STORAGE_KEY_ARTICLES, defaultArticles);
  const [toppings, setToppings] = useStoredState(STORAGE_KEY_TOPPINGS, defaultToppings);
  const [orders, setOrders] = useStoredState(STORAGE_KEY_ORDERS, defaultOrders);
  const [expenses, setExpenses] = useStoredState(STORAGE_KEY_EXPENSES, defaultExpenses);
  const [categories, setCategories] = useStoredState(
    STORAGE_KEY_CATEGORIES,
    getArticleCategories(articles)
  );
  const [isWorkspaceReady, setIsWorkspaceReady] = useState(false);
  const [workspaceError, setWorkspaceError] = useState('');
  const [saveError, setSaveError] = useState('');
  const skipFirstSave = useRef(true);

  useEffect(() => {
    let isActive = true;

    const loadWorkspace = async () => {
      const { data: membership, error: membershipError } = await supabase
        .from('erp_members')
        .select('user_id')
        .maybeSingle();

      if (!isActive) return;
      if (membershipError) {
        setWorkspaceError(`Teamzugriff konnte nicht geprüft werden: ${membershipError.message}`);
        return;
      }
      if (!membership) {
        setWorkspaceError('Dieses Konto ist noch nicht für das ERP-Team freigeschaltet.');
        return;
      }

      const { data, error: workspaceLoadError } = await supabase
        .from('erp_workspace_data')
        .select('articles, toppings, orders, expenses, categories')
        .eq('id', 1)
        .maybeSingle();

      if (!isActive) return;
      if (workspaceLoadError) {
        setWorkspaceError(`ERP-Daten konnten nicht geladen werden: ${workspaceLoadError.message}`);
        return;
      }

      if (data) {
        if (Array.isArray(data.articles)) setArticles(data.articles);
        if (Array.isArray(data.toppings)) setToppings(data.toppings);
        if (Array.isArray(data.orders)) setOrders(data.orders);
        if (Array.isArray(data.expenses)) setExpenses(data.expenses);
        setCategories(
          [...new Set([
            ...(Array.isArray(data.categories) ? data.categories : []),
            ...getArticleCategories(Array.isArray(data.articles) ? data.articles : []),
          ])]
        );
        setIsWorkspaceReady(true);
        return;
      }

      const { error: initializeError } = await supabase
        .from('erp_workspace_data')
        .insert({
          id: 1,
          articles,
          toppings,
          orders,
          expenses,
          categories,
        });

      if (!isActive) return;
      if (initializeError && initializeError.code !== '23505') {
        setWorkspaceError(`ERP-Daten konnten nicht initialisiert werden: ${initializeError.message}`);
        return;
      }

      if (initializeError?.code === '23505') {
        const { data: existingData, error: reloadError } = await supabase
          .from('erp_workspace_data')
          .select('articles, toppings, orders, expenses, categories')
          .eq('id', 1)
          .single();

        if (!isActive) return;
        if (reloadError) {
          setWorkspaceError(`ERP-Daten konnten nicht geladen werden: ${reloadError.message}`);
          return;
        }

        setArticles(existingData.articles);
        setToppings(existingData.toppings);
        setOrders(existingData.orders);
        setExpenses(existingData.expenses);
        setCategories(
          [...new Set([
            ...(Array.isArray(existingData.categories) ? existingData.categories : []),
            ...getArticleCategories(existingData.articles || []),
          ])]
        );
      }

      setIsWorkspaceReady(true);
    };

    loadWorkspace();

    return () => {
      isActive = false;
    };
  }, [session.user.id]);

  useEffect(() => {
    if (!isWorkspaceReady) return undefined;
    if (skipFirstSave.current) {
      skipFirstSave.current = false;
      return undefined;
    }

    const timeoutId = window.setTimeout(async () => {
      setSaveError('');

      const { error } = await supabase
        .from('erp_workspace_data')
        .upsert(
          {
            id: 1,
            articles,
            toppings,
            orders,
            expenses,
            categories,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'id' }
        );

      if (error) {
        setSaveError(`Speichern fehlgeschlagen: ${error.message}`);
      }
    }, 500);

    return () => window.clearTimeout(timeoutId);
  }, [isWorkspaceReady, articles, toppings, orders, expenses, categories]);

  if (workspaceError) {
    return (
      <div className="app-shell auth-shell">
        <main className="content auth-content">
          <div className="panel auth-panel auth-access-error">
            <h1>Kein Teamzugriff</h1>
            <p>{workspaceError}</p>
            <p>Bitte wende dich an den ERP-Administrator.</p>
            <button type="button" className="secondary-button" onClick={onSignOut}>Abmelden</button>
          </div>
        </main>
      </div>
    );
  }

  if (!isWorkspaceReady) {
    return (
      <div className="app-shell auth-shell">
        <main className="content auth-content">
          <div className="panel auth-panel"><p>ERP-Daten werden geladen …</p></div>
        </main>
      </div>
    );
  }

  return (
    <>
      {saveError ? <div className="workspace-save-error" role="alert">{saveError}</div> : null}
      <Layout onSignOut={onSignOut}>
        <Routes>
          <Route path="/" element={<DashboardPage articles={articles} orders={orders} expenses={expenses} />} />
          <Route
            path="/artikel"
            element={
              <ArticlesPage
                articles={articles}
                setArticles={setArticles}
                toppings={toppings}
                setToppings={setToppings}
                categories={categories}
                setCategories={setCategories}
              />
            }
          />
          <Route
            path="/bestellungen"
            element={
              <OrdersPage
                articles={articles}
                toppings={toppings}
                categories={categories}
                orders={orders}
                setOrders={setOrders}
              />
            }
          />
          <Route
            path="/auftraege-loeschen"
            element={<DeleteOrdersPage orders={orders} setOrders={setOrders} />}
          />
          <Route path="/offene-auftraege" element={<OpenOrdersPage orders={orders} setOrders={setOrders} />} />
          <Route path="/ausgaben" element={<ExpensesPage articles={articles} expenses={expenses} setExpenses={setExpenses} />} />
          <Route path="/finanzen" element={<FinancePage articles={articles} toppings={toppings} orders={orders} expenses={expenses} />} />
        </Routes>
      </Layout>
    </>
  );
}

function Layout({ children, onSignOut }) {
  const { pathname } = useLocation();

  return (
    <div className="app-shell">
      <main className="content">
        {pathname === '/' ? (
          <header className="topbar">
            <div className="topbar-left">
              <div className="brand-mark">
                <LayoutGrid size={18} />
              </div>
              <h2>ERP Weihnachtsmarkt</h2>
            </div>

            <div className="topbar-actions">
              <ReloadButton />
              <button type="button" className="sign-out-button" onClick={onSignOut}>
                <LogOut size={15} /> Abmelden
              </button>
            </div>
          </header>
        ) : null}

        {children}
      </main>
    </div>
  );
}

export default function App() {
  const [session, setSession] = useState(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    if (!supabase) {
      setIsAuthLoading(false);
      return undefined;
    }

    let isActive = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!isActive) return;
      if (error) setAuthError(`Supabase-Anmeldung konnte nicht geladen werden: ${error.message}`);
      setSession(data?.session || null);
      setIsAuthLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthError('');
    });

    return () => {
      isActive = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) setAuthError(`Abmelden fehlgeschlagen: ${error.message}`);
  };

  if (!supabase) {
    return (
      <div className="app-shell auth-shell">
        <main className="content auth-content">
          <div className="panel auth-panel auth-access-error">
            <h1>Supabase nicht konfiguriert</h1>
            <p>Die Supabase-Projekt-URL und der Publishable Key fehlen in der Frontend-Konfiguration.</p>
          </div>
        </main>
      </div>
    );
  }

  if (isAuthLoading) {
    return (
      <div className="app-shell auth-shell">
        <main className="content auth-content">
          <div className="panel auth-panel"><p>Anmeldung wird geprüft …</p></div>
        </main>
      </div>
    );
  }

  if (!session) {
    return (
      <>
        {authError ? <div className="workspace-save-error" role="alert">{authError}</div> : null}
        <LoginPage />
      </>
    );
  }

  if (!session.user.user_metadata?.erp_password_set) {
    return <PasswordSetupPage user={session.user} />;
  }

  return <WorkspaceApp session={session} onSignOut={handleSignOut} />;
}
