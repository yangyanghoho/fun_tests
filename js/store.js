// 本地数据 + 多设备同步
// store.history：每次测试的成绩 { tid 测试 id, v 成绩数值, d ISO 时间, x 细节 }，最新的在前
// store.settings：name 分享用的昵称、vol 音量（0~1）
const STORE_KEY = "ceyice.v1";

const store = (() => {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(STORE_KEY)); } catch {}
  if (!s || typeof s !== "object") s = {};
  if (!Array.isArray(s.history)) s.history = [];
  if (!s.settings || typeof s.settings !== "object") s.settings = {};
  s.settings = { name: "", vol: 0.7, timeTarget: 5, ...s.settings };
  return s;
})();

const writeStore = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch {} };

const SYNC = createDocAdapter({
  store,
  metaKey: "ceyice.syncmeta",
  deviceKey: "ceyice.device",
  fields: { history: { type: "list", sortBy: "d", max: 3000 } },
  settings: ["name", "vol"],
  write: writeStore,
});

function save() {
  const changed = SYNC.track();
  writeStore();
  if (changed) dispatchEvent(new Event("ceyice:changed"));
}

const Sync = createSync({
  app: "ceyice",
  file: "ceyice.json",
  accountKey: "ceyice.sync",
  changeEvent: "ceyice:changed",
  ...SYNC.adapter,
});

/* ---------- 成绩记录 ---------- */
function addRecord(tid, v, x) {
  const rec = { tid, v, d: new Date().toISOString(), x: x || null };
  store.history.unshift(rec);
  save(); // track() 会给新记录分配 _id
  return rec;
}
const recordsOf = (tid) => store.history.filter((r) => r.tid === tid);
const findRecord = (id) => store.history.find((r) => r._id === id);
function deleteRecord(id) {
  const i = store.history.findIndex((r) => r._id === id);
  if (i >= 0) { store.history.splice(i, 1); save(); }
}
