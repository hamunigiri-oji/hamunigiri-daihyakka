let products = [];
let currentFilter = "all";
const grid = document.getElementById("productGrid");
const empty = document.getElementById("emptyNote");
const count = document.getElementById("resultCount");
const searchInput = document.getElementById("searchInput");

async function loadProducts(){
  try{
    const response = await fetch("data/products.json");
    products = await response.json();
  }catch(e){ products = []; }
  render();
}
function render(){
  const q = (searchInput.value || "").trim().toLowerCase();
  const filtered = products.filter(p => {
    const matchesCategory = currentFilter === "all" || p.category === currentFilter;
    const haystack = [p.name,p.character,p.description,p.categoryLabel].join(" ").toLowerCase();
    return matchesCategory && haystack.includes(q);
  });
  count.textContent = `${filtered.length}件`;
  grid.innerHTML = filtered.map(p => `
    <article class="product-card">
      <div class="product-art" aria-hidden="true">${escapeHtml(p.symbol || "♡")}</div>
      <div class="product-info">
        <span class="tag">${escapeHtml(p.categoryLabel || "商品情報")}</span>
        <h3>${escapeHtml(p.name)}</h3>
        <p>${escapeHtml(p.description || "詳細情報を確認中です。")}</p>
        <small class="tag">${escapeHtml(p.status || "情報確認中")}</small>
      </div>
    </article>`).join("");
  empty.hidden = filtered.length > 0;
}
function escapeHtml(value){
  return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
document.querySelectorAll(".filter").forEach(button => button.addEventListener("click", () => {
  document.querySelectorAll(".filter").forEach(b => b.classList.remove("active"));
  button.classList.add("active");
  currentFilter = button.dataset.filter;
  render();
}));
document.getElementById("searchForm").addEventListener("submit", e => {e.preventDefault();render();});
searchInput.addEventListener("input", render);
loadProducts();
