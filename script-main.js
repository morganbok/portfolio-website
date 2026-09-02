const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const translations = {
  en: {
    "meta.description": "Morgan Bok — AI Designer and Creative Technologist creating AI-native visuals, brand content, and motion experiences.",
    "meta.title": "Morgan Bok — AI Designer",
    "a11y.skip": "Skip to content",
    "a11y.navigation": "Primary navigation",
    "a11y.home": "Morgan Bok — home",
    "a11y.selectedWork": "View selected work",
    "a11y.capabilities": "Selected capabilities",
    "a11y.highlights": "Project highlights",
    "a11y.mgGallery": "MG project image gallery",
    "a11y.foodGallery": "Food visual project image gallery",
    "a11y.tools": "Selected tools",
    "a11y.close": "Close video",
    "a11y.play": "Play",
    "nav.work": "Work",
    "nav.motion": "Motion",
    "nav.profile": "Profile",
    "nav.available": "Available",
    "hero.eyebrow": "AI DESIGNER · CREATIVE TECHNOLOGIST",
    "hero.title": "Intelligence, shaped<span>into <em>images.</em></span>",
    "hero.copy": "I build AI-native visual worlds for brands—combining art direction, controlled generation, and motion craft into work made to ship.",
    "hero.cta": "Selected work",
    "hero.location": "Based in Malaysia / Shanghai",
    "hero.scroll": "Scroll to explore",
    "signal.visual": "AI VISUAL DIRECTION",
    "signal.product": "PRODUCT CONSISTENCY",
    "signal.workflow": "COMFYUI WORKFLOWS",
    "signal.brand": "BRAND CONTENT",
    "signal.motion": "MOTION DESIGN",
    "intro.label": "01 / PRACTICE",
    "intro.title": "Creative judgment,<br>engineered for <em>scale.</em>",
    "intro.copy": "My practice sits between image-making and systems thinking. I turn visual direction into repeatable AI workflows—then refine every frame with the standards of photography, design, and commercial production.",
    "proof.frames": "Automotive frames delivered",
    "proof.fidelity": "Product-detail fidelity",
    "proof.team": "Person core project team",
    "proof.disciplines": "Cross-media disciplines",
    "work.label": "02 / SELECTED WORK",
    "work.title": "Case studies",
    "work.intro": "Selected projects across automotive, product, and AI-generated imagery.",
    "mg.kicker": "MG · AI AUTOMOTIVE VISUALS",
    "mg.title": "Pre-launch imagery built around product truth.",
    "mg.copy": "Commissioned to create street-photography-style campaign imagery for a new vehicle programme. The challenge was to preserve factory-defined proportions and product details while placing the car inside believable, culturally specific environments.",
    "meta.role": "Role",
    "meta.focus": "Focus",
    "meta.output": "Output",
    "mg.role": "AI Visual Designer",
    "mg.focus": "Consistency / Art Direction / Retouching",
    "mg.output": "500 contextual product images",
    "mg.nda": "Selected portfolio frames. Publication subject to client approval.",
    "food.kicker": "FOOD PRODUCT VISUAL SYSTEM",
    "food.title": "From raw product to appetite-led campaign imagery.",
    "food.copy": "A visual campaign commissioned by a beef producer, spanning home-cooked serving scenes, premium gifting, and raw-product hero photography. The system gives one product range distinct commercial moods without losing material realism.",
    "food.role": "AI Image Creator / Visual Designer",
    "food.focus": "Food realism / Composition / Campaign range",
    "motion.label": "03 / MOTION",
    "motion.title": "Moving worlds",
    "motion.intro": "Concept films, character-led narratives, and automotive motion studies.",
    "film.oneKicker": "AI NARRATIVE FILM · MINIMAX H3",
    "film.oneCopy": "A dark visual allegory where movement, control, and revelation unfold through a single choreographed idea.",
    "film.twoKicker": "CONCEPT PV · AI MOTION DIRECTION",
    "film.twoCopy": "A 15-second character concept built around escalating visual power, from the Sharingan reveal to the final heroic lock-up.",
    "film.threeKicker": "AUTOMOTIVE FILM · SEEDANCE 2.0",
    "film.threeCopy": "A continuous drive through Lotus history, connecting racing heritage, model evolution, and a modern brand spirit.",
    "film.fourKicker": "COMMERCIAL CONTENT · AUTOMOTIVE",
    "film.fourCopy": "A concise product-led commercial translating vehicle features and value into an approachable, sales-ready story.",
    "profile.label": "04 / PROFILE",
    "profile.title": "I bridge visual instinct<br>with <em>technical systems.</em>",
    "profile.lead": "I’m Morgan Bok, an AI Designer and Creative Technologist with a B.Eng. background in Microelectronics Science & Engineering from Fudan University.",
    "profile.copy": "I work across AI-generated imagery, brand content, and moving image—from early concept development and controlled generation to retouching, editing, and final delivery. My engineering training shapes a methodical approach: prototype the workflow, test the variables, protect consistency, and make every creative decision serve the final communication.",
    "scenes.label": "SCENES / 04",
    "scenes.note": "Four AI-generated studies, mapped to the way I think and make.",
    "scenes.watch": "Watch scene",
    "scene.newspaper": "The Reader",
    "scene.balloons": "Red Orbit",
    "scene.tea": "Quiet Ritual",
    "scene.subway": "Between Stations",
    "capability.content": "Narrative images, visual concepts, brand worlds, and AI video assets built around a clear idea.",
    "capability.visual": "Art direction, campaign key visuals, layout, and distinctive visual systems for brands.",
    "capability.motion": "Photography, finishing, editing, and cinematic movement shaped for commercial delivery.",
    "capability.workflow": "Stable Diffusion, ComfyUI, LoRA, ControlNet, inpainting, and consistency control.",
    "tools.post": "IMAGE POST-PRODUCTION",
    "tools.editing": "VIDEO EDITING",
    "contact.label": "05 / CONTACT",
    "contact.title": "Let’s build what<br><em>can’t be photographed yet.</em>",
    "contact.copy": "Open to AI Design, AIGC, and creative technology opportunities.",
    "contact.details": "Contact details available on request",
    "footer.top": "Back to top ↑",
    "modal.label": "AI SCENE STUDY",
    "alt.mgHero": "MG concept vehicle in a cinematic waterfront setting",
    "alt.newspaper": "A man reading a newspaper beneath a blue sky",
    "alt.balloons": "A man framed by red and black balloons",
    "alt.tea": "A cinematic wide-angle portrait of a man drinking tea",
    "alt.subway": "A man standing still inside a moving subway carriage",
  },
  zh: {
    "meta.description": "Morgan Bok — AI 设计师与创意技术实践者，专注 AI 原生视觉、品牌内容与动态影像。",
    "meta.title": "Morgan Bok — AI 设计师",
    "a11y.skip": "跳到主要内容",
    "a11y.navigation": "主要导航",
    "a11y.home": "Morgan Bok — 首页",
    "a11y.selectedWork": "查看精选作品",
    "a11y.capabilities": "精选能力方向",
    "a11y.highlights": "项目亮点",
    "a11y.mgGallery": "MG 项目图片集",
    "a11y.foodGallery": "食品视觉项目图片集",
    "a11y.tools": "常用工具",
    "a11y.close": "关闭视频",
    "a11y.play": "播放",
    "nav.work": "作品",
    "nav.motion": "影像",
    "nav.profile": "关于",
    "nav.available": "可合作",
    "hero.eyebrow": "AI 设计师 · 创意技术实践者",
    "hero.title": "让智能拥有形状<span>让想象成为<em>影像。</em></span>",
    "hero.copy": "我为品牌构建 AI 原生视觉世界，将艺术指导、可控生成与动态影像整合为真正能够交付的作品。",
    "hero.cta": "查看精选作品",
    "hero.location": "常驻马来西亚 / 上海",
    "hero.scroll": "向下探索",
    "signal.visual": "AI 视觉指导",
    "signal.product": "产品一致性",
    "signal.workflow": "COMFYUI 工作流",
    "signal.brand": "品牌内容",
    "signal.motion": "动态设计",
    "intro.label": "01 / 创作方法",
    "intro.title": "以审美判断为起点，<br>为<em>规模化创作</em>建立系统。",
    "intro.copy": "我的实践位于图像创作与系统思维之间：先把视觉方向转化为可复用的 AI 工作流，再以摄影、设计与商业制作的标准精修每一个画面。",
    "proof.frames": "已交付汽车视觉画面",
    "proof.fidelity": "产品细节还原标准",
    "proof.team": "核心项目团队成员",
    "proof.disciplines": "跨媒介创作方向",
    "work.label": "02 / 精选作品",
    "work.title": "项目案例",
    "work.intro": "精选汽车、产品与 AI 生成视觉项目。",
    "mg.kicker": "MG · AI 汽车视觉",
    "mg.title": "以产品真实为核心的上市前视觉系统。",
    "mg.copy": "受托为新车型项目打造街头摄影风格的传播视觉。核心挑战是在具有文化识别度的真实场景中，严格保持量产车型的比例、结构与产品细节。",
    "meta.role": "职责",
    "meta.focus": "重点",
    "meta.output": "产出",
    "mg.role": "AI 视觉设计师",
    "mg.focus": "一致性 / 艺术指导 / 精修",
    "mg.output": "500 张场景化产品图",
    "mg.nda": "精选作品集画面，公开使用以客户最终确认为准。",
    "food.kicker": "食品产品视觉系统",
    "food.title": "从原始食材到激发食欲的商业画面。",
    "food.copy": "为牛肉品牌打造覆盖家庭料理、高端礼赠与生鲜主视觉的系列内容。通过统一的视觉系统呈现不同商业氛围，同时保留可信的材质与食物质感。",
    "food.role": "AI 图像创作者 / 视觉设计师",
    "food.focus": "食物真实感 / 构图 / 系列化传播",
    "motion.label": "03 / 动态影像",
    "motion.title": "流动的视觉世界",
    "motion.intro": "概念短片、角色叙事与汽车动态视觉研究。",
    "film.oneKicker": "AI 叙事短片 · MINIMAX H3",
    "film.oneCopy": "围绕“操控与觉醒”构建的暗黑视觉寓言，以统一的动作线索推动完整叙事。",
    "film.twoKicker": "概念 PV · AI 动态指导",
    "film.twoCopy": "一支以力量递进为核心的 15 秒角色概念片，从写轮眼显现推进至最终英雄定格。",
    "film.threeKicker": "汽车影像 · SEEDANCE 2.0",
    "film.threeCopy": "通过连续驾驶镜头串联 Lotus 的赛车基因、车型演变与当代品牌精神。",
    "film.fourKicker": "商业内容 · 汽车",
    "film.fourCopy": "以简洁的产品叙事呈现车辆功能与价值，形成清晰、亲和且可用于销售的商业短片。",
    "profile.label": "04 / 关于我",
    "profile.title": "连接视觉直觉<br>与<em>技术系统。</em>",
    "profile.lead": "我是 Morgan Bok，一名 AI 设计师与创意技术实践者，本科毕业于复旦大学微电子科学与工程专业。",
    "profile.copy": "我的工作覆盖 AI 图像、品牌内容与动态影像，从前期概念、可控生成，到精修、剪辑和最终交付。工程背景塑造了我的方法：搭建流程、测试变量、守住一致性，并让每一个创意决定服务于最终沟通。",
    "scenes.label": "场景研究 / 04",
    "scenes.note": "四段 AI 生成影像，分别对应我的四种思考与创作方式。",
    "scenes.watch": "观看场景",
    "scene.newspaper": "读报纸",
    "scene.balloons": "气球轨道",
    "scene.tea": "喝茶时刻",
    "scene.subway": "站与站之间",
    "capability.content": "围绕清晰创意建立叙事图像、视觉概念、品牌世界与 AI 视频资产。",
    "capability.visual": "从艺术指导、传播主视觉到版式与视觉语气，建立有辨识度的品牌系统。",
    "capability.motion": "结合摄影、后期、剪辑与电影化运动，为商业交付塑造完整影像。",
    "capability.workflow": "运用 Stable Diffusion、ComfyUI、LoRA、ControlNet、局部重绘与一致性控制。",
    "tools.post": "图像后期",
    "tools.editing": "视频剪辑",
    "contact.label": "05 / 联系",
    "contact.title": "一起创造<br><em>尚未被拍摄的世界。</em>",
    "contact.copy": "期待 AI 设计、AIGC 与创意技术方向的合作机会。",
    "contact.details": "联系方式可按需提供",
    "footer.top": "返回顶部 ↑",
    "modal.label": "AI 场景研究",
    "alt.mgHero": "电影感滨水场景中的 MG 概念车型",
    "alt.newspaper": "蓝天下阅读报纸的男子",
    "alt.balloons": "被红黑气球环绕的男子",
    "alt.tea": "广角电影感画面中喝茶的男子",
    "alt.subway": "站在流动地铁车厢中的男子",
  },
};

let currentLanguage = "en";

try {
  const savedLanguage = window.localStorage.getItem("portfolio-language");
  if (savedLanguage === "zh" || savedLanguage === "en") currentLanguage = savedLanguage;
} catch (_error) {
  // The language switch still works when storage is unavailable.
}

const translate = (key) => translations[currentLanguage][key] || translations.en[key] || key;

function applyLanguage(language) {
  currentLanguage = language;
  document.documentElement.lang = language === "zh" ? "zh-CN" : "en";
  document.title = translations[language]["meta.title"];

  document.querySelectorAll("[data-i18n]").forEach((element) => {
    element.textContent = translate(element.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-html]").forEach((element) => {
    element.innerHTML = translate(element.dataset.i18nHtml);
  });
  document.querySelectorAll("[data-i18n-aria]").forEach((element) => {
    element.setAttribute("aria-label", translate(element.dataset.i18nAria));
  });
  document.querySelectorAll("[data-i18n-alt]").forEach((element) => {
    element.setAttribute("alt", translate(element.dataset.i18nAlt));
  });
  document.querySelectorAll("[data-i18n-content]").forEach((element) => {
    element.setAttribute("content", translate(element.dataset.i18nContent));
  });

  const toggle = document.querySelector("[data-language-toggle]");
  toggle.querySelector("[data-language-current]").textContent = language === "zh" ? "中" : "EN";
  toggle.querySelector("[data-language-next]").textContent = language === "zh" ? "EN" : "中";
  toggle.setAttribute("aria-label", language === "zh" ? "Switch to English" : "切换到中文");

  document.querySelectorAll(".capability-video").forEach((button) => {
    button.setAttribute("aria-label", `${translate("a11y.play")} ${translate(button.dataset.videoKey)}`);
  });
  document.querySelectorAll(".video-poster").forEach((button) => {
    button.setAttribute("aria-label", `${translate("a11y.play")} ${button.dataset.filmTitle}`);
  });

  const openModalTitle = document.querySelector("[data-modal-title]");
  if (openModalTitle?.dataset.titleKey) openModalTitle.textContent = translate(openModalTitle.dataset.titleKey);

  try {
    window.localStorage.setItem("portfolio-language", language);
  } catch (_error) {
    // No persistence is required for the core interaction.
  }
}

document.querySelector("[data-language-toggle]").addEventListener("click", () => {
  applyLanguage(currentLanguage === "en" ? "zh" : "en");
});

document.querySelector("[data-year]").textContent = new Date().getFullYear();

const revealItems = document.querySelectorAll(".reveal");
if (reduceMotion || !("IntersectionObserver" in window)) {
  revealItems.forEach((item) => item.classList.add("is-visible"));
} else {
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { rootMargin: "0px 0px -10%", threshold: 0.08 },
  );

  revealItems.forEach((item, index) => {
    item.style.transitionDelay = `${Math.min(index % 3, 2) * 70}ms`;
    revealObserver.observe(item);
  });
}

const header = document.querySelector("[data-header]");
let lastScrollY = window.scrollY;
window.addEventListener(
  "scroll",
  () => {
    const currentScrollY = window.scrollY;
    const scrollingDown = currentScrollY > lastScrollY;
    header.classList.toggle("is-hidden", scrollingDown && currentScrollY > 180);
    lastScrollY = currentScrollY;
  },
  { passive: true },
);

const posterStyles = ["poster-puppet", "poster-awakening", "poster-lotus", "poster-value"];
document.querySelectorAll(".motion-card .video-wrap iframe").forEach((iframe, index) => {
  const videoId = iframe.src.match(/video\/(\d+)/)?.[1];
  if (!videoId) return;
  const title = iframe.title;
  const heading = iframe.closest(".motion-card").querySelector(".motion-copy h3")?.textContent || "Film";
  const words = heading.split(" ");
  const firstLine = words.shift();
  const secondLine = words.join(" ");
  const poster = document.createElement("button");
  poster.type = "button";
  poster.className = `video-poster ${posterStyles[index] || posterStyles[0]}`;
  poster.dataset.filmTitle = heading;
  poster.innerHTML = `
    <span class="poster-number">FILM ${String(index + 1).padStart(2, "0")}</span>
    <span class="poster-title">${firstLine}${secondLine ? `<br><em>${secondLine}</em>` : ""}</span>
    <span class="poster-play" aria-hidden="true">▶</span>
  `;
  poster.addEventListener("click", () => {
    const player = document.createElement("iframe");
    player.src = `https://player.vimeo.com/video/${videoId}?autoplay=1&muted=0&autopause=0&dnt=1`;
    player.title = title;
    player.allow = "autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media; web-share";
    player.allowFullscreen = true;
    poster.replaceWith(player);
  });
  iframe.replaceWith(poster);
});

const modal = document.querySelector("[data-video-modal]");
const modalFrame = document.querySelector("[data-video-frame]");
const modalTitle = document.querySelector("[data-modal-title]");
let previouslyFocusedElement = null;

function openVideo(button) {
  const videoId = button.dataset.videoId;
  const titleKey = button.dataset.videoKey;
  previouslyFocusedElement = button;
  modalTitle.dataset.titleKey = titleKey;
  modalTitle.textContent = translate(titleKey);
  modalFrame.innerHTML = `<iframe src="https://player.vimeo.com/video/${videoId}?autoplay=1&muted=0&autopause=0&dnt=1" title="${translate(titleKey)}" allow="autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media; web-share" allowfullscreen></iframe>`;
  modal.hidden = false;
  document.body.classList.add("modal-open");
  modal.querySelector(".video-modal-close").focus();
}

function closeVideo() {
  if (modal.hidden) return;
  modal.hidden = true;
  modalFrame.replaceChildren();
  document.body.classList.remove("modal-open");
  previouslyFocusedElement?.focus();
}

document.querySelectorAll(".capability-video").forEach((button) => {
  button.addEventListener("click", () => openVideo(button));
});
document.querySelectorAll("[data-video-close]").forEach((button) => button.addEventListener("click", closeVideo));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeVideo();
});

applyLanguage(currentLanguage);
