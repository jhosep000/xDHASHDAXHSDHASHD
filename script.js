const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

const currency = new Intl.NumberFormat("es-PE", {
  style: "currency",
  currency: "PEN",
  minimumFractionDigits: 0
});

let cart = JSON.parse(localStorage.getItem("marSolCart") || "[]");
let activePaymentMethod = "yape";
let toastTimer;

const menuBtn = $("#menuBtn");
const nav = $("#nav");
const cartButton = $("#cartButton");
const cartDrawer = $("#cartDrawer");
const closeCart = $("#closeCart");
const overlay = $("#overlay");
const cartItems = $("#cartItems");
const cartEmpty = $("#cartEmpty");
const cartSummary = $("#cartSummary");
const cartCount = $("#cartCount");
const cartSubtotal = $("#cartSubtotal");
const reservationAmount = $("#reservationAmount");
const checkoutButton = $("#checkoutButton");
const checkoutModal = $("#checkoutModal");
const closeCheckout = $("#closeCheckout");
const successModal = $("#successModal");
const paymentForm = $("#paymentForm");
const quoteForm = $("#quoteForm");
const toast = $("#toast");

function showToast(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add("show");
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function saveCart() {
  localStorage.setItem("marSolCart", JSON.stringify(cart));
}

function getSubtotal() {
  return cart.reduce((total, item) => total + item.price * item.quantity, 0);
}

function getReservationAmount() {
  return Math.round(getSubtotal() * 0.3);
}

function renderCart() {
  const itemCount = cart.reduce((total, item) => total + item.quantity, 0);
  const subtotal = getSubtotal();
  const reservation = getReservationAmount();

  cartCount.textContent = itemCount;
  cartSubtotal.textContent = currency.format(subtotal);
  reservationAmount.textContent = currency.format(reservation);

  cartItems.innerHTML = cart.map(item => `
    <div class="cart-item">
      <div>
        <h4>${item.name}</h4>
        <p>${currency.format(item.price * item.quantity)}</p>
        <button class="remove-item" data-remove="${item.id}">Eliminar</button>
      </div>
      <div class="item-actions">
        <button data-action="minus" data-id="${item.id}" aria-label="Restar">−</button>
        <span>${item.quantity}</span>
        <button data-action="plus" data-id="${item.id}" aria-label="Sumar">+</button>
      </div>
    </div>
  `).join("");

  const isEmpty = cart.length === 0;
  cartEmpty.classList.toggle("show", isEmpty);
  cartItems.style.display = isEmpty ? "none" : "block";
  cartSummary.style.display = isEmpty ? "none" : "block";
  saveCart();
}

function addToCart(product) {
  const existing = cart.find(item => item.id === product.id);
  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({ ...product, quantity: 1 });
  }
  renderCart();
  showToast(`${product.name} agregado al carrito`);
}

function updateQuantity(id, change) {
  const item = cart.find(product => product.id === id);
  if (!item) return;
  item.quantity += change;
  if (item.quantity <= 0) {
    cart = cart.filter(product => product.id !== id);
  }
  renderCart();
}

function openCartDrawer() {
  cartDrawer.classList.add("open");
  cartDrawer.setAttribute("aria-hidden", "false");
  overlay.classList.add("show");
  document.body.classList.add("locked");
}

function closeCartDrawer() {
  cartDrawer.classList.remove("open");
  cartDrawer.setAttribute("aria-hidden", "true");
  overlay.classList.remove("show");
  document.body.classList.remove("locked");
}

function openModal(modal) {
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("locked");
}

function closeModal(modal) {
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("locked");
}

function fillCheckoutSummary() {
  const reservation = getReservationAmount();
  $("#checkoutItems").innerHTML = cart.map(item => `
    <div class="checkout-summary-item">
      <span>${item.quantity} × ${item.name}</span>
      <strong>${currency.format(item.price * item.quantity)}</strong>
    </div>
  `).join("");
  $("#checkoutTotal").textContent = currency.format(reservation);
  $("#payAmount").textContent = currency.format(reservation);
}

function calculateEstimate() {
  const eventType = $("#eventType").value;
  const guests = Math.max(10, Number($("#guestCount").value) || 10);
  const district = Number($("#district").value) || 0;

  const baseByEvent = {
    cumpleanos: 350,
    boda: 1600,
    corporativo: 800,
    graduacion: 700,
    babyshower: 450,
    otro: 500
  };

  const guestRateByEvent = {
    cumpleanos: 15,
    boda: 30,
    corporativo: 22,
    graduacion: 18,
    babyshower: 15,
    otro: 17
  };

  const extras = $$('input[name="extra"]:checked').reduce(
    (total, checkbox) => total + Number(checkbox.value),
    0
  );

  const total = baseByEvent[eventType] + guests * guestRateByEvent[eventType] + district + extras;
  $("#estimatePrice").textContent = currency.format(total);
  return total;
}

function selectFilter(filterValue) {
  $$(".filter").forEach(button => {
    button.classList.toggle("active", button.dataset.filter === filterValue);
  });

  $$(".product-card").forEach(card => {
    const show = filterValue === "all" || card.dataset.category === filterValue;
    card.classList.toggle("hidden", !show);
  });
}

function generateDemoQr() {
  const qrGrid = $("#qrGrid");
  const pattern = [
    1,1,1,1,1,0,1,0,1,1,1,
    1,0,0,0,1,1,0,1,1,0,1,
    1,0,1,0,1,0,1,0,1,0,1,
    1,0,0,0,1,1,1,0,1,0,1,
    1,1,1,1,1,0,1,1,1,1,1,
    0,1,0,1,0,1,0,0,1,0,0,
    1,0,1,1,1,0,1,1,0,1,1,
    0,1,0,0,1,1,0,1,1,0,1,
    1,1,1,1,1,0,1,0,1,1,1,
    1,0,0,0,1,1,0,1,1,0,0,
    1,1,1,1,1,0,1,1,0,1,1
  ];

  qrGrid.innerHTML = pattern
    .map(value => `<i class="${value ? "dark" : ""}"></i>`)
    .join("");
}

$$(".add-cart, .package-add").forEach(button => {
  button.addEventListener("click", () => {
    addToCart({
      id: button.dataset.id,
      name: button.dataset.name,
      price: Number(button.dataset.price)
    });
  });
});

cartItems.addEventListener("click", event => {
  const actionButton = event.target.closest("[data-action]");
  const removeButton = event.target.closest("[data-remove]");

  if (actionButton) {
    const change = actionButton.dataset.action === "plus" ? 1 : -1;
    updateQuantity(actionButton.dataset.id, change);
  }

  if (removeButton) {
    cart = cart.filter(item => item.id !== removeButton.dataset.remove);
    renderCart();
  }
});

cartButton.addEventListener("click", openCartDrawer);
closeCart.addEventListener("click", closeCartDrawer);
overlay.addEventListener("click", closeCartDrawer);

menuBtn.addEventListener("click", () => {
  const isOpen = nav.classList.toggle("open");
  menuBtn.setAttribute("aria-expanded", String(isOpen));
});

$$(".nav a").forEach(link => {
  link.addEventListener("click", () => {
    nav.classList.remove("open");
    menuBtn.setAttribute("aria-expanded", "false");
  });
});

$$(".filter").forEach(button => {
  button.addEventListener("click", () => selectFilter(button.dataset.filter));
});

$$("[data-filter-link]").forEach(link => {
  link.addEventListener("click", () => selectFilter(link.dataset.filterLink));
});

checkoutButton.addEventListener("click", () => {
  if (!cart.length) return;
  fillCheckoutSummary();
  closeCartDrawer();
  openModal(checkoutModal);
});

closeCheckout.addEventListener("click", () => closeModal(checkoutModal));

$$(".payment-tab").forEach(tab => {
  tab.addEventListener("click", () => {
    activePaymentMethod = tab.dataset.method;
    $$(".payment-tab").forEach(item => item.classList.remove("active"));
    $$(".payment-panel").forEach(panel => panel.classList.remove("active"));
    tab.classList.add("active");
    $(`#panel-${activePaymentMethod}`).classList.add("active");
  });
});

$("#cardNumber").addEventListener("input", event => {
  const value = event.target.value.replace(/\D/g, "").slice(0, 16);
  event.target.value = value.replace(/(\d{4})(?=\d)/g, "$1 ");
});

$("#cardExpiry").addEventListener("input", event => {
  const value = event.target.value.replace(/\D/g, "").slice(0, 4);
  event.target.value = value.length > 2 ? `${value.slice(0, 2)}/${value.slice(2)}` : value;
});

paymentForm.addEventListener("submit", event => {
  event.preventDefault();

  const methodFields = {
    yape: $("#yapeCode"),
    card: $("#cardNumber"),
    transfer: $("#transferCode")
  };

  if (activePaymentMethod === "card" && ($("#cardNumber").value.length < 19 || !$("#cardExpiry").value || !$("#cardCvv").value)) {
    showToast("Completa los datos de tarjeta de demostración");
    return;
  }

  if (activePaymentMethod !== "card" && !methodFields[activePaymentMethod].value.trim()) {
    showToast("Ingresa un código de operación de demostración");
    return;
  }

  $("#successCode").textContent = `MS-${Date.now().toString().slice(-7)}`;
  closeModal(checkoutModal);
  openModal(successModal);
});

$("#finishButton").addEventListener("click", () => {
  cart = [];
  renderCart();
  paymentForm.reset();
  closeModal(successModal);
  showToast("Reserva de demostración finalizada");
});

["eventType", "guestCount", "district"].forEach(id => {
  $(`#${id}`).addEventListener("input", calculateEstimate);
});

$$('input[name="extra"]').forEach(input => {
  input.addEventListener("change", calculateEstimate);
});

quoteForm.addEventListener("submit", event => {
  event.preventDefault();
  const estimate = calculateEstimate();
  const eventName = $("#eventType").selectedOptions[0].text;
  const guests = $("#guestCount").value;

  addToCart({
    id: `quote-${Date.now()}`,
    name: `Cotización: ${eventName} para ${guests} invitados`,
    price: estimate
  });

  openCartDrawer();
});

const today = new Date();
today.setDate(today.getDate() + 1);
$("#eventDate").min = today.toISOString().split("T")[0];
$("#currentYear").textContent = new Date().getFullYear();

const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.1 });

$$(".reveal").forEach(element => observer.observe(element));

generateDemoQr();
calculateEstimate();
renderCart();
