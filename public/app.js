// Minimal client logic for MakeYaBill
const itemsBody = document.getElementById('itemsBody');
const addItemBtn = document.getElementById('addItem');
const calcBtn = document.getElementById('calcBtn');
const downloadPdfBtn = document.getElementById('downloadPdf');
const resetBtn = document.getElementById('resetBtn');

const previewCompany = document.getElementById('previewCompany');
const previewCustomer = document.getElementById('previewCustomer');
const previewInvoiceNo = document.getElementById('previewInvoiceNo');
const previewDateVal = document.getElementById('previewDateVal');
const previewItems = document.getElementById('previewItems');
const previewSubtotal = document.getElementById('previewSubtotal');
const previewTotal = document.getElementById('previewTotal');
const gstBreakdownEl = document.getElementById('gstBreakdown');

const companyNameEl = document.getElementById('companyName');
const customerNameEl = document.getElementById('customerName');
const invoiceNoEl = document.getElementById('invoiceNo');

// preview elements
const previewLogo = document.getElementById('previewLogo');
const previewLogoContainer = document.getElementById('previewLogoContainer');
const logoUpload = document.getElementById('logoUpload');
const previewFooterCompany = document.getElementById('previewFooterCompany');

// default items
let items = [
  {desc:'Consulting services', qty:1, rate:5000, gst:18},
  {desc:'Software license', qty:2, rate:1500, gst:18}
];

function format(n){
  return Number(n).toLocaleString(undefined, {minimumFractionDigits:2, maximumFractionDigits:2});
}

function renderItemsEditor(){
  itemsBody.innerHTML = '';
  items.forEach((it, idx)=>{
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><input class="form-control form-control-sm desc" value="${escapeHtml(it.desc)}" placeholder="Item description"></td>
      <td class="text-end"><input type="number" min="0" class="form-control form-control-sm qty" value="${it.qty}" placeholder="0"></td>
      <td class="text-end"><input type="number" min="0" class="form-control form-control-sm rate" value="${it.rate}" placeholder="0.00"></td>
      <td class="text-end"><select class="form-select form-select-sm gst">
          <option ${it.gst==0? 'selected':''}>0</option>
          <option ${it.gst==5? 'selected':''}>5</option>
          <option ${it.gst==12? 'selected':''}>12</option>
          <option ${it.gst==18? 'selected':''}>18</option>
          <option ${it.gst==28? 'selected':''}>28</option>
        </select></td>
      <td class="text-end"><input class="form-control form-control-sm lineAmount" readonly></td>
      <td class="text-center"><button class="btn btn-sm btn-icon btn-outline-danger remove" title="Remove item"><i class="bi bi-trash3"></i></button></td>
    `;

    itemsBody.appendChild(tr);
  });

  // wire events
  itemsBody.querySelectorAll('input, select').forEach((el, i)=>{
    el.addEventListener('input', syncFromEditor);
  });
  itemsBody.querySelectorAll('.remove').forEach((btn, i)=>{
    btn.addEventListener('click', (e)=>{ items.splice(i,1); renderItemsEditor(); calculateAndRender(); });
  });
}

function syncFromEditor(){
  const rows = itemsBody.querySelectorAll('tr');
  items = Array.from(rows).map(r=>{
    const desc = r.querySelector('.desc').value || '';
    const qty = parseFloat(r.querySelector('.qty').value) || 0;
    const rate = parseFloat(r.querySelector('.rate').value) || 0;
    const gst = parseFloat(r.querySelector('.gst').value) || 0;
    return {desc, qty, rate, gst};
  });
  calculateAndRender();
}

function generateQRCode(data) {
  const qr = qrcode(0, 'M');
  qr.addData(JSON.stringify(data));
  qr.make();
  
  const qrContainer = document.getElementById('qrcode');
  qrContainer.innerHTML = qr.createImgTag(4); // 4 is the pixel size per module
}

function calculateAndRender(){
  // compute line totals and GST breakdown
  let subtotal = 0;
  const gstMap = {}; // rate -> tax amount
  const previewRows = [];

  items.forEach((it, idx)=>{
    const line = it.qty * it.rate;
    const tax = line * (it.gst/100);
    subtotal += line;
    if(!gstMap[it.gst]) gstMap[it.gst]=0;
    gstMap[it.gst] += tax;
    previewRows.push({idx:idx+1, desc:it.desc, qty:it.qty, rate:it.rate, gst:it.gst, amount: line+tax});
  });

  // update editor line amounts
  itemsBody.querySelectorAll('tr').forEach((tr, i)=>{
    const la = tr.querySelector('.lineAmount');
    if(la) la.value = format(items[i].qty * items[i].rate + ((items[i].qty * items[i].rate)*(items[i].gst/100)));
  });

  // render preview
  previewItems.innerHTML = '';
  previewRows.forEach(r=>{
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${r.idx}</td>
      <td>${escapeHtml(r.desc)}</td>
      <td class="text-end">${r.qty}</td>
      <td class="text-end">${format(r.rate)}</td>
      <td class="text-end">${r.gst}%</td>
      <td class="text-end">${format(r.amount)}</td>
    `;
    previewItems.appendChild(tr);
  });

  // render subtotal and GST breakdown
  previewSubtotal.innerText = format(subtotal);
  let totalTax = 0;
  gstBreakdownEl.innerHTML = '';
  Object.keys(gstMap).sort((a,b)=>a-b).forEach(rate => {
    const amt = gstMap[rate] || 0;
    totalTax += amt;
    const div = document.createElement('div');
    div.className = 'd-flex justify-content-between small';
    div.innerHTML = `<div>GST @ ${rate}%</div><div class="text-end">${format(amt)}</div>`;
    gstBreakdownEl.appendChild(div);
  });

  const total = subtotal + totalTax;
  previewTotal.innerText = format(total);

  // Generate QR code with invoice data
  const invoiceData = {
    company: companyNameEl.value,
    customer: customerNameEl.value,
    invoiceNo: invoiceNoEl.value,
    date: previewDateVal.innerText,
    items: items,
    subtotal: subtotal,
    gst: gstMap,
    total: total
  };
  generateQRCode(invoiceData);
}

function escapeHtml(text){
  return text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
}

function addItem(){
  items.push({desc:'', qty:1, rate:0, gst:18});
  renderItemsEditor();
  calculateAndRender();
}

// Theme handling
function initTheme() {
  const darkMode = localStorage.getItem('darkMode') === 'true';
  const darkModeToggle = document.getElementById('darkModeToggle');
  
  function updateThemeIcon() {
    const isDark = document.documentElement.getAttribute('data-bs-theme') === 'dark';
    darkModeToggle.innerHTML = `<i class="bi bi-${isDark ? 'sun' : 'moon'}"></i> ${isDark ? 'Light Mode' : 'Dark Mode'}`;
  }

  if (darkMode) {
    document.documentElement.setAttribute('data-bs-theme', 'dark');
  }
  updateThemeIcon();

  // Add click handler
  darkModeToggle.addEventListener('click', (e) => {
    e.preventDefault();
    const isDark = document.documentElement.getAttribute('data-bs-theme') === 'dark';
    const newTheme = isDark ? 'light' : 'dark';
    document.documentElement.setAttribute('data-bs-theme', newTheme);
    localStorage.setItem('darkMode', !isDark);
    updateThemeIcon();
  });
}

// Settings handlers
function initSettings() {
  // Theme controls
  document.getElementById('darkModeToggle').addEventListener('change', (e) => {
    const isDark = e.target.checked;
    localStorage.setItem('darkMode', isDark);
    document.documentElement.setAttribute('data-bs-theme', isDark ? 'dark' : 'light');
  });

  ['light', 'dark', 'system'].forEach(theme => {
    const el = document.getElementById(theme + 'Theme');
    if (el) {
      el.addEventListener('change', () => {
        localStorage.setItem('theme', theme);
        if (theme === 'system') {
          const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
          document.documentElement.setAttribute('data-bs-theme', isDark ? 'dark' : 'light');
        } else {
          document.documentElement.setAttribute('data-bs-theme', theme);
        }
      });
    }
  });

  // Currency setting
  const currencySelect = document.getElementById('defaultCurrency');
  if (currencySelect) {
    const savedCurrency = localStorage.getItem('currency') || 'INR';
    currencySelect.value = savedCurrency;
    currencySelect.addEventListener('change', (e) => {
      localStorage.setItem('currency', e.target.value);
    });
  }
}

// Menu toggle handling
function initMenu() {
  const sidebar = document.getElementById('appSidebar');
  const menuToggle = document.getElementById('menuToggle');
  
  // Load saved state
  const isCollapsed = localStorage.getItem('menuCollapsed') === 'true';
  if (isCollapsed) {
    sidebar.classList.add('collapsed');
  }
  
  menuToggle.addEventListener('click', () => {
    sidebar.classList.toggle('collapsed');
    localStorage.setItem('menuCollapsed', sidebar.classList.contains('collapsed'));
  });
}

function init(){
  // Initialize theme and settings
  initTheme();
  initSettings();
  initMenu();
  
  // Initialize invoice editor
  renderItemsEditor();
  calculateAndRender();

  // set date
  const now = new Date();
  previewDateVal.innerText = now.toLocaleDateString();

  // wire header fields and keep footer company in sync
  companyNameEl.addEventListener('input', ()=>{ 
    const val = companyNameEl.value || 'Company'; 
    previewCompany.innerText = val; 
    previewFooterCompany.innerText = val; 
  });
  customerNameEl.addEventListener('input', ()=>{ 
    previewCustomer.innerText = customerNameEl.value || ''; 
  });
  invoiceNoEl.addEventListener('input', ()=>{ 
    previewInvoiceNo.innerText = invoiceNoEl.value || ''; 
  });

  // upload control for company logo in invoice preview
  logoUpload.addEventListener('change', (e)=>{
    const f = e.target.files && e.target.files[0];
    if(!f) return;
    const reader = new FileReader();
    reader.onload = function(ev){
      previewLogo.src = ev.target.result;
      previewLogoContainer.style.display = 'block';
    };
    reader.readAsDataURL(f);
  });

  addItemBtn.addEventListener('click', addItem);
  calcBtn.addEventListener('click', ()=>{ syncFromEditor(); });

  downloadPdfBtn.addEventListener('click', async ()=>{
    // ensure we sync first
    syncFromEditor();
    const el = document.getElementById('invoicePreview');
    downloadPdfBtn.disabled = true;
    downloadPdfBtn.innerText = 'Preparing...';
    try{
      const canvas = await html2canvas(el, {
        scale: 2, // Higher quality
        useCORS: true,
        logging: false,
        windowWidth: 815, // A4 width in pixels at 96 DPI (210mm)
        windowHeight: 1154, // A4 height (297mm)
      });
      
      const imgData = canvas.toDataURL('image/png');
      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });
      
      // A4 dimensions
      const pageWidth = 210;
      const pageHeight = 297;
      
      pdf.addImage(imgData, 'PNG', 0, 0, pageWidth, pageHeight);
      pdf.save(`${invoiceNoEl.value || 'invoice'}.pdf`);
    }catch(err){
      console.error(err);
      alert('Error creating PDF: ' + err.message);
    }finally{
      downloadPdfBtn.disabled = false;
      downloadPdfBtn.innerText = 'Download PDF';
    }
  });

  resetBtn.addEventListener('click', ()=>{
    if(!confirm('Reset the bill to defaults?')) return;
    companyNameEl.value = 'Acme Pvt Ltd';
    customerNameEl.value = 'John Doe';
    invoiceNoEl.value = 'INV-1001';
    items = [
      {desc:'Consulting services', qty:1, rate:5000, gst:18},
      {desc:'Software license', qty:2, rate:1500, gst:18}
    ];
    renderItemsEditor();
    calculateAndRender();
  });
}

init();
