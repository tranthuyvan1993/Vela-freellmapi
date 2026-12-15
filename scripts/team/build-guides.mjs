import fs from 'node:fs';
import path from 'node:path';
import { ROOT, OUTPUT_TOKENS } from './core.mjs';

const css = `
:root{color-scheme:light;--ink:#182e38;--muted:#536a73;--line:#dbe5e5;--teal:#08685d;--paper:#f5f8f7;--mono:ui-monospace,SFMono-Regular,Consolas,monospace}
*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.65 system-ui,-apple-system,Segoe UI,sans-serif}a{color:var(--teal);text-underline-offset:3px}
.wrap{width:min(1060px,100%);margin:auto;padding:0 24px}.top{display:flex;justify-content:space-between;align-items:center;gap:18px;padding-top:24px;padding-bottom:24px;border-bottom:1px solid var(--line)}.brand{font-weight:750;letter-spacing:-.4px}.switch{display:flex;gap:6px}.switch a{padding:6px 14px;border-radius:30px;text-decoration:none;font-size:14px}.switch [aria-current]{background:var(--ink);color:white}
header{padding:48px 0 34px}.eyebrow{font-size:12px;text-transform:uppercase;letter-spacing:2px;font-weight:750;color:var(--teal)}h1{font-size:clamp(32px,5vw,54px);line-height:1.13;letter-spacing:-1.8px;margin:14px 0 16px;max-width:820px}header p{color:var(--muted);max-width:670px;margin:0}.meta{display:flex;flex-wrap:wrap;gap:8px;margin-top:22px}.meta span{font-size:12px;border:1px solid var(--line);padding:4px 10px;border-radius:99px;background:white}
.grid{display:grid;grid-template-columns:minmax(0,1fr) 290px;gap:24px;align-items:start}.steps{counter-reset:step;min-width:0}.step{background:white;border:1px solid var(--line);border-radius:16px;padding:24px;margin-bottom:16px;min-width:0}.heading{display:flex;align-items:center;gap:12px;margin-bottom:14px}.heading:before{counter-increment:step;content:counter(step);display:grid;place-items:center;flex-shrink:0;width:32px;height:32px;background:#e0f1ec;color:var(--teal);border-radius:50%;font-weight:800}h2{font-size:19px;line-height:1.3;margin:0}p{margin:10px 0}ul{padding-left:20px;margin:10px 0}li{margin:7px 0}code{font: .9em var(--mono);overflow-wrap:anywhere;background:#edf3f1;border-radius:4px;padding:2px 5px}.command{margin:14px 0;border:1px solid #263f48;border-radius:10px;overflow:hidden;background:#162c35;color:#ecf5f3;min-width:0}.bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 12px;border-bottom:1px solid #34505a;font-size:12px;color:#b7d0d0}.copy{border:1px solid #779b9b;border-radius:5px;background:transparent;color:white;padding:4px 10px;font:inherit;cursor:pointer;min-height:32px}.copy:hover{background:#294950}pre{margin:0;padding:16px;overflow:auto;max-width:100%;line-height:1.6}pre code{background:none;padding:0;font-size:13px;overflow-wrap:normal}
.benefits{margin:0 0 24px;padding:24px;border:1px solid var(--line);border-radius:16px;background:white}.benefits>p{color:var(--muted);font-size:14px}.benefit-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:18px;list-style:none;padding:0;margin:20px 0}.benefit-list li{margin:0;min-width:0;font-size:14px;color:var(--muted)}.benefit-list strong{display:block;color:var(--teal);font-size:15px;margin-bottom:5px}.benefits small{margin-bottom:0}
.providers{border-top:1px solid var(--line);margin-top:22px;padding-top:20px;font-size:14px}.providers h3{font-size:17px;line-height:1.4;margin:0 0 8px}.provider-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:12px;list-style:none;padding:0;margin:16px 0}.provider-list li{margin:0;padding:14px;background:var(--paper);border-radius:10px;min-width:0}.provider-list strong{display:block;margin-bottom:4px}.providers details{font-size:14px}.providers details ul{padding-bottom:8px}.providers p{color:var(--muted)}
label{display:block;font-size:13px;font-weight:650;margin:14px 0 5px}input{width:100%;min-width:0;padding:11px 12px;border:1px solid #b7cccc;border-radius:8px;font:inherit;font-size:14px}small{display:block;font-size:12px;color:var(--muted);margin:6px 0}.note{font-size:14px;padding:12px 14px;border-left:3px solid #92bdb1;background:#f0f7f4;border-radius:0 8px 8px 0}.aside{position:sticky;top:24px;background:#e8f0ed;border-radius:16px;padding:24px}.aside h2{margin-bottom:16px}.aside p{font-size:14px}.aside .large{font:600 24px var(--mono);letter-spacing:-.5px;margin:18px 0}.aside hr{border:0;border-top:1px solid #ccdcd5;margin:20px 0}.faq{margin:32px 0}.faq h2{margin-bottom:14px}details{background:white;border:1px solid var(--line);border-radius:10px;margin:10px 0;padding:0 18px}summary{padding:14px 0;cursor:pointer;font-weight:650}details p{padding-bottom:10px;color:var(--muted);font-size:14px}footer{border-top:1px solid var(--line);padding:22px 0 34px;font-size:12px;color:var(--muted)}:focus-visible{outline:3px solid #e7a638;outline-offset:3px}.status{min-height:22px;font-size:12px;color:var(--teal)}
@media(max-width:780px){.grid{grid-template-columns:minmax(0,1fr)}.aside{position:static}.wrap{padding:0 16px}.top{padding-top:18px;padding-bottom:18px}header{padding:32px 0 24px}.step{padding:20px}h1{letter-spacing:-1px}.switch a{padding:6px 10px}.brand{font-size:14px}}
@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto!important}}
@media print{body{background:white}.grid{display:block}.copy,.switch,input,label,#repo-help,.status{display:none}.step,details{break-inside:avoid}.aside{position:static}.command{background:#fff;color:#111;border-color:#aaa}.bar{color:#333}pre{white-space:pre-wrap}}
`;

const script = `
const repo = document.getElementById('repo-url');
const clone = document.getElementById('clone-command');
const status = document.getElementById('copy-status');
const repoHelp = document.getElementById('repo-help');
repo.addEventListener('input', () => {
  const value = repo.value.trim();
  const valid = /^https:\\/\\/github\\.com\\/[A-Za-z0-9_.-]+\\/[A-Za-z0-9_.-]+\\/?$/.test(value);
  clone.textContent = 'git clone ' + (valid ? value : 'URL_REPO_TEAM') + ' freellmapi\\ncd freellmapi';
  repo.setAttribute('aria-invalid', value && !valid ? 'true' : 'false');
  repoHelp.textContent = value && !valid ? 'Dùng URL HTTPS của repo GitHub, không kèm token.' : 'Dán URL repo do người chia sẻ cung cấp; không nhập API key.';
});
document.querySelectorAll('[data-copy]').forEach(button => {
  button.addEventListener('click', async () => {
    const code = document.getElementById(button.dataset.copy);
    if (code.id === 'clone-command' && code.textContent.includes('URL_REPO_TEAM')) {
      status.textContent = 'Nhập URL repo GitHub ở bước 2 trước khi sao chép.'; repo.focus(); return;
    }
    try {
      if (!navigator.clipboard?.writeText) throw new Error('clipboard unavailable');
      await navigator.clipboard.writeText(code.textContent);
      status.textContent = 'Đã sao chép. Dán vào Terminal của bạn.';
      button.textContent = 'Đã chép'; setTimeout(() => { button.textContent = 'Copy'; }, 1600);
    } catch {
      const range = document.createRange(); range.selectNodeContents(code);
      const selection = window.getSelection(); selection.removeAllRanges(); selection.addRange(range);
      status.textContent = 'Đã chọn lệnh. Nhấn Ctrl+C hoặc ⌘C để sao chép thủ công.';
    }
  });
});
`;

const escape = text => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const command = (id, text, label = 'Terminal') => `<div class="command"><div class="bar"><span>${label}</span><button type="button" class="copy" data-copy="${id}" aria-label="Sao chép ${label}">Copy</button></div><pre><code id="${id}">${escape(text)}</code></pre></div>`;

const providers = `
<div class="providers" id="free-api-keys" aria-labelledby="providers-title">
<h3 id="providers-title">API key miễn phí nên thử</h3>
<p>Bắt đầu với <strong>Groq</strong>; thêm <strong>Gemini hoặc OpenRouter</strong> để có tuyến dự phòng. Bấm tên bên dưới để tự tạo key, rồi thêm đúng provider trong <strong>Keys</strong>.</p>
<ul class="provider-list">
<li><strong><a href="https://console.groq.com/keys">Groq → tạo key</a></strong>Free Plan có quota theo model. Phù hợp cho lần thử đầu. <a href="https://console.groq.com/docs/rate-limits">Hạn mức</a>.</li>
<li><strong><a href="https://aistudio.google.com/apikey">Google AI Studio / Gemini → tạo key</a></strong>Chọn model có Free Tier; phụ thuộc khu vực và tài khoản. Không phải mọi Gemini đều miễn phí. <a href="https://ai.google.dev/gemini-api/docs/pricing">Bảng giá</a>.</li>
<li><strong><a href="https://openrouter.ai/keys">OpenRouter → tạo key</a></strong>Dùng model có hậu tố <code>:free</code>; quota dùng chung theo tài khoản. Các model khác có thể tính phí. <a href="https://openrouter.ai/docs/api-reference/limits">Hạn mức</a>.</li>
<li><strong><a href="https://dash.cloudflare.com/profile/api-tokens">Cloudflare Workers AI → tạo token</a></strong>Workers Free có quota hằng ngày cho model đủ điều kiện. Nhập dạng <code>account_id:api_token</code>, token cần quyền Workers AI. <a href="https://developers.cloudflare.com/workers-ai/get-started/rest-api/">Cách lấy</a> · <a href="https://developers.cloudflare.com/workers-ai/platform/pricing/">Hạn mức</a>.</li>
</ul>
<details><summary>Key dùng thử và các dịch vụ dễ nhầm là miễn phí</summary><ul>
<li><a href="https://dashboard.cohere.com/api-keys">Cohere</a>: chọn <strong>Trial key</strong> để thử nghiệm, giới hạn 1.000 lượt/tháng; Production key tính phí. <a href="https://docs.cohere.com/docs/rate-limits">Điều kiện</a>.</li>
<li><a href="https://cloud.cerebras.ai">Cerebras</a>: credit thử $5, hết hạn sau 30 ngày và cần phương thức thanh toán đã xác minh; không phải quota miễn phí tự gia hạn. <a href="https://inference-docs.cerebras.ai/support/rate-limits">Điều kiện</a>.</li>
<li><strong>Mistral và Hugging Face Router:</strong> hiện không xếp vào nhóm API miễn phí cho tài khoản Free, dù FreeLLMAPI có hỗ trợ. <a href="https://docs.mistral.ai/deployment/ai-studio/tier">Mistral</a> · <a href="https://huggingface.co/docs/inference-providers/pricing">Hugging Face</a>.</li>
</ul></details>
<p><strong>Không cần key:</strong> Kilo, OVHcloud và AI Horde có tuyến dùng ẩn danh trong bản này, tùy khả dụng. AI Horde không hỗ trợ tool calling nên không phù hợp để Claude Code sửa file.</p>
<small>Danh sách chọn lọc, đối chiếu tài liệu ngày 15/12/2026. Quota/chính sách có thể đổi; xem link hạn mức trước khi bật billing. Có key chưa bảo đảm model đáp ứng tool calling và context của Claude Code. Không đưa key vào Git hoặc HTML.</small>
</div>`;

for (const windows of [false, true]) {
  const osName = windows ? 'Windows' : 'macOS';
  const install = windows ? 'powershell -NoProfile -ExecutionPolicy Bypass -File .\\setup-windows.ps1' : 'bash setup-macos.command';
  const html = `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="description" content="Cài FreeLLMAPI trên ${osName} và dùng một lệnh freellm cho mọi project."><title>FreeLLMAPI · ${osName}</title><style>${css}</style></head>
<body><div class="wrap">
<nav class="top" aria-label="Chọn hệ điều hành"><div class="brand">FreeLLMAPI <span style="font-weight:400">/ team</span></div><div class="switch"><a href="guide-macos.html" ${!windows?'aria-current="page"':''}>macOS</a><a href="guide-windows.html" ${windows?'aria-current="page"':''}>Windows</a></div></nav>
<header><div class="eyebrow">Hướng dẫn ${osName}</div><h1>Cài một lần.<br>Dùng <span style="color:var(--teal)">freellm</span> mỗi ngày.</h1><p>Claude Code kết nối tới FreeLLMAPI trên máy bạn. Một lệnh cho mọi project; mỗi người dùng API key riêng.</p><div class="meta"><span>${windows?'Windows 10/11 · 64-bit':'macOS · Apple Silicon / Intel'}</span><span>Node 24</span><span>Không cần Docker</span></div></header>
<main><section class="benefits" aria-labelledby="benefits-title"><h2 id="benefits-title">Vì sao dùng FreeLLMAPI?</h2><p>Phù hợp để học, thử nhiều model và làm bản mẫu với Claude Code.</p><ul class="benefit-list"><li><strong>Tiết kiệm khi thử nghiệm</strong>Tận dụng hạn mức miễn phí của các provider để bắt đầu với chi phí thấp.</li><li><strong>Nhiều model, một kết nối</strong>Đổi provider/model qua gateway, bớt cấu hình lại từng công cụ.</li><li><strong>Có tuyến dự phòng</strong>Auto có thể thử model khác khi gặp lỗi hoặc hết quota, nếu còn tuyến phù hợp.</li><li><strong>Team dễ bắt đầu</strong>Chung cách cài trên macOS/Windows, một lệnh <code>freellm</code>; mỗi người quản lý key riêng.</li></ul><small>Miễn phí phụ thuộc quota của provider; không bảo đảm mọi model luôn sẵn sàng.</small>${providers}</section><div class="grid"><div class="steps">
<section class="step"><div class="heading"><h2>Chuẩn bị</h2></div><p>Cài <a href="https://git-scm.com/downloads${windows?'/win':''}">${windows?'Git for Windows (có Git Bash)':'Git'}</a> và <a href="https://nodejs.org/en/download">Node.js 24</a>. Mở ${windows?'PowerShell':'Terminal'} mới, kiểm tra:</p>${command('versions','git --version\nnode --version\nnpm --version')}<small>Ba lệnh phải trả phiên bản. Bộ cài sẽ chuẩn bị Claude Code nếu máy chưa có.</small></section>
<section class="step"><div class="heading"><h2>Clone và chạy bộ cài</h2></div><label for="repo-url">URL repo GitHub của team</label><input id="repo-url" type="url" placeholder="https://github.com/ten-team/freellmapi.git" autocomplete="off" spellcheck="false" aria-describedby="repo-help"><small id="repo-help">Dán URL repo do người chia sẻ cung cấp; không nhập API key.</small>${command('clone-command','git clone URL_REPO_TEAM freellmapi\ncd freellmapi')}${command('install-command',install,windows?'PowerShell':'Terminal')}<p class="note">Chờ cài và build xong. Dashboard tự mở. Chạy lại bộ cài giữ dữ liệu/key đã có.</p>${windows?'<small>Lệnh chỉ áp dụng ExecutionPolicy cho tiến trình cài, không thay policy toàn máy.</small>':''}</section>
<section class="step"><div class="heading"><h2>Thêm key một lần</h2></div><p>Tại <a href="http://127.0.0.1:3001">dashboard local</a>, tạo tài khoản. Tạo API key ở <a href="https://console.groq.com/keys">Groq Console</a>, rồi nhập vào <strong>Keys → Add key → Groq</strong>.</p><p>Mở <strong>Playground</strong>, gửi “2 + 3 bằng bao nhiêu?” để thử. Không dán key vào trang hướng dẫn hoặc chat.</p></section>
<section class="step"><div class="heading"><h2>Bắt đầu làm việc</h2></div><p>Mở <strong>Terminal mới</strong> rồi chạy:</p>${command('daily-command','freellm')}<p>Dán code hoặc chỉ định project:</p>${command('task-prompt','Project là <đường dẫn thật của bạn>.\nĐọc README, tóm tắt cấu trúc rồi chờ yêu cầu tiếp theo.','Prompt trong Free')}<small>Duyệt thao tác phù hợp khi được hỏi. File dài: tạo khung ngắn, rồi Edit từng phần.</small></section>
</div><aside class="aside"><h2>Chỉ nhớ một lệnh</h2><div class="large">freellm</div><p>Gateway tự bật khi cần. Bạn không phải chọn launcher cho Python, HTML hay Auto.</p><hr><p><code>/cd &lt;path&gt;</code><br>Chuyển project trong phiên.</p><p><code>/exit</code><br>Thoát Claude Code; gateway vẫn chạy nền.</p><hr><p><code>freellm --dashboard</code><br>Mở trang quản lý key.</p><p><code>freellm --check</code><br>Kiểm tra kết nối, không gọi model.</p></aside></div>
<p id="copy-status" class="status" role="status" aria-live="polite"></p>
<section class="faq"><h2>Nếu gặp vướng mắc</h2>
<details><summary>Terminal không tìm thấy freellm</summary><p>Mở Terminal mới sau khi cài. Nếu đã chuyển thư mục repo, chạy lại bộ cài. Có thể kiểm tra trong repo bằng <code>node scripts/freellm.mjs --check</code>.</p></details>
<details><summary>429, lỗi mạng hoặc không ghi được file</summary><p><strong>429:</strong> chờ quota/reset hoặc thêm provider. <strong>DNS/503:</strong> kiểm tra mạng, proxy và provider. <strong>502/tool:</strong> model trả tham số lỗi hoặc bị cắt; gateway sẽ thử model dự phòng. Nếu vẫn lỗi, yêu cầu tạo khung nhỏ rồi bổ sung bằng Edit. Sau cập nhật launcher, thoát bằng <code>/exit</code> rồi mở lại <code>freellm</code>.</p></details>
<details><summary>Thông tin cần biết</summary><p>Đây là bản team dựa trên FreeLLMAPI; <code>freellm</code> là lệnh thêm của bản này. Model auto không đồng nghĩa model Claude; hạn mức do provider quyết định. Mặc định quyền manual, profile riêng, nạp skill (safe mode đã tắt), context tối đa 131072 và output ${OUTPUT_TOKENS} token. Dùng <code>/skills</code> để xem các skill đã cài. Không chia sẻ <code>.env</code>, database hoặc thư mục trạng thái.</p><p>${windows?'Bộ cài Windows đã được chuẩn bị; cần CI hoặc một lượt thử trên Windows thật để xác nhận native.':'Luồng macOS được kiểm tra trong buổi đóng gói; model/provider có thể thay đổi khả dụng theo thời điểm.'}</p></details>
</section></main><footer>Dựa trên <a href="https://github.com/tashfeenahmed/freellmapi">FreeLLMAPI của Tashfeen Ahmed</a> · MIT License · Hướng dẫn hoạt động offline; các link tải cần Internet.</footer>
</div><script>${script}</script></body></html>
`;
  fs.writeFileSync(path.join(ROOT,'docs',windows?'guide-windows.html':'guide-macos.html'),html);
}
console.log('Generated macOS and Windows guides.');
