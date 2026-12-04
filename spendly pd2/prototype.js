const income = 85000;
const expenses = [
  { title: 'Maisto produktai', category: 'Maistas', amount: 5840 },
  { title: 'Kambario nuoma', category: 'Būstas', amount: 20000 },
];
const format = new Intl.NumberFormat('lt-LT', { style: 'currency', currency: 'EUR' });
const form = document.querySelector('#operation-form');
const list = document.querySelector('#operations');
const status = document.querySelector('#status');

function render() {
  const total = expenses.reduce((sum, item) => sum + item.amount, 0);
  document.querySelector('#expenses').textContent = format.format(total / 100);
  document.querySelector('#balance').textContent = format.format((income - total) / 100);
  const items = expenses.map((item) => {
    const row = document.createElement('li');
    row.textContent = `${item.title} · ${item.category} · ${format.format(item.amount / 100)}`;
    return row;
  });
  list.replaceChildren(...items);
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const title = data.get('title').trim();
  if (title.length < 2) {
    status.textContent = 'Įveskite bent dviejų simbolių pavadinimą.';
    form.elements.title.focus();
    return;
  }
  expenses.push({
    title,
    category: data.get('category'),
    amount: Math.round(Number(data.get('amount')) * 100),
  });
  render();
  form.reset();
  status.textContent = 'Pavyzdinė išlaida pridėta.';
});

render();
