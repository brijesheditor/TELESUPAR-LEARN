(() => {
  const API = (window.LEARN_CONFIG?.API_BASE || "").replace(/\/$/, "");
  const $ = id => document.getElementById(id);
  const state = { level: "batches", batch: null, subject: null, chapter: null, batches: [] };

  function esc(value="") {
    return String(value).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
  }
  async function api(path) {
    if (!API || API.includes("YOUR-RENDER-SERVICE")) throw new Error("Backend URL set nahi hai. frontend/config.js mein Render API URL add karo.");
    const response = await fetch(API + path);
    const json = await response.json().catch(() => ({}));
    if (!response.ok || json.success === false) throw new Error(json.message || "Data load nahi ho saka.");
    return json.data ?? [];
  }
  function status(message, show=true) {
    $("status").textContent = message;
    $("status").classList.toggle("hidden", !show);
  }
  function heading(title, eyebrow, count="") {
    $("sectionTitle").textContent = title;
    $("sectionEyebrow").textContent = eyebrow;
    $("count").textContent = count;
  }
  function crumbs(items) {
    $("crumb").innerHTML = items.map((item, i) =>
      `${i ? '<span class="sep">›</span>' : ""}<button ${i === items.length-1 ? 'disabled style="color:#fff;cursor:default"' : `data-crumb="${i}"`}>${esc(item.label)}</button>`
    ).join("");
    $("crumb").querySelectorAll("[data-crumb]").forEach(btn => btn.addEventListener("click", () => {
      const index = Number(btn.dataset.crumb);
      if (index === 0) loadBatches();
      if (index === 1 && state.batch) loadSubjects(state.batch);
      if (index === 2 && state.subject) loadChapters(state.subject);
    }));
  }
  function showGrid(html) {
    $("contentGrid").innerHTML = html;
    $("contentGrid").classList.remove("hidden");
    $("contentList").classList.add("hidden");
  }
  function showList(html) {
    $("contentList").innerHTML = html;
    $("contentList").classList.remove("hidden");
    $("contentGrid").classList.add("hidden");
  }
  function empty(message) { status(message); showGrid(""); }
  function batchCard(b) {
    const cover = b.imageUrl ? `<img src="${esc(b.imageUrl)}" alt="" loading="lazy" onerror="this.remove()">` : "▤";
    return `<article class="card" data-batch="${esc(b._id)}"><div class="cover">${cover}</div><div class="card-body"><h3>${esc(b.title)}</h3><p>${esc(b.description || "Explore this learning batch.")}</p><div class="meta"><span class="pill">${esc(b.category || "General")}</span><span class="pill">${esc(b.language || "Hindi")}</span></div></div></article>`;
  }
  function listItem(item, icon, attr) {
    return `<article class="list-item" ${attr}="${esc(item._id)}"><span class="list-icon">${icon}</span><span class="list-copy"><strong>${esc(item.title)}</strong><small>${esc(item.description || "Open to explore")}</small></span><span class="arrow">›</span></article>`;
  }
  async function loadBatches(query="") {
    state.level="batches"; state.batch=null; state.subject=null; state.chapter=null;
    $("searchWrap").classList.remove("hidden");
    $("searchInput").value=query;
    heading("All Batches","START LEARNING");
    crumbs([{label:"Home"}]); status("Loading batches...");
    try {
      const data = await api("/batches" + (query ? "?q="+encodeURIComponent(query) : ""));
      state.batches=data; $("count").textContent=`${data.length} batches`;
      if (!data.length) return empty("Abhi koi batch available nahi hai. Admin se batch publish karwayein.");
      status("",false); showGrid(data.map(batchCard).join(""));
      document.querySelectorAll("[data-batch]").forEach(el => el.addEventListener("click",()=>loadSubjects(el.dataset.batch)));
    } catch(e) { empty(e.message); }
  }
  async function loadSubjects(batchId) {
    state.level="subjects"; state.batch=batchId; state.subject=null; state.chapter=null;
    $("searchWrap").classList.add("hidden");
    const batch=state.batches.find(x=>x._id===batchId) || await api("/batches/"+batchId);
    heading(batch.title,"BATCH CONTENT"); crumbs([{label:"All Batches"},{label:batch.title}]);
    status("Loading subjects...");
    try {
      const data=await api(`/batches/${batchId}/subjects`);
      $("count").textContent=`${data.length} subjects`;
      if(!data.length) return empty("Is batch mein abhi subjects add nahi kiye gaye hain.");
      status("",false); showList(data.map(x=>listItem(x,"▦","data-subject")).join(""));
      document.querySelectorAll("[data-subject]").forEach(el=>el.addEventListener("click",()=>loadChapters(el.dataset.subject)));
    } catch(e){empty(e.message);}
  }
  async function loadChapters(subjectId) {
    state.level="chapters"; state.subject=subjectId; state.chapter=null;
    const dataSubject = await api(`/subjects/${subjectId}/chapters`).catch(e=>{throw e});
    heading("Chapters","SELECT A CHAPTER",`${dataSubject.length} chapters`);
    crumbs([{label:"All Batches"},{label:state.batches.find(x=>x._id===state.batch)?.title || "Batch"},{label:"Subjects"},{label:"Chapters"}]);
    if(!dataSubject.length) return empty("Is subject mein abhi chapters add nahi kiye gaye hain.");
    status("",false); showList(dataSubject.map(x=>listItem(x,"▤","data-chapter")).join(""));
    document.querySelectorAll("[data-chapter]").forEach(el=>el.addEventListener("click",()=>loadContent(el.dataset.chapter)));
  }
  async function loadContent(chapterId) {
    state.level="content"; state.chapter=chapterId;
    heading("Videos & PDFs","CHAPTER MATERIAL");
    crumbs([{label:"All Batches"},{label:"Batch"},{label:"Subjects"},{label:"Chapters"},{label:"Content"}]);
    status("Loading videos and PDFs...");
    try {
      const data=await api(`/chapters/${chapterId}/content`);
      $("count").textContent=`${data.length} items`;
      if(!data.length) return empty("Is chapter mein abhi video ya PDF add nahi hai.");
      status("",false);
      showList(data.map(item=>{
        const icon=item.type==="video"?"▶":item.type==="pdf"?"PDF":"↗";
        return `<article class="list-item" data-open="${esc(item.url)}"><span class="list-icon">${icon}</span><span class="list-copy"><strong>${esc(item.title)}</strong><small>${esc(item.type.toUpperCase())}${item.duration?" • "+esc(item.duration):""}</small></span><span class="arrow">↗</span></article>`;
      }).join(""));
      document.querySelectorAll("[data-open]").forEach(el=>el.addEventListener("click",()=>window.open(el.dataset.open,"_blank","noopener,noreferrer")));
    } catch(e){empty(e.message);}
  }
  $("homeBtn").addEventListener("click",e=>{e.preventDefault();loadBatches();});
  $("crumb").addEventListener("click",e=>{if(e.target.matches("[data-home]"))loadBatches();});
  $("searchInput").addEventListener("input",e=>loadBatches(e.target.value.trim()));
  $("year").textContent=new Date().getFullYear();
  loadBatches();
})();