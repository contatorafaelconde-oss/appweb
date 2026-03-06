const viewMode = document.getElementById('viewMode');
const clientePanel = document.getElementById('clientePanel');
const empresaPanel = document.getElementById('empresaPanel');
const submitClientData = document.getElementById('submitClientData');
const updatesArea = document.getElementById('updatesArea');
const popup = document.getElementById('popup');
const clientStatus = document.getElementById('clientStatus');

const STORAGE_KEY = 'clientUpdates';
const channel = new BroadcastChannel('client-updates-channel');

function switchPanel(mode) {
  clientePanel.classList.toggle('active', mode === 'cliente');
  empresaPanel.classList.toggle('active', mode === 'empresa');
  if (mode === 'empresa') {
    renderUpdates();
  }
}

function readFileAsDataUrl(file) {
  return new Promise((resolve) => {
    if (!file) {
      resolve('');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });
}

function getUpdates() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
}

function saveUpdate(update) {
  const updates = getUpdates();
  updates.unshift(update);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updates));
}

function showPopup(message) {
  popup.textContent = message;
  popup.classList.remove('hidden');

  setTimeout(() => {
    popup.classList.add('hidden');
  }, 3200);
}

function buildUpdateCard(update) {
  const card = document.createElement('article');
  card.className = 'update-card';

  const dataFormatada = new Date(update.createdAt).toLocaleString('pt-BR');

  card.innerHTML = `
    <h3>${update.clientName}</h3>
    <p><strong>Data:</strong> ${dataFormatada}</p>
    <p><strong>Código de barras:</strong> ${update.barcode}</p>
    <p><strong>Preço:</strong> R$ ${Number(update.price).toFixed(2)}</p>
    <p><strong>Chave da nota fiscal:</strong> ${update.invoiceKey}</p>
    <p><strong>Solicitação:</strong> ${update.requestText}</p>
  `;

  if (update.photoDataUrl) {
    const image = document.createElement('img');
    image.src = update.photoDataUrl;
    image.alt = `Foto do produto enviada por ${update.clientName}`;
    card.appendChild(image);
  }

  return card;
}

function renderUpdates() {
  const updates = getUpdates();
  updatesArea.innerHTML = '';

  if (updates.length === 0) {
    updatesArea.innerHTML = '<p>Nenhuma atualização enviada ainda.</p>';
    return;
  }

  updates.forEach((update) => {
    updatesArea.appendChild(buildUpdateCard(update));
  });
}

async function handleClientSubmit() {
  const clientName = document.getElementById('clientName').value.trim();
  const barcode = document.getElementById('barcode').value.trim();
  const price = document.getElementById('price').value.trim();
  const invoiceKey = document.getElementById('invoiceKey').value.trim();
  const requestText = document.getElementById('requestText').value.trim();
  const photoFile = document.getElementById('productPhoto').files[0];

  if (!clientName || !barcode || !price || !invoiceKey || !requestText) {
    clientStatus.textContent = 'Preencha todos os campos obrigatórios.';
    clientStatus.style.color = '#b00020';
    return;
  }

  if (!/^\d{44}$/.test(invoiceKey)) {
    clientStatus.textContent = 'A chave da nota fiscal deve conter exatamente 44 dígitos.';
    clientStatus.style.color = '#b00020';
    return;
  }

  const photoDataUrl = await readFileAsDataUrl(photoFile);
  const update = {
    clientName,
    barcode,
    price,
    invoiceKey,
    requestText,
    photoDataUrl,
    createdAt: new Date().toISOString(),
  };

  saveUpdate(update);
  channel.postMessage({ type: 'client-update', payload: update });

  clientStatus.textContent = 'Solicitação enviada com sucesso para a empresa.';
  clientStatus.style.color = '#0c9444';
  document.getElementById('clientForm').reset();
}

viewMode.addEventListener('change', (event) => {
  switchPanel(event.target.value);
});

submitClientData.addEventListener('click', handleClientSubmit);

channel.onmessage = (event) => {
  if (event.data?.type === 'client-update') {
    renderUpdates();
    showPopup(`Nova atualização de ${event.data.payload.clientName}`);
  }
};

window.addEventListener('storage', (event) => {
  if (event.key === STORAGE_KEY) {
    renderUpdates();
    showPopup('Painel atualizado com nova solicitação de cliente');
  }
});

switchPanel('cliente');
renderUpdates();
