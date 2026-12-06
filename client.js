window.__ModuleLoader__.load({
  id: "dsh-plugin-versions",
  factory: (require) => {
    const ReactMod = require("react");
    const React = (ReactMod && ReactMod.createElement) ? ReactMod : ((ReactMod && ReactMod.default && ReactMod.default.createElement) ? ReactMod.default : ReactMod);
    const h = React.createElement;

    const S = {
      root: { display: "flex", flexDirection: "column", gap: "10px", padding: "4px 2px", fontSize: "13px", lineHeight: 1.5, color: "inherit" },
      bar: { display: "flex", alignItems: "center", gap: "8px" },
      muted: { opacity: 0.62 },
      table: { display: "flex", flexDirection: "column", border: "1px solid rgba(128,128,128,0.22)", borderRadius: "8px", overflow: "hidden" },
      row: { display: "grid", gridTemplateColumns: "minmax(180px,1.6fr) 110px 120px minmax(110px,1fr)", gap: "8px", padding: "9px 12px", borderTop: "1px solid rgba(128,128,128,0.16)", alignItems: "center" },
      head: { fontWeight: 600, background: "rgba(128,128,128,0.07)", borderTop: "none" },
      name: { fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
      badge: { display: "inline-block", padding: "1px 7px", borderRadius: "999px", fontSize: "12px", border: "1px solid currentColor" },
      upd: { color: "#2f9e63" },
      btn: { font: "inherit", color: "inherit", background: "transparent", border: "1px solid rgba(128,128,128,0.35)", borderRadius: "6px", padding: "2px 9px", cursor: "pointer" },
      err: { color: "#d9534f" },
      click: { cursor: "pointer" }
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
          return h("div", { style: { color: "#d9534f", whiteSpace: "pre-wrap", fontSize: "12px" } }, "渲染失败：" + String((this.state.err && this.state.err.stack) || this.state.err));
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

      const isFailedSlot = (slot) => {
        if (!slot) return false;
        if (slot.status === "error") return true;
        const pr = slot.list && slot.list.problem;
        return slot.status === "ready" && (pr === "network" || pr === "not-found" || pr === "unknown");
      };
      const installed = state.bundles.filter((b) => b && b.installed === true);
      // 本插件自己的已装版本：listBundles 里带它自己的那一行，用它替换掉写死的旧标签。
      const selfBundle = state.bundles.find((b) => b && b.name === "dsh-plugin-versions");
      const selfVersion = selfBundle && selfBundle.version ? String(selfBundle.version) : "";
      const checked = installed.filter((b) => rows[b.name] && rows[b.name].status === "ready" && rows[b.name].list && rows[b.name].list.status === "listed");
      const newer = checked.filter((b) => (rows[b.name].list.versions || []).some((v) => isNewer(v && v.version, b.version))).length;
      const failed = installed.filter((b) => isFailedSlot(rows[b.name])).length;
      const pending = installed.filter((b) => canCheckUpdates(b) && (!rows[b.name] || rows[b.name].status === "loading")).length;
      const q = query.trim().toLowerCase();
      const summary = state.status === "loading" ? "正在读取已安装组合包…" :
        state.status === "error" ? "读取失败" :
        ((newer > 0 ? newer + " 个更高发布版" : (pending > 0 ? "正在检查…" : (checked.length === 0 ? "没有可查的第三方包" : (failed > 0 ? "部分检查失败" : "所查源未发现更高版本")))) + (failed > 0 ? " · " + failed + " 个检查失败" : "") + " · 共 " + installed.length + " 个已安装");
      const header = h("div", { style: { display: "flex", flexDirection: "column", gap: "6px" } },
        h("div", { style: S.bar },
          h("span", { style: { opacity: 0.45, fontSize: "11px" } }, "版本一览" + (selfVersion ? " v" + selfVersion : "")),
          h("span", { style: S.muted }, summary),
          h("span", { style: { opacity: 0.5, fontSize: "11px", marginLeft: "8px" } },
            checkedAt ? ("检查于 " + clockText(checkedAt)) : ""),
          refreshing && state.status !== "loading"
            ? h("span", { style: { opacity: 0.5, fontSize: "11px", marginLeft: "6px" } }, "刷新中…")
            : null,
          h("span", { style: { flex: "1 1 auto" } }),
          h("button", { style: S.btn, onClick: () => { forceRef.current = true; setNonce(nonce + 1); }, disabled: state.status === "loading" }, "刷新")
        ),
        h("div", { style: S.bar },
          h("input", {
            value: query,
            placeholder: "搜索包名…",
            "aria-label": "搜索包名",
            onChange: (e) => { listContext.query = e.target.value; setQuery(e.target.value); },
            style: { font: "inherit", color: "inherit", background: "transparent", border: "1px solid rgba(128,128,128,0.35)", borderRadius: "6px", padding: "2px 8px", minWidth: "180px" }
          }),
          q ? h("span", { style: S.muted }, "命中 " + installed.filter((b) => String(b.name || "").toLowerCase().includes(q)).length + " / " + installed.length) : null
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

      const head = h("div", { style: Object.assign({}, S.row, S.head) },
        h("span", null, "组合包"), h("span", null, "当前版本"), h("span", null, "最新版本"), h("span", null, "状态"));

      const ordered = installed.slice().sort((a, b) => {
        const ua = rows[a.name] && rows[a.name].list && (rows[a.name].list.versions || []).some((v) => isNewer(v && v.version, a.version));
        const ub = rows[b.name] && rows[b.name].list && (rows[b.name].list.versions || []).some((v) => isNewer(v && v.version, b.version));
        if (ua === ub) return String(a.name).localeCompare(String(b.name));
        return ua ? -1 : 1;
      });
      const visible = q ? ordered.filter((b) => String(b.name || "").toLowerCase().includes(q)) : ordered;
      const list = visible.map((b) => {
        const slot = rows[b.name] || null;
        const canCheck = canCheckUpdates(b);
        const canOpen = typeof openPackage === "function" && canCheck;
        const listed = slot && slot.status === "ready" && slot.list && slot.list.status === "listed" ? slot.list : null;
        const newerVersions = listed && Array.isArray(listed.versions)
          ? listed.versions.filter((v) => v && isNewer(v.version, b.version))
          : [];
        const newest = newerVersions.length > 0 ? newerVersions[0] : null;
        let latestCell = "—";
        let latestTitle = "";
        let statusText = "";
        let tone = null;
        if (b.official === true) {
          statusText = "随 DSH 更新";
        } else if (updateKind(b) === "git") {
          statusText = "从 Git 安装";
          latestTitle = "从 Git 提交安装的包，官方版本列表不可查";
        } else if (updateKind(b) !== "registry") {
          statusText = "无官方版本区块";
          latestTitle = "这个包不是从 registry 安装的，官方不给版本区块";
        } else if (!slot) {
          statusText = "排队等待…";
          latestCell = "…";
        } else if (slot.status === "loading") {
          statusText = "检查中…";
          latestCell = "…";
        } else if (slot.status === "error") {
          statusText = "检查失败";
          latestCell = String(slot.error || "未知错误").slice(0, 34);
          latestTitle = String(slot.error || "未知错误");
          tone = S.err;
        } else if (!listed) {
          const pr = slot.list && slot.list.problem;
          if (pr === "network" || pr === "not-found" || pr === "unknown") {
            statusText = "检查失败";
            latestCell = String((slot.list && slot.list.reason) || "未知错误").slice(0, 34);
            latestTitle = String((slot.list && slot.list.reason) || "");
            tone = S.err;
          } else {
            statusText = pr === "not-updatable" ? "无可查版本" : "无法查询";
            latestTitle = (slot.list && slot.list.reason) || "";
          }
        } else if (newest) {
          statusText = "更高发布版 " + newest.version;
          latestCell = newest.version;
          tone = S.upd;
          const flags = [];
          if (newest.prerelease || /-/.test(String(newest.version || ""))) flags.push("预发布");
          if (newest.deprecated) flags.push("弃用" + (typeof newest.deprecated === "string" ? "：" + newest.deprecated : ""));
          if (newest.bundle === false) flags.push("非组合包");
          if (newest.incompatible) flags.push("宿主判不兼容" + (newest.requires || newest.requiredRange ? "，需要 " + (newest.requires || newest.requiredRange) : ""));
          const src = "作答源：" + (listed.registry || "pnpm 配置源") + (listed.omitted ? " · 列表被截断，未完整列出" : "");
          latestTitle = src + (flags.length ? " · " + flags.join(" · ") : "");
        } else {
          statusText = "所查源未发现更高版本";
          latestTitle = "作答源：" + (listed.registry || "pnpm 配置源") + (listed.omitted ? " · 列表被截断，未完整列出" : "");
        }
        const badge = Object.assign({}, S.badge, tone || {});
        const nameNode = canOpen
          ? h("button", {
              type: "button",
              title: (b.description || b.name) + (latestTitle ? " · " + latestTitle : ""),
              ref: (el) => { if (el) btnRefs.current[b.name] = el; else delete btnRefs.current[b.name]; },
              onClick: (e) => { if (e && e.stopPropagation) e.stopPropagation(); rememberListContext(b.name); openPackage(b.name); scrollPluginPageToBottom(); },
              style: Object.assign({}, S.name, { font: "inherit", color: "inherit", background: "transparent", border: "none", padding: 0, cursor: "pointer", textAlign: "left" })
            }, b.name)
          : h("span", { style: S.name }, b.name);
        return h("div", {
          key: b.name,
          style: Object.assign({}, S.row, canOpen ? S.click : {}),
          title: (b.description || b.name) + (latestTitle ? " · " + latestTitle : ""),
          onClick: canOpen ? () => { rememberListContext(b.name); openPackage(b.name); scrollPluginPageToBottom(); } : undefined
        },
          nameNode,
          h("span", null, b.version || "—"),
          h("span", { title: latestTitle || undefined }, latestCell),
          h("span", null, h("span", { style: badge }, statusText))
        );
      });

      const firstErr = installed.map((b) => {
        const r = rows[b.name];
        if (!r || !isFailedSlot(r)) return null;
        return r.status === "error" ? (r.error || "未知错误") : ((r.list && r.list.reason) || "未知错误");
      }).filter(Boolean)[0];
      const emptyHint = (q && visible.length === 0)
        ? h("div", { style: Object.assign({}, S.row, S.muted) }, "没有匹配的组合包，清空搜索恢复全表。")
        : null;
      return h("div", { style: S.root },
        header,
        h("div", { style: S.table }, head, list, emptyHint),
        h("div", { style: S.muted }, "点一行打开官方组合包页面；更新在官方的「版本」区块里完成。"),
        firstErr ? h("div", { style: Object.assign({}, S.muted, { color: "#e06c75", whiteSpace: "pre-wrap" }) }, "首个错误原文：" + String(firstErr || "").slice(0, 300)) : null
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
