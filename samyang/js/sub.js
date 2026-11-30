(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const header = $(".site-header"), menuBtn = $(".menu-toggle"), nav = $(".primary-nav");
  const sBtn = $(".search-button"), sPanel = $(".header-search-panel"), sInput = $("#site-search");
  const progress = $(".scroll-progress"), toTop = $(".to-top");

  /* 헤더 / 모바일 메뉴 / 검색 */
  const closeMenu = () => { menuBtn.setAttribute("aria-expanded", "false"); menuBtn.setAttribute("aria-label", "메뉴 열기"); nav.classList.remove("is-open"); };
  menuBtn.addEventListener("click", () => {
    const open = menuBtn.getAttribute("aria-expanded") === "true";
    menuBtn.setAttribute("aria-expanded", String(!open));
    menuBtn.setAttribute("aria-label", open ? "메뉴 열기" : "메뉴 닫기");
    nav.classList.toggle("is-open", !open);
  });
  $$("a", nav).forEach((a) => a.addEventListener("click", () => { if (innerWidth <= 760) closeMenu(); }));
  addEventListener("resize", () => { if (innerWidth > 760) closeMenu(); });
  sBtn.addEventListener("click", () => {
    const open = sBtn.getAttribute("aria-expanded") === "true";
    sBtn.setAttribute("aria-expanded", String(!open));
    sBtn.setAttribute("aria-label", open ? "통합검색 열기" : "통합검색 닫기");
    sPanel.hidden = open;
    if (!open) sInput.focus();
  });
  /* 검색: 메뉴 이름이 일치하는 페이지로 이동 (외부 사이트 연결 없음) */
  const keys = { "삼양식품소개": "company.html", "미디어/pr": "media.html", "미디어": "media.html", "보도자료": "media.html#press", "지속가능경영": "esg.html", "esg": "esg.html", "브랜드": "brand.html", "제품": "product.html", "연혁": "company.html#history", "ir": "ir.html", "공시정보": "ir.html#disclosure", "재무정보": "ir.html#financial", "주가정보": "ir.html#stock", "ir자료실": "ir.html#library", "홍보영상": "media.html#video", "미디어센터": "media.html#center" };
  sPanel.addEventListener("submit", (e) => {
    e.preventDefault();
    const q = sInput.value.trim().toLowerCase();
    if (!q) return sInput.focus();
    const target = keys[q];
    if (target) location.href = target;
    else { sInput.value = ""; sInput.placeholder = "검색 결과가 없습니다"; sInput.focus(); }
  });

  /* Swiper */
  if (typeof Swiper !== "undefined") {
    const h = $(".history-swiper");
    if (h) new Swiper(h, {
      speed: 600, grabCursor: true,
      pagination: { el: ".history-pagination", type: "progressbar" },
      breakpoints: { 0: { slidesPerView: 1.15, spaceBetween: 16 }, 761: { slidesPerView: 2.4, spaceBetween: 20 }, 1051: { slidesPerView: 4, spaceBetween: 28 } }
    });
    const p = $(".prod-swiper");
    if (p) new Swiper(p, {
      speed: 600, allowTouchMove: true,
      navigation: { nextEl: ".best-btn-next", prevEl: ".best-btn-prev" },
      breakpoints: { 0: { slidesPerView: "auto", spaceBetween: 16 }, 761: { slidesPerView: 3, spaceBetween: 20 }, 1051: { slidesPerView: 4, spaceBetween: 28 }, 1501: { slidesPerView: 4, spaceBetween: 55.56 } }
    });
  }

  /* 스크롤: 헤더 그림자 / 진행바 / TOP */
  const onScroll = () => {
    header.classList.toggle("is-scrolled", scrollY > 10);
    const max = document.documentElement.scrollHeight - innerHeight;
    if (max > 0) progress.style.transform = "scaleX(" + Math.min(scrollY / max, 1) + ")";
    toTop.classList.toggle("is-show", scrollY > 600);
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* 등장 효과 + 숫자 카운트업 */
  const targets = $$(".section-title, .story-card, .esg-card, .stat, .history-swiper, .press-row, .intro-grid > *, .best-products-container");
  targets.forEach((el) => {
    el.classList.add("reveal");
    const sibs = Array.from(el.parentElement.children).filter((n) => n.matches(".story-card, .esg-card, .stat, .press-row"));
    const i = sibs.indexOf(el);
    if (i > 0) el.style.transitionDelay = i * 0.12 + "s";
  });
  const io = new IntersectionObserver((es) => es.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add("is-visible"); io.unobserve(en.target); }
  }), { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  targets.forEach((el) => io.observe(el));

  const count = (el) => {
    const end = Number(el.dataset.count), suf = el.dataset.suffix || "", t0 = performance.now();
    const tick = (now) => {
      const t = Math.min((now - t0) / 1800, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - t, 3))) + suf;
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const cio = new IntersectionObserver((es) => es.forEach((en) => {
    if (en.isIntersecting) { count(en.target); cio.unobserve(en.target); }
  }), { threshold: 0.6 });
  $$(".stat-num[data-count]").forEach((el) => { el.textContent = "0" + (el.dataset.suffix || ""); cio.observe(el); });
})();

/* 제품 목록: 카테고리 필터 + 페이지 이동 */
(() => {
  const list = document.querySelector(".prod-grid");
  if (!list) return;
  const items = Array.from(list.children), pager = document.querySelector(".prod-pager");
  const filters = Array.from(document.querySelectorAll(".prod-filter button")), PER = 12;
  let cat = filters[0]?.textContent.trim() || "라면", page = 1;
  const hashMap = { press: "보도자료", video: "홍보영상", center: "미디어센터" };
  const catHash = { "보도자료": "press", "홍보영상": "video", "미디어센터": "center" };
  const render = () => {
    const shown = items.filter((i) => i.dataset.cat.trim() === cat);
    const pages = Math.max(Math.ceil(shown.length / PER), 1);
    page = Math.min(page, pages);
    items.forEach((i) => { i.hidden = true; });
    shown.slice((page - 1) * PER, page * PER).forEach((i) => { i.hidden = false; });
    pager.innerHTML = pages < 2 ? "" :
      '<button data-p="' + (page - 1) + '"' + (page === 1 ? " disabled" : "") + ">&lt; Prev</button>" +
      Array.from({ length: pages }, (_, k) => '<button data-p="' + (k + 1) + '"' + (k + 1 === page ? ' aria-current="page"' : "") + ">" + (k + 1) + "</button>").join("") +
      '<button data-p="' + (page + 1) + '"' + (page === pages ? " disabled" : "") + ">Next &gt;</button>";
  };
  filters.forEach((b) => b.addEventListener("click", () => {
    cat = b.textContent.trim(); page = 1;
    filters.forEach((f) => f.setAttribute("aria-pressed", String(f === b)));
    const hash = catHash[cat];
    if (hash && location.hash !== "#" + hash) history.replaceState(null, "", "#" + hash);
    render();
  }));
  pager.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-p]");
    if (!b || b.disabled) return;
    page = Number(b.dataset.p);
    render();
    document.querySelector(".prod-filter").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  const map = { ramen: "라면", snack: "스낵", sauce: "소스·간편식", frozen: "냉동 간편식", ...hashMap };
  const fromHash = () => {
    const c = map[location.hash.slice(1)];
    if (!c || !filters.some((f) => f.textContent.trim() === c)) return;
    cat = c; page = 1;
    filters.forEach((f) => f.setAttribute("aria-pressed", String(f.textContent.trim() === c)));
  };
  addEventListener("hashchange", () => { fromHash(); render(); });
  fromHash();
  render();
})();

/* IR 하위 페이지 샘플 데이터: 실제 자료로 교체할 위치 */
(() => {
const page=document.body.dataset.irPage;if(!page)return;const $=s=>document.querySelector(s);
// 여기에 실제 데이터 입력: 공시·자료 목록과 재무 수치, 시세 및 주가 추이 샘플을 실제 자료로 교체하세요.
const disclosures=Array.from({length:20},(_,i)=>({title:["분기보고서","반기보고서","사업보고서","주주총회소집공고","현금ㆍ현물배당결정","주식등의대량보유상황보고서","주요사항보고서","임원ㆍ주요주주특정증권등소유상황보고서"][i%8],category:["정기공시","정기공시","정기공시","기타","주요사항","지분공시","주요사항","지분공시"][i%8],date:"2026-"+String(11-Math.floor(i/2)).padStart(2,"0")+"-"+String(28-i).padStart(2,"0")}));
const library=Array.from({length:15},(_,i)=>({title:["2025년 3분기 실적발표 자료","2025년 사업보고서","기업설명(IR) 자료","지속가능경영보고서","2025년 2분기 실적발표 자료"][i%5],category:["실적발표","사업보고서","기업설명자료","지속가능경영보고서","실적발표"][i%5],date:"2026-"+String(10-Math.floor(i/2)).padStart(2,"0")+"-"+String(25-i).padStart(2,"0")}));
function listing(data){let pageNo=1;const size=10;const draw=()=>{const f=$("#ir-category").value,q=$("#ir-keyword").value.trim().toLowerCase();const rows=data.filter(x=>(!f||x.category===f)&&(!q||x.title.toLowerCase().includes(q)));const pages=Math.max(1,Math.ceil(rows.length/size));pageNo=Math.min(pageNo,pages);$("#ir-table-body").innerHTML=rows.length?rows.slice((pageNo-1)*size,pageNo*size).map((x,i)=>"<tr><td>"+(rows.length-(pageNo-1)*size-i)+"</td><td class=title>"+x.title+"</td><td>"+x.category+"</td><td>"+x.date+"</td>"+(page==="library"?"<td><button class=ir-download type=button>↓ 다운로드</button></td>":"")+"</tr>").join(""):"<tr><td class=ir-empty colspan="+(page==="library"?5:4)+">검색 결과가 없습니다.</td></tr>";$("#ir-pager").innerHTML=Array.from({length:pages},(_,i)=>"<button type=button data-page="+(i+1)+" aria-current="+(pageNo===i+1?"page":"false")+">"+(i+1)+"</button>").join("");};$("#ir-category").addEventListener("change",()=>{pageNo=1;draw()});$("#ir-search-form").addEventListener("submit",e=>{e.preventDefault();pageNo=1;draw()});$("#ir-pager").addEventListener("click",e=>{const b=e.target.closest("[data-page]");if(b){pageNo=Number(b.dataset.page);draw()}});$("#ir-table-body").addEventListener("click",e=>{if(e.target.closest(".ir-download"))e.preventDefault()});draw();}
if(page==="disclosure")listing(disclosures);if(page==="library")listing(library);
if(page==="financial"){const data={consolidated:[[12000,13500,14800,16200],[5200,5700,6100,6500],[6800,7800,8700,9700],[9000,10200,11800,13200],[700,850,1100,1250],[510,620,790,900]],separate:[[10500,11800,12900,14100],[4600,5000,5300,5600],[5900,6800,7600,8500],[8200,9300,10600,11900],[620,760,980,1100],[450,550,700,810]]};const labels=["자산총계","부채총계","자본총계","매출액","영업이익","당기순이익"];function draw(mode){const d=data[mode];$("#financial-body").innerHTML=labels.map((n,i)=>"<tr><td class=title>"+n+"</td>"+d[i].map(v=>"<td>"+v.toLocaleString("ko-KR")+"</td>").join("")+"</tr>").join("");$("#financial-chart").innerHTML=d[3].map((v,i)=>{const x=45+i*145,h=v/14000*170,p=d[4][i]/14000*170;return "<g><rect x="+x+" y="+(190-h)+" width=42 height="+h+" rx=5 fill=#ff6400/><rect x="+(x+48)+" y="+(190-p)+" width=28 height="+p+" rx=4 fill=#ffb27e/><text x="+(x+35)+" y=215 text-anchor=middle font-size=12 fill=#777>"+(2022+i)+"</text></g>"}).join("")}$("#financial-toggle").addEventListener("click",e=>{const b=e.target.closest("button[data-mode]");if(!b)return;$("#financial-toggle").querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));draw(b.dataset.mode)});draw("consolidated")}
if(page==="stock"){const q=[["현재가","샘플 000,000원"],["전일 대비","샘플 +0,000원"],["52주 최고가","샘플 000,000원"],["52주 최저가","샘플 00,000원"]];$("#stock-quotes").innerHTML=q.map(x=>"<div class=ir-quote><span>"+x[0]+"</span><strong>"+x[1]+"</strong><small>샘플 데이터 · 실시간 시세 아님</small></div>").join("");const vals=[78,82,76,89,94,91,105,99,112,108,121,116],pts=vals.map((v,i)=>[40+i*66,190-v]);const path=pts.map((p,i)=>(i?"L":"M")+p[0]+" "+p[1]).join(" ");$("#stock-line").setAttribute("d",path);$("#stock-area").setAttribute("d",path+" L "+pts[11][0]+" 205 L 40 205 Z");$("#stock-points").innerHTML=pts.map((p,i)=>"<circle cx="+p[0]+" cy="+p[1]+" r=5 fill=#ff6400 data-i="+i+"/>").join("");const names=["12월","1월","2월","3월","4월","5월","6월","7월","8월","9월","10월","11월"];$("#stock-points").addEventListener("pointerover",e=>{const c=e.target.closest("[data-i]");if(!c)return;const t=$("#stock-tooltip");t.textContent=names[c.dataset.i]+" · 샘플 "+vals[c.dataset.i]+",000원";t.style.display="block";t.style.left=(c.cx.baseVal.value/820*100)+"%";t.style.top=(c.cy.baseVal.value/230*100)+"%"});$("#stock-points").addEventListener("pointerout",()=>$("#stock-tooltip").style.display="none");const shares=[["최대주주 및 특수관계인",35],["기관투자자",25],["외국인",20],["일반투자자",20]];$("#shareholders").innerHTML=shares.map(x=>"<div class=ir-share-row><strong>"+x[0]+"</strong><span>"+x[1]+"%</span><div class=ir-share-track><i style=width:"+x[1]+"%></i></div></div>").join("")}
})();