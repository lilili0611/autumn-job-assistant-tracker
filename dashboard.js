/**
 * 秋招求职与简历中枢看板 - 核心业务逻辑
 * 支持投递追踪、可视化简历库编辑、数据安全与离线 OCR 识别
 */

(() => {
  'use strict';

  // ================= 常量定义 =================
  const STAGES = ['待投递', '已投递', '笔试', '一面', '二面', 'HR面', 'Offer', '已结束'];
  const RECORDS_STORAGE_KEY = 'autumnRecruitmentTracker.records.v1';
  const RESUME_STORAGE_KEY = 'autumnRecruitmentTracker.resume.v1';
  const SAFETY_DB_NAME = 'autumnRecruitmentTracker.safety.v1';
  const APP_VERSION = '2.0.0';

  // 默认示例简历种子
  const DEFAULT_RESUME = {
    "优先信息": {
      "身份证": "110101199801011234",
      "手机": "13800138000",
      "邮箱": "job_hunter@example.com",
      "微信号": "wechat_demo",
      "现居地": "北京市海淀区",
      "求职意向": "AI产品经理 / 算法工程师"
    },
    "基本信息": {
      "姓名": "李明",
      "性别": "男",
      "出生年月": "1999-06",
      "政治面貌": "共青团员",
      "籍贯": "山东省济南市",
      "紧急联系人": "李华 (父子 13900139000)",
      "自我评价": "具备扎实的AI技术认知与产品化落地经验，深度理解大语言模型、多智能体交互机制。自驱力强，跨部门沟通流畅，多次主导高校与工业级产学研项目。"
    },
    "个人优势": {
      "个人优势": "具备产品规划、跨团队协作与复杂项目落地能力，善于将技术能力转化为可验证的业务价值。"
    },
    "教育经历": [
      {
        "_rowName": "硕士",
        "学校": "浙江大学",
        "学院": "计算机科学与技术学院",
        "专业": "人工智能",
        "学历": "硕士研究生",
        "开始时间": "2023-09",
        "结束时间": "2026-06",
        "导师": "张教授",
        "专业排名": "前 5%"
      },
      {
        "_rowName": "本科",
        "学校": "华东理工大学",
        "学院": "信息科学与工程学院",
        "专业": "软件工程",
        "学历": "本科",
        "开始时间": "2019-09",
        "结束时间": "2023-06",
        "GPA": "3.85 / 4.0",
        "荣誉": "国家励志奖学金、校优秀毕业生"
      }
    ],
    "实习经历": [
      {
        "单位": "北京字节跳动科技有限公司",
        "岗位": "AI产品经理实习生",
        "岗位类型": "实习",
        "工作开始时间": "2025-06",
        "工作结束时间": "至今",
        "岗位职责": "1. 主导智能广告生成 Agent 方案设计，构建提示词工程与评估指标集；\n2. 协同算法团队完成模型微调与端到端延迟优化，CTR 提升 12.4%；\n3. 撰写多份高保真 PRD 与交互原型，推动敏捷迭代上线。",
        "主要成果": "推动核心方案按计划上线并完成效果验证。"
      }
    ],
    "项目经历": [
      {
        "项目名称": "基于大模型多智能体的自动化仿真与决策工作流平台",
        "角色": "核心负责人",
        "项目开始时间": "2024-09",
        "项目结束时间": "2025-05",
        "项目概述": "面向工业仿真场景，构建大模型多智能体自动化决策工作流平台。",
        "主要工作": "1. 设计认知层-技能层解耦架构，结合拓扑校验与动态 Prompt 编排实现手绘草图到工业仿真的端到端闭环；\n2. 提出基于质心的空间推理机制，弥合自然语言与抽象边界条件之间的语义差距；\n3. 投稿 SCI/EI 顶级期刊一篇 (Under Review)。",
        "项目成果": "完成核心工作流验证并形成可复用的项目方法论。"
      }
    ],
    "竞赛与技能": {
      "英语水平": "CET-6 (598分) / 英语流利",
      "专业技能": "Python, SQL, Figma, Axure, Prompt Engineering, Agent Architecture",
      "学术竞赛": "全国大学生数学建模竞赛一等奖、互联网+大学生创新创业大赛银奖"
    }
  };

  // 默认示例投递记录
  function getExampleRecords() {
    const now = Date.now();
    return [
      { id: cryptoId(), company: '腾讯科技', position: 'AI产品经理校招生', city: '深圳', applicationDate: new Date(now - 86400000 * 3).toISOString().slice(0, 10), stage: '一面', applicationUrl: 'https://careers.tencent.com', scheduleAt: new Date(now + 86400000 * 2).toISOString().slice(0, 16), recentSchedule: '腾讯会议专业面', nextAction: '复盘 Agent 架构项目经历，准备 3 分钟自我介绍', updatedAt: now - 3000 },
      { id: cryptoId(), company: '字节跳动', position: '大模型应用产品经理', city: '北京', applicationDate: new Date(now - 86400000 * 8).toISOString().slice(0, 10), stage: '笔试', applicationUrl: 'https://jobs.bytedance.com', scheduleAt: new Date(now + 86400000 * 1).toISOString().slice(0, 16), recentSchedule: '在线专业笔试', nextAction: '复习产品分析案例与行测', updatedAt: now - 6000 },
      { id: cryptoId(), company: '阿里巴巴', position: '算法工程师 (NLP/Agent)', city: '杭州', applicationDate: new Date(now - 86400000 * 12).toISOString().slice(0, 10), stage: '二面', applicationUrl: 'https://talent.alibaba.com', scheduleAt: new Date(now + 86400000 * 4).toISOString().slice(0, 16), recentSchedule: '总监业务面', nextAction: '深入准备多物理场仿真论文讲解', updatedAt: now - 10000 },
      { id: cryptoId(), company: '美团', position: '商业化产品经理', city: '北京', applicationDate: new Date(now - 86400000 * 20).toISOString().slice(0, 10), stage: 'Offer', applicationUrl: 'https://zhaopin.meituan.com', scheduleAt: '', recentSchedule: '已发放录用意向书', nextAction: '确认薪资与入职时间', updatedAt: now - 15000 }
    ];
  }

  // ================= 全局状态 =================
  let records = [];
  let currentResume = DEFAULT_RESUME;
  let editingRecordId = null;
  let ocrWorker = null;
  let ocrFile = null;
  let safetyDbPromise = null;

  // ================= 辅助函数 =================
  function $(selector) { return document.querySelector(selector); }
  function $$(selector) { return document.querySelectorAll(selector); }

  function cryptoId() {
    return (self.crypto && crypto.randomUUID) ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function showToast(msg) {
    const toast = $('#globalToast');
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2200);
  }

  function isExtensionContextInvalid(error) {
    const message = String(error?.message || error || '');
    return /extension context invalidated|receiving end does not exist|context.*invalid/i.test(message);
  }

  // ================= 统一存储适配层 =================
  async function storageGet(key) {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      const res = await chrome.storage.local.get([key]);
      return res[key];
    }
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  }

  async function storageSet(key, value) {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      await chrome.storage.local.set({ [key]: value });
    } else {
      localStorage.setItem(key, JSON.stringify(value));
    }
  }

  // ================= IndexedDB 快照恢复系统 =================
  function openSafetyDb() {
    if (!('indexedDB' in window)) return Promise.reject(new Error('当前浏览器不支持快照'));
    if (safetyDbPromise) return safetyDbPromise;
    safetyDbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(SAFETY_DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains('snapshots')) db.createObjectStore('snapshots');
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('无法打开快照存储'));
    });
    return safetyDbPromise;
  }

  async function saveSnapshot(recordsData, resumeData) {
    try {
      const db = await openSafetyDb();
      const snapshot = {
        savedAt: new Date().toISOString(),
        records: recordsData,
        resume: resumeData
      };
      const key = `${snapshot.savedAt}-${cryptoId()}`;
      await new Promise((resolve, reject) => {
        const tx = db.transaction('snapshots', 'readwrite');
        tx.objectStore('snapshots').put(snapshot, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      updateSnapshotCount();
    } catch (e) {
      console.warn('快照保存失败', e);
    }
  }

  async function updateSnapshotCount() {
    try {
      const db = await openSafetyDb();
      const count = await new Promise((resolve, reject) => {
        const tx = db.transaction('snapshots', 'readonly');
        const req = tx.objectStore('snapshots').count();
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      $('#snapshotCountText').textContent = `已自动保留 ${count} 个历史快照`;
    } catch (e) {
      $('#snapshotCountText').textContent = '未开启快照';
    }
  }

  // ================= 选项卡切换逻辑 =================
  const tabs = {
    'records-tab': { kicker: 'JOB TRACKING DASHBOARD', title: '投递追踪看板', subtitle: '全面监控网申进度、面试安排与全链路阶段流转', showActions: true },
    'resume-tab': { kicker: 'RESUME PROFILE MANAGER', title: '我的简历资料库', subtitle: '集中维护个人信息与多段经历，实时同步至网页端快速填报', showActions: false },
    'safety-tab': { kicker: 'LOCAL DATA & PRIVACY', title: '数据安全与备份', subtitle: '100% 浏览器本地存储保护，支持备份导出与快照回滚', showActions: false }
  };

  function switchTab(tabId) {
    $$('.sidebar-nav .nav-item').forEach(item => {
      if (item.getAttribute('data-tab') === tabId) item.classList.add('is-active');
      else item.classList.remove('is-active');
    });

    $$('.tab-content').forEach(content => {
      if (content.id === tabId) content.classList.add('is-active');
      else content.classList.remove('is-active');
    });

    const info = tabs[tabId];
    if (info) {
      $('#tabKicker').textContent = info.kicker;
      $('#tabTitle').textContent = info.title;
      $('#tabSubtitle').textContent = info.subtitle;
      $('#topActionsContainer').style.display = info.showActions ? 'flex' : 'none';
    }
  }

  $$('.sidebar-nav .nav-item').forEach(item => {
    item.addEventListener('click', () => {
      const target = item.getAttribute('data-tab');
      switchTab(target);
    });
  });

  // 处理 URL Hash
  function handleUrlHash() {
    const hash = location.hash;
    if (hash === '#resume') switchTab('resume-tab');
    else if (hash === '#safety') switchTab('safety-tab');
    else switchTab('records-tab');
  }
  window.addEventListener('hashchange', handleUrlHash);

  // ================= TAB 1: 投递追踪核心逻辑 =================
  async function loadRecords() {
    const saved = await storageGet(RECORDS_STORAGE_KEY);
    // 只要本地已存在存储（即使是删除后的空数组 []），均直接读取，不再自动生成示例数据
    if (Array.isArray(saved)) {
      records = saved;
    } else {
      // 仅在首次全新安装/初始化（null 或 undefined）时载入初始示例
      records = getExampleRecords();
      await storageSet(RECORDS_STORAGE_KEY, records);
    }
    renderRecords();
  }

  async function saveRecords(msg) {
    await storageSet(RECORDS_STORAGE_KEY, records);
    saveSnapshot(records, currentResume);
    renderRecords();
    if (msg) showToast(msg);
  }

  const RECORD_IMPORT_ALIASES = {
    company: ['company', 'companyName', 'company_name', '公司', '公司名称', '企业', '企业名称', '单位'],
    position: ['position', 'positionName', 'position_name', 'job', 'jobTitle', 'job_title', 'role', '岗位', '岗位名称', '投递岗位', '职位', '职位名称'],
    applicationUrl: ['applicationUrl', 'application_url', 'jobUrl', 'job_url', 'recruitmentUrl', 'recruitment_url', 'applyUrl', 'apply_url', 'campusSite', 'campus_site', 'url', 'link', '招聘链接', '网申链接', '招聘原链接', '网申原链接', '招聘/网申原链接', '原链接'],
    city: ['city', 'location', 'baseLocations', 'base_locations', '城市', '工作城市', '工作地点', '地点'],
    applicationDate: ['applicationDate', 'application_date', 'appliedAt', 'applied_at', 'applyStartDate', 'apply_start_date', 'date', '校招启动日期', '投递日期', '申请日期', '网申日期', '网申开始时间'],
    stage: ['stage', 'status', 'currentStage', 'current_stage', 'statusAsOfToday', 'status_as_of_today', '阶段', '当前阶段', '投递状态'],
    scheduleAt: ['scheduleAt', 'schedule_at', 'interviewAt', 'interview_at', '日程时间', '面试时间'],
    recentSchedule: ['recentSchedule', 'recent_schedule', 'schedule', '最近安排', '日程内容'],
    nextAction: ['nextAction', 'next_action', 'notes', 'memo', '下一步行动', '备注']
  };

  function normalizeImportKey(key) {
    return String(key || '').toLowerCase().replace(/[\s_\-\/\\（）()【】\[\]：:]+/g, '');
  }

  function firstImportedValue(record, aliases) {
    const sources = [record, record?.job, record?.application, record?.jobInfo, record?.positionInfo]
      .filter(source => source && typeof source === 'object' && !Array.isArray(source));
    const normalizedAliases = aliases.map(normalizeImportKey);
    for (const source of sources) {
      for (const [key, value] of Object.entries(source)) {
        if (value === undefined || value === null || (typeof value === 'object' && !Array.isArray(value))) continue;
        const text = Array.isArray(value)
          ? value.filter(item => ['string', 'number'].includes(typeof item)).map(String).map(item => item.trim()).filter(Boolean).join('、')
          : String(value).trim();
        if (!text) continue;
        if (normalizedAliases.includes(normalizeImportKey(key))) return text;
      }
    }
    return '';
  }

  function normalizeImportedDate(value) {
    const text = String(value || '').trim();
    if (!text) return '';
    const direct = text.match(/^(20\d{2})[-/.年](\d{1,2})[-/.月](\d{1,2})/);
    if (direct) {
      return `${direct[1]}-${String(Number(direct[2])).padStart(2, '0')}-${String(Number(direct[3])).padStart(2, '0')}`;
    }
    const parsed = new Date(text);
    return Number.isNaN(parsed.getTime()) ? '' : parsed.toISOString().slice(0, 10);
  }

  function normalizeImportedJobRecord(rawRecord) {
    if (!rawRecord || typeof rawRecord !== 'object' || Array.isArray(rawRecord)) return null;
    const company = firstImportedValue(rawRecord, RECORD_IMPORT_ALIASES.company);
    const applicationUrl = firstImportedValue(rawRecord, RECORD_IMPORT_ALIASES.applicationUrl);
    const rawApplicationDate = firstImportedValue(rawRecord, RECORD_IMPORT_ALIASES.applicationDate);
    const isCampusListing = Boolean(firstImportedValue(rawRecord, ['campusSite', 'campus_site']));
    const year = rawApplicationDate.match(/20\d{2}/)?.[0] || new Date().getFullYear();
    const position = firstImportedValue(rawRecord, RECORD_IMPORT_ALIASES.position)
      || (isCampusListing ? `${year} 校园招聘（待选岗位）` : '');
    if (!company || !position) return null;

    const imported = { company, position };
    const city = firstImportedValue(rawRecord, RECORD_IMPORT_ALIASES.city);
    const applicationDate = normalizeImportedDate(rawApplicationDate);
    const stage = firstImportedValue(rawRecord, RECORD_IMPORT_ALIASES.stage);
    const scheduleAt = firstImportedValue(rawRecord, RECORD_IMPORT_ALIASES.scheduleAt);
    const recentSchedule = firstImportedValue(rawRecord, RECORD_IMPORT_ALIASES.recentSchedule);
    const nextAction = firstImportedValue(rawRecord, RECORD_IMPORT_ALIASES.nextAction);

    if (applicationUrl) imported.applicationUrl = /^www\./i.test(applicationUrl) ? `https://${applicationUrl}` : applicationUrl;
    if (city) imported.city = city;
    if (applicationDate) imported.applicationDate = applicationDate;
    if (STAGES.includes(stage)) imported.stage = stage;
    else if (isCampusListing && /关闭|结束|截止/.test(stage)) imported.stage = '已结束';
    else if (isCampusListing) imported.stage = '待投递';
    if (scheduleAt) imported.scheduleAt = scheduleAt;
    if (recentSchedule) imported.recentSchedule = recentSchedule;
    if (nextAction) imported.nextAction = nextAction;
    return imported;
  }

  function extractImportedRecordList(parsed) {
    if (Array.isArray(parsed)) return parsed;
    if (!parsed || typeof parsed !== 'object') return [];
    for (const key of ['records', 'applications', 'jobs', 'items', 'companies']) {
      if (Array.isArray(parsed[key])) return parsed[key];
    }
    if (Array.isArray(parsed.data)) return parsed.data;
    if (parsed.data && typeof parsed.data === 'object') {
      for (const key of ['records', 'applications', 'jobs', 'items', 'companies']) {
        if (Array.isArray(parsed.data[key])) return parsed.data[key];
      }
    }
    return [parsed];
  }

  function findMatchingRecordIndex(imported) {
    const normalizedUrl = String(imported.applicationUrl || '').trim().replace(/\/$/, '').toLowerCase();
    if (normalizedUrl) {
      const urlIndex = records.findIndex(record => String(record.applicationUrl || record.url || '').trim().replace(/\/$/, '').toLowerCase() === normalizedUrl);
      if (urlIndex !== -1) return urlIndex;
    }
    const company = imported.company.trim().toLowerCase();
    const position = imported.position.trim().toLowerCase();
    return records.findIndex(record => {
      const sameJob = String(record.company || '').trim().toLowerCase() === company
        && String(record.position || '').trim().toLowerCase() === position;
      if (!sameJob) return false;
      const existingUrl = String(record.applicationUrl || record.url || '').trim();
      return !normalizedUrl || !existingUrl;
    });
  }

  $('#importRecordsJsonBtn').addEventListener('click', () => $('#recordsJsonFileInput').click());
  $('#recordsJsonFileInput').addEventListener('change', (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (loadEvent) => {
      try {
        const parsed = JSON.parse(String(loadEvent.target.result || '').replace(/^\uFEFF/, ''));
        const candidates = extractImportedRecordList(parsed);
        if (candidates.length === 0) throw new Error('JSON 中没有找到投递记录');

        let added = 0;
        let updated = 0;
        let skipped = 0;
        candidates.forEach(candidate => {
          const imported = normalizeImportedJobRecord(candidate);
          if (!imported) {
            skipped += 1;
            return;
          }
          const matchIndex = findMatchingRecordIndex(imported);
          if (matchIndex >= 0) {
            records[matchIndex] = { ...records[matchIndex], ...imported, updatedAt: Date.now() };
            updated += 1;
          } else {
            records.unshift({
              id: cryptoId(),
              city: '',
              applicationDate: new Date().toISOString().slice(0, 10),
              stage: '已投递',
              applicationUrl: '',
              scheduleAt: '',
              recentSchedule: '',
              nextAction: '',
              ...imported,
              updatedAt: Date.now()
            });
            added += 1;
          }
        });

        if (added + updated === 0) throw new Error('没有可导入的记录，请确认每条数据包含公司名称和投递岗位');
        await saveRecords(`✅ JSON 导入完成：新增 ${added} 条，更新 ${updated} 条${skipped ? `，跳过 ${skipped} 条` : ''}`);
      } catch (error) {
        alert(`导入投递 JSON 失败：${error.message || '文件格式无效'}`);
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  });

  function renderRecords() {
    const searchVal = $('#searchInput').value.trim().toLowerCase();
    const stageVal = $('#stageFilter').value;
    const sortVal = $('#sortSelect').value;

    // 过滤
    let filtered = records.filter(r => {
      if (stageVal && r.stage !== stageVal) return false;
      if (searchVal) {
        const text = `${r.company} ${r.position} ${r.city} ${r.nextAction} ${r.recentSchedule}`.toLowerCase();
        if (!text.includes(searchVal)) return false;
      }
      return true;
    });

    // 排序
    filtered.sort((a, b) => {
      if (sortVal === 'updatedAt_desc') return (b.updatedAt || 0) - (a.updatedAt || 0);
      if (sortVal === 'applicationDate_desc') return (b.applicationDate || '').localeCompare(a.applicationDate || '');
      if (sortVal === 'applicationDate_asc') return (a.applicationDate || '').localeCompare(b.applicationDate || '');
      if (sortVal === 'company_asc') return (a.company || '').localeCompare(b.company || '', 'zh-Hans-CN');
      return 0;
    });

    // 渲染统计指标
    $('#totalCount').textContent = records.length;
    const todayStr = new Date().toISOString().slice(0, 10);
    $('#todayCount').textContent = records.filter(r => (r.applicationDate === todayStr || (r.updatedAt && new Date(r.updatedAt).toISOString().slice(0,10) === todayStr))).length;
    $('#activeCount').textContent = records.filter(r => !['Offer', '已结束', '待投递'].includes(r.stage)).length;
    $('#weekCount').textContent = records.filter(r => r.scheduleAt && new Date(r.scheduleAt) >= new Date()).length;
    $('#offerCount').textContent = records.filter(r => r.stage === 'Offer').length;

    // 渲染阶段漏斗
    const pipelineEl = $('#stagePipeline');
    pipelineEl.innerHTML = STAGES.map(stage => {
      const count = records.filter(r => r.stage === stage).length;
      const isSelected = stageVal === stage ? 'is-selected' : '';
      return `
        <div class="stage-pill ${isSelected}" data-stage="${stage}">
          <span class="stage-pill-title">${stage}</span>
          <span class="stage-pill-val">${count}</span>
        </div>
      `;
    }).join('');

    // 绑定漏斗点击筛选
    pipelineEl.querySelectorAll('.stage-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        const s = pill.getAttribute('data-stage');
        $('#stageFilter').value = ($('#stageFilter').value === s) ? '' : s;
        renderRecords();
      });
    });

    // 渲染表格内容
    const tbody = $('#recordsTbody');
    const emptyEl = $('#recordsEmptyState');

    if (filtered.length === 0) {
      tbody.innerHTML = '';
      emptyEl.classList.remove('hidden');
    } else {
      emptyEl.classList.add('hidden');
      tbody.innerHTML = filtered.map(r => {
        const url = r.applicationUrl || r.url || '';
        const hasUrl = /^https?:\/\//i.test(url);
        const compHtml = hasUrl
          ? `<a class="comp-name comp-link" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" title="点击跳转至网申/招聘原链接: ${escapeHtml(url)}">${escapeHtml(r.company)} <span class="link-icon" aria-hidden="true">↗</span></a>`
          : `<span class="comp-name">${escapeHtml(r.company)}</span>`;

        return `
        <tr>
          <td>
            <div class="comp-cell">
              ${compHtml}
              <span class="comp-pos">${escapeHtml(r.position)}</span>
            </div>
          </td>
          <td>${escapeHtml(r.city || '-')}</td>
          <td>${r.applicationDate || '-'}</td>
          <td>
            <span class="stage-tag stage-${r.stage}">${r.stage}</span>
          </td>
          <td>
            <div>${escapeHtml(r.recentSchedule || '-')}</div>
            ${r.nextAction ? `<div style="font-size:11px;color:var(--muted)">👉 ${escapeHtml(r.nextAction)}</div>` : ''}
          </td>
          <td class="text-right">
            <div class="table-actions">
              <button class="btn-sm btn-advance" data-id="${r.id}" title="推进到下一阶段">推进</button>
              <button class="btn-sm btn-edit" data-id="${r.id}">编辑</button>
              <button class="btn-sm btn-danger btn-del" data-id="${r.id}">删除</button>
            </div>
          </td>
        </tr>
      `;
      }).join('');
    }

    // 渲染右侧近期待办列表
    renderUpcoming();
  }

  function renderUpcoming() {
    const listEl = $('#upcomingList');
    const upcoming = records
      .filter(r => r.scheduleAt && new Date(r.scheduleAt) >= new Date(Date.now() - 86400000))
      .sort((a, b) => new Date(a.scheduleAt) - new Date(b.scheduleAt));

    if (upcoming.length === 0) {
      listEl.innerHTML = `<p style="font-size:12px;color:var(--muted);text-align:center;padding:12px 0;">近期暂无日程安排</p>`;
      return;
    }

    listEl.innerHTML = upcoming.slice(0, 5).map(r => {
      const url = r.applicationUrl || r.url || '';
      const hasUrl = /^https?:\/\//i.test(url);
      const titleHtml = hasUrl
        ? `<a class="schedule-item-title comp-link" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" title="点击跳转至网申/招聘原链接: ${escapeHtml(url)}">${escapeHtml(r.company)} · ${escapeHtml(r.recentSchedule || '日程')} <span class="link-icon" aria-hidden="true">↗</span></a>`
        : `<span class="schedule-item-title">${escapeHtml(r.company)} · ${escapeHtml(r.recentSchedule || '日程')}</span>`;

      return `
      <div class="schedule-item">
        <span class="schedule-item-time">${r.scheduleAt.replace('T', ' ')}</span>
        ${titleHtml}
        ${r.nextAction ? `<span class="schedule-item-desc">${escapeHtml(r.nextAction)}</span>` : ''}
      </div>
    `;
    }).join('');
  }

  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  const RESUME_SECTIONS = ['优先信息', '基本信息', '个人优势', '教育经历', '实习经历', '项目经历', '竞赛与技能'];
  const PERSONAL_ADVANTAGE_KEY = '个人优势';
  const FIXED_EXPERIENCE_FIELDS = {
    '实习经历': [
      { key: '单位', label: '单位' },
      { key: '岗位', label: '岗位' },
      { key: '岗位类型', label: '岗位类型' },
      { key: '工作开始时间', label: '工作开始时间' },
      { key: '工作结束时间', label: '工作结束时间' },
      { key: '岗位职责', label: '岗位职责', textarea: true },
      { key: '主要成果', label: '主要成果', textarea: true }
    ],
    '项目经历': [
      { key: '项目名称', label: '项目名称' },
      { key: '角色', label: '角色' },
      { key: '项目开始时间', label: '项目开始时间' },
      { key: '项目结束时间', label: '项目结束时间' },
      { key: '项目概述', label: '项目概述', textarea: true },
      { key: '主要工作', label: '主要工作', textarea: true },
      { key: '项目成果', label: '项目成果', textarea: true }
    ]
  };

  function textValue(value) {
    if (value === undefined || value === null) return '';
    if (Array.isArray(value)) return value.map(textValue).filter(Boolean).join('\n');
    if (typeof value === 'object') {
      return Object.entries(value)
        .filter(([key]) => key !== 'index')
        .map(([, item]) => textValue(item))
        .filter(Boolean)
        .join('\n');
    }
    return String(value).trim();
  }

  function nonEmptyObject(entries) {
    return Object.fromEntries(entries.filter(([, value]) => textValue(value) !== ''));
  }

  function normalizePersonalAdvantages(value) {
    if (typeof value === 'string') return { [PERSONAL_ADVANTAGE_KEY]: value.trim() };
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    const combined = Object.values(value).map(textValue).filter(Boolean).join('\n\n');
    return combined ? { [PERSONAL_ADVANTAGE_KEY]: combined } : {};
  }

  function normalizeFixedExperienceItem(item, section) {
    const source = item && typeof item === 'object' ? item : {};
    if (section === '实习经历') {
      return nonEmptyObject([
        ['单位', source['单位'] || source.company],
        ['岗位', source['岗位'] || source.title],
        ['岗位类型', source['岗位类型'] || source['类型'] || source.employment_type],
        ['工作开始时间', source['工作开始时间'] || source['开始时间'] || source['开始'] || source.start],
        ['工作结束时间', source['工作结束时间'] || source['结束时间'] || source['结束'] || source.end],
        ['岗位职责', source['岗位职责'] || source['工作职责'] || source['工作概述'] || source.responsibilities || source.summary],
        ['主要成果', source['主要成果'] || source['工作成果'] || source['项目成果'] || source.achievements || source.project_results]
      ]);
    }
    return nonEmptyObject([
      ['项目名称', source['项目名称'] || source.name || source._rowName],
      ['角色', source['角色'] || source.role],
      ['项目开始时间', source['项目开始时间'] || source['开始时间'] || source['开始'] || source.start],
      ['项目结束时间', source['项目结束时间'] || source['结束时间'] || source['结束'] || source.end],
      ['项目概述', source['项目概述'] || source.summary],
      ['主要工作', source['主要工作'] || source.responsibilities],
      ['项目成果', source['项目成果'] || source.results]
    ]);
  }

  function canonicalizeForCompare(value) {
    if (Array.isArray(value)) return value.map(canonicalizeForCompare);
    if (value && typeof value === 'object') {
      return Object.keys(value).sort().reduce((result, key) => {
        result[key] = canonicalizeForCompare(value[key]);
        return result;
      }, {});
    }
    return value;
  }

  function resumeDataEquals(left, right) {
    return JSON.stringify(canonicalizeForCompare(left)) === JSON.stringify(canonicalizeForCompare(right));
  }

  function normalizeNativeResume(candidate) {
    return {
      '优先信息': candidate['优先信息'] || {},
      '基本信息': candidate['基本信息'] || {},
      '个人优势': normalizePersonalAdvantages(candidate['个人优势']),
      '教育经历': Array.isArray(candidate['教育经历']) ? candidate['教育经历'] : [],
      '实习经历': Array.isArray(candidate['实习经历']) ? candidate['实习经历'].map(item => normalizeFixedExperienceItem(item, '实习经历')) : [],
      '项目经历': Array.isArray(candidate['项目经历']) ? candidate['项目经历'].map(item => normalizeFixedExperienceItem(item, '项目经历')) : [],
      '竞赛与技能': candidate['竞赛与技能'] || {}
    };
  }

  function normalizeExternalResume(candidate) {
    const basics = candidate.basics || {};

    const education = (Array.isArray(candidate.education) ? candidate.education : []).map(item => nonEmptyObject([
      ['_rowName', [item.school, item.degree].filter(Boolean).join(' · ')],
      ['学校', item.school],
      ['专业', item.major],
      ['学历', item.degree],
      ['开始时间', item.start],
      ['结束时间', item.end],
      ['GPA', item.gpa],
      ['专业排名', item.rank],
      ['核心课程', textValue(item.courses)],
      ['证书', textValue(item.certificates)],
      ['备注', item.notes]
    ]));

    const experienceItems = [
      ...(Array.isArray(candidate.internships) ? candidate.internships : []),
      ...(Array.isArray(candidate.work_experience) ? candidate.work_experience : [])
    ];
    const internships = experienceItems.map(item => nonEmptyObject([
      ['单位', item.company],
      ['岗位', item.title],
      ['岗位类型', item.employment_type],
      ['工作开始时间', item.start],
      ['工作结束时间', item.end],
      ['岗位职责', [textValue(item.project), textValue(item.summary), textValue(item.responsibilities)].filter(Boolean).join('\n\n')],
      ['主要成果', [textValue(item.achievements), textValue(item.project_results)].filter(Boolean).join('\n\n')]
    ]));

    const projects = (Array.isArray(candidate.independent_projects) ? candidate.independent_projects : []).map(item => nonEmptyObject([
      ['项目名称', item.name],
      ['角色', item.role],
      ['项目开始时间', item.start],
      ['项目结束时间', item.end],
      ['项目概述', [textValue(item.mode), textValue(item.summary)].filter(Boolean).join('\n')],
      ['主要工作', textValue(item.responsibilities)],
      ['项目成果', textValue(item.results)]
    ]));

    const highlights = (Array.isArray(candidate.highlights) ? candidate.highlights : []).map(item => {
      const detail = textValue(item.detail);
      const extras = Object.entries(item)
        .filter(([key]) => !['title', 'detail', 'index'].includes(key))
        .map(([, value]) => textValue(value))
        .filter(Boolean)
        .join('\n');
      return [detail, extras].filter(Boolean).join('\n');
    }).filter(Boolean).join('\n\n');

    return {
      '优先信息': nonEmptyObject([
        ['手机', basics.phone],
        ['邮箱', basics.email],
        ['求职意向', basics.target_role],
        ['个人作品', basics.portfolio]
      ]),
      '基本信息': nonEmptyObject([
        ['姓名', basics.name],
        ['教育背景', basics.education_headline]
      ]),
      '个人优势': highlights ? { [PERSONAL_ADVANTAGE_KEY]: highlights } : {},
      '教育经历': education,
      '实习经历': internships,
      '项目经历': projects,
      '竞赛与技能': {}
    };
  }

  function normalizeImportedResume(parsed) {
    const candidate = parsed && parsed.resume && typeof parsed.resume === 'object'
      ? parsed.resume
      : parsed;
    if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
      throw new Error('简历 JSON 顶层必须是对象');
    }
    if (RESUME_SECTIONS.some(section => Object.prototype.hasOwnProperty.call(candidate, section))) {
      return normalizeNativeResume(candidate);
    }
    if (candidate.basics || candidate.education || candidate.internships || candidate.work_experience || candidate.independent_projects) {
      return normalizeExternalResume(candidate);
    }
    throw new Error('未识别到可导入的简历字段');
  }

  // 搜索与过滤事件绑定
  $('#searchInput').addEventListener('input', renderRecords);
  $('#stageFilter').addEventListener('change', renderRecords);
  $('#sortSelect').addEventListener('change', renderRecords);

  // 表格操作委托
  $('#recordsTbody').addEventListener('click', (e) => {
    const id = e.target.getAttribute('data-id');
    if (!id) return;

    if (e.target.classList.contains('btn-advance')) {
      advanceStage(id);
    } else if (e.target.classList.contains('btn-edit')) {
      openEditModal(id);
    } else if (e.target.classList.contains('btn-del')) {
      deleteRecord(id);
    }
  });

  function advanceStage(id) {
    const record = records.find(r => r.id === id);
    if (!record) return;
    const curIdx = STAGES.indexOf(record.stage);
    if (curIdx >= 0 && curIdx < STAGES.length - 1) {
      record.stage = STAGES[curIdx + 1];
      record.updatedAt = Date.now();
      saveRecords(`🚀 ${record.company} 阶段已推进至「${record.stage}」`);
    }
  }

  function deleteRecord(id) {
    const record = records.find(r => r.id === id);
    if (!record) return;
    if (confirm(`确定要删除 ${record.company} - ${record.position} 的投递记录吗？`)) {
      records = records.filter(r => r.id !== id);
      saveRecords('已删除投递记录');
    }
  }

  // ================= 投递记录表单弹窗 =================
  const recordModal = $('#recordModal');
  $('#addRecordBtn').addEventListener('click', () => {
    editingRecordId = null;
    $('#modalTitle').textContent = '新增投递记录';
    $('#editRecordId').value = '';
    $('#m-company').value = '';
    $('#m-position').value = '';
    $('#m-city').value = '';
    $('#m-date').value = new Date().toISOString().slice(0, 10);
    $('#m-stage').value = '已投递';
    $('#m-url').value = '';
    $('#m-scheduleAt').value = '';
    $('#m-recentSchedule').value = '';
    $('#m-nextAction').value = '';
    recordModal.showModal();
  });

  function openEditModal(id) {
    const record = records.find(r => r.id === id);
    if (!record) return;
    editingRecordId = id;
    $('#modalTitle').textContent = '编辑投递记录';
    $('#editRecordId').value = id;
    $('#m-company').value = record.company || '';
    $('#m-position').value = record.position || '';
    $('#m-city').value = record.city || '';
    $('#m-date').value = record.applicationDate || '';
    $('#m-stage').value = record.stage || '已投递';
    $('#m-url').value = record.applicationUrl || '';
    $('#m-scheduleAt').value = record.scheduleAt || '';
    $('#m-recentSchedule').value = record.recentSchedule || '';
    $('#m-nextAction').value = record.nextAction || '';
    recordModal.showModal();
  }

  $('#closeModalBtn').addEventListener('click', () => recordModal.close());
  $('#cancelModalBtn').addEventListener('click', () => recordModal.close());

  $('#recordForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const data = {
      company: $('#m-company').value.trim(),
      position: $('#m-position').value.trim(),
      city: $('#m-city').value.trim(),
      applicationDate: $('#m-date').value,
      stage: $('#m-stage').value,
      applicationUrl: $('#m-url').value.trim(),
      scheduleAt: $('#m-scheduleAt').value,
      recentSchedule: $('#m-recentSchedule').value.trim(),
      nextAction: $('#m-nextAction').value.trim(),
      updatedAt: Date.now()
    };

    if (editingRecordId) {
      const idx = records.findIndex(r => r.id === editingRecordId);
      if (idx !== -1) {
        records[idx] = { ...records[idx], ...data };
      }
    } else {
      records.unshift({ id: cryptoId(), ...data });
    }

    recordModal.close();
    saveRecords(editingRecordId ? '记录修改成功' : '新增记录成功');
  });

  // ================= TAB 2: 简历资料库管理核心逻辑 =================
  async function loadResume() {
    const saved = await storageGet(RESUME_STORAGE_KEY);
    if (saved && typeof saved === 'object') {
      currentResume = normalizeNativeResume(saved);
    } else {
      currentResume = DEFAULT_RESUME;
      await storageSet(RESUME_STORAGE_KEY, currentResume);
    }
    renderResumeEditor();
    resumeHasUnsavedChanges = false;
    updateResumeSaveStatus('已保存', 'saved');
  }

  function renderResumeEditor() {
    // 渲染 KV 区域：优先信息、基本信息、竞赛与技能
    ['优先信息', '基本信息', '竞赛与技能'].forEach(sec => {
      const container = $(`#kv-${sec}`);
      if (!container) return;
      const data = currentResume[sec] || {};
      container.innerHTML = Object.entries(data).map(([k, v]) => `
        <div class="kv-row" data-section="${sec}">
          <input type="text" class="kv-key" value="${escapeHtml(k)}" placeholder="字段名称">
          <input type="text" class="kv-val" value="${escapeHtml(v)}" placeholder="内容值">
          <button type="button" class="kv-del-btn" data-action="del-kv" title="删除字段">✕</button>
        </div>
      `).join('');
    });

    const advantagesInput = $('#personalAdvantagesText');
    if (advantagesInput) {
      advantagesInput.value = currentResume['个人优势']?.[PERSONAL_ADVANTAGE_KEY] || '';
    }

    // 渲染经历列表：教育经历、实习经历、项目经历
    ['教育经历', '实习经历', '项目经历'].forEach(sec => {
      const container = $(`#exp-${sec}`);
      if (!container) return;
      const list = Array.isArray(currentResume[sec]) ? currentResume[sec] : [];
      container.innerHTML = list.map((item, idx) => {
        const fixedFields = FIXED_EXPERIENCE_FIELDS[sec];
        const title = sec === '实习经历'
          ? (item['单位'] || `第 ${idx + 1} 条实习`)
          : sec === '项目经历'
            ? (item['项目名称'] || `第 ${idx + 1} 个项目`)
            : (item._rowName || `第 ${idx + 1} 条教育经历`);
        const fields = fixedFields || [
          { key: '_rowName', label: '经历标签' },
          ...Object.keys(item).filter(key => key !== '_rowName').map(key => ({
            key,
            label: key,
            textarea: ['主要工作', '岗位职责', '自我评价', '项目职责', '主要成果', '项目成果'].includes(key)
          }))
        ];
        return `
          <div class="exp-item-card" data-section="${sec}" data-index="${idx}">
            <div class="exp-item-header">
              <h4>#${idx + 1} ${escapeHtml(title)}</h4>
              <button type="button" class="btn-sm btn-danger" data-action="del-exp">删除此条</button>
            </div>
            <div class="exp-fields-grid">
              ${fields.map(field => `
                <div class="form-item ${field.textarea ? 'full-w' : ''}">
                  <label>${escapeHtml(field.label)}</label>
                  ${field.textarea
                    ? `<textarea class="exp-field" data-key="${escapeHtml(field.key)}" rows="4">${escapeHtml(item[field.key] || '')}</textarea>`
                    : `<input type="text" class="exp-field" data-key="${escapeHtml(field.key)}" value="${escapeHtml(item[field.key] || '')}">`
                  }
                </div>
              `).join('')}
            </div>
          </div>
        `;
      }).join('');
    });
  }

  // 添加 KV 字段函数
  function addKvField(sec) {
    if (sec === '个人优势') return;
    const container = $(`#kv-${sec}`);
    if (!container) return;
    const row = document.createElement('div');
    row.className = 'kv-row';
    row.setAttribute('data-section', sec);
    row.innerHTML = `
      <input type="text" class="kv-key" placeholder="新字段名称">
      <input type="text" class="kv-val" placeholder="内容值">
      <button type="button" class="kv-del-btn" data-action="del-kv" title="删除字段">✕</button>
    `;
    container.appendChild(row);
    const keyInput = row.querySelector('.kv-key');
    if (keyInput) keyInput.focus();
  }

  // 添加经历行卡片函数
  function addExperienceRow(sec) {
    const container = $(`#exp-${sec}`);
    if (!container) return;
    const card = document.createElement('div');
    card.className = 'exp-item-card';
    card.setAttribute('data-section', sec);

    let defaultFields = [];
    if (sec === '教育经历') {
      defaultFields = [
        { k: '_rowName', label: '经历标签', val: '本/硕' },
        { k: '学校', label: '学校', val: '' },
        { k: '学院', label: '学院', val: '' },
        { k: '专业', label: '专业', val: '' },
        { k: '学历', label: '学历', val: '本科/硕士' },
        { k: '开始时间', label: '开始时间', val: '2023-09' },
        { k: '结束时间', label: '结束时间', val: '2026-06' }
      ];
    } else if (sec === '实习经历') {
      defaultFields = FIXED_EXPERIENCE_FIELDS[sec].map(field => ({
        k: field.key,
        label: field.label,
        val: field.key === '岗位类型' ? '实习' : '',
        isTextarea: field.textarea
      }));
    } else if (sec === '项目经历') {
      defaultFields = FIXED_EXPERIENCE_FIELDS[sec].map(field => ({
        k: field.key,
        label: field.label,
        val: '',
        isTextarea: field.textarea
      }));
    }

    const currentCount = container.querySelectorAll('.exp-item-card').length + 1;

    card.innerHTML = `
      <div class="exp-item-header">
        <h4>#${currentCount} ${sec === '实习经历' ? '新增实习' : sec === '项目经历' ? '新增项目' : '新增教育经历'}</h4>
        <button type="button" class="btn-sm btn-danger" data-action="del-exp">删除此条</button>
      </div>
      <div class="exp-fields-grid">
        ${defaultFields.map(f => `
          <div class="form-item ${f.isTextarea ? 'full-w' : ''}">
            <label>${f.label}</label>
            ${f.isTextarea
              ? `<textarea class="exp-field" data-key="${f.k}" rows="3" placeholder="详细描述..."></textarea>`
              : `<input type="text" class="exp-field" data-key="${f.k}" value="${f.val}" placeholder="填写内容...">`
            }
          </div>
        `).join('')}
      </div>
    `;
    container.appendChild(card);
    const firstInput = card.querySelector('.exp-field');
    if (firstInput) firstInput.focus();
  }

  // 挂载到 window 供多场景访问
  window.addKvField = addKvField;
  window.addExperienceRow = addExperienceRow;

  // 全局事件委托：绑定简历资料库全部动态按钮事件 (彻底规避 Chrome CSP 限制)
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const action = btn.getAttribute('data-action');
    const sec = btn.getAttribute('data-section');

    if (action === 'add-kv') {
      e.preventDefault();
      addKvField(sec);
      markResumeDirty();
      showToast(`已在「${sec}」中添加新字段`);
    } else if (action === 'add-exp') {
      e.preventDefault();
      addExperienceRow(sec);
      markResumeDirty();
      showToast(`已在「${sec}」中添加新经历`);
    } else if (action === 'del-kv') {
      e.preventDefault();
      const row = btn.closest('.kv-row');
      if (row) {
        row.remove();
        markResumeDirty();
        showToast('已删除该字段');
      }
    } else if (action === 'del-exp') {
      e.preventDefault();
      const card = btn.closest('.exp-item-card');
      if (card) {
        const parent = card.parentElement;
        card.remove();
        // 重新排序标题编号
        if (parent) {
          parent.querySelectorAll('.exp-item-card').forEach((c, idx) => {
            const h4 = c.querySelector('.exp-item-header h4');
            const section = c.getAttribute('data-section');
            const tag = section === '实习经历'
              ? (c.querySelector('.exp-field[data-key="单位"]')?.value || `第 ${idx + 1} 条实习`)
              : section === '项目经历'
                ? (c.querySelector('.exp-field[data-key="项目名称"]')?.value || `第 ${idx + 1} 个项目`)
                : (c.querySelector('.exp-field[data-key="_rowName"]')?.value || `第 ${idx + 1} 条教育经历`);
            if (h4) h4.textContent = `#${idx + 1} ${tag}`;
          });
        }
        markResumeDirty();
        showToast('已删除该段经历');
      }
    }
  });

  const saveResumeBtn = $('#saveAllResumeBtn');
  const resumeSaveStatus = $('#resumeSaveStatus');
  let resumeHasUnsavedChanges = false;

  function updateResumeSaveStatus(text, state = '') {
    resumeSaveStatus.textContent = text;
    resumeSaveStatus.classList.toggle('is-saved', state === 'saved');
    resumeSaveStatus.classList.toggle('is-error', state === 'error');
  }

  function markResumeDirty() {
    resumeHasUnsavedChanges = true;
    updateResumeSaveStatus('有未保存修改');
  }

  $('#resume-tab').addEventListener('input', markResumeDirty);

  function collectResumeEditorData() {
    const updated = {};

    // 收集 KV
    ['优先信息', '基本信息', '竞赛与技能'].forEach(sec => {
      updated[sec] = {};
      const rows = $$(`#kv-${sec} .kv-row`);
      rows.forEach(r => {
        const k = r.querySelector('.kv-key').value.trim();
        const v = r.querySelector('.kv-val').value.trim();
        if (k) updated[sec][k] = v;
      });
    });

    const advantagesText = $('#personalAdvantagesText')?.value.trim() || '';
    updated['个人优势'] = advantagesText ? { [PERSONAL_ADVANTAGE_KEY]: advantagesText } : {};

    // 收集经历
    ['教育经历', '实习经历', '项目经历'].forEach(sec => {
      updated[sec] = [];
      const cards = $$(`#exp-${sec} .exp-item-card`);
      cards.forEach(card => {
        const item = {};
        const fields = card.querySelectorAll('.exp-field');
        fields.forEach(f => {
          const k = f.getAttribute('data-key');
          if (k) item[k] = f.value.trim();
        });
        if (Object.keys(item).length > 0) {
          updated[sec].push(item);
        }
      });
    });

    return updated;
  }

  // 从 DOM 收集、写入并回读校验简历数据
  async function collectAndSaveResume() {
    if (saveResumeBtn.disabled) return;
    const updated = collectResumeEditorData();

    saveResumeBtn.disabled = true;
    saveResumeBtn.textContent = '正在保存…';
    updateResumeSaveStatus('正在写入浏览器…');

    try {
      await storageSet(RESUME_STORAGE_KEY, updated);
      const persisted = await storageGet(RESUME_STORAGE_KEY);
      if (!resumeDataEquals(persisted, updated)) {
        throw new Error('保存后的数据校验不一致');
      }

      currentResume = persisted;
      await saveSnapshot(records, currentResume);
      resumeHasUnsavedChanges = false;
      updateResumeSaveStatus('已保存并同步', 'saved');
      showToast('🎉 简历资料库已保存并完成同步');
    } catch (error) {
      console.error('保存简历失败', error);
      resumeHasUnsavedChanges = true;
      updateResumeSaveStatus('保存失败', 'error');
      showToast('❌ 保存失败，请刷新看板后重试');
      const guidance = isExtensionContextInvalid(error)
        ? '插件刚刚被重新加载，当前看板页面已经失效。请刷新或关闭后重新打开看板，再保存一次。'
        : `写入浏览器存储失败：${error?.message || '未知错误'}。请刷新看板后重试。`;
      alert(`简历没有保存成功。\n\n${guidance}`);
    } finally {
      saveResumeBtn.disabled = false;
      saveResumeBtn.textContent = '💾 手动保存';
    }
  }

  saveResumeBtn.addEventListener('click', collectAndSaveResume);

  function downloadResumeFile(content, extension, mimeType) {
    const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `resume_profile_${new Date().toISOString().slice(0, 10)}.${extension}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function appendPlainField(lines, key, value) {
    const parts = String(value ?? '').split(/\r?\n/);
    lines.push(`${key}：${parts.shift() || ''}`);
    parts.forEach(line => lines.push(`  ${line}`));
  }

  function appendMarkdownField(lines, key, value) {
    const safeKey = String(key).replace(/\*/g, '\\*');
    const parts = String(value ?? '').split(/\r?\n/);
    lines.push(`- **${safeKey}**：${parts.shift() || ''}`);
    parts.forEach(line => lines.push(`  ${line}`));
  }

  function resumeToPlainText(resume) {
    const lines = [`简历：${resume['基本信息']?.['姓名'] || '未命名'}`, ''];
    RESUME_SECTIONS.forEach(section => {
      const data = resume[section];
      if (!data || (Array.isArray(data) ? data.length === 0 : Object.keys(data).length === 0)) return;
      lines.push(`【${section}】`);
      if (Array.isArray(data)) {
        data.forEach((item, index) => {
          lines.push(`[${index + 1}] ${item._rowName || `${section}${index + 1}`}`);
          Object.entries(item).filter(([key]) => key !== '_rowName').forEach(([key, value]) => {
            appendPlainField(lines, key, value);
          });
          lines.push('');
        });
      } else {
        Object.entries(data).forEach(([key, value]) => appendPlainField(lines, key, value));
        lines.push('');
      }
    });
    return lines.join('\n').trim() + '\n';
  }

  function resumeToMarkdown(resume) {
    const name = resume['基本信息']?.['姓名'] || '未命名';
    const lines = [`# ${name}的简历`, ''];
    RESUME_SECTIONS.forEach(section => {
      const data = resume[section];
      if (!data || (Array.isArray(data) ? data.length === 0 : Object.keys(data).length === 0)) return;
      lines.push(`## ${section}`, '');
      if (Array.isArray(data)) {
        data.forEach((item, index) => {
          lines.push(`### ${index + 1}. ${item._rowName || `${section}${index + 1}`}`, '');
          Object.entries(item).filter(([key]) => key !== '_rowName').forEach(([key, value]) => {
            appendMarkdownField(lines, key, value);
          });
          lines.push('');
        });
      } else {
        Object.entries(data).forEach(([key, value]) => appendMarkdownField(lines, key, value));
        lines.push('');
      }
    });
    return lines.join('\n').trim() + '\n';
  }

  const RESUME_SECTION_ALIASES = {
    'priority': '优先信息',
    'priority info': '优先信息',
    'basics': '基本信息',
    'basic info': '基本信息',
    'personal information': '基本信息',
    'highlights': '个人优势',
    'personal advantages': '个人优势',
    'strengths': '个人优势',
    'education': '教育经历',
    'internships': '实习经历',
    'work experience': '实习经历',
    'experience': '实习经历',
    'projects': '项目经历',
    'project experience': '项目经历',
    'skills': '竞赛与技能',
    'awards and skills': '竞赛与技能'
  };

  function emptyResumeProfile() {
    return {
      '优先信息': {},
      '基本信息': {},
      '个人优势': {},
      '教育经历': [],
      '实习经历': [],
      '项目经历': [],
      '竞赛与技能': {}
    };
  }

  function normalizeResumeSectionHeading(rawHeading) {
    const heading = String(rawHeading || '')
      .replace(/^[#\s【\[]+|[】\]\s]+$/g, '')
      .replace(/^[^\p{L}\p{N}]+/u, '')
      .trim();
    const nativeSection = RESUME_SECTIONS.find(section => heading === section || heading.startsWith(section));
    if (nativeSection) return nativeSection;
    return RESUME_SECTION_ALIASES[heading.toLowerCase()] || null;
  }

  function parseTextResume(rawText, format) {
    const resume = emptyResumeProfile();
    const arraySections = new Set(['教育经历', '实习经历', '项目经历']);
    let currentSection = null;
    let currentItem = null;
    let lastContainer = null;
    let lastKey = null;
    let parsedFieldCount = 0;

    const setField = (key, value) => {
      if (!currentSection || !key) return;
      let container;
      if (arraySections.has(currentSection)) {
        if (!currentItem) {
          currentItem = { _rowName: '导入经历' };
          resume[currentSection].push(currentItem);
        }
        container = currentItem;
      } else {
        container = resume[currentSection];
      }
      container[key.trim()] = String(value || '').trim();
      lastContainer = container;
      lastKey = key.trim();
      parsedFieldCount += 1;
    };

    String(rawText || '').replace(/^\uFEFF/, '').split(/\r?\n/).forEach(rawLine => {
      const line = rawLine.replace(/\s+$/, '');
      const trimmed = line.trim();
      if (!trimmed) return;

      const markdownSection = format === 'md' ? line.match(/^##(?!#)\s+(.+?)\s*$/) : null;
      const plainSection = format === 'txt' ? line.match(/^【(.+?)】\s*$/) : null;
      const fallbackSection = !markdownSection && !plainSection && !/[：:]/.test(trimmed) && trimmed.length <= 30
        ? normalizeResumeSectionHeading(trimmed)
        : null;
      const section = normalizeResumeSectionHeading(markdownSection?.[1] || plainSection?.[1]) || fallbackSection;
      if (section) {
        currentSection = section;
        currentItem = null;
        lastContainer = null;
        lastKey = null;
        return;
      }

      if (currentSection && arraySections.has(currentSection)) {
        const markdownItem = format === 'md' ? line.match(/^###\s+(?:\d+\.\s*)?(.+?)\s*$/) : null;
        const plainItem = format === 'txt' ? line.match(/^\[\d+\]\s*(.+?)\s*$/) : null;
        const itemTitle = markdownItem?.[1] || plainItem?.[1];
        if (itemTitle) {
          currentItem = { _rowName: itemTitle.trim() };
          resume[currentSection].push(currentItem);
          lastContainer = null;
          lastKey = null;
          return;
        }
      }

      // 本插件导出的多行字段使用两个空格缩进；必须先于“字段：内容”解析，
      // 避免正文中的英文冒号被误判成新的字段名。
      if (/^\s{2,}\S/.test(line) && lastContainer && lastKey) {
        lastContainer[lastKey] = `${lastContainer[lastKey]}\n${trimmed}`.trim();
        return;
      }

      let fieldMatch = null;
      if (format === 'md') {
        fieldMatch = line.match(/^\s*[-*]\s+\*\*(.+?)\*\*\s*[：:]\s*(.*)$/)
          || line.match(/^\s*[-*]\s+([^：:]{1,40})[：:]\s*(.*)$/);
      } else {
        fieldMatch = line.match(/^\s*([^：:]{1,40})[：:]\s*(.*)$/);
      }
      if (fieldMatch && currentSection) {
        setField(fieldMatch[1].replace(/\\\*/g, '*'), fieldMatch[2]);
        return;
      }

    });

    if (parsedFieldCount === 0) {
      throw new Error('未识别到简历栏目或字段。TXT/MD 请使用“栏目 + 字段：内容”的结构。');
    }
    return resume;
  }

  $('#resumeExportJsonBtn').addEventListener('click', () => {
    downloadResumeFile(JSON.stringify(collectResumeEditorData(), null, 2), 'json', 'application/json');
    showToast('简历 JSON 已导出');
  });

  // 导入 JSON、TXT 或 Markdown 简历
  $('#resumeImportJsonBtn').addEventListener('click', () => $('#resumeFileInput').click());
  $('#resumeFileInput').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const raw = String(evt.target.result || '');
        const extension = file.name.split('.').pop().toLowerCase();
        if (!['json', 'txt', 'md'].includes(extension)) {
          throw new Error('仅支持 JSON、TXT 和 MD 文件');
        }
        currentResume = extension === 'json'
          ? normalizeImportedResume(JSON.parse(raw.replace(/^\uFEFF/, '')))
          : normalizeNativeResume(parseTextResume(raw, extension));
        await storageSet(RESUME_STORAGE_KEY, currentResume);
        const persisted = await storageGet(RESUME_STORAGE_KEY);
        if (!resumeDataEquals(persisted, currentResume)) throw new Error('导入后的数据校验不一致');
        currentResume = persisted;
        await saveSnapshot(records, currentResume);
        renderResumeEditor();
        resumeHasUnsavedChanges = false;
        updateResumeSaveStatus('已保存并同步', 'saved');
        showToast(`✅ ${extension.toUpperCase()} 简历已导入并同步！`);
      } catch (err) {
        alert(`导入失败：${err.message || '文件格式无效'}`);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  });

  // 重置简历为示例
  $('#resumeResetSeedBtn').addEventListener('click', async () => {
    if (confirm('确定要重置简历为默认示例数据吗？')) {
      currentResume = DEFAULT_RESUME;
      await storageSet(RESUME_STORAGE_KEY, currentResume);
      renderResumeEditor();
      resumeHasUnsavedChanges = false;
      updateResumeSaveStatus('已保存并同步', 'saved');
      showToast('已重置为示例简历');
    }
  });

  // ================= TAB 3: 数据安全与备份 =================
  function downloadFullBackup() {
    const envelope = {
      schemaVersion: 2,
      appVersion: APP_VERSION,
      savedAt: new Date().toISOString(),
      recordCount: records.length,
      records: records,
      resume: currentResume
    };
    const blob = new Blob([JSON.stringify(envelope, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `autumn_assistant_backup_${new Date().toISOString().slice(0,10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('完整备份文件已下载');
  }

  $('#exportDataBtn').addEventListener('click', downloadFullBackup);
  $('#exportFullBackupBtn').addEventListener('click', downloadFullBackup);

  $('#importFullBackupBtn').addEventListener('click', () => $('#fullBackupFileInput').click());
  $('#fullBackupFileInput').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const parsed = JSON.parse(evt.target.result);
        let importedRecords = [];
        let importedResume = null;

        // 兼容原 autumn-recruitment-tracker 的 envelope 格式或纯数组
        if (Array.isArray(parsed)) {
          importedRecords = parsed;
        } else if (parsed && Array.isArray(parsed.records)) {
          importedRecords = parsed.records;
          if (parsed.resume) importedResume = parsed.resume;
        }

        if (importedRecords.length > 0) {
          records = importedRecords;
          await storageSet(RECORDS_STORAGE_KEY, records);
        }
        if (importedResume) {
          currentResume = importedResume;
          await storageSet(RESUME_STORAGE_KEY, currentResume);
        }

        saveSnapshot(records, currentResume);
        renderRecords();
        renderResumeEditor();
        showToast(`✅ 成功导入 ${importedRecords.length} 条投递记录！`);
      } catch (err) {
        alert('导入失败：文件损坏或格式不兼容');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  });

  // 恢复上一快照
  $('#restoreLastSnapshotBtn').addEventListener('click', async () => {
    try {
      const db = await openSafetyDb();
      const keys = await new Promise((resolve, reject) => {
        const tx = db.transaction('snapshots', 'readonly');
        const req = tx.objectStore('snapshots').getAllKeys();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });

      if (keys.length < 2) {
        alert('暂无更早的历史快照可供恢复');
        return;
      }

      const prevKey = keys.sort()[keys.length - 2];
      const snapshot = await new Promise((resolve, reject) => {
        const tx = db.transaction('snapshots', 'readonly');
        const req = tx.objectStore('snapshots').get(prevKey);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });

      if (snapshot && Array.isArray(snapshot.records)) {
        records = snapshot.records;
        if (snapshot.resume) currentResume = snapshot.resume;
        await storageSet(RECORDS_STORAGE_KEY, records);
        await storageSet(RESUME_STORAGE_KEY, currentResume);
        renderRecords();
        renderResumeEditor();
        showToast(`已成功回滚至快照版本 (${snapshot.savedAt.slice(0, 16)})`);
      }
    } catch (e) {
      alert('快照恢复失败');
    }
  });

  // 清空所有数据
  $('#clearAllDataBtn').addEventListener('click', async () => {
    if (confirm('警告：确定要清空全部投递记录与简历配置吗？此操作不可逆！')) {
      records = [];
      await storageSet(RECORDS_STORAGE_KEY, records);
      renderRecords();
      showToast('已清空全部数据');
    }
  });

  // ================= 离线 OCR 截图识别逻辑 =================
  const ocrModal = $('#ocrModal');
  const ocrDropzone = $('#ocrDropzone');
  const ocrFileInput = $('#ocrFileInput');
  const ocrPreviewImg = $('#ocrPreviewImg');
  const ocrPrompt = $('#ocrPrompt');
  const startOcrBtn = $('#startOcrBtn');
  const ocrProgress = $('#ocrProgress');
  const ocrProgressInner = $('#ocrProgressInner');
  const ocrStatusText = $('#ocrStatusText');
  const ocrResultForm = $('#ocrResultForm');
  const saveOcrRecordBtn = $('#saveOcrRecordBtn');

  $('#openOcrModalBtn').addEventListener('click', () => {
    resetOcrModal();
    ocrModal.showModal();
  });
  $('#closeOcrModalBtn').addEventListener('click', () => ocrModal.close());
  $('#cancelOcrBtn').addEventListener('click', () => ocrModal.close());

  ocrDropzone.addEventListener('click', () => ocrFileInput.click());
  ocrFileInput.addEventListener('change', (e) => {
    if (e.target.files && e.target.files[0]) {
      handleOcrImage(e.target.files[0]);
    }
  });

  // 拖拽支持
  ocrDropzone.addEventListener('dragover', (e) => { e.preventDefault(); ocrDropzone.style.borderColor = 'var(--primary)'; });
  ocrDropzone.addEventListener('dragleave', () => { ocrDropzone.style.borderColor = '#cbd5e1'; });
  ocrDropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    ocrDropzone.style.borderColor = '#cbd5e1';
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleOcrImage(e.dataTransfer.files[0]);
    }
  });

  // 粘贴剪贴板图片支持
  window.addEventListener('paste', (e) => {
    if (!ocrModal.open) return;
    const items = e.clipboardData?.items || [];
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) handleOcrImage(file);
        break;
      }
    }
  });

  function handleOcrImage(file) {
    ocrFile = file;
    const url = URL.createObjectURL(file);
    ocrPreviewImg.src = url;
    ocrPreviewImg.classList.remove('hidden');
    ocrPrompt.classList.add('hidden');
    startOcrBtn.disabled = false;
  }

  function resetOcrModal() {
    ocrFile = null;
    ocrPreviewImg.src = '';
    ocrPreviewImg.classList.add('hidden');
    ocrPrompt.classList.remove('hidden');
    startOcrBtn.disabled = true;
    startOcrBtn.classList.remove('hidden');
    ocrProgress.classList.add('hidden');
    ocrResultForm.classList.add('hidden');
    saveOcrRecordBtn.classList.add('hidden');
  }

  // ================= 离线 OCR 预热与识别核心 =================
  function openTesseractCache() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('keyval-store');
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains('keyval')) {
          request.result.createObjectStore('keyval');
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('无法打开本地识别缓存数据库'));
    });
  }

  async function ensureChineseOcrModel() {
    if (!window.__OCR_CHI_SIM_GZIP_BASE64__) throw new Error('中文识别模型依赖缺失 (chi_sim-data.js 未加载)');
    const db = await openTesseractCache();
    const key = './chi_sim.traineddata';
    const exists = await new Promise((resolve, reject) => {
      const request = db.transaction('keyval', 'readonly').objectStore('keyval').get(key);
      request.onsuccess = () => resolve(typeof request.result !== 'undefined');
      request.onerror = () => reject(request.error);
    });
    if (!exists) {
      const raw = atob(window.__OCR_CHI_SIM_GZIP_BASE64__);
      const bytes = new Uint8Array(raw.length);
      for (let i = 0; i < raw.length; i += 1) bytes[i] = raw.charCodeAt(i);
      await new Promise((resolve, reject) => {
        const tx = db.transaction('keyval', 'readwrite');
        tx.objectStore('keyval').put(bytes, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error || new Error('写入离线语言模型到 IndexedDB 失败'));
      });
    }
    db.close();
  }

  function describeOcrProgress(message) {
    const names = {
      'loading tesseract core': '正在加载本地识别引擎',
      'initializing tesseract': '正在初始化识别引擎',
      'loading language traineddata': '正在读取离线中文模型',
      'initializing api': '正在准备中文识别',
      'recognizing text': '正在识别截图文字'
    };
    const progress = Math.max(0, Math.min(1, Number(message.progress) || 0));
    ocrProgressInner.style.width = `${Math.round(progress * 100)}%`;
    ocrStatusText.textContent = `${names[message.status] || '正在识别'}… ${Math.round(progress * 100)}%`;
  }

  // 辅助函数：将任意格式图片文件转为标准 Canvas (填充白底保证 OCR 识别对比度)
  function loadImageToCanvas(file) {
    return new Promise((resolve, reject) => {
      if (!file) return reject(new Error('未选择有效图片'));
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const width = img.naturalWidth || img.width || 800;
          const height = img.naturalHeight || img.height || 600;
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          
          // 关键：PNG 截图透明通道处理，填充纯白底色确保 OCR 算法准确识别
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          resolve({ canvas, dataUrl: e.target.result });
        };
        img.onerror = () => reject(new Error('图片格式无法解码，请上传常见 PNG 或 JPG 图片'));
        img.src = e.target.result;
      };
      reader.onerror = () => reject(new Error('读取图片文件失败'));
      reader.readAsDataURL(file);
    });
  }

  startOcrBtn.addEventListener('click', async () => {
    if (!ocrFile) return;
    startOcrBtn.disabled = true;
    ocrProgress.classList.remove('hidden');
    ocrProgressInner.style.width = '2%';
    ocrStatusText.textContent = '正在准备离线中文识别，首次可能需要几秒…';

    try {
      if (typeof window.Tesseract === 'undefined') {
        throw new Error('未加载本地 Tesseract OCR 引擎组件 (tesseract.min.js)');
      }

      // 1. 确保离线语言模型已注入 IndexedDB keyval-store
      await ensureChineseOcrModel();

      // 2. 转为标准白底 Canvas，消除透明通道与格式差异
      const { canvas } = await loadImageToCanvas(ocrFile);

      // 3. 构建本地相对/扩展绝对路径
      const ocrRoot = (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getURL)
        ? chrome.runtime.getURL('ocr/')
        : new URL('./ocr/', location.href).href;

      // 4. 启动 Worker 并配置 cacheMethod: 'readOnly' 与 workerBlobURL: false (兼容 MV3 扩展沙箱)
      ocrWorker = await Tesseract.createWorker('chi_sim', 1, {
        workerPath: `${ocrRoot}worker.min.js`,
        corePath: `${ocrRoot}core`,
        langPath: `${ocrRoot}lang`,
        cacheMethod: 'readOnly',
        workerBlobURL: false,
        logger: describeOcrProgress
      });

      // 5. 执行识别
      const result = await ocrWorker.recognize(canvas);
      const text = result?.data?.text || '';
      await ocrWorker.terminate();
      ocrWorker = null;

      ocrProgressInner.style.width = '100%';
      ocrStatusText.textContent = '识别完成！';

      // 6. 智能正则提取字段
      const parsed = parseOcrText(text);
      $('#ocr-company').value = parsed.company;
      $('#ocr-position').value = parsed.position;
      $('#ocr-date').value = parsed.date;
      $('#ocr-stage').value = parsed.stage;

      ocrResultForm.classList.remove('hidden');
      startOcrBtn.classList.add('hidden');
      saveOcrRecordBtn.classList.remove('hidden');
    } catch (err) {
      console.error('OCR 识别失败', err);
      if (ocrWorker) {
        try { await ocrWorker.terminate(); } catch (_) {}
        ocrWorker = null;
      }
      alert(`识别失败：${err.message || '请检查图片清晰度或直接手动录入'}`);
      ocrProgress.classList.add('hidden');
      startOcrBtn.disabled = false;
    }
  });

  function cleanOcrCandidate(value, maxLength = 80) {
    return String(value || '')
      .replace(/^[\s:：|·•\-—]+|[\s:：|·•\-—]+$/g, '')
      .replace(/\s{2,}/g, ' ')
      .slice(0, maxLength);
  }

  function matchOcrLabel(text, labels, maxLength) {
    const labelGroup = labels.join('|');
    const match = text.match(new RegExp(`(?:${labelGroup})\\s*[:：]?\\s*([^\\n]{2,${maxLength}})`, 'i'));
    return cleanOcrCandidate(match?.[1], maxLength);
  }

  function parseOcrText(rawText) {
    const text = String(rawText || '').replace(/\r/g, '').replace(/[ \t]+/g, ' ').trim();
    const lines = text.split('\n').map(line => cleanOcrCandidate(line, 100)).filter(line => line.length >= 2);
    let company = matchOcrLabel(text, ['公司(?:名称)?', '企业(?:名称)?', '招聘单位', '应聘公司'], 60);
    let position = matchOcrLabel(text, ['投递岗位', '应聘岗位', '应聘职位', '岗位(?:名称)?', '职位(?:名称)?'], 80);
    if (!company) company = lines.find(line => /(?:公司|集团|科技|银行|证券|咨询|智能|互娱|网络|汽车|电子|传媒|研究院)/.test(line) && line.length <= 45) || '';
    if (!position) position = lines.find(line => /(?:工程师|经理|运营|设计师|分析师|顾问|开发|算法|产品|实习|管培生|专员|研究员)/.test(line) && line.length <= 60) || '';

    let stage = '已投递';
    if (/(?:offer|录用|已通过|已录取)/i.test(text)) stage = 'Offer';
    else if (/(?:已结束|流程结束|不合适|未通过|淘汰|拒绝)/i.test(text)) stage = '已结束';
    else if (/(?:HR\s*面|人力面|人事面)/i.test(text)) stage = 'HR面';
    else if (/(?:二面|第二轮面试|复试)/i.test(text)) stage = '二面';
    else if (/(?:一面|第一轮面试|初面|面试中)/i.test(text)) stage = '一面';
    else if (/(?:笔试|测评|在线测试)/i.test(text)) stage = '笔试';

    const labelled = text.match(/(?:投递|申请|提交)(?:日期|时间)?\s*[:：]?\s*(20\d{2})\s*[年/.\-]\s*(\d{1,2})\s*[月/.\-]\s*(\d{1,2})\s*日?/);
    const generic = text.match(/(20\d{2})\s*[年/.\-]\s*(\d{1,2})\s*[月/.\-]\s*(\d{1,2})\s*日?/);
    const parts = labelled || generic;
    let date = new Date().toISOString().slice(0, 10);
    if (parts) {
      const month = String(Math.min(12, Math.max(1, Number(parts[2])))).padStart(2, '0');
      const day = String(Math.min(31, Math.max(1, Number(parts[3])))).padStart(2, '0');
      date = `${parts[1]}-${month}-${day}`;
    }

    return {
      company: cleanOcrCandidate(company, 60) || '识别公司',
      position: cleanOcrCandidate(position, 80) || '识别岗位',
      date,
      stage
    };
  }

  saveOcrRecordBtn.addEventListener('click', () => {
    const newRec = {
      id: cryptoId(),
      company: $('#ocr-company').value.trim() || '待确认公司',
      position: $('#ocr-position').value.trim() || '待确认岗位',
      city: '',
      applicationDate: $('#ocr-date').value || new Date().toISOString().slice(0, 10),
      stage: $('#ocr-stage').value,
      recentSchedule: '截图识别收录',
      nextAction: '核对岗位详情与跟进状态',
      updatedAt: Date.now()
    };
    records.unshift(newRec);
    saveRecords(`🎉 已收录: ${newRec.company} - ${newRec.position}`);
    ocrModal.close();
  });

  // ================= 初始化启动 =================
  async function init() {
    handleUrlHash();
    await loadRecords();
    await loadResume();
    updateSnapshotCount();
  }

  init();
})();
