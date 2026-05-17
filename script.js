/* =========================================================
   BELGERY SHEETS ENGINE — robust Google Sheet catalogue
   Sheet source: https://docs.google.com/spreadsheets/d/1tCFM2lEP1WcjPkLpbv6faU_A1uV0w7JRgJFRBYbhOzU/edit?gid=0#gid=0
   ========================================================= */

const SHEET_ID = "1tCFM2lEP1WcjPkLpbv6faU_A1uV0w7JRgJFRBYbhOzU";
const SHEET_GID = "0";
const CSV_URLS = [
  `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&gid=${SHEET_GID}`,
  `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv&gid=${SHEET_GID}`,
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vTQOWR3E1sjd7wLZDDx66hSNLB3C_bCQfJZwaCSmRNvStwGasp6Yx1ICc3mP5-z_24RmCVOm8JdKHnz/pub?gid=0&single=true&output=csv"
];

const IMAGE_BASE = "assets/products/";
const PLACEHOLDER = "assets/products/placeholder.jpg";
const WHATSAPP_NUMBER = "27769925371";

let allProducts = [];
let activeCollection = "All";

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const clean = v => String(v ?? "").trim();
const keyify = v => clean(v).toLowerCase().replace(/[^a-z0-9]+/g, "");
const slugify = v => clean(v).toLowerCase().replace(/&/g,"and").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");

function escapeHTML(str){
  return clean(str).replace(/[&<>'"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[c]));
}

function normaliseHeaders(row){ return row.map(h => keyify(h)); }
function field(obj, names, fallback=""){
  for(const name of names){
    const k = keyify(name);
    if(obj[k] !== undefined && clean(obj[k]) !== "") return clean(obj[k]);
  }
  return fallback;
}

function splitCSV(text){
  const rows=[]; let row=[]; let val=""; let quoted=false;
  for(let i=0;i<text.length;i++){
    const c=text[i]; const n=text[i+1];
    if(c === '"' && quoted && n === '"'){ val+='"'; i++; }
    else if(c === '"'){ quoted=!quoted; }
    else if(c === ',' && !quoted){ row.push(val); val=""; }
    else if((c === '\n' || c === '\r') && !quoted){
      if(c === '\r' && n === '\n') i++;
      row.push(val); val="";
      if(row.some(cell => clean(cell) !== "")) rows.push(row);
      row=[];
    } else val+=c;
  }
  row.push(val);
  if(row.some(cell => clean(cell) !== "")) rows.push(row);
  return rows;
}

function parseCSV(text){
  const rows = splitCSV(text);
  if(rows.length < 2) return [];
  const headers = normaliseHeaders(rows.shift());
  return rows.map(row => {
    const obj={};
    headers.forEach((h,i)=> obj[h] = clean(row[i] || ""));
    return obj;
  });
}

async function fetchSheet(){
  const errors=[];
  for(const url of CSV_URLS){
    try{
      const res = await fetch(url, { cache: "no-store" });
      if(!res.ok) throw new Error(`${res.status} ${res.statusText}`);
      const text = await res.text();
      if(!text || text.includes("<!DOCTYPE") || text.includes("Sign in")) throw new Error("Google returned HTML/login page instead of CSV");
      const products = parseProducts(parseCSV(text));
      if(products.length) return products;
      errors.push(`Loaded CSV but found 0 usable products from ${url}`);
    }catch(err){ errors.push(`${url} → ${err.message}`); }
  }
  throw new Error(errors.join("\n"));
}

function parseProducts(rows){
  return rows.map((r, index) => {
    const name = field(r,["name","product name","title"],`Product ${index+1}`);
    const collection = field(r,["collection","category","type"],"Uncategorised");
    const available = field(r,["available","availability","visible","published"],"YES");
    const featured = field(r,["featured","feature","homepage"],"NO");
    const id = field(r,["id","slug"], slugify(name));
    const galleryRaw = field(r,["gallery","images"]);
    const imageFields = [
      field(r,["image1","image 1","main image","image"]),
      field(r,["image2","image 2"]),
      field(r,["image3","image 3"]),
      field(r,["image4","image 4"])
    ];
    const galleryExtra = galleryRaw ? galleryRaw.split(/[|,;]/).map(clean) : [];
    const images = [...imageFields, ...galleryExtra].filter(Boolean);

    return {
      id, name, collection,
      price: field(r,["price","pricing"],"Price on request"),
      description: field(r,["description","desc","details","short description"],"Handmade BELGERY leather piece."),
      available, featured,
      sortOrder: Number(field(r,["sortorder","sort order","order"],999)) || 999,
      images: images.length ? images : [PLACEHOLDER],
      raw: r
    };
  })
  .filter(p => clean(p.name) && !["NO","FALSE","HIDDEN","0"].includes(clean(p.available).toUpperCase()))
  .sort((a,b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
}

function imageSrc(value){
  const img = clean(value);
  if(!img) return PLACEHOLDER;
  if(img.startsWith("http://") || img.startsWith("https://") || img.startsWith("data:")) return img;
  if(img.startsWith("assets/")) return img;
  return IMAGE_BASE + img;
}

function productCard(product){
  const first = imageSrc(product.images[0]);
  const msg = encodeURIComponent(`Hi BELGERY, I am interested in the ${product.name}.`);
  return `
    <article class="product-card liquid-surface" data-glass data-product-id="${escapeHTML(product.id)}">
      <div class="product-media">
        <span class="product-badge">${escapeHTML(product.collection)}</span>
        <img src="${escapeHTML(first)}" alt="${escapeHTML(product.name)}" loading="lazy" onerror="this.onerror=null;this.src='${PLACEHOLDER}'">
      </div>
      <h3>${escapeHTML(product.name)}</h3>
      <p>${escapeHTML(product.description)}</p>
      <span class="product-price">${escapeHTML(product.price)}</span>
      <div class="product-actions">
        <button class="product-action" type="button" data-open-product="${escapeHTML(product.id)}">View piece</button>
        <a class="product-action secondary" href="https://wa.me/${WHATSAPP_NUMBER}?text=${msg}" target="_blank" rel="noreferrer">Enquire</a>
      </div>
    </article>`;
}

function collectionList(products){
  const counts = new Map();
  products.forEach(p => counts.set(p.collection, (counts.get(p.collection)||0)+1));
  return [...counts.entries()].sort((a,b)=>a[0].localeCompare(b[0]));
}

function renderHome(products){
  const featuredGrid = $("#featuredGrid");
  if(featuredGrid){
    const featured = products.filter(p => clean(p.featured).toUpperCase()==="YES").slice(0,6);
    const list = featured.length ? featured : products.slice(0,3);
    featuredGrid.innerHTML = list.map(productCard).join("");
    const empty = $("#featuredEmpty");
    if(empty) empty.hidden = list.length > 0;
  }
  const chips = $("#homeCollectionChips");
  if(chips){
    chips.innerHTML = collectionList(products).map(([name,count]) => `<a class="chip" href="collections.html#${slugify(name)}">${escapeHTML(name)} · ${count}</a>`).join("");
  }
}

function renderFilters(products){
  const wrap = $("#collectionFilters");
  if(!wrap) return;
  const collections = [["All", products.length], ...collectionList(products)];
  wrap.innerHTML = collections.map(([name,count]) => `
    <button class="collection-filter ${name===activeCollection?'active':''}" type="button" data-collection="${escapeHTML(name)}">
      ${escapeHTML(name)} <span>${count}</span>
    </button>`).join("");

  $$(".collection-filter", wrap).forEach(btn => {
    btn.addEventListener("click", () => {
      activeCollection = btn.dataset.collection;
      $$(".collection-filter", wrap).forEach(b => b.classList.toggle("active", b === btn));
      renderProducts();
    });
  });
}

function renderProducts(){
  const grid = $("#productsGrid");
  if(!grid) return;
  const visible = activeCollection === "All" ? allProducts : allProducts.filter(p => p.collection === activeCollection);
  grid.innerHTML = visible.map(productCard).join("");
  const empty = $("#productsEmpty");
  if(empty) empty.hidden = visible.length > 0;
  const count = $("#productCount");
  if(count) count.textContent = `${visible.length} product${visible.length===1?'':'s'} shown`;
  initGlassMotion(grid);
}

function openProduct(id){
  const product = allProducts.find(p => p.id === id);
  const modal = $("#productModal");
  if(!product || !modal) return;
  const images = product.images.map(imageSrc);
  const msg = encodeURIComponent(`Hi BELGERY, I am interested in the ${product.name}.`);
  modal.innerHTML = `
    <div class="modal-card liquid-surface" data-glass role="dialog" aria-modal="true" aria-label="${escapeHTML(product.name)}">
      <button class="modal-close" type="button" aria-label="Close product detail">×</button>
      <div class="modal-grid">
        <div>
          <img class="modal-main-img" src="${escapeHTML(images[0] || PLACEHOLDER)}" alt="${escapeHTML(product.name)}" onerror="this.onerror=null;this.src='${PLACEHOLDER}'">
          <div class="modal-thumbs">
            ${images.map(src => `<img src="${escapeHTML(src)}" alt="${escapeHTML(product.name)} gallery image" onerror="this.onerror=null;this.src='${PLACEHOLDER}'">`).join("")}
          </div>
        </div>
        <div class="modal-content">
          <p class="eyebrow">${escapeHTML(product.collection)}</p>
          <h2>${escapeHTML(product.name)}</h2>
          <p>${escapeHTML(product.description)}</p>
          <span class="product-price">${escapeHTML(product.price)}</span>
          <div class="action-row">
            <a class="liquid-button primary" href="https://wa.me/${WHATSAPP_NUMBER}?text=${msg}" target="_blank" rel="noreferrer"><span>Enquire on WhatsApp</span></a>
          </div>
        </div>
      </div>
    </div>`;
  modal.classList.add("is-open");
  modal.setAttribute("aria-hidden","false");
  $(".modal-close", modal).addEventListener("click", closeModal);
  modal.addEventListener("click", e => { if(e.target === modal) closeModal(); }, { once:true });
  $$(".modal-thumbs img", modal).forEach(img => img.addEventListener("click", () => { $(".modal-main-img", modal).src = img.src; }));
  initGlassMotion(modal);
}
function closeModal(){ const modal = $("#productModal"); if(modal){ modal.classList.remove("is-open"); modal.setAttribute("aria-hidden","true"); } }

document.addEventListener("click", e => {
  const btn = e.target.closest("[data-open-product]");
  if(btn) openProduct(btn.dataset.openProduct);
});
document.addEventListener("keydown", e => { if(e.key === "Escape") closeModal(); });

function initGlassMotion(root=document){
  $$('[data-glass], .liquid-button, .product-action, .collection-filter', root).forEach(el => {
    if(el.dataset.motionReady) return;
    el.dataset.motionReady = "true";
    el.addEventListener("pointermove", e => {
      const r = el.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 100;
      const y = ((e.clientY - r.top) / r.height) * 100;
      el.style.setProperty("--mx", `${x}%`);
      el.style.setProperty("--my", `${y}%`);
      el.style.setProperty("--shine", `${Math.max(-55, Math.min(115, x-25))}%`);
    });
    el.addEventListener("pointerleave", () => {
      el.style.setProperty("--mx", `50%`);
      el.style.setProperty("--my", `0%`);
      el.style.setProperty("--shine", `-52%`);
    });
  });
}

function showLoadError(error){
  const target = $("#productsGrid") || $("#featuredGrid") || document.querySelector("main");
  const message = `
    <div class="load-error">
      <strong>Google Sheet products did not load.</strong><br>
      Make sure the sheet is published/shared publicly. The code is already connected to sheet ID:<br>
      <code>${SHEET_ID}</code><br><br>
      Error details:<br><code>${escapeHTML(error.message).replace(/\n/g,"<br>")}</code>
    </div>`;
  if(target) target.insertAdjacentHTML("beforebegin", message);
}

async function init(){
  initGlassMotion();
  try{
    allProducts = await fetchSheet();
    renderHome(allProducts);
    renderFilters(allProducts);
    renderProducts();
    initGlassMotion();
  }catch(error){
    console.error(error);
    showLoadError(error);
    renderHome([]);
    renderFilters([]);
    renderProducts();
  }
}

init();
