/**
 * Atelier — Default Portfolio Data
 * 提示：在「工作室后台 -> 备份与发布」中点击「导出静态发布数据 (portfolio-data.js)」
 * 覆盖此文件后，将整个文件夹上传至任意静态托管平台，访客即可看到你的最新作品与简介。
 */
window.ATELIER_DEFAULT_DATA = {
  schemaVersion: 1,
  updatedAt: "2026-12-10T00:00:00.000Z",
  cloudConfig: {
    url: "",
    anonKey: ""
  },
  settings: {
    studioPasscode: "",
    showCatalogNumbers: true,
    defaultVisitorMode: false
  },
  profile: {
    nameZh: "林屿",
    nameEn: "LIN YU",
    tagline: "当代绘画 · 综合材料 · 视觉艺术",
    studioCity: "杭州 / 上海",
    birthYear: "1998",
    avatar: "",
    heroEyebrow: "SELECTED EXHIBITION · 2023 — 2026",
    heroQuote: "在寂静的材质肌理与留白之间，寻找时间缓慢沉降的痕迹。",
    bio: [
      "林屿（示例档案，可在「工作室」中修改为弟弟的真实简介），青年视觉艺术家，现工作生活于杭州。长期围绕“静默空间、物质肌理与光影时间”展开绘画与平面视觉创作。",
      "其作品跨越布面油画、宣纸矿物水墨、纸本水粉与极简建筑摄影，注重材料本身的呼吸感与克制的构图秩序，试图在喧嚣的视觉环境里辟出一处可久驻凝视的安静场域。"
    ],
    statement: [
      "对我而言，画布与纸张并非被动承载图像的平面，而是记录温度、湿度与时间流逝的容器。",
      "在近年的创作中，我刻意减少叙事性的符号，转而让颜料的薄涂与厚堆、水墨在生宣上的自然渗化，以及建筑立面上游移的斜阳成为画面的主角。当观者停留在作品前，我希望他们感受到的不是被告知的答案，而是一种缓慢沉静下来的内在节律。"
    ],
    contact: {
      email: "studio@example.com",
      wechat: "Atelier_Studio",
      xiaohongshu: "@林屿画室",
      instagram: "@linyu.atelier",
      website: "",
      studioNote: "作品收藏咨询、展览合作或画室预约拜访，欢迎通过邮件或微信联系。"
    },
    cv: {
      soloExhibitions: [
        { id: "cv-s1", year: "2026", title: "《微光与地平线》个人作品展", venue: "素白当代艺术空间，杭州" },
        { id: "cv-s2", year: "2024", title: "《纸上静物》纸本与水墨个展", venue: "西岸独立画廊，上海" }
      ],
      groupExhibitions: [
        { id: "cv-g1", year: "2025", title: "《材料的诗学：青年艺术家群展》", venue: "当代艺术馆，南京" },
        { id: "cv-g2", year: "2024", title: "《静观：当代新水墨与抽象绘画展》", venue: "艺术中心，深圳" },
        { id: "cv-g3", year: "2023", title: "《毕业季优秀作品展》", venue: "美术学院美术馆，杭州" }
      ],
      education: [
        { id: "cv-e1", year: "2021 — 2024", title: "绘画系综合材料方向 硕士", venue: "美术学院（示例，请在工作室修改）" },
        { id: "cv-e2", year: "2017 — 2021", title: "油画与平面艺术 学士", venue: "美术学院（示例，请在工作室修改）" }
      ],
      awards: [
        { id: "cv-a1", year: "2025", title: "青年视觉艺术年度新锐提名", venue: "华东当代艺术奖" },
        { id: "cv-a2", year: "2023", title: "学院毕业创作优秀奖", venue: "美术学院" }
      ],
      collections: [
        { id: "cv-c1", year: "2025", title: "作品入选私人收藏及独立艺术机构收藏", venue: "上海 / 杭州 / 北京" }
      ]
    }
  },
  series: [
    {
      id: "series-horizons",
      nameZh: "寂静地平线",
      nameEn: "Silent Horizons",
      years: "2025 — 2026",
      description: "以亚麻原布与多层薄涂油彩探索雾气、地平线与微小肌理之间的静谧张力。"
    },
    {
      id: "series-ink",
      nameZh: "墨象山水",
      nameEn: "Ink Reveries",
      years: "2024 — 2026",
      description: "在传统生宣与矿物颜料的渗化之间，重构当代极简视野下的山影与水汽。"
    },
    {
      id: "series-terracotta",
      nameZh: "陶土构型",
      nameEn: "Terracotta Studies",
      years: "2024 — 2025",
      description: "手工棉纸上的几何弧线与大地色研究，关注形体平衡与温润的哑光质感。"
    },
    {
      id: "series-light",
      nameZh: "光影建筑",
      nameEn: "Light & Architecture",
      years: "2023 — 2025",
      description: "记录午后斜阳在清水混凝土与拱廊上切出的几何阴影，探索建筑中的静默时刻。"
    }
  ],
  artworks: [
    {
      id: "art-001",
      catalogNo: "NO. 2026-01",
      title: "晨雾中的地平线 No.4",
      titleEn: "Horizon in Morning Mist No.4",
      seriesId: "series-horizons",
      year: "2026",
      medium: "布面油画、亚麻原布、冷蜡介质",
      widthCm: 90,
      heightCm: 120,
      edition: "独版 (Unique)",
      status: "available",
      featured: true,
      isPublic: true,
      image: "/assets/artworks/morning-mist-oil.jpg",
      detailImages: [],
      note: "本件作品在未完全封闭底料的粗纹亚麻布上反复薄涂雪花白与暖灰，最后以炭黑刮刀划出一道克制的地平线，留住清晨微光将亮未亮时的悬浮感。（示例作品，可在工作室中替换）",
      privateArchive: {
        location: "工作室 A 区画架",
        collector: "",
        valuation: "",
        notes: "已配原木浅框，适合主展墙居中悬挂。"
      }
    },
    {
      id: "art-002",
      catalogNo: "NO. 2025-11",
      title: "静水听岚",
      titleEn: "Still Waters & Distant Mist",
      seriesId: "series-ink",
      year: "2025",
      medium: "生宣水墨、天然矿物青黛、赭石",
      widthCm: 110,
      heightCm: 82,
      edition: "独版 (Unique)",
      status: "onview",
      featured: true,
      isPublic: true,
      image: "/assets/artworks/still-waters-ink.jpg",
      detailImages: [],
      note: "利用多层淡墨与青黛在湿纸上的自然晕染，保留画幅上半部的大面积留白，使山影与倒影在呼吸之间逐渐消融。",
      privateArchive: {
        location: "素白当代艺术空间（展期寄售）",
        collector: "",
        valuation: "",
        notes: "已装裱低反光博物馆级亚克力画框。"
      }
    },
    {
      id: "art-003",
      catalogNo: "NO. 2025-06",
      title: "陶土拱形研究 VII",
      titleEn: "Terracotta Arch Study VII",
      seriesId: "series-terracotta",
      year: "2025",
      medium: "300g 手工棉纸、哑光水粉、天然土红颜料",
      widthCm: 60,
      heightCm: 60,
      edition: "独版 (Unique)",
      status: "collected",
      featured: true,
      isPublic: true,
      image: "/assets/artworks/terracotta-study.jpg",
      detailImages: [],
      note: "以徒手绘制的弧线代替机械尺规，让笔触边缘保留微妙的手工呼吸与大地色温。",
      privateArchive: {
        location: "已交付藏家",
        collector: "上海私人藏家（示例记录，仅后台可见）",
        valuation: "",
        notes: "2025 年秋季个展售出，已签发收藏证书。"
      }
    },
    {
      id: "art-004",
      catalogNo: "NO. 2024-18",
      title: "暮光拱廊",
      titleEn: "Twilight Archway",
      seriesId: "series-light",
      year: "2024",
      medium: "收藏级艺术微喷、哈内姆勒纯棉纸",
      widthCm: 50,
      heightCm: 67,
      edition: "版数 2/8 + 1AP",
      status: "available",
      featured: true,
      isPublic: true,
      image: "/assets/artworks/twilight-architecture-photo.jpg",
      detailImages: [],
      note: "拍摄于秋末下午四时四十分。斜射光线在混凝土墙面上停留了不到十二分钟，建筑在这一刻显现出近似雕塑的寂静秩序。",
      privateArchive: {
        location: "工作室平放抽屉柜 02 层",
        collector: "第 1 版已藏",
        valuation: "",
        notes: "背面铅笔手签编号，附版数证明。"
      }
    }
  ]
};
