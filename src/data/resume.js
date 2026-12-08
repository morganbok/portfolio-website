export const CONTACT_INFO = {
  nameZh: "莫庚 · BOK GENG",
  nameEn: "BOK GENG",
  email: "1516771172@qq.com",
  phone: "+86 188 0169 2369",
  wechat: "18801692369",
  github: "https://github.com/morganbok",
  locationZh: "上海 · 马来西亚籍",
  locationEn: "Shanghai · Malaysian National",
  educationZh: "复旦大学 · 微电子科学与工程 工学学士",
  educationEn: "B.Eng., Microelectronics · Fudan University",
  educationResumeZh: "复旦大学 · 微电子科学与工程 · 本科 · 集成电路与微纳电子创新学院（2021.09 – 2026.06）",
  educationResumeEn: "Fudan University · B.Eng. Microelectronics Science & Engineering · Sep 2021 – Jun 2026",
};

export const PROJECT_DOSSIERS = [
  {
    id: "icc-auto",
    index: "01",
    categoryEn: "ENGINEERING PIPELINE · AUTOMOTIVE MEDIA",
    categoryZh: "工程产线 · 红跑跑汽车传媒（ICC）",
    titleEn: "Multi-Brand Automotive AI Pipeline & Commercial Films",
    titleZh: "多品牌汽车 AI 视觉产线与商业短片",
    shortTitleEn: "Automotive AI Pipeline (ICC)",
    shortTitleZh: "多品牌汽车 AI 产线（ICC）",
    tagEn: "MG / Hongqi / Jetour / Lotus · ~30/day · 5 Films",
    tagZh: "名爵 / 红旗 / 捷途 / 莲花 · 日产 ~30 张 · 5 支成片",
    metricEn: "300+ Stills · 5 Films · Fixed-Attribute QA",
    metricZh: "300+ 张车图 · 5 支广告视频 · 不可变更清单校验",
    stills: [
      {
        src: "cases/mg-forest.webp",
        captionZh: "名爵未公开车型 · 林间晨雾与激光雷达 / 分体灯组比例锁定",
        captionEn: "MG Pre-Launch · Forest atmospheric lighting with locked grille & LiDAR geometry",
      },
      {
        src: "cases/mg-shanghai.webp",
        captionZh: "名爵街拍场景 · 上海洋房梧桐树影与车漆自然反光控制",
        captionEn: "MG Street Frame · Shanghai heritage curb alignment & natural paint reflection",
      },
    ],
    videos: [
      {
        id: "lotus",
        labelZh: "01 莲花跑车历史迭代",
        labelEn: "01 Lotus Heritage Evolution",
        src: "videos/lotus-evolution.mp4",
        poster: "cases/lotus-poster.webp",
        captionZh: "莲花跑车历史变迁迭代短片 · 创意、脚本、分镜与成片独立完成",
        captionEn: "Lotus heritage evolution film — concept, script, storyboard & edit",
      },
      {
        id: "dongchedi",
        labelZh: "02 懂车帝二手车短片",
        labelEn: "02 Dongchedi Auto Spot",
        src: "videos/dongchedi-spot.mp4",
        poster: "cases/dongchedi-poster.webp",
        captionZh: "懂车帝二手车商业短片 · 卖点叙事与节奏剪辑",
        captionEn: "Dongchedi used-car commercial spot — selling-point pacing & edit",
      },
    ],
    reservedSlot: false,
    backgroundZh:
      "ICC 同期并行名爵、红旗、捷途、莲花等多个汽车品牌的广告与社媒素材，交付按天计算。甲方要的不是“AI 生成的图”，而是比例不变形、车漆反光符合真实光照、能直接进投放的商业成片。我在这里同时跑两条产线：图片是吞吐型的，按天出量；视频是项目型的，一条一条做。",
    backgroundEn:
      "ICC ran concurrent automotive campaigns for MG, Hongqi, Jetour, and Lotus on daily delivery schedules. Clients needed campaign-ready imagery—accurate proportions, plausible clearcoat reflections, street realism—not raw AI experiments. I ran two distinct tracks side by side: a daily high-throughput image pipeline and a bespoke short-film video track.",
    challengesZh: [
      "甲方提供的参考图经常出错（角度、版本、配色与目标车型对不上），盲目按错图生成必然返工；判断素材能否使用本身就有成本。",
      "部分车型（含名爵）在项目期间尚未量产、没有实车照片，只能从设计图与其他角度素材推断，生成天生存在误差。",
      "多品牌日更节奏下，没有时间给每个车型单独训练 LoRA 或搭重型 ControlNet 精控流——效率是硬约束。",
    ],
    challengesEn: [
      "Client-supplied references frequently mismatched the target trim, angle, or colorway; validating input usability became a real gate.",
      "Unreleased vehicles (including MG) had no physical production photos yet, forcing spatial inference across design renders and partial angles.",
      "Under daily multi-brand turnaround, training custom LoRAs or heavy ControlNet graphs per car wasn't viable—speed was a hard constraint.",
    ],
    approachesZh: [
      {
        label: "做法 A · 图片线（拼吞吐与过审率）",
        items: [
          "把「不可变更清单」前置：接需求先锁定格栅、灯组、腰线、轮毂、车标等硬约束，色彩、环境与视角可调，清单直接当验收标准。",
          "加一道参考图校验：不拿错图硬生成，无法使用当场退回要求补官图/实拍，把返工拦在生成之前。",
          "配合专职精修分工：不亲自下场微调修图，把全部工时押在前端高频出图与清单自检上，每天出约 30 张给甲方、日均十余张稳定过审进精修。",
        ],
      },
      {
        label: "做法 B · 视频线（创意到成片一条一条打磨）",
        items: [
          "独立负责创意方向、脚本、分镜与成片剪辑，紧贴项目进展反复迭代前几秒视觉钩子。",
          "与图片线共用同一套车型资料与不可变更清单，确保视频镜头与平面物料的车身细节统一（见下方无声循环正片）。",
        ],
      },
      {
        label: "做法 C · 外勤：名爵总部实地对接",
        items: [
          "随团队赴名爵总部考察对齐需求与落地方式——确认前端 Brief 才是解决“参考图不对”的根源。",
        ],
      },
    ],
    approachesEn: [
      {
        label: "Track A · Image Pipeline (Throughput & Approval)",
        items: [
          "Upfront Fixed-Attribute Checklist: lock grille, headlamps, beltline, wheels, and badging first; treat color, setting, and camera angle as variable.",
          "Input Reference Validation: reject broken client references on intake instead of wasting generations on wrong trims.",
          "Division of labor: deliver ~30 candidates/day for client review with 10+ approved daily into downstream retouching—maximizing net usable output.",
        ],
      },
      {
        label: "Track B · Video Pipeline (Concept-to-Cut)",
        items: [
          "Owned creative direction, scripting, storyboarding, and editing individually—iterating hooks around client pacing requirements.",
          "Shared the exact vehicle asset sheet and fixed-attribute checklist with the image pipeline to prevent body drift across media.",
        ],
      },
      {
        label: "Track C · On-Site Scope Alignment at MG HQ",
        items: [
          "Joined an on-site visit to MG headquarters to trace how briefs originate and eliminate mismatched reference handoffs upstream.",
        ],
      },
    ],
    resultsZh: [
      { value: "300+ 张", label: "图片线累计交付 · 日均出 ~30 张 / 十余张过审" },
      { value: "5 支成片", label: "独立完成创意、脚本、分镜与剪辑（2–4 工作日/支）" },
    ],
    resultsEn: [
      { value: "300+ Frames", label: "MG, Hongqi, Jetour & Lotus · ~30/day, 10+ approved" },
      { value: "5 Ad Films", label: "Concept, script, storyboard & edit (2–4 days/film)" },
    ],
    proofZh:
      "能同时跑两种节奏完全不同的产线：一条拼吞吐，靠前置校验与验收清单把返工挡在前面；一条拼创意，从脚本到成片独立兜到底——并清楚判断每件事该“做到够用”还是“抠到底”。",
    proofEn:
      "Demonstrates running two opposing cadences simultaneously: front-loaded QA for high-volume image throughput, and full ownership for tailored motion pieces—knowing where speed wins vs. where craft matters.",
    stack: ["Stable Diffusion", "ComfyUI", "即梦 Seedance", "Fixed-Attribute QA", "Editorial Cut"],
  },
  {
    id: "divtop-b2b",
    index: "02",
    categoryEn: "B2B SYSTEM & GROWTH · DIVTOP",
    categoryZh: "业务体系 · DIVTOP 潜水外贸",
    titleEn: "DIVTOP Dive Gear: B2B Visual System & Sales",
    titleZh: "DIVTOP 潜水外贸：B 端视觉与获客",
    shortTitleEn: "DIVTOP B2B Visuals",
    shortTitleZh: "DIVTOP 海外 B 端视觉",
    tagEn: "200+ Posters · 50+ Clients · $1,827 First Order",
    tagZh: "200+ 产品图 · 50+ 海外客户沟通 · 首单 $1,827.50",
    metricEn: "200+ Assets · 50+ B2B Clients · Real Order",
    metricZh: "200+ 交付图 · 50+ 客户对齐 · 独立开发成交",
    stills: [
      {
        src: "cases/divtop-smb.webp",
        ratio: "4 / 5",
        captionZh: "高可视度象拔浮标（SMB）· 深海质感与品牌识别",
        captionEn: "High-visibility SMB buoy · depth clarity & brand mark",
      },
      {
        src: "cases/divtop-knife-spec.webp",
        ratio: "4 / 5",
        captionZh: "420 不锈钢潜水刀特写 · 材质与握持防滑工艺",
        captionEn: "420 stainless steel blade · grip ergonomics & material proof",
      },
      {
        src: "cases/divtop-knife-dive.webp",
        ratio: "4 / 5",
        captionZh: "轻量化镂空潜刀 · 目录视觉基调与官网锚点",
        captionEn: "Skeleton dive knife plate · marine palette & domain anchor",
      },
      {
        src: "cases/divtop-torch.webp",
        ratio: "4 / 5",
        captionZh: "水下强光手电光束 · 暗调演色与实景握持",
        captionEn: "Underwater dive torch beam · gloved handling & color control",
      },
      {
        src: "cases/divtop-mouthpiece.webp",
        ratio: "5 / 4",
        captionZh: "硅胶咬嘴与游艇甲板实配 · 配件线轻亮语境",
        captionEn: "Silicone mouthpiece deck scene · bright accessory lighting",
      },
    ],
    videos: [],
    reservedSlot: false,
    backgroundZh:
      "DIVTOP 做潜水装备外贸与 OEM/ODM，客户是海外潜店、租赁队、经销商与品牌方。我从一开始就没有按 C 端“求点赞/涨粉”的电商逻辑做图：C 端看图是「我想买」，B 端采购看图是「这家能不能稳定供货」——一个潜店老板的关注价值远高于一千个游客点赞。",
    backgroundEn:
      "DIVTOP supplies OEM/ODM dive gear to overseas dive shops, rental fleets, and distributors. I rejected B2C vanity metrics from day one: consumers ask 'Do I want this?', while B2B buyers ask 'Can this factory supply consistently?' A single shop owner is worth a thousand casual likes.",
    challengesZh: [
      "品类外观高度同质（面镜、脚蹼、潜刀各家相近），纯产品图放一起很难建立品牌辨识。",
      "B 端采购关注的材质、工艺、贴标定制空间与交期，恰好是常规消费电商图最容易忽略的信息。",
      "50+ 海外客户分散在不同国家，经常只给一句“更好看一点”，需要把模糊语言转化为准确参考对齐。",
      "B 端决策周期按年计，一条线索往往跟进一年多才下首单，不能靠周互动率判断对错。",
    ],
    challengesEn: [
      "Hardware looks commoditized across suppliers; raw cutouts fail to signal manufacturing identity.",
      "B2B buyers look for steel grade, silicone texture, grip details, and branding placement rather than hype copy.",
      "Cross-cultural buyers frequently give vague requests ('make it look nicer') across 50+ 1-on-1 conversations.",
      "Procurement cycles span over a year—weekly engagement rates cannot measure creative ROI.",
    ],
    approachesZh: [
      {
        label: "把社媒主页做成「24 小时B端产品目录 + 资质背书」",
        items: [
          "每张图对应一个采购会问的具体问题：420 不锈钢刃材、防滑纹路、织带挂扣或可贴标位置——图的任务是回答问题，不是制造冲动消费。",
          "按产品线区隔构图距离、色温与景别（水下工具暗调质感 vs 甲板配件轻亮实配），同时锁定统一版式与色彩基线，让 200+ 张图在主页形成稳定品控感。",
          "主动在账号外触达海外潜店与经销商并跟进长周期需求，用参考图 1 对 1 校准客户审美，再把统一专业的主页作为第一份资质证明。",
        ],
      },
    ],
    approachesEn: [
      {
        label: "Treating Social Feeds as a Live B2B Product Catalog & Trust Layer",
        items: [
          "Every poster answers a concrete sourcing question—420 steel stamps, grip ergonomics, strap hardware, or logo space.",
          "Differentiated lighting and camera distance by product line while locking a unified visual baseline across 200+ posts.",
          "Proactively sourced overseas dive shops & distributors outside the feed, aligned briefs with reference boards via 50+ 1-on-1 chats, and used the cohesive grid as long-cycle proof of factory stability.",
        ],
      },
    ],
    resultsZh: [
      { value: "200+ 张", label: "交付产品海报与社媒视觉，建立完整 IG / FB 目录体系" },
      { value: "$1,827.50", label: "自主开发客户跨年跟进成单（首单 6 SKU / 190 件，多配色尺码）" },
    ],
    resultsEn: [
      { value: "200+ Posters", label: "Full multi-line B2B visual catalog delivered across IG / FB" },
      { value: "$1,827.50", label: "Verified sourced first order (6 SKUs · 190 units · multi-color)" },
    ],
    proofZh:
      "粉丝不到一千却能持续带来真实外贸订单：证明视觉不是自嗨炫技，而是能按采购决策逻辑构建跨年信任背书，并且能独自扛起设计、社媒排期与海外获客。",
    proofEn:
      "Proves commercial visual design aligned with real buyer psychology over vanity follower counts—plus the autonomy to run design, scheduling, and client acquisition under one roof.",
    stack: ["Photoshop", "Visual System", "B2B Catalog Design", "IG / FB Operations", "Client Sourcing"],
  },
  {
    id: "fpga-275fps",
    index: "03",
    categoryEn: "TECHNICAL VISUALIZATION · B.ENG. THESIS",
    categoryZh: "技术洞察 · 复旦微电子毕业设计",
    titleEn: "275 fps Real-Time Stitching: Visualizing Hardware Speed",
    titleZh: "275 fps 实时图像拼接：硬件性能的视觉表达",
    shortTitleEn: "275 fps FPGA Visuals",
    shortTitleZh: "275 fps FPGA 视觉化",
    tagEn: "1920×1080 · 362 μs/frame · LUT 1.28% · Graded A-",
    tagZh: "1920×1080 · 362 μs/帧 · 资源仅 1.28% · 论文 A-",
    metricEn: "275 fps Realtime · +35% Quality · Thesis A-",
    metricZh: "约 275 fps · 拼接质量 +35% · 论文成绩 A-",
    stills: [],
    videos: [],
    reservedSlot: true,
    reservedTitleZh: "VIDEO-03 · FPGA 275 fps 实时拼接演示位",
    reservedTitleEn: "VIDEO-03 · FPGA 275 FPS REALTIME STITCH DEMO",
    reservedSubZh: "毕业设计动态演示素材待补充（1920×1080 静音循环 · 先静帧后演示）",
    reservedSubEn: "Reserved for thesis real-time stitching visual demo (1080p muted loop)",
    backgroundZh:
      "本科毕业设计担任项目负责人，完成「变化景深高速图像拼接系统」的 FPGA 全链路实现。技术上它是 1920×1080、362 μs/帧（约 275 fps）、Slice LUT 仅占 1.28%——但这些参数只对硬件工程师有意义，对客户与非技术面试官毫无直观感受。",
    backgroundEn:
      "Led my B.Eng. thesis implementing a Variable-Depth High-Speed Image Stitching System on FPGA. Technically it achieves 1920×1080 at 362 μs/frame (~275 fps) using only 1.28% Slice LUT—numbers meaningless to clients or non-technical stakeholders until translated visually.",
    challengesZh: [
      "实时性（微秒级流水线）、资源压缩（Slice LUT / BRAM）与「变化景深」属于高度抽象的硬件指标，静态表格极难传达价值。",
      "既不能把底层技术写错失真，又要让外行在 10 秒内一眼看懂“拼接前后的真实变化”。",
    ],
    challengesEn: [
      "Microsecond hardware pipelining, BRAM conservation, and variable-depth fusion are invisible in static tables.",
      "Explaining the breakthrough without dumbing down engineering facts or losing non-engineer viewers within 10 seconds.",
    ],
    approachesZh: [
      {
        label: "方案 A · 四段式技术图解与动态对齐逻辑",
        items: [
          "不堆专业术语，严格按「遇到什么画面断层 → 为什么景深一变就会错位 → 硬件如何逐帧实时对齐 → 拼接前后 35% 质量差异」四段视觉化拆解。",
          "亲自走通算法设计、仿真验证、Verilog RTL 编码与板级硬件调试全流程，确保每一个可视化状态都与真实硬件时序一一对应。",
        ],
      },
    ],
    approachesEn: [
      {
        label: "Solution A · Four-Stage Visual Translation Pipeline",
        items: [
          "Structured around Problem -> Why Depth Shifts Break Alignment -> Hardware Pipeline Fix -> +35% Visual Result, replacing jargon with visual before/after states.",
          "Owned algorithm design, simulation, Verilog RTL, and hardware bench testing personally so every visual diagram maps faithfully to actual FPGA timing.",
        ],
      },
    ],
    resultsZh: [
      { value: "362 μs/帧", label: "1920×1080 约 275 fps 实时处理 · 拼接质量提升 35%" },
      { value: "LUT 1.28%", label: "Block RAM 16.55% 资源优化 · 毕业论文终评 A-" },
    ],
    resultsEn: [
      { value: "362 μs / 275 fps", label: "1920×1080 real-time stitching · +35% quality gain" },
      { value: "1.28% LUT · A-", label: "16.55% Block RAM utilization · Thesis graded A-" },
    ],
    proofZh:
      "解释「为什么要招一个微电子背景的视觉创作者」：纯设计背景难以读懂底层规格与硬件边界，纯工程背景往往讲不透用户能感知的价值——我能直接打通这两半。",
    proofEn:
      "Answers 'why hire a Microelectronics engineer in visual design': connecting hardware specifications directly to human-readable visual storytelling.",
    stack: ["Verilog RTL", "Vivado", "MATLAB / C", "FPGA Pipeline", "Technical Visualization"],
  },
];

export const AI_SUMMARY_GROUPS = [
  {
    index: "01",
    titleEn: "AIGC Production & Control",
    titleZh: "AIGC 可控生成产线",
    descEn: "Stable Diffusion, ComfyUI workflows, Jimeng, Midjourney, FLUX, Veo/Kling — balanced via upfront attribute QA.",
    descZh: "Stable Diffusion / ComfyUI 节点流、即梦、LoRA 与 ControlNet（按效率取舍）、局部重绘与多图参考锁定。",
  },
  {
    index: "02",
    titleEn: "Commercial Visuals, Film & B2B Growth",
    titleZh: "商业视觉、影像与海外运营",
    descEn: "200+ B2B dive catalog posters, ad storyboarding/editing (Lotus & Dongchedi), PS / AE / PR, IG & FB client sourcing.",
    descZh: "商业海报与产品目录设计、创意—脚本—分镜—剪辑全流程、PS / AE / PR / 剪映、IG/FB 账号运营与 B 端获客。",
  },
  {
    index: "03",
    titleEn: "Microelectronics & AI Coding",
    titleZh: "工科底层与 AI 辅助开发",
    descEn: "Verilog / Vivado / MATLAB / C (275 fps FPGA thesis graded A-) plus rapid web prototypes via Cursor / Codex.",
    descZh: "Verilog / Vivado / MATLAB / C（FPGA 275 fps 实时图像处理毕设），以及用 Cursor / Codex 快速开发网页原型。",
  },
];

export const AI_STACK_GROUPS = [
  {
    index: "01",
    titleEn: "AIGC Production Pipeline",
    titleZh: "AIGC 生产与可控管线",
    tagEn: "COMFYUI · QUALITY QA",
    tagZh: "节点控图 · 产线校验",
    descEn:
      "Node-based generation systems balancing output fidelity and turnaround speed—combining reference validation gates with selective LoRA/ControlNet precision.",
    descZh:
      "把品牌需求拆解为可控出图流程：前置「不可变更清单 + 参考图校验」，按项目交付节奏取舍 LoRA/ControlNet 或快速多模态生成。",
    items: [
      "Stable Diffusion / ComfyUI",
      "即梦 (Jimeng / Seedance)",
      "Midjourney / FLUX / Veo / Kling",
      "LoRA & ControlNet",
      "Multi-Reference & Inpainting",
      "Product Consistency Lock",
    ],
  },
  {
    index: "02",
    titleEn: "Commercial Visuals, Photo & Motion",
    titleZh: "商业视觉、摄影与广告短片",
    tagEn: "CONCEPT TO EDIT",
    tagZh: "分镜 · 精修 · 成片",
    descEn:
      "End-to-end brand visual execution from catalogue-style product systems and retouching to narrative ad direction, scripting, storyboards, and cutting.",
    descZh:
      "从产品目录式海报、商业精修校色到汽车品牌短视频的创意、脚本、分镜与节奏剪辑，兼顾 B 端信息准确性与成片氛围。",
    items: [
      "Photoshop / Retouching",
      "Premiere Pro / 剪映",
      "After Effects",
      "Ad Script & Storyboarding",
      "Catalogue Layout Systems",
      "Color Grading & Lighting",
    ],
  },
  {
    index: "03",
    titleEn: "Overseas B2B Account & Acquisition",
    titleZh: "海外社媒运营与 B 端获客",
    tagEn: "B2B GROWTH · 1-ON-1",
    tagZh: "IG / FB · 独立获客",
    descEn:
      "Three years running B2B IG/FB feeds as product credibility catalogs—combining visual scheduling, 50+ client brief translations, and long-cycle sales sourcing.",
    descZh:
      "三年外贸账号实战，不唯粉丝量论，把主页做成客户可核验的产品目录，并与 50+ 海外买家 1 对 1 对齐需求直至促成下单。",
    items: [
      "Instagram / Facebook B2B",
      "Visual Content Scheduling",
      "50+ Client Brief Translation",
      "Distributor Outreach",
      "Long-Cycle Follow-up",
    ],
  },
  {
    index: "04",
    titleEn: "Engineering & AI-Assisted Coding",
    titleZh: "微电子工科底子与 AI 编程",
    tagEn: "FPGA RTL · AI CODING",
    tagZh: "275 FPS 硬件 · 网页原型",
    descEn:
      "Rare dual fluency: writing Verilog RTL hardware pipelines on FPGA alongside rapid interactive web prototyping using Cursor / Codex.",
    descZh:
      "复旦微电子本科硬件训练叠加 AI 编程能力：既写得出 FPGA 实时图像处理 RTL 代码，也能用 Cursor / Codex 独立构建交互网页作品。",
    items: [
      "Verilog / Vivado",
      "MATLAB / C",
      "FPGA Image Stitching (275 fps)",
      "Cursor / Codex",
      "HTML / CSS / JS / Canvas",
    ],
  },
];

export const RESUME_EXPERIENCE = [
  {
    periodZh: "2023.07 – 至今",
    periodEn: "Jul 2023 – Present",
    roleZh: "视觉设计 / 海外社媒运营 / 客户开发（独立合作 · 项目制）",
    roleEn: "Visual Design / Overseas Social Media / Client Development (Independent)",
    orgZh: "DIVTOP 潜水装备外贸",
    orgEn: "DIVTOP Dive Gear",
    caseId: "divtop-b2b",
    bulletsZh: [
      "独立承接品牌海外视觉全流程，累计交付 200+ 张产品海报与社媒素材，覆盖多条产品线。",
      "按 B 端采购逻辑做视觉：每张图回应材质、配色、定制贴标问题，把主页建成产品目录与信任背书。",
      "主动开发海外潜店与经销商并跟进成单（一单首单 6 个 SKU、190 件，金额约 US$1,827.50），与 50+ 海外客户一对一校准需求。",
    ],
    bulletsEn: [
      "Owned end-to-end overseas visuals and delivered 200+ product posters & social assets across gear lines.",
      "Built feeds to B2B sourcing logic—answering material, colorway, and OEM logo questions as a catalog trust layer.",
      "Sourced overseas dive shops and followed up to a verified first order (6 SKUs / 190 units, ~US$1,827); ran 1-on-1 alignment with 50+ clients.",
    ],
  },
  {
    periodZh: "2026.04 – 2026.07",
    periodEn: "Apr 2026 – Jul 2026",
    roleZh: "AI 内容创作实习生",
    roleEn: "AI Content Creation Intern",
    orgZh: "红跑跑汽车传媒（ICC）",
    orgEn: "ICC (Automotive Media)",
    caseId: "icc-auto",
    bulletsZh: [
      "参与名爵、捷途、莲花、红旗等品牌 AI 视觉与广告视频制作；图片线日产约 30 张、日均十余张过审交精修岗。",
      "独立完成汽车广告视频的创意、脚本与分镜（5 支）；建立「不可变更清单 + 参考图校验」的前置验收机制。",
      "随团队赴名爵总部实地考察，参与项目落地方式与需求范围对齐。",
    ],
    bulletsEn: [
      "Produced AI visuals and 5 ad films for MG, Jetour, Lotus, and Hongqi (~30 stills/day generated, 10+ approved daily into retouching).",
      "Owned creative direction, scripts, and storyboards independently; instituted upfront Fixed-Attribute & reference-validation gates.",
      "Joined an on-site visit to MG headquarters to align project scope and upstream requirements.",
    ],
  },
  {
    periodZh: "2026.03 – 2026.04",
    periodEn: "Mar 2026 – Apr 2026",
    roleZh: "产品专家实习",
    roleEn: "Product Specialist Intern",
    orgZh: "AI 应用商店",
    orgEn: "AI App Store",
    bulletsZh: [
      "负责 AI 眼镜、机器人、机器狗等智能硬件产品的现场演示与讲解，将技术参数转化为用户可理解的使用场景。",
    ],
    bulletsEn: [
      "Demonstrated AI glasses, robots, and robotic dogs on site—translating hardware specs into user-facing scenarios.",
    ],
  },
  {
    periodZh: "2021.07 – 2021.09",
    periodEn: "Jul 2021 – Sep 2021",
    roleZh: "摄影实习",
    roleEn: "Photography Intern",
    orgZh: "北京光谷摄影",
    orgEn: "Beijing Guanggu Photography",
    bulletsZh: [
      "参与前期拍摄与后期选片、调色工作，建立对机位、景别与商业光线控制的直觉判断。",
    ],
    bulletsEn: [
      "Supported studio shoot setup, culling, and color grading—building foundational judgement on framing, lens choice, and lighting.",
    ],
  },
];

export const RESUME_TECH_PROJECTS = [
  {
    year: "2025",
    caseId: "fpga-275fps",
    titleZh: "变化景深高速图像拼接系统 · 本科毕业设计项目负责人",
    titleEn: "Variable-Depth High-Speed Image Stitching System · BSc Thesis Lead",
    descZh:
      "独立完成算法设计、仿真验证、FPGA RTL 开发到硬件测试全链路：实现 1920×1080 @ 362 μs/帧（约 275 fps）实时拼接、拼接质量提升 35%，Slice LUT 占用 1.28%、Block RAM 16.55%，论文终评 A-。",
    descEn:
      "Owned full hardware chain from algorithm design to Verilog RTL bench testing: 1920×1080 at 362 μs/frame (~275 fps), +35% stitching quality, 1.28% Slice LUT, 16.55% Block RAM; graded A-.",
  },
  {
    year: "2026",
    titleZh: "AI Coding 个人作品集网站原型 · 自主设计与构建",
    titleEn: "Interactive AI Coding Portfolio Prototype · Self-Directed",
    descZh:
      "用 AI 编程工作流独立完成 4K 序列帧滚动控制、灰雾粒子着色、可拖拽导演画中画监视窗与完整双语架构，从概念直出至线上部署（本网站即实机运行样本）。",
    descEn:
      "Built end to end from natural-language direction into a zero-framework 4K scroll-scrubbed Canvas experience with Director PiP monitor and GitHub Pages CI deployment.",
  },
];

export const RESUME_TOOLS = [
  "Stable Diffusion",
  "ComfyUI",
  "即梦 Seedance",
  "Midjourney / FLUX",
  "Veo / Kling",
  "LoRA / ControlNet",
  "Photoshop",
  "After Effects",
  "Premiere",
  "剪映",
  "Cursor / Codex",
  "Vivado / Verilog",
  "MATLAB / C",
];

export const TRANSLATIONS = {
  zh: {
    "meta.title": "莫庚 · BOK GENG — AI 视觉内容创作与动态影像作品集",
    "meta.description":
      "莫庚（BOK GENG）— 复旦大学微电子科学与工程本科。做过 200+ 张海外 B 端社媒视觉、四个汽车品牌的 AI 视觉与广告视频，并能编写 FPGA 实时图像处理 RTL 代码。",
    "loader.caption": "正在加载 4K 序列表帧",
    "nav.practice": "简介",
    "nav.works": "案例",
    "nav.models": "能力",
    "nav.contact": "联系",
    "nav.resumeBtn": "简历速览",
    "hero.eyebrow": "莫庚 · BOK GENG · AI 视觉内容创作",
    "hero.title": "让 AI 视觉，<br />进入可控产线",
    "hero.copy":
      "复旦大学微电子科学与工程本科。生成、控制、精修、适配一个人跑完——做过 200+ 张海外 B 端视觉、四个汽车品牌 AI 视觉与广告短片，也写得出 FPGA 图像处理代码。",
    "hero.primaryCta": "查看三则案例",
    "hero.secondaryCta": "联系方式",
    "hero.scrollHint": "向下滑动控制画面进程",
    "practice.kicker": "01 / 个人定位",
    "practice.title": "兼顾商业质感，<br />也懂工程与转化",
    "practice.body":
      "做过 200+ 张海外社媒 B 端目录视觉、独立开发成单，也跑过名爵/红旗/捷途/莲花的日更 AI 车图与广告视频；同时拥有复旦微电子 FPGA 实时图像处理（275 fps）工程功底。这两件事同时会做的人不多。",
    "practice.tag1Val": "300+ 张 / 5 支",
    "practice.tag1Label": "4 个汽车品牌日更图与广告片",
    "practice.tag2Val": "200+ / $1,827",
    "practice.tag2Label": "海外 B 端视觉与自主成单",
    "practice.tag3Val": "275 fps / A-",
    "practice.tag3Label": "复旦 FPGA 实时拼接毕设",
    "works.kicker": "02 / 三案例结构",
    "works.title": "精选商业与技术案例",
    "works.hint": "点击任意案例，打开画中画监视窗审阅静帧、做法、循环短片与量化结果",
    "models.kicker": "03 / 核心能力与工具",
    "models.title": "生成控制、商业影像<br />与硬件底层",
    "models.sub": "按交付节奏在“高吞吐产线校验”与“精工定制成片”之间切换，不盲从单一模型。",
    "models.openAll": "打开完整能力与工具表",
    "contact.kicker": "04 / 学历与直联",
    "contact.title": "保持联系",
    "contact.copy": "开放 AIGC 视觉制作、AI 内容导演及创意技术岗位沟通，欢迎直接联系或点开一页式完整简历。",
    "contact.eduLabel": "教育背景",
    "contact.locLabel": "坐标 · 国籍",
    "contact.copyEmail": "复制邮箱",
    "contact.copyWechat": "复制微信",
    "contact.mailBtn": "发送邮件",
    "contact.resumeBtn": "完整双语简历",
    "pip.monitorTag": "DIRECTOR PIP MONITOR",
    "pip.tabProject": "案例审阅",
    "pip.tabModels": "能力工具",
    "pip.tabResume": "完整简历",
    "pip.compactExpand": "缩放窗",
    "pip.close": "关闭",
    "pip.stageBg": "01 / 背景",
    "pip.stageChallenge": "02 / 核心难点",
    "pip.stageApproach": "03 / 实际做法",
    "pip.stageVideo": "04 / 广告正片成片 · 自动静音循环",
    "pip.stageResult": "05 / 交付结果",
    "pip.stageProof": "06 / 这个案例证明什么",
    "pip.resumeRole": "AI 视觉内容创作 / AIGC Creative Producer",
    "pip.resumeSummary":
      "把品牌需求做成可投放的视觉成品，也能把账号和客户一起跑起来：AI 生成、精修、版式到多平台适配一个人跑完整条链路。三年 B 端外贸账号经历，兼备复旦微电子 FPGA 实时图像处理工程底子。",
    "pip.resumeExp": "工作与项目经历",
    "pip.resumeTech": "工程技术项目",
    "pip.resumeTools": "常用工具与技术栈",
    "pip.resumeEdu": "教育背景",
    "pip.resumeContact": "直联",
    "toast.emailCopied": "已复制邮箱：1516771172@qq.com",
    "toast.wechatCopied": "已复制微信：18801692369",
  },
  en: {
    "meta.title": "BOK GENG — AIGC Visual Content Producer Portfolio",
    "meta.description":
      "BOK GENG (Fudan University Microelectronics B.Eng.) — Delivered 200+ B2B export visuals, 4-brand automotive AI campaigns & ad films, and 275 fps FPGA image stitching RTL.",
    "loader.caption": "PRELOADING 4K SEQUENCE FRAMES",
    "nav.practice": "Profile",
    "nav.works": "Cases",
    "nav.models": "Capabilities",
    "nav.contact": "Contact",
    "nav.resumeBtn": "Full Resume",
    "hero.eyebrow": "BOK GENG · AIGC VISUAL CONTENT PRODUCER",
    "hero.title": "Controlled AI Visuals,<br />Built Like a Pipeline",
    "hero.copy":
      "Fudan Microelectronics B.Eng. Generation, control, retouching, and adaptation run end-to-end by one person—200+ B2B posters, 4 auto brands, and real-time FPGA RTL.",
    "hero.primaryCta": "Inspect 3 Cases",
    "hero.secondaryCta": "Contact",
    "hero.scrollHint": "Scroll to scrub 4K sequence",
    "practice.kicker": "01 / POSITIONING",
    "practice.title": "Commercial Craft,<br />Fluent in Engineering",
    "practice.body":
      "Few visual producers can run a B2B overseas account to verified orders, ship daily multi-brand automotive AI campaigns, AND write Verilog RTL for 275 fps FPGA image stitching. Being able to speak both design and hardware is my edge.",
    "practice.tag1Val": "300+ / 5 Films",
    "practice.tag1Label": "4 Auto Brands Daily Pipeline",
    "practice.tag2Val": "200+ / $1,827",
    "practice.tag2Label": "B2B Posters & First Order",
    "practice.tag3Val": "275 fps / A-",
    "practice.tag3Label": "Fudan FPGA Stitching Thesis",
    "works.kicker": "02 / THREE CASE STUDIES",
    "works.title": "Selected Cases",
    "works.hint": "Select any case to inspect full stills, breakdowns, muted motion films, and verified results",
    "models.kicker": "03 / CAPABILITIES & STACK",
    "models.title": "Controlled Pipelines,<br />Motion & Hardware",
    "models.sub": "Choosing upfront QA speed or bespoke craft based on production constraints—not single-model hype.",
    "models.openAll": "Full Capabilities & Tools",
    "contact.kicker": "04 / CREDENTIALS & CONTACT",
    "contact.title": "Get in Touch",
    "contact.copy": "Open to AIGC Visual Content Producer, Creative Producer, and AI Design roles in Shanghai or remote.",
    "contact.eduLabel": "Education",
    "contact.locLabel": "Location",
    "contact.copyEmail": "Copy Email",
    "contact.copyWechat": "Copy WeChat",
    "contact.mailBtn": "Send Email",
    "contact.resumeBtn": "Full Bilingual CV",
    "pip.monitorTag": "DIRECTOR PIP MONITOR",
    "pip.tabProject": "Case Study",
    "pip.tabModels": "Capabilities",
    "pip.tabResume": "Resume",
    "pip.compactExpand": "Resize",
    "pip.close": "Close",
    "pip.stageBg": "01 / BACKGROUND",
    "pip.stageChallenge": "02 / CHALLENGES",
    "pip.stageApproach": "03 / EXECUTION",
    "pip.stageVideo": "04 / COMMERCIAL FILM · MUTED LOOP",
    "pip.stageResult": "05 / RESULTS",
    "pip.stageProof": "06 / WHAT THIS PROVES",
    "pip.resumeRole": "AIGC Visual Content Producer",
    "pip.resumeSummary":
      "End-to-end commercial visual delivery across AI generation, retouching, catalogue systems, and ad films—paired with three years running an overseas B2B export account and a Fudan Microelectronics FPGA engineering foundation.",
    "pip.resumeExp": "Experience",
    "pip.resumeTech": "Technical Projects",
    "pip.resumeTools": "Tools & Stack",
    "pip.resumeEdu": "Education",
    "pip.resumeContact": "Direct",
    "toast.emailCopied": "Email copied: 1516771172@qq.com",
    "toast.wechatCopied": "WeChat copied: 18801692369",
  },
};
