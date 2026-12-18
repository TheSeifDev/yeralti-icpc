import os, json, uuid, subprocess, requests
import re
from pathlib import Path
from flask import Flask, render_template_string, request, jsonify, session
from openai import OpenAI
from werkzeug.utils import secure_filename

app = Flask(__name__)
app.secret_key = os.environ.get("FLASK_SECRET_KEY", os.urandom(24).hex())
app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"

from security_f2 import verify_credentials, current_user, require_auth, requireRole, rate_limit

@app.route("/api/login", methods=["POST"])
@rate_limit(limit=8, window_sec=60, scope="login")
def api_login():
    data = request.get_json(silent=True) or {}
    user = verify_credentials(data.get("username", ""), data.get("password", ""))
    if not user:
        return jsonify({"error": "Invalid credentials", "code": "INVALID_CREDENTIALS"}), 401
    session["user"] = user
    return jsonify({"ok": True, "user": user}), 200

@app.route("/api/logout", methods=["POST"])
def api_logout():
    session.pop("user", None)
    return jsonify({"ok": True}), 200

@app.route("/api/me", methods=["GET"])
def api_me():
    user = current_user()
    if not user:
        return jsonify({"authenticated": False, "user": None}), 401
    return jsonify({"authenticated": True, "user": user}), 200
app.config['UPLOAD_FOLDER'] = 'uploads'
os.makedirs('uploads', exist_ok=True)
os.makedirs('chats', exist_ok=True)

ABLITERATOR_API_KEY = os.environ.get("ABLITERATOR_API_KEY", "").strip()
client = (
    OpenAI(base_url="https://abliterator.ai/v1", api_key=ABLITERATOR_API_KEY)
    if ABLITERATOR_API_KEY
    else None
)


def get_ai_client():
    """Create an actionable error only when an AI route needs a missing key."""
    if client is None:
        raise RuntimeError("ABLITERATOR_API_KEY is not configured")
    return client

SERPAPI_KEY = os.environ.get("SERPAPI_API_KEY", "").strip()
N8N_WEBHOOK_URL = os.environ.get("N8N_WEBHOOK_URL", "").strip()

# مسار المشروع الوحيد المسموح للـ AI التحكم فيه ورفعه على GitHub
REPO_PATH = os.path.abspath(os.environ.get("GIT_REPO_PATH", os.getcwd()))

def serpapi_search(query: str, num_results: int = 4):
    if not SERPAPI_KEY:
        return [], "SERPAPI_API_KEY غير مضبوط في البيئة."
    try:
        r = requests.get(
            "https://serpapi.com/search",
            params={"engine": "google", "q": query.strip(), "api_key": SERPAPI_KEY, "num": num_results},
            timeout=15
        )
        if r.status_code == 401:
            return [], "مفتاح SERPAPI_API_KEY غير صالح أو منتهي (401). حدّثه في .env ثم أعد التشغيل."
        data = r.json()
        if "error" in data:
            return [], f"خطأ من SerpApi: {data['error']}"
        results = []
        for item in data.get("organic_results", [])[:num_results]:
            results.append({
                "title": item.get("title", ""),
                "link": item.get("link", ""),
                "snippet": item.get("snippet", "")
            })
        return results, None
    except Exception as e:
        return [], f"تعذر الاتصال بـ SerpApi: {e}"

def trigger_n8n(payload: dict):
    if not N8N_WEBHOOK_URL:
        return False, "N8N_WEBHOOK_URL غير مضبوط."
    secret = os.environ.get("N8N_WEBHOOK_SECRET", "").strip()
    is_prod = os.environ.get("FLASK_ENV", "").strip().lower() == "production" or os.environ.get("PRODUCTION", "").strip().lower() in ("1", "true", "yes", "on")
    try:
        if secret:
            from security_f4 import build_signed_n8n_request
            body, headers = build_signed_n8n_request(payload, secret=secret)
            r = requests.post(N8N_WEBHOOK_URL, data=body, headers=headers, timeout=10)
        elif is_prod:
            return False, "N8N_WEBHOOK_SECRET مطلوب في وضع الإنتاج."
        else:
            r = requests.post(N8N_WEBHOOK_URL, json=payload, timeout=10)
        return r.ok, f"تم الإرسال إلى n8n (الحالة: {r.status_code})"
    except Exception as e:
        return False, f"فشل الإرسال إلى n8n: {e}"

def ensure_gitignore():
    ignore_path = os.path.join(REPO_PATH, ".gitignore")
    must_ignore = ["venv/", "chats/", "uploads/", ".env", "start.sh", "app_backup.py", "__pycache__/"]
    existing = ""
    if os.path.exists(ignore_path):
        with open(ignore_path, "r", encoding="utf-8") as f:
            existing = f.read()
    lines = [x.strip() for x in existing.splitlines()]
    added = False
    for item in must_ignore:
        if item not in lines:
            existing += ("\n" if existing and not existing.endswith("\n") else "") + item + "\n"
            added = True
    if added or not os.path.exists(ignore_path):
        with open(ignore_path, "w", encoding="utf-8") as f:
            f.write(existing)

def git_push_project(commit_msg: str = "Update Yeraltı-Icpc"):
    if not os.path.isdir(os.path.join(REPO_PATH, ".git")):
        return False, f"المسار {REPO_PATH} ليس مستودع Git بعد. شغّلي git init وربط الـ origin أولاً."
    allowed_repo = "https://github.com/TheSeifDev/yeralti-icpc"
    remotes_out = ""
    try:
        remotes_out = subprocess.check_output(["git", "-C", REPO_PATH, "remote", "-v"], text=True, stderr=subprocess.STDOUT)
    except Exception as e:
        return False, f"تعذر التحقق من remotes: {e}"
    if "TheSeifDev/yeralti-icpc" not in remotes_out:
        return False, f"الرفع مسموح فقط على {allowed_repo}."
    ensure_gitignore()
    cmds = [
        ["git", "add", "."],
        ["git", "commit", "-m", commit_msg.strip() or "Update Yeraltı-Icpc"],
        ["git", "push", "upstream", "HEAD:cyber"]
    ]
    out = []
    for cmd in cmds:
        r = subprocess.run(cmd, cwd=REPO_PATH, capture_output=True, text=True, timeout=30)
        msg = (r.stdout or "").strip() or (r.stderr or "").strip()
        out.append(f"$ {' '.join(cmd)}\n{msg}")
        if r.returncode != 0 and "nothing to commit" not in msg.lower():
            return False, "\n\n".join(out)
    return True, "\n\n".join(out)

HTML = """
<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>Yeraltı-Icpc Studio</title>
<style>
:root{
  --bg:#090712; --sidebar:#120e24; --surface:#1a1433; --card:#231b45;
  --accent:#7c3aed; --accent-soft:#9f67ff; --text:#f6f3ff; --sub:#b8a5f0;
  --border:rgba(159,103,255,0.22); --glow:0 10px 30px rgba(124,58,237,0.18);
}
*{box-sizing:border-box}
body{
  margin:0; font-family:'Segoe UI',Tahoma,Arial,sans-serif; display:flex; height:100vh;
  background:radial-gradient(circle at 85% 0%, #2d1659 0%, var(--bg) 52%);
  color:var(--text);
}
.sidebar{
  width:290px; background:rgba(18,14,36,0.95); border-left:1px solid var(--border);
  padding:16px; display:flex; flex-direction:column; gap:12px;
}
.brand{display:flex; justify-content:space-between; align-items:center; font-size:18px; font-weight:700; letter-spacing:0.3px}
.pill{
  font-size:11px; padding:4px 10px; border-radius:999px;
  background:linear-gradient(135deg,rgba(124,58,237,0.35),rgba(159,103,255,0.18));
  border:1px solid var(--border); color:#ede9fe;
}
.new-btn{
  width:100%; padding:12px; border:none; border-radius:12px; cursor:pointer; font-weight:700; color:#fff;
  background:linear-gradient(135deg,var(--accent),var(--accent-soft)); box-shadow:var(--glow);
}
.new-btn:hover{filter:brightness(1.08)}
.hint-box{
  font-size:11.5px; color:var(--sub); background:rgba(35,27,69,0.65);
  border:1px solid var(--border); border-radius:11px; padding:10px; line-height:1.6;
}
.chat-list{flex:1; overflow-y:auto; display:flex; flex-direction:column; gap:8px}
.chat-item{
  padding:10px 12px; background:var(--card); border:1px solid transparent; border-radius:11px;
  cursor:pointer; font-size:13px; display:flex; justify-content:space-between; align-items:center; gap:8px;
  transition:0.15s ease;
}
.chat-item:hover,.chat-item.active{border-color:var(--accent-soft); background:#2d2259}
.del-btn{background:none; border:none; color:#fca5a5; cursor:pointer; font-size:13px; padding:2px 6px; border-radius:6px}
.del-btn:hover{background:rgba(248,113,113,0.16)}
.main{flex:1; display:flex; flex-direction:column; min-width:0}
.header{
  padding:12px 20px; background:rgba(26,20,51,0.88); backdrop-filter:blur(8px);
  border-bottom:1px solid var(--border); display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;
}
.controls{display:flex; gap:8px; align-items:center; flex-wrap:wrap}
select{
  padding:8px 12px; border-radius:10px; background:var(--card); color:#fff;
  border:1px solid var(--border); outline:none; cursor:pointer;
}
.status-bar{
  padding:7px 20px; font-size:12px; color:var(--sub);
  background:rgba(12,9,24,0.75); border-bottom:1px solid var(--border);
  display:flex; gap:16px; flex-wrap:wrap;
}
.messages{flex:1; overflow-y:auto; padding:22px; display:flex; flex-direction:column; gap:14px}
.msg{
  padding:14px 17px; border-radius:16px; max-width:86%; white-space:pre-wrap;
  word-break:break-word; line-height:1.6; border:1px solid var(--border);
}
.user{
  background:linear-gradient(135deg,#6d28d9,#8b5cf6); margin-right:auto; color:#fff;
  border-bottom-right-radius:4px; box-shadow:var(--glow);
}
.ai{background:var(--card); margin-left:auto; border-bottom-left-radius:4px}
.sys{background:rgba(124,58,237,0.16); color:#f3e8ff; font-size:12.5px; margin:0 auto; max-width:95%}
.code-wrap{position:relative; margin:10px 0}
.copy-btn{
  position:absolute; top:8px; left:8px; padding:4px 10px; font-size:11px;
  background:#372869; color:#fff; border:1px solid var(--border); border-radius:7px; cursor:pointer; z-index:2;
}
pre{
  background:#07050f; padding:14px; padding-top:36px; border-radius:11px;
  overflow-x:auto; direction:ltr; text-align:left; border:1px solid var(--border); margin:0;
}
.input-box{
  display:flex; padding:13px 18px; background:rgba(18,14,36,0.95);
  border-top:1px solid var(--border); gap:8px; align-items:center; flex-wrap:wrap;
}
.input-box input[type=text]{
  flex:1; min-width:210px; padding:12px 14px; border-radius:11px;
  border:1px solid var(--border); background:#0c0918; color:#fff; outline:none;
}
.input-box input[type=text]:focus{border-color:var(--accent-soft)}
.btn{
  padding:11px 15px; background:linear-gradient(135deg,var(--accent),var(--accent-soft));
  color:#fff; border:none; border-radius:11px; cursor:pointer; font-size:13px; font-weight:700;
}
.btn:hover{filter:brightness(1.08)}
.btn-sec{background:var(--card); border:1px solid var(--border); font-weight:600}
.btn-sec:hover{background:#2d2259}
.preview{width:100%; height:350px; background:#fff; border-radius:11px; border:1px solid var(--border); margin-top:8px}
</style></head>
<body>
<div class="sidebar">
  <div class="brand"><span>Yeraltı-Icpc</span><span class="pill">CLI + GUI</span></div>
  <button class="new-btn" onclick="newChat()">+ محادثة جديدة</button>
  <div class="hint-box">
    <b>أوامر سريعة:</b><br>
    • <code>/search كلمة</code> بحث SerpApi<br>
    • <code>/judge كود</code> مراجعة وتحكيم<br>
    • <code>/check كلمة</code> فحص تشابه خارجي<br>
    • <code>/n8n</code> إرسال آخر رد لـ n8n<br>
    • <code>ارفع</code> رفع المشروع المحدد لـ GitHub
  </div>
  <div class="chat-list" id="chatList"></div>
</div>
<div class="main">
  <div class="header">
    <b id="chatTitle">Yeraltı-Icpc Studio</b>
    <div class="controls">
      <select id="mode">
        <option value="general">💬 مساعد عام / توليد</option>
        <option value="judge">⚖️ وضع Judge & Complexity</option>
        <option value="plagiarism">🕵️ فحص تشابه / بحث خارجي</option>
      </select>
      <select id="model">
        <option value="kimi-k3.1-pro-abliterated">Kimi Pro - تحليل أعمق</option>
        <option value="deepseek-v4.1-flash-abliterated">DeepSeek Flash - أسرع</option>
      </select>
    </div>
  </div>
  <div class="status-bar" id="statusBar">جاري فحص حالة الأدوات...</div>
  <div class="messages" id="messages"></div>
  <div class="input-box">
    <label class="btn btn-sec">📎 ملف<input type="file" id="file" hidden onchange="uploadFile()"></label>
    <button class="btn btn-sec" onclick="searchSerpApi()">🔍 بحث</button>
    <button class="btn btn-sec" onclick="sendToN8n()">⚡ n8n</button>
    <button class="btn btn-sec" onclick="pushGitHub()">⬆️ ارفع</button>
    <input type="text" id="inp" placeholder="اكتبي رسالتك أو أمر مثل (/search icpc) أو (ارفع)..." onkeypress="if(event.key==='Enter') send()">
    <button class="btn" onclick="send()">إرسال</button>
  </div>
</div>
<script>
let currentId=null, uploadedText="", lastReply="";

async function loadStatus(){
  let r=await fetch('/api/status'); let s=await r.json();
  document.getElementById('statusBar').innerHTML =
    `<span>Abliterator: <b>${s.abliterator ? 'جاهز' : 'ينقصه مفتاح'}</b></span>` +
    `<span>SerpApi: <b>${s.serpapi ? 'جاهز' : 'ينقصه مفتاح'}</b></span>` +
    `<span>n8n: <b>${s.n8n ? 'مربوط' : 'غير مضبوط'}</b></span>` +
    `<span>Project Only: <b>${s.repo}</b></span>`;
}

async function loadChats(){
  let r=await fetch('/api/chats'); let d=await r.json();
  let l=document.getElementById('chatList'); l.innerHTML='';
  d.forEach(c=>{
    let div=document.createElement('div');
    div.className='chat-item'+(c.id===currentId?' active':'');
    let span=document.createElement('span');
    span.innerText=c.title; span.style.flex='1'; span.onclick=()=>openChat(c.id);
    let del=document.createElement('button');
    del.className='del-btn'; del.innerText='✕'; del.title='حذف';
    del.onclick=(e)=>{e.stopPropagation(); deleteChat(c.id);};
    div.appendChild(span); div.appendChild(del); l.appendChild(div);
  });
  if(!currentId && d.length>0) openChat(d[0].id);
}

async function newChat(){
  let r=await fetch('/api/new',{method:'POST'}); let d=await r.json();
  currentId=d.id; document.getElementById('chatTitle').innerText='محادثة جديدة';
  await loadChats(); render([]);
}

async function deleteChat(id){
  await fetch('/api/chat/'+id,{method:'DELETE'});
  if(currentId===id) currentId=null;
  await loadChats();
  if(!currentId) render([]);
}

async function openChat(id){
  currentId=id; let r=await fetch('/api/chat/'+id); let d=await r.json();
  document.getElementById('chatTitle').innerText=d.title;
  render(d.messages); loadChats();
}

function escapeHtml(s){ return (s||'').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

function copyCode(btn){
  let code = decodeURIComponent(btn.dataset.code);
  navigator.clipboard.writeText(code);
  let old = btn.innerText; btn.innerText='تم النسخ ✓';
  setTimeout(()=>btn.innerText=old, 1200);
}

function formatText(t){
  let html = escapeHtml(t);
  html = html.replace(/```([\\s\\S]*?)```/g, (m,code)=>{
    let clean = code.replace(/&lt;/g,'<').replace(/&gt;/g,'>');
    let enc = encodeURIComponent(clean);
    let previewBtn = clean.toLowerCase().includes('<html')
      ? `<button onclick="runPreview(this)" data-code="${enc}" class="btn" style="margin:6px 0">▶ Run / Preview الموقع</button><iframe class="preview" style="display:none"></iframe>`
      : '';
    return `<div class="code-wrap"><button class="copy-btn" data-code="${enc}" onclick="copyCode(this)">نسخ</button><pre>${code}</pre></div>${previewBtn}`;
  });
  return html;
}

function runPreview(btn){
  let code = decodeURIComponent(btn.dataset.code);
  let iframe = btn.nextElementSibling;
  iframe.setAttribute('sandbox', 'allow-scripts');
  iframe.style.display='block';
  iframe.srcdoc = code;
}

function render(msgs){
  let box=document.getElementById('messages'); box.innerHTML='';
  msgs.forEach(m=>{
    if(m.role==='assistant') lastReply = m.content;
    let div=document.createElement('div');
    div.className='msg '+(m.role==='user'?'user':(m.role==='system_note'?'sys':'ai'));
    div.innerHTML = m.role==='user' ? escapeHtml(m.content) : formatText(m.content);
    box.appendChild(div);
  });
  box.scrollTop=box.scrollHeight;
}

async function uploadFile(){
  let f=document.getElementById('file').files[0]; if(!f) return;
  let fd=new FormData(); fd.append('file',f);
  let r=await fetch('/api/upload',{method:'POST',body:fd}); let d=await r.json();
  uploadedText=d.content;
  alert('تم رفع الملف: '+f.name+' - اكتبي سؤالك الآن.');
}

async function searchSerpApi(){
  let inp=document.getElementById('inp'); let q=inp.value.trim();
  if(!q){ alert('اكتبي كلمة البحث أولاً.'); return; }
  if(!currentId) await newChat();
  let mode=document.getElementById('mode').value;
  let model=document.getElementById('model').value;
  inp.value='';
  let r=await fetch('/api/search_and_ask',{
    method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({id:currentId,query:q,mode:mode,model:model})
  });
  let d=await r.json();
  document.getElementById('chatTitle').innerText=d.title;
  render(d.messages); loadChats();
}

async function sendToN8n(){
  if(!currentId){ alert('افتحي محادثة أولاً.'); return; }
  let r=await fetch('/api/n8n',{
    method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({id:currentId,last_reply:lastReply})
  });
  let d=await r.json(); alert(d.message);
}

async function pushGitHub(){
  let msg = prompt('رسالة الـ Commit:', 'Update Yeraltı-Icpc');
  if(msg === null) return;
  let r=await fetch('/api/git/push',{
    method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({message:msg})
  });
  let d=await r.json();
  alert((d.ok ? 'تم الرفع بنجاح!\\n' : 'حصل خطأ:\\n') + d.log);
}

async function send(){
  let inp=document.getElementById('inp'); let text=inp.value;
  if(!text && !uploadedText) return;
  if(!currentId) await newChat();
  let full = uploadedText ? text + "\\n\\n[محتوى الملف المرفوع]:\\n" + uploadedText : text;
  uploadedText=""; inp.value='';
  let mode=document.getElementById('mode').value;
  let model=document.getElementById('model').value;
  let r=await fetch('/api/send',{
    method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({id:currentId,msg:full,display:text||"تحليل ملف مرفوع",mode:mode,model:model})
  });
  let d=await r.json();
  document.getElementById('chatTitle').innerText=d.title;
  render(d.messages); loadChats();
}

loadStatus();
loadChats();
</script></body></html>
"""

def system_prompt_for_mode(mode: str) -> str:
    base = (
        "You are a structured, practical AI assistant for the Yeraltı-Icpc hackathon project. "
        "Always reply in clean Arabic with short headings, bullet points, and concise code blocks. "
        "When the user asks to build a website, landing page, or web UI, return a complete, self-contained "
        "single HTML file (with embedded CSS and safe JS) inside a ```html fenced code block, "
        "without using parent-frame access or external unsafe scripts."
    )
    if mode == "judge":
        return base + " Act as a competitive programming Judge: evaluate correctness, edge cases, time/space complexity, and suggest test cases."
    if mode == "plagiarism":
        return base + " Focus on comparing problem/code patterns against external search results and similarity risks."
    return base

_CHAT_ID_RE = re.compile(r"^[0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){0,4}[0-9a-fA-F]{0,12}$")
_CHATS_DIR = Path("chats").resolve()

def _resolve_chat_path(cid: str) -> Path:
    cid_str = str(cid or "").strip()
    if not cid_str or len(cid_str) > 36 or not _CHAT_ID_RE.match(cid_str):
        raise ValueError("Invalid chat id")
    _CHATS_DIR.mkdir(parents=True, exist_ok=True)
    target = (_CHATS_DIR / f"{cid_str}.json").resolve()
    if os.path.commonpath([str(_CHATS_DIR), str(target)]) != str(_CHATS_DIR) or target.parent != _CHATS_DIR:
        raise ValueError("Chat path escapes chats directory")
    return target

def load_chat(cid):
    p = _resolve_chat_path(cid)
    if p.exists():
        with open(p, encoding="utf-8") as f:
            return json.load(f)
    return {"id": str(cid).strip(), "title": "محادثة جديدة", "messages": []}

def save_chat(c):
    p = _resolve_chat_path(c["id"])
    with open(p, "w", encoding="utf-8") as f:
        json.dump(c, f, ensure_ascii=False, indent=2)


def inspect_github_branches(fetch_remote: bool = False):
    repo = Path(REPO_PATH)
    if not (repo / ".git").exists():
        return {"ok": False, "error": "المستودع غير مهيأ بـ Git", "branches": []}
    try:
        if fetch_remote:
            subprocess.run(["git", "-C", str(repo), "fetch", "--all", "--prune"], timeout=15, check=False, capture_output=True)
        remotes = subprocess.check_output(["git", "-C", str(repo), "remote", "-v"], text=True, stderr=subprocess.STDOUT)
        branches_raw = subprocess.check_output(["git", "-C", str(repo), "branch", "-a", "--format=%(refname:short)"], text=True, stderr=subprocess.STDOUT)
        branches = [b.strip() for b in branches_raw.splitlines() if b.strip()]
        has_upstream = "TheSeifDev/yeralti-icpc" in remotes
        return {
            "ok": has_upstream,
            "upstream_matched": has_upstream,
            "current_branch": subprocess.check_output(["git", "-C", str(repo), "rev-parse", "--abbrev-ref", "HEAD"], text=True).strip(),
            "branches": branches,
        }
    except Exception as e:
        return {"ok": False, "error": str(e), "branches": []}

@app.route("/api/github-check")
def api_github_check():
    fetch = request.args.get("fetch", "0") in ("1", "true", "yes")
    return jsonify(inspect_github_branches(fetch_remote=fetch))

@app.route("/api/status")
def status():
    return jsonify({
        "abliterator": bool(os.environ.get("ABLITERATOR_API_KEY", "").strip()),
        "serpapi": bool(os.environ.get("SERPAPI_API_KEY", "").strip()),
        "n8n": bool(os.environ.get("N8N_WEBHOOK_URL", "").strip()),
        "repo": REPO_PATH
    })

@app.route("/")
def index(): return render_template_string(HTML)

@app.route("/api/chats")
def list_chats():
    out=[]
    for fn in sorted(os.listdir("chats"),reverse=True):
        if fn.endswith(".json"):
            c=load_chat(fn[:-5]); out.append({"id":c["id"],"title":c["title"]})
    return jsonify(out)

@app.route("/api/new",methods=["POST"])
def new_chat():
    cid=str(uuid.uuid4())[:8]; c={"id":cid,"title":"محادثة جديدة","messages":[]}; save_chat(c); return jsonify({"id":cid})

@app.route("/api/chat/<cid>", methods=["GET", "DELETE"])
def chat_item(cid):
    try:
        p = _resolve_chat_path(cid)
    except ValueError:
        return jsonify({"error": "Invalid chat id"}), 400
    if request.method == "DELETE":
        if p.exists():
            p.unlink()
        return jsonify({"ok": True})
    return jsonify(load_chat(cid))

from zip_validator_f3 import validate_zip_and_reference


ALLOWED_UPLOAD_EXTS = {".py", ".cpp", ".c", ".h", ".js", ".html", ".css", ".txt", ".md", ".json", ".pdf", ".png", ".jpg", ".jpeg"}

@app.route("/api/upload-file", methods=["POST"])
def upload_file_for_ai():
    if "file" not in request.files:
        return jsonify({"ok": False, "error": "لم يتم إرسال ملف."}), 400
    f = request.files["file"]
    if not f or not f.filename:
        return jsonify({"ok": False, "error": "اسم الملف غير صالح."}), 400
    safe_name = secure_filename(f.filename)
    ext = Path(safe_name).suffix.lower()
    if ext not in ALLOWED_UPLOAD_EXTS:
        return jsonify({"ok": False, "error": f"امتداد {ext} غير مسموح."}), 400
    upload_dir = Path("uploads").resolve()
    upload_dir.mkdir(parents=True, exist_ok=True)
    dest = (upload_dir / f"{uuid.uuid4().hex[:8]}_{safe_name}").resolve()
    if os.path.commonpath([str(upload_dir), str(dest)]) != str(upload_dir):
        return jsonify({"ok": False, "error": "مسار غير مسموح."}), 400
    f.save(str(dest))
    size_kb = round(dest.stat().st_size / 1024, 2)
    preview = ""
    if ext in {".py", ".cpp", ".c", ".h", ".js", ".html", ".css", ".txt", ".md", ".json"}:
        preview = dest.read_text(encoding="utf-8", errors="replace")[:4000]
    return jsonify({"ok": True, "filename": dest.name, "size_kb": size_kb, "preview": preview})

@app.route("/api/upload-zip", methods=["POST"])
@require_auth
def upload_zip():
    f = request.files.get("file")
    if not f or not f.filename:
        return jsonify({"error": "ZIP file is required", "code": "MISSING_FILE"}), 400
    if not f.filename.lower().endswith(".zip"):
        return jsonify({"error": "Only .zip files are allowed", "code": "INVALID_EXTENSION"}), 400
    zip_bytes = f.read()
    extract_dest = os.path.join(app.config["UPLOAD_FOLDER"], "zip_pkgs", str(uuid.uuid4()))
    result = validate_zip_and_reference(zip_bytes, extract_dest)
    if not result.get("ok"):
        return jsonify(result), 400
    return jsonify({"ok": True, "package": result}), 200

@app.route("/api/upload",methods=["POST"])
@require_auth
def upload():
    f=request.files['file']; fn=secure_filename(f.filename); path=os.path.join('uploads',fn); f.save(path)
    try:
        with open(path,encoding="utf-8",errors="ignore") as file: content=file.read()[:8000]
    except: content="ملف مرفوع: "+fn
    return jsonify({"content":content})

@app.route("/api/search_and_ask",methods=["POST"])
def search_and_ask():
    d=request.json; chat=load_chat(d["id"]); q=d.get("query","").strip()
    mode=d.get("mode","general"); model=d.get("model","kimi-k3.1-pro-abliterated")
    if not chat["messages"]: chat["title"]=f"بحث: {q[:22]}"
    chat["messages"].append({"role":"user","content":f"🔍 بحث SerpApi: {q}"})

    results, err = serpapi_search(q, num_results=4)
    if err:
        chat["messages"].append({"role":"system_note","content":err})
        save_chat(chat); return jsonify(chat)

    formatted_res = "\n".join([f"- {x['title']} ({x['link']}): {x['snippet']}" for x in results])
    prompt_with_ctx = f"استعلام البحث: {q}\n\nنتائج البحث من SerpApi:\n{formatted_res}\n\nلخّص النتائج واستخرج المفيد لمشروع Yeraltı-Icpc."
    msgs = [{"role":"system","content":system_prompt_for_mode(mode)}] + [
        {"role": m["role"], "content": m["content"]} for m in chat["messages"] if m["role"] in ("user","assistant")
    ]
    msgs[-1] = {"role":"user","content":prompt_with_ctx}

    resp = get_ai_client().chat.completions.create(model=model, messages=msgs)
    reply = f"نتائج البحث:\n{formatted_res}\n\n---\nتحليل النموذج:\n{resp.choices[0].message.content}"
    chat["messages"].append({"role":"assistant","content":reply})
    save_chat(chat); return jsonify(chat)

@app.route("/api/n8n",methods=["POST"])
@require_auth
def send_n8n():
    d=request.json
    ok, msg = trigger_n8n({"chat_id": d.get("id"), "last_reply": d.get("last_reply","")})
    return jsonify({"ok": ok, "message": msg})

@app.route("/api/git/push",methods=["POST"])
@requireRole("admin")
def api_git_push():
    d = request.json or {}
    msg = d.get("message", "Update Yeraltı-Icpc")
    ok, log = git_push_project(msg)
    return jsonify({"ok": ok, "repo": REPO_PATH, "log": log})

@app.route("/api/send",methods=["POST"])
def send():
    d=request.json; chat=load_chat(d["id"]); mode=d.get("mode","general")
    model=d.get("model","kimi-k3.1-pro-abliterated")
    display_text = (d.get("display") or d["msg"]).strip()
    if not chat["messages"]: chat["title"]=display_text[:30] or "محادثة جديدة"
    chat["messages"].append({"role":"user","content":display_text})

    low = display_text.lower()

    # أمر الرفع على GitHub في المشروع المحدد فقط
    if low in ("ارفع", "ارفع على جيت هاب", "ارفع المشروع", "/push", "push", "git push"):
        ok, log = git_push_project(f"AI push: {chat['title']}")
        prefix = "✅ تم رفع المشروع على GitHub بنجاح!" if ok else "⚠️ تعذر الرفع على GitHub:"
        reply = f"{prefix}\nالمسار المسموح فقط: {REPO_PATH}\n\n{log}"
        chat["messages"].append({"role":"assistant","content":reply})
        save_chat(chat); return jsonify(chat)

    # أمر فحص الحالة السريع (أسلوب CLI)
    if low == "/status":
        reply = (
            f"Abliterator: {'OK' if os.environ.get('ABLITERATOR_API_KEY') else 'Missing'}\n"
            f"SerpApi: {'OK' if SERPAPI_KEY else 'Missing'}\n"
            f"n8n Webhook: {'OK' if N8N_WEBHOOK_URL else 'Missing'}\n"
            f"Project Only: {REPO_PATH}"
        )
        chat["messages"].append({"role":"assistant","content":reply})
        save_chat(chat); return jsonify(chat)

    # أمر إرسال آخر رد لـ n8n
    if low == "/n8n":
        last_ai = next((m["content"] for m in reversed(chat["messages"][:-1]) if m["role"] == "assistant"), "")
        ok, msg = trigger_n8n({"chat_id": chat["id"], "last_reply": last_ai})
        chat["messages"].append({"role":"assistant","content":msg})
        save_chat(chat); return jsonify(chat)

    # أوامر البحث والفحص الخارجي عبر SerpApi
    if low.startswith("/search ") or low.startswith("/check "):
        is_check = low.startswith("/check ")
        q = display_text.split(" ", 1)[1].strip()
        results, err = serpapi_search(q, num_results=4)
        if err:
            chat["messages"].append({"role":"system_note","content":err})
            save_chat(chat); return jsonify(chat)
        formatted_res = "\n".join([f"- {x['title']} ({x['link']}): {x['snippet']}" for x in results])
        cur_mode = "plagiarism" if is_check else mode
        prompt_with_ctx = f"استعلام البحث: {q}\n\nنتائج البحث من SerpApi:\n{formatted_res}\n\nلخّص النتائج واستخرج المفيد لمشروع Yeraltı-Icpc."
        msgs = [{"role":"system","content":system_prompt_for_mode(cur_mode)}] + [
            {"role":m["role"],"content":m["content"]} for m in chat["messages"] if m["role"] in ("user","assistant")
        ]
        msgs[-1] = {"role":"user","content":prompt_with_ctx}
        resp = get_ai_client().chat.completions.create(model=model, messages=msgs)
        reply = f"نتائج البحث:\n{formatted_res}\n\n---\nتحليل النموذج:\n{resp.choices[0].message.content}"
        chat["messages"].append({"role":"assistant","content":reply})
        save_chat(chat); return jsonify(chat)

    # أمر وضع الـ Judge السريع
    cur_mode = mode
    user_payload = d["msg"]
    if low.startswith("/judge "):
        cur_mode = "judge"
        user_payload = display_text.split(" ", 1)[1].strip()

    msgs=[{"role":"system","content":system_prompt_for_mode(cur_mode)}] + [
        {"role":m["role"],"content":m["content"]} for m in chat["messages"] if m["role"] in ("user","assistant")
    ]
    msgs[-1]={"role":"user","content":user_payload}
    resp=get_ai_client().chat.completions.create(model=model,messages=msgs)
    reply=resp.choices[0].message.content
    chat["messages"].append({"role":"assistant","content":reply}); save_chat(chat); return jsonify(chat)

if __name__ == "__main__":
    debug_enabled = os.environ.get("FLASK_DEBUG", "0").strip().lower() in ("1", "true", "yes")
    app.run(debug=debug_enabled, port=5000)

@app.before_request
def _f5_csrf_guard():
    if request.path.startswith("/api/"):
        ok, reason = check_csrf_protection(request)
        if not ok:
            return jsonify({"error": reason, "code": "CSRF_ORIGIN_MISMATCH"}), 403


@app.after_request
def _f4_security_headers(resp):
    return apply_security_headers(resp)
