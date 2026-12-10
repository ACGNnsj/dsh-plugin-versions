window.__ModuleLoader__.load({
  id: "dsh-plugin-versions",
  factory: (require) => {
    const ReactMod = require("react");
    const React = (ReactMod && ReactMod.createElement) ? ReactMod : ((ReactMod && ReactMod.default && ReactMod.default.createElement) ? ReactMod.default : ReactMod);
    const h = React.createElement;

    const S = {
      root: { display: "flex", flexDirection: "column", gap: "10px", padding: "4px 2px", fontSize: "13px", lineHeight: 1.5, color: "inherit" },
      bar: { display: "flex", alignItems: "center", gap: "8px" },
      muted: { color: "var(--dsw-alias-label-secondary, rgba(128,128,128,0.62))" },
      table: { border: "1px solid var(--dsw-alias-border-l3, rgba(128,128,128,0.22))", borderRadius: "var(--dsw-radius-sm, 8px)", width: "100%", borderCollapse: "collapse", borderSpacing: 0 },
      colName: { width: "minmax(96px,1.6fr)" },
      colCurr: { width: "64px" },
      colLatest: { width: "72px" },
      colStatus: { width: "minmax(56px,1fr)" },
      cell: { padding: "9px 12px", borderTop: "1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.16))", verticalAlign: "middle" },
      headCell: { padding: "9px 12px", fontWeight: 600, background: "var(--dsw-alias-card-fill, rgba(128,128,128,0.07))", textAlign: "left" },
      groupCell: { padding: "9px 12px", borderTop: "1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.16))", fontWeight: 600, background: "var(--dsw-alias-card-fill, rgba(128,128,128,0.07))", textAlign: "left" },
      plain: { minWidth: 0, overflowWrap: "anywhere" },
      name: { fontWeight: 600, whiteSpace: "normal", overflowWrap: "anywhere" },
      badge: { display: "inline-block", padding: "1px 7px", borderRadius: "999px", fontSize: "12px", border: "1px solid currentColor" },
      upd: { color: "var(--dsw-alias-state-success-primary, #2f9e63)" },
      btn: { font: "inherit", color: "inherit", background: "transparent", border: "1px solid var(--dsw-alias-border-l4, rgba(128,128,128,0.35))", borderRadius: "var(--dsw-radius-sm, 6px)", padding: "2px 9px", cursor: "pointer" },
      err: { color: "var(--dsw-alias-state-error-primary, #d9534f)" },
      click: { cursor: "pointer" }
      ,chip: { font: "inherit", color: "inherit", background: "transparent", border: "1px solid var(--dsw-alias-border-l4, rgba(128,128,128,0.35))", borderRadius: "999px", padding: "2px 10px", cursor: "pointer", fontSize: "12px" }
      ,chipOn: { background: "var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,0.16))", fontWeight: 600 }
    };

    // 新版 Host 把「能否更新」从布尔 updatable 改成了 update: "registry" | "git"，
    // 两个版本都要认，否则所有第三方包都会掉进「来源不支持更新」。
    function updateKind(b) {
      if (!b) return null;
      if (typeof b.update === "string") return b.update;
      if (b.updatable === true) return "registry";
      return null;
    }

    function canCheckUpdates(b) {
      return updateKind(b) === "registry" && b.official !== true;
    }

    // ---- UI/UX P0 口径纯函数（spec .scratch/plugin-versions-uiux/spec.md §1-§3）----
    // 渲染只消费这些函数，不在渲染层重写口径；离线探针直接驱动这些函数断言。
    function isFailedSlot(slot) {
      if (!slot) return false;
      if (slot.status === "error") return true;
      const pr = slot.list && slot.list.problem;
      return slot.status === "ready" && (pr === "network" || pr === "not-found" || pr === "unknown");
    }

    function isSettledSlot(slot) {
      if (!slot || slot.status !== "ready" || !slot.list) return false;
      return slot.list.status === "listed" || slot.list.problem === "not-updatable";
    }

    function listedOf(slot) {
      return slot && slot.status === "ready" && slot.list && slot.list.status === "listed" ? slot.list : null;
    }

    // 标记谓词：最高新版的四类标记，与行内短标签同源（spec §3.2）。
    function flagKinds(v) {
      if (!v) return [];
      const out = [];
      if (v.prerelease || /-/.test(String(v.version || ""))) out.push("prerelease");
      if (v.deprecated) out.push("deprecated");
      if (v.bundle === false) out.push("notBundle");
      if (v.incompatible) out.push("incompatible");
      return out;
    }

    function newestNewer(list, installedVersion) {
      if (!list || !Array.isArray(list.versions)) return null;
      const newer = list.versions.filter((v) => v && isNewer(v.version, installedVersion));
      return newer.length > 0 ? newer[0] : null;
    }

    // 计数公式（spec §1.2）：T/M/C/F/P/N/K 五数并列，不互盖。
    function computeCounts(installed, rows) {
      let T = 0, M = 0, C = 0, F = 0, P = 0, N = 0, K = 0;
      for (let i = 0; i < installed.length; i += 1) {
        const b = installed[i];
        T += 1;
        const slot = rows[b.name] || null;
        if (!canCheckUpdates(b)) continue;
        M += 1;
        if (isFailedSlot(slot)) {
          F += 1;
          continue;
        }
        if (isSettledSlot(slot)) {
          C += 1;
          const listed = listedOf(slot);
          const newest = listed ? newestNewer(listed, b.version) : null;
          if (newest) {
            N += 1;
            if (flagKinds(newest).length > 0) K += 1;
          }
        } else {
          P += 1;
        }
      }
      return { T: T, M: M, C: C, F: F, P: P, N: N, K: K };
    }

    // 汇总文案（spec §1.1/§1.3）：五项并列；M=0 只显「没有可查的第三方包」一句。
    function summaryText(counts) {
      if (!counts || counts.M === 0) return "没有可查的第三方包";
      let text = counts.N + " 个更高发布版";
      if (counts.K > 0) text += "（含 " + counts.K + " 个预发布/弃用/不兼容）";
      text += " · " + counts.F + " 个检查失败";
      text += " · 已查 " + counts.C + "/" + counts.M;
      text += " · 检查中 " + counts.P;
      text += " · 共 " + counts.T + " 个已安装";
      return text;
    }

    // 分组键（spec §2.1）：四组固定顺序，空组不渲染。
    const GROUP_DEFS = [
      { key: "newer", label: "有更高发布版" },
      { key: "failed", label: "检查失败" },
      { key: "pending", label: "检查中 · 排队" },
      { key: "rest", label: "其余" }
    ];

    function groupKeyOf(b, slot) {
      if (isFailedSlot(slot)) return "failed";
      const listed = listedOf(slot);
      if (listed && newestNewer(listed, b.version)) return "newer";
      if (canCheckUpdates(b) && !isSettledSlot(slot)) return "pending";
      return "rest";
    }

    // 失败短标签映射（spec §3.3）。
    function failedShortLabel(slot) {
      if (!slot) return "";
      if (slot.status === "error") return "查询出错";
      const pr = slot.list && slot.list.problem;
      if (pr === "network") return "网络超时";
      if (pr === "not-found") return "源上未找到";
      if (pr === "unknown") return "源返回异常";
      return "无法查询";
    }

    // 标记完整说明（spec §3.2）：与短标签同源、同一数据源不得分叉。
    function flagNotes(v) {
      const out = [];
      const kinds = flagKinds(v);
      for (let i = 0; i < kinds.length; i += 1) {
        const k = kinds[i];
        if (k === "prerelease") out.push("预发布版本");
        else if (k === "deprecated") out.push("已弃用" + (typeof v.deprecated === "string" ? "：" + v.deprecated : ""));
        else if (k === "notBundle") out.push("新版不是组合包，装上后不在组合包列表出现");
        else if (k === "incompatible") out.push("宿主判不兼容" + (v.requires || v.requiredRange ? "，需要 " + (v.requires || v.requiredRange) : ""));
      }
      return out;
    }
    // 筛选芯片过滤（spec §2.2）：all 全过；newer 只留组1；failed 只留组2；rest 留组3+4。
    function chipAllows(chip, key) {
      if (chip === "newer") return key === "newer";
      if (chip === "failed") return key === "failed";
      if (chip === "rest") return key === "pending" || key === "rest";
      return true;
    }

    function groupCounts(installed, rows) {
      const out = { newer: 0, failed: 0, pending: 0, rest: 0 };
      for (let i = 0; i < installed.length; i += 1) {
        const b = installed[i];
        out[groupKeyOf(b, rows[b.name] || null)] += 1;
      }
      return out;
    }

    // 行状态文案（徽章文本唯一数据源）：渲染与搜索共用，禁止两处各写一份口径。
    function statusTextOf(b, slot) {
      if (isFailedSlot(slot)) return "检查失败";
      const listed = listedOf(slot);
      const newest = listed ? newestNewer(listed, b.version) : null;
      if (newest) {
        const shortTags = flagKinds(newest).map((k) => (k === "prerelease" ? "预发布" : k === "deprecated" ? "已弃用" : k === "notBundle" ? "非组合包" : "不兼容"));
        return "更高发布版 " + newest.version + (shortTags.length ? " " + shortTags.join(" ") : "");
      }
      if (b.official === true) return "随 DSH 更新";
      if (updateKind(b) === "git") return "从 Git 安装";
      if (updateKind(b) !== "registry") return "无官方版本区块";
      if (!slot || slot.status === "loading") return slot ? "检查中…" : "排队等待…";
      if (listed) return "所查源未发现更高版本";
      const pr = slot.list && slot.list.problem;
      return pr === "not-updatable" ? "无可查版本" : "无法查询";
    }

    // 搜索口径（spec §7 状态词搜索）：包名子串或状态文案子串，大小写不敏感；空词全过。
    function matchesQuery(b, slot, q) {
      const needle = String(q || "").trim().toLowerCase();
      if (!needle) return true;
      if (String(b.name || "").toLowerCase().includes(needle)) return true;
      return statusTextOf(b, slot).toLowerCase().includes(needle);
    }

    // 行详情（spec §7 逐行 aria-label）：最新版单元格、title、第二行原因与色调的唯一数据源；
    // 视觉渲染（含第二行）与 button aria-label 同源，禁两处各写一份口径。
    function rowDetailOf(b, slot) {
      let latestCell = "—";
      let latestTitle = "";
      let tone = null;
      let second = null;
      if (isFailedSlot(slot)) {
        const short = failedShortLabel(slot);
        const errText = slot.status === "error" ? String(slot.error || "未知错误") : String((slot.list && slot.list.reason) || "未知错误");
        latestTitle = short + "：" + errText;
        tone = "err";
        second = short + " · " + errText.slice(0, 300);
      } else {
        const listed = listedOf(slot);
        const newest = listed ? newestNewer(listed, b.version) : null;
        if (newest) {
          latestCell = newest.version;
          tone = "upd";
          const notes = flagNotes(newest);
          const src = "作答源：" + (listed.registry || "pnpm 配置源") + (listed.omitted ? " · 列表被截断，未完整列出" : "");
          latestTitle = src + (notes.length ? " · " + notes.join(" · ") : "");
          second = latestTitle;
        } else if (b.official === true) {
          latestTitle = "随 DSH 更新";
          second = "随 DSH 更新";
        } else if (updateKind(b) === "git") {
          latestTitle = "从 Git 提交安装的包，官方版本列表不可查";
          second = "从 Git 提交安装的包，官方版本列表不可查";
        } else if (updateKind(b) !== "registry") {
          latestTitle = "这个包不是从 registry 安装的，官方不给版本区块";
          second = "这个包不是从 registry 安装的，官方不给版本区块";
        } else if (!slot || slot.status === "loading") {
          latestCell = "…";
          latestTitle = statusTextOf(b, slot);
        } else if (listed) {
          const src = "作答源：" + (listed.registry || "pnpm 配置源") + (listed.omitted ? " · 列表被截断，未完整列出" : "");
          latestTitle = src;
          second = src;
        } else {
          latestTitle = (slot.list && slot.list.reason) || "";
          second = (slot.list && slot.list.reason) ? String(slot.list.reason).slice(0, 300) : null;
        }
      }
      return { latestCell: latestCell, latestTitle: latestTitle, second: second, tone: tone };
    }

    // 逐行 aria-label 全文案（spec §7）：「打开官方更新方块：包名 当前版本 最新版本 状态 [原因]」。
    // 只挂可达 button（screen reader 可达名）；不可达 span 行不挂，单元格文本本身可读。
    function rowAriaLabel(b, slot) {
      const d = rowDetailOf(b, slot);
      const status = statusTextOf(b, slot);
      let text = "打开官方更新方块：" + b.name + " 当前 " + (b.version || "—") + " 最新 " + d.latestCell + " " + status;
      if (d.second) text += "。原因：" + d.second;
      else if (d.latestTitle) text += "。详情：" + d.latestTitle;
      return text;
    }

    // ---- 口径纯函数结束 ----

    class TabBoundary extends React.Component {
      constructor(props) {
        super(props);
        this.state = { err: null };
      }
      static getDerivedStateFromError(err) {
        return { err: err };
      }
      render() {
        if (this.state.err) {
          return h("div", { style: { color: "var(--dsw-alias-state-error-primary, #d9534f)", whiteSpace: "pre-wrap", fontSize: "12px" } }, "渲染失败：" + String((this.state.err && this.state.err.stack) || this.state.err));
        }
        return this.props.children;
      }
    }

    function pickScrollable() {
      const all = document.querySelectorAll("div, main, section, article");
      const out = [];
      const minWidth = window.innerWidth * 0.6;
      for (let i = 0; i < all.length; i += 1) {
        const el = all[i];
        if (el.scrollHeight - el.clientHeight <= 60) continue;
        if (!/(auto|scroll)/.test(window.getComputedStyle(el).overflowY)) continue;
        if (el.getBoundingClientRect().width < minWidth) continue;
        out.push(el);
      }
      out.sort((a, b) => (b.clientHeight * b.clientWidth) - (a.clientHeight * a.clientWidth));
      return out[0] || null;
    }

    // 组件卸载后仍然要活着的「列表上下文」：从官方详情页返回时恢复搜索词、滚动位置与焦点。
    const listContext = { query: "", scrollTop: 0, container: null, lastOpened: null, pendingFocus: false };

    function rememberListContext(name) {
      try {
        // 只在点开的那一刻读一次位置：之后跳转到底部之类的人工滚动不算用户的位置。
        const el = pickScrollable();
        if (el) {
          listContext.container = el;
          listContext.scrollTop = el.scrollTop;
        }
      } catch (e) { /* 忽略：记不住位置不影响功能 */ }
      if (name) { listContext.lastOpened = name; listContext.pendingFocus = true; }
    }

    // 「跳到底部」的重试用令牌控制：回到列表时作废旧的重试，别让它继续滚这张表。
    let jumpToken = 0;

    function scrollPluginPageToBottom() {
      const token = ++jumpToken;
      const attempt = () => {
        try {
          const el = pickScrollable();
          if (el) el.scrollTop = el.scrollHeight;
          const doc = document.scrollingElement || document.documentElement;
          if (doc) doc.scrollTop = doc.scrollHeight;
        } catch (e) { /* 忽略：滚动只是锦上添花 */ }
      };
      let left = 0;
      const tick = () => {
        if (token !== jumpToken) return;
        attempt();
        left += 1;
        if (left < 16) setTimeout(tick, 200);
      };
      setTimeout(tick, 120);
    }

    function scrollPluginPageToTop() {
      const attempt = () => {
        try {
          const el = pickScrollable();
          if (el) el.scrollTop = 0;
          const doc = document.scrollingElement || document.documentElement;
          if (doc) doc.scrollTop = 0;
        } catch (e) { /* 忽略：滚动失败不影响页面 */ }
      };
      attempt();
      setTimeout(attempt, 80);
    }

    function JumpToBottomAction(props) {
      const subject = props && props.subject;
      if (!subject || subject.kind !== "bundle") return null;
      return h("button", {
        type: "button",
        style: {
          background: "transparent",
          border: "1px solid currentColor",
          borderRadius: "6px",
          color: "inherit",
          cursor: "pointer",
          fontSize: "13px",
          lineHeight: "20px",
          padding: "6px 16px"
        },
        title: "跳到详情页底部（版本区块）",
        onClick: () => scrollPluginPageToBottom()
      }, "↓ 到底部");
    }

    function BackToTopSection(props) {
      const subject = props && props.subject;
      if (subject && subject.kind && subject.kind !== "bundle") return null;
      return h("div", { style: { display: "flex", justifyContent: "flex-start", padding: "10px 0 6px" } },
        h("button", {
          type: "button",
          style: {
            background: "transparent",
            border: "1px solid currentColor",
            borderRadius: "6px",
            color: "inherit",
            cursor: "pointer",
            fontSize: "13px",
            padding: "6px 16px"
          },
          onClick: () => scrollPluginPageToTop()
        }, "↑ 回到顶部")
      );
    }

    function parseVersion(text) {
      const raw = String(text == null ? "" : text).trim().replace(/^v/i, "").split("+")[0];
      const dash = raw.indexOf("-");
      const coreText = dash >= 0 ? raw.slice(0, dash) : raw;
      const core = coreText.split(".").map((x) => parseInt(x, 10) || 0);
      const pre = dash >= 0 ? raw.slice(dash + 1).split(".") : null;
      return { core: core, pre: pre };
    }

    function compareVersions(a, b) {
      const x = parseVersion(a);
      const y = parseVersion(b);
      const len = Math.max(x.core.length, y.core.length);
      for (let i = 0; i < len; i += 1) {
        const dx = x.core[i] || 0;
        const dy = y.core[i] || 0;
        if (dx !== dy) return dx < dy ? -1 : 1;
      }
      if (!x.pre && !y.pre) return 0;
      if (!x.pre) return 1;
      if (!y.pre) return -1;
      const n = Math.max(x.pre.length, y.pre.length);
      for (let i = 0; i < n; i += 1) {
        const px = x.pre[i];
        const py = y.pre[i];
        if (px === undefined) return -1;
        if (py === undefined) return 1;
        const nx = /^\d+$/.test(px);
        const ny = /^\d+$/.test(py);
        if (nx && ny) {
          const d = parseInt(px, 10) - parseInt(py, 10);
          if (d !== 0) return d < 0 ? -1 : 1;
        } else if (nx) {
          return -1;
        } else if (ny) {
          return 1;
        } else if (px !== py) {
          return px < py ? -1 : 1;
        }
      }
      return 0;
    }

    function isNewer(candidate, installed) {
      try { return compareVersions(candidate, installed) > 0; } catch (e) { return false; }
    }

    const CACHE_KEY = "dsh-plugin-versions:cache:v1";
    // 更新检查的并发：宿主每个包内部还有自己的并发（默认 4 路逐版本查询），
    // 外层只负责把包喂进去，所以宽度按「同时在跑的包数」算。
    // 实测本机 61 个可查包跑完一轮：2 路 105s、4 路 65-75s、6 路 78s、12 路 90s ——
    // 12 路 × 宿主内层 4 路 = 48 个 pnpm 同时抢机器，反而更慢，所以外层留 4 路。
    const CHECK_LANES = 4;
    // 单包上限交给宿主（它自己每条 registry 查询 20s 超时、最多 20 个候选版本）；
    // 客户端不再自己掐表，否则一个慢包会被记成「检查失败」，而宿主那边还在跑。
    // 这台机器直连 registry.npmjs.org 每次要 ~1 秒；国内镜像 ~75 毫秒，且宿主会把它当第一顺位、
    // 镜像没收录时自动回落到配置的 registry。镜像整体不通时（连续失败）自动交还宿主选源。
    const FAST_REGISTRY = "https://registry.npmmirror.com";
    // 缓存新鲜期：这段时间内再进「版本一览」直接用上次的检查结果，不重跑整轮。
    // 61 个可查包跑一轮实测 65-75s，registry 慢的时候要二十来分钟 ——
    // 新鲜期必须比一轮还长，否则缓存刚写好就过期了，来回切一次详情页就得重查，等于没缓存。
    // 30 分钟是取舍：短了挡不住慢 registry，长了「检查于」会明显过时。
    // 点「刷新」仍然强制重查。
    // 新鲜期按「上一轮整轮跑完的时间」算（就是表头显示的「检查于」），不按每包各自的查询时间：
    // 一轮本身要好几分钟，按每包时间算的话，先查完的包在整轮结束时就已经过期了，
    // 回列表又得重查一轮。
    const CACHE_TTL_MS = 30 * 60 * 1000;

    // 这一行算不算「已经有结论」：查成功的算；永久性拒绝（not-updatable）也算；
    // 网络类失败、not-found 不算 —— 那些下次还得重查。
    function isSettledRow(row) {
      if (!row || row.status !== "ready") return false;
      const list = row.list;
      if (!list) return false;
      return list.status === "listed" || list.problem === "not-updatable";
    }

    function readCache() {
      try {
        const raw = window.localStorage.getItem(CACHE_KEY);
        if (!raw) return null;
        const d = JSON.parse(raw);
        if (!d || typeof d !== "object" || !Array.isArray(d.bundles) || !d.rows) return null;
        return d;
      } catch (e) { return null; }
    }

    function writeCache(bundles, rows, at) {
      try {
        const keep = {};
        const stamp = at || Date.now();
        Object.keys(rows || {}).forEach((k) => {
          const r = rows[k];
          if (r && r.status === "ready") {
            keep[k] = { status: "ready", list: r.list || null, at: r.at || stamp };
          }
        });
        window.localStorage.setItem(CACHE_KEY, JSON.stringify({
          at: at || 0,
          bundles: bundles || [],
          rows: keep
        }));
      } catch (e) { /* 缓存写失败不影响使用 */ }
    }

    function clockText(ms) {
      try {
        const d = new Date(ms);
        const pad = (n) => String(n).padStart(2, "0");
        return pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + " " + pad(d.getHours()) + ":" + pad(d.getMinutes());
      } catch (e) { return ""; }
    }

    function VersionsTab(props) {
      const ctx = props.ctx;
      const openPackage = props.openPackage;
      const cached = readCache();
      const [state, setState] = React.useState(
        cached
          ? { status: "ready", bundles: cached.bundles, error: null }
          : { status: "loading", bundles: [], error: null }
      );
      const [rows, setRows] = React.useState(cached ? cached.rows : {});
      const rowsRef = React.useRef(rows);
      rowsRef.current = rows;
      const [checkedAt, setCheckedAt] = React.useState(cached ? cached.at || 0 : 0);
      const checkedAtRef = React.useRef(cached ? cached.at || 0 : 0);
      const [refreshing, setRefreshing] = React.useState(true);
      const [nonce, setNonce] = React.useState(0);
      const [pmState, setPmState] = React.useState(null);
      const [query, setQuery] = React.useState(listContext.query);
      const [chip, setChip] = React.useState("all");
      const btnRefs = React.useRef({});
      const restoreRef = React.useRef(false);
      const forceRef = React.useRef(false);

      React.useEffect(() => {
        // 回到列表时作废上一次「跳到底部」的重试，否则它会把恢复好的位置又推到底。
        jumpToken += 1;
      }, []);

      React.useEffect(() => {
        let cancelled = false;
        let timer = null;
        let tries = 0;

        const describe = (err) => {
          let r = null;
          try { r = ctx && ctx.remote; } catch (e) { return "取 ctx.remote 抛错：" + String(e && e.message || e); }
          if (!r) return "ctx.remote 为空" + (err ? "；" + String(err && err.message || err) : "");
          let keys = [];
          try { keys = Object.keys(r); } catch (e) { keys = ["<Object.keys 抛错:" + String(e && e.message || e) + ">"]; }
          return "ctx.remote 的命名空间: [" + keys.join(", ") + "]" + (err ? "；取 pluginManager 抛错: " + String(err && err.message || err) : "");
        };

        const load = (pm) => {
          setPmState(pm);
          setRefreshing(true);
          Promise.resolve().then(() => pm.listBundles()).then((res) => {
            if (cancelled) return;
            if (res && res.ok === false) {
              const e = res.error || {};
              setState({ status: "error", bundles: [], error: String(e.message || e.code || "listBundles 失败") });
              setRefreshing(false);
              return;
            }
            const value = res && res.ok === true ? res.value : res;
            const list = Array.isArray(value) ? value : [];
            setState({ status: "ready", bundles: list, error: null });
            setRows((prev) => { writeCache(list, prev, checkedAtRef.current); return prev; });
          }).catch((err) => {
            if (cancelled) return;
            setState({ status: "error", bundles: [], error: String((err && err.message) || err) });
            setRefreshing(false);
          });
        };

        const attempt = () => {
          if (cancelled) return;
          let pm = null;
          let err = null;
          try { pm = ctx && ctx.remote && ctx.remote.pluginManager; } catch (e) { err = e; }
          if (pm) { load(pm); return; }
          tries += 1;
          if (tries < 12) { timer = setTimeout(attempt, 250); return; }
          const why = describe(err);
          setState({ status: "error", bundles: [], error: "拿不到 pluginManager。" + why });
          setRefreshing(false);
        };

        attempt();
        return () => { cancelled = true; if (timer) clearTimeout(timer); };
      }, [nonce]);

      React.useEffect(() => {
        if (state.status !== "ready" || !pmState) return undefined;
        let cancelled = false;
        const round = new AbortController();
        const age = (name) => {
          const r = rowsRef.current[name];
          return (r && r.status === "ready" && r.at) ? r.at : 0;
        };
        const now = Date.now();
        const force = forceRef.current;
        // 上一轮整轮跑完还在新鲜期内，就直接用缓存；点「刷新」时 force 为 true，全部重查。
        const snapshotFresh = checkedAtRef.current > 0 && (now - checkedAtRef.current) < CACHE_TTL_MS;
        const checkable = state.bundles
          .filter((b) => b && b.installed && b.name && canCheckUpdates(b));
        const queue = (force || !snapshotFresh ? checkable : checkable.filter((b) => {
          // 上一轮没查到结果的（网络类失败、没查过的）不管整轮多新鲜，都得重查。
          return !isSettledRow(rowsRef.current[b.name]);
        }))
          .slice()
          .sort((a, b) => age(a.name) - age(b.name));
        if (queue.length === 0) {
          // 全都还在新鲜期内：直接用缓存，不重跑整轮，「检查于」也不动。
          forceRef.current = false;
          setRefreshing(false);
          return undefined;
        }
        let localRows = rowsRef.current;
        const markLoading = (name) => {
          if (localRows[name] && localRows[name].status === "ready") return;
          localRows = Object.assign({}, localRows, { [name]: { status: "loading" } });
          setRows(localRows);
        };
        // 宿主的 listVersions 支持第三个 AbortSignal；旧版 DSH 只收两个业务参数，
        // 撞上参数个数报错就退回两参调用，不影响这一轮其余包。
        let useSignal = true;
        const fetchOne = async (name, options) => {
          const ctrl = new AbortController();
          const onRoundAbort = () => ctrl.abort();
          if (round.signal.aborted) ctrl.abort();
          else round.signal.addEventListener("abort", onRoundAbort, { once: true });
          const call = (withSignal) => (withSignal
            ? pmState.listVersions(name, options, ctrl.signal)
            : pmState.listVersions(name, options));
          try {
            let res = null;
            try {
              res = await call(useSignal);
            } catch (err) {
              const msg = String((err && err.message) || err);
              if (useSignal && /business argument/i.test(msg)) {
                useSignal = false;
                res = await call(false);
              } else {
                throw err;
              }
            }
            if (res && res.ok === false) {
              const e = res.error || {};
              return { status: "error", error: String(e.message || e.code || "listVersions 失败") };
            }
            return { status: "ready", list: (res && res.ok === true ? res.value : res) || null, at: Date.now() };
          } catch (err) {
            return { status: "error", error: String((err && err.message) || err) };
          } finally {
            round.signal.removeEventListener("abort", onRoundAbort);
          }
        };
        let sinceFlush = 0;
        let answered = 0;
        const commit = (name, next) => {
          localRows = Object.assign({}, localRows, { [name]: next });
          if (isSettledRow(next)) answered += 1;
          setRows(localRows);
          sinceFlush += 1;
          if (sinceFlush >= 10) {
            sinceFlush = 0;
            writeCache(state.bundles, localRows, checkedAtRef.current);
          }
        };
        (async () => {
          let options = { registry: FAST_REGISTRY };
          let cursor = 0;
          let done = 0;
          let errors = 0;
          const worker = async () => {
            while (!cancelled) {
              const index = cursor;
              cursor += 1;
              if (index >= queue.length) return;
              const b = queue[index];
              markLoading(b.name);
              const value = await fetchOne(b.name, options);
              if (cancelled) return;
              done += 1;
              if (value.status === "error") {
                errors += 1;
                // 镜像整体不通（前 8 个里错 3 个）就把选源交还宿主，别在一棵树上吊死。
                if (done <= 8 && errors >= 3) options = {};
              }
              commit(b.name, value);
            }
          };
          const lanes = Math.min(CHECK_LANES, queue.length);
          const workers = [];
          for (let i = 0; i < lanes; i += 1) workers.push(worker());
          await Promise.all(workers);
          if (cancelled) return;
          // 这一轮把所有可查的包都过了一遍就算一次完整检查，推进「检查于」（也就是新鲜期的起点）；
          // 只重查失败包的补查不算，不推进。个别包查失败不影响推进 ——
          // 失败行会在下次进来时单独重查，卡住整轮的话缓存就永远过期了。
          const coveredAll = queue.length === checkable.length;
          if (answered > 0 && coveredAll) {
            const at = Date.now();
            checkedAtRef.current = at;
            writeCache(state.bundles, localRows, at);
            setCheckedAt(at);
          } else {
            writeCache(state.bundles, localRows, checkedAtRef.current);
          }
          setRefreshing(false);
          forceRef.current = false;
        })();
        return () => { cancelled = true; round.abort(); };
      }, [state.status, state.bundles, pmState]);

      // 从官方详情页（或别的标签页）返回时，把搜索词、滚动位置和焦点恢复到离开前的样子。
      React.useEffect(() => {
        if (restoreRef.current) return undefined;
        if (state.status !== "ready") return undefined;
        restoreRef.current = true;
        const target = listContext.scrollTop;
        const name = listContext.pendingFocus ? listContext.lastOpened : null;
        listContext.pendingFocus = false;
        let tries = 0;
        let timer = null;
        const attempt = () => {
          let done = true;
          try {
            const remembered = listContext.container;
            const el = (remembered && remembered.isConnected) ? remembered : pickScrollable();
            if (name) {
              const btn = btnRefs.current[name];
              // 只在没人抢过焦点时抢，避免把用户刚点的地方顶掉。
              if (btn && (!document.activeElement || document.activeElement === document.body)) {
                btn.focus({ preventScroll: true });
              } else if (!btn) {
                done = false;
              }
            }
            if (target > 0) {
              if (el && el.scrollHeight - el.clientHeight >= target) el.scrollTop = target;
              else done = false;
            }
          } catch (e) { /* 忽略：恢复失败不影响使用 */ }
          if (!done) {
            tries += 1;
            if (tries < 12) timer = setTimeout(attempt, 150);
          }
        };
        timer = setTimeout(attempt, 120);
        return () => { if (timer) clearTimeout(timer); };
      }, [state.status]);

      const installed = state.bundles.filter((b) => b && b.installed === true);
      // 本插件自己的已装版本：listBundles 里带它自己的那一行，用它替换掉写死的旧标签。
      const selfBundle = state.bundles.find((b) => b && b.name === "dsh-plugin-versions");
      const selfVersion = selfBundle && selfBundle.version ? String(selfBundle.version) : "";
      const counts = computeCounts(installed, rows);
      const q = query.trim().toLowerCase();
      const summary = state.status === "loading" ? "正在读取已安装组合包…" :
        state.status === "error" ? "读取失败" :
        summaryText(counts);
      const gc = groupCounts(installed, rows);

      const header = h("div", { "aria-live": "polite", style: { display: "flex", flexDirection: "column", gap: "6px", position: "sticky", top: 0, zIndex: 1, background: "var(--dsw-alias-bg-layer-2, rgba(128,128,128,0.07))", padding: "4px 0" } },
        h("div", { style: S.bar },
          h("span", { style: { color: "var(--dsw-alias-label-caption, rgba(128,128,128,0.45))", fontSize: "11px" } }, "版本一览" + (selfVersion ? " v" + selfVersion : "")),
          h("span", { style: S.muted }, summary),
          h("span", { style: { color: "var(--dsw-alias-label-caption, rgba(128,128,128,0.5))", fontSize: "11px", marginLeft: "8px" } },
            checkedAt ? ("检查于 " + clockText(checkedAt)) : ""),
          refreshing && state.status !== "loading"
            ? h("span", { style: { color: "var(--dsw-alias-label-caption, rgba(128,128,128,0.5))", fontSize: "11px", marginLeft: "6px" } }, "刷新中…")
            : null,
          h("span", { style: { flex: "1 1 auto" } }),
          h("button", { style: S.btn, onClick: () => { forceRef.current = true; setNonce(nonce + 1); }, disabled: state.status === "loading" }, "刷新")
        ),
        h("div", { style: S.bar },
          h("input", {
            value: query,
            placeholder: "搜索包名或状态（如失败）…",
            "aria-label": "搜索包名或状态",
            onChange: (e) => { listContext.query = e.target.value; setQuery(e.target.value); },
            style: { font: "inherit", color: "inherit", background: "transparent", border: "1px solid var(--dsw-alias-border-l4, rgba(128,128,128,0.35))", borderRadius: "var(--dsw-radius-sm, 6px)", padding: "2px 8px", minWidth: "180px" }
          }),
          q ? h("span", { style: S.muted }, "命中 " + installed.filter((b) => matchesQuery(b, rows[b.name] || null, q)).length + " / " + installed.length) : null,
          h("button", { style: Object.assign({}, S.chip, chip === "all" ? S.chipOn : {}), "aria-pressed": chip === "all" ? "true" : "false", onClick: (e) => { if (e && e.stopPropagation) e.stopPropagation(); setChip("all"); } }, "全部 " + (gc.newer + gc.failed + gc.pending + gc.rest)),
          h("button", { style: Object.assign({}, S.chip, chip === "newer" ? S.chipOn : {}), "aria-pressed": chip === "newer" ? "true" : "false", onClick: (e) => { if (e && e.stopPropagation) e.stopPropagation(); setChip("newer"); } }, "可更新 " + gc.newer),
          h("button", { style: Object.assign({}, S.chip, chip === "failed" ? S.chipOn : {}), "aria-pressed": chip === "failed" ? "true" : "false", onClick: (e) => { if (e && e.stopPropagation) e.stopPropagation(); setChip("failed"); } }, "检查失败 " + gc.failed),
          h("button", { style: Object.assign({}, S.chip, chip === "rest" ? S.chipOn : {}), "aria-pressed": chip === "rest" ? "true" : "false", onClick: (e) => { if (e && e.stopPropagation) e.stopPropagation(); setChip("rest"); } }, "其余 " + (gc.pending + gc.rest))
        )
      );

      if (state.status === "error") {
        return h("div", { style: S.root }, header, h("div", { style: S.err }, state.error));
      }
      if (state.status === "loading") {
        return h("div", { style: S.root }, header, h("div", { style: S.muted }, "加载中…"));
      }
      if (state.bundles.length === 0) {
        return h("div", { style: S.root }, header, h("div", { style: S.muted }, "没有已安装的组合包。"));
      }

      const head = h("thead", null,
        h("tr", null,
          h("th", { scope: "col", style: S.headCell }, "组合包"),
          h("th", { scope: "col", style: S.headCell }, "当前版本"),
          h("th", { scope: "col", style: S.headCell }, "最新版本"),
          h("th", { scope: "col", style: S.headCell }, "状态")));

      const ordered = installed;  // spec §2.1：组内按名排（localeCompare），组序固定，不再单独置顶
      const rowNode = (b) => {
        const slot = rows[b.name] || null;
        const canCheck = canCheckUpdates(b);
        const canOpen = typeof openPackage === "function" && canCheck;
        const detail = rowDetailOf(b, slot);
        const latestCell = detail.latestCell;
        const latestTitle = detail.latestTitle;
        const statusText = statusTextOf(b, slot);
        const tone = detail.tone ? (detail.tone === "err" ? S.err : S.upd) : null;
        const second = detail.second;
        const badge = Object.assign({}, S.badge, tone || {});
        const nameNode = canOpen
          ? h("button", {
              type: "button",
              title: (b.description || b.name) + (latestTitle ? " · " + latestTitle : ""),
              "aria-label": rowAriaLabel(b, slot),
              ref: (el) => { if (el) btnRefs.current[b.name] = el; else delete btnRefs.current[b.name]; },
              onClick: (e) => { if (e && e.stopPropagation) e.stopPropagation(); rememberListContext(b.name); openPackage(b.name); scrollPluginPageToBottom(); },
              style: Object.assign({}, S.name, { font: "inherit", color: "inherit", background: "transparent", border: "none", padding: 0, cursor: "pointer", textAlign: "left" })
            }, b.name)
          : h("span", { style: S.name }, b.name);
        const rowTr = h("tr", {
          key: b.name,
          style: canOpen ? S.click : undefined,
          title: (b.description || b.name) + (latestTitle ? " · " + latestTitle : ""),
          onClick: canOpen ? () => { rememberListContext(b.name); openPackage(b.name); scrollPluginPageToBottom(); } : undefined
        },
          h("td", { style: S.cell }, nameNode),
          h("td", { style: S.cell }, h("span", { style: S.plain }, b.version || "—")),
          h("td", { style: S.cell }, h("span", { style: Object.assign({}, S.plain), title: latestTitle || undefined }, latestCell)),
          h("td", { style: S.cell }, h("span", { style: S.plain }, h("span", { style: badge }, statusText))));
        if (!second) return rowTr;
        return [rowTr,
          h("tr", { key: b.name + "#second" },
            h("td", { colSpan: 4, style: Object.assign({}, S.cell, { color: "var(--dsw-alias-label-tertiary, rgba(128,128,128,0.65))", fontSize: "11px" }) }, second))];
      };
      const groups = [];
      for (let gi = 0; gi < GROUP_DEFS.length; gi += 1) {
        const def = GROUP_DEFS[gi];
        if (!chipAllows(chip, def.key)) continue;
        const members = ordered
          .filter((b) => groupKeyOf(b, rows[b.name] || null) === def.key)
          .filter((b) => matchesQuery(b, rows[b.name] || null, q))
          .sort((a, b) => String(a.name).localeCompare(String(b.name)));
        if (members.length === 0) continue;
        groups.push(h("tr", { key: "head-" + def.key },
          h("th", { scope: "rowgroup", colSpan: 4, style: S.groupCell }, def.label + " · " + members.length)));
        members.forEach((m) => { groups.push(rowNode(m)); });
      }
      const visibleCount = installed.filter((b) => chipAllows(chip, groupKeyOf(b, rows[b.name] || null)) && matchesQuery(b, rows[b.name] || null, q)).length;
      const emptyHint = (visibleCount === 0)
        ? h("tr", null, h("td", { colSpan: 4, style: Object.assign({}, S.cell, S.muted) }, chip === "all" && q ? "没有匹配的组合包，清空搜索恢复全表。" : "该筛选下暂无组合包。"))
        : null;
      return h("div", { style: S.root },
        header,
        h("table", { style: S.table },
          h("colgroup", null,
            h("col", { style: S.colName }), h("col", { style: S.colCurr }),
            h("col", { style: S.colLatest }), h("col", { style: S.colStatus })),
          head,
          h("tbody", { style: { display: "contents" } }, groups, emptyHint)),
        h("div", { style: S.muted }, "点一行打开官方组合包页面；更新在官方的「版本」区块里完成。")
      );
    }

    return {
      inject: ["slots", "remote", "remote.pluginManager"],
      apply(ctx) {
        ctx.slots.inject("plugins.tab", () => {
          const off = ctx.slots.register({
            name: "plugins.tab",
            id: "dsh-plugin-versions",
            order: 40,
            label: () => "版本一览"
          }, (ownerProps) => h(TabBoundary, null, h(VersionsTab, Object.assign({ ctx }, ownerProps || {}))));
          return typeof off === "function" ? off : () => {};
        });
        ctx.slots.inject("plugins.detail.actions", () => {
          const off = ctx.slots.register({
            name: "plugins.detail.actions",
            id: "dsh-plugin-versions-bottom",
            order: 0
          }, (ownerProps) => h(JumpToBottomAction, ownerProps || {}));
          return typeof off === "function" ? off : () => {};
        });

        ctx.slots.inject("plugins.detail.section", () => {
          const off = ctx.slots.register({
            name: "plugins.detail.section",
            id: "dsh-plugin-versions-top",
            order: 999
          }, (ownerProps) => h(BackToTopSection, ownerProps || {}));
          return typeof off === "function" ? off : () => {};
        });
      }
    };
  }
});
