# BSTenglish – ghi chú cho Claude

Web app tĩnh (PWA, KHÔNG phải artifact — artifact không xin được quyền micro) để luyện nói tiếng Anh với AI. Chủ dự án là kỹ sư kết cấu BIM, nhắn tiếng Việt không dấu; trả lời bằng tiếng Việt có dấu, ngắn gọn, đưa kết quả trước.

## Cấu trúc
- `index.html` – toàn bộ app (một file, IIFE trong thẻ script, giống phong cách BSTpdf). Không có bước build, không có `package.json`/node_modules — mở thẳng bằng trình duyệt hoặc deploy thẳng lên GitHub Pages.
- `manifest.json`, `icons/` – PWA (cài vào màn hình chính điện thoại, `icons/icon-192.png`/`icon-512.png`/`icon-512-maskable.png` tạo bằng `make_icons.py` lúc đầu, không cần chạy lại trừ khi đổi logo).
- `sw.js` – service worker chỉ cache app shell (index.html, manifest, icon) để mở offline/cài đặt được; KHÔNG bao giờ can thiệp request sang `api.groq.com`/`api.anthropic.com` (route bỏ qua mọi origin khác origin trang).
- `.github/workflows/deploy.yml` – tự deploy lên GitHub Pages mỗi khi push `main` (dùng `actions/upload-pages-artifact` + `actions/deploy-pages`, không cần build step). Bật GitHub Pages ở Settings → Pages → Source: GitHub Actions (làm một lần, qua web UI, phiên cloud không bật hộ được).

## Cách hoạt động
- Gọi thẳng API Groq/Claude từ trình duyệt (fetch), không qua backend riêng:
  - Nhận diện giọng nói: Groq Whisper (`api.groq.com/openai/v1/audio/transcriptions`, model `whisper-large-v3-turbo`, `language=en` vì người dùng đang luyện nói tiếng Anh). CHỈ Groq có STT, nên dù chọn AI trả lời bằng Claude vẫn cần khoá Groq để nhận diện giọng nói.
  - Trả lời hội thoại: Groq (`/openai/v1/chat/completions`, OpenAI-compatible) hoặc Claude (`api.anthropic.com/v1/messages`, header bắt buộc `anthropic-dangerous-direct-browser-access: true` để vượt qua chặn CORS mặc định của Anthropic cho gọi từ trình duyệt).
  - **Chưa test được bằng khoá thật** trong phiên cloud này (mạng sandbox chặn `api.groq.com`/`api.anthropic.com`) — đã test toàn bộ luồng UI bằng Playwright với route giả lập 2 endpoint trên, chạy đúng. Khi chủ dự án dùng khoá thật lần đầu, nếu Claude báo lỗi CORS trong console trình duyệt dù đã có header trên, báo lại để xem xét bỏ hẳn lựa chọn gọi Claude trực tiếp từ trình duyệt (chỉ còn Groq, vốn chắc chắn hỗ trợ CORS vì OpenAI-compatible endpoint của họ dùng được cho client-side phổ biến).
  - `pickProvider()`: giống Call Translator — `auto` (mặc định) ưu tiên Claude nếu có khoá và không đang "tạm lánh" sau lỗi hết hạn mức; hết khoá Claude hoặc đang tạm lánh thì dùng Groq nếu có khoá; không khoá nào thì vẫn trả `anthropic` để lỗi hiện rõ là thiếu khoá gì. `askAI()` tự phục hồi: gọi theo `pickProvider()`, lỗi kiểu hết hạn mức (`quotaLike`) thì thử lại ngay bằng Groq và đặt tạm lánh Claude 2 phút.
  - AI luôn trả lời đúng khuôn 3 dòng `EN:`/`VI:`/`FIX:` (`SYSTEM_PROMPT`, `parseReply`) — dòng EN hiện thành bong bóng chat chính, VI hiện mờ bên dưới (tắt được ở Cài đặt), FIX là ghi chú sửa lỗi ngữ pháp/từ vựng của câu người dùng vừa nói (tắt được, để trống nếu câu đã ổn).
- Đọc to bằng `speechSynthesis` (trình duyệt, miễn phí, không qua API) — tự chọn giọng `en-US` nếu có, tắt/bật ở Cài đặt.
- Ghi âm: `MediaRecorder` (định dạng `audio/webm`), ghi tới khi bấm 🎤 lần nữa để dừng (không tự ngắt theo khoảng lặng như Call Translator — đơn giản hơn vì đây là từng lượt nói chủ động của người học, không phải nghe liên tục).
- Cài đặt (khoá API, model, chủ đề, trình độ, bật/tắt đọc to/hiện dịch/hiện chữa lỗi) lưu ở `localStorage['bste.settings']`, dạng JSON rõ (không mã hoá — chạy trên máy/điện thoại của chính người dùng, không đóng gói phân phối như 2 app Electron kia nên không cần `safeStorage`).
- Hội thoại chỉ giữ trong bộ nhớ (`HIST`), mất khi tải lại trang hoặc bấm 🗑️ Xoá hội thoại — chưa lưu lịch sử lâu dài (có thể thêm sau nếu cần).

## Phát hành
1. Sửa code, commit, push `main` → GitHub Actions tự build+deploy lên GitHub Pages (`https://tin91h-2426.github.io/BSTenglish/`).
2. Theo dõi: `gh api repos/tin91h-2426/BSTenglish/actions/runs?per_page=1`.
3. Mở bằng trình duyệt điện thoại (Chrome/Safari) → menu → "Thêm vào màn hình chính" để dùng như app thật (PWA).

## Thử nghiệm
- `python3 -m http.server` phục vụ thư mục, Playwright (`chromium.launch` với `--use-fake-ui-for-media-stream --use-fake-device-for-media-stream`, context `permissions:['microphone']`) để giả lập micro; `context.route(...)` giả lập 2 endpoint Groq (STT + chat) để test không cần khoá thật.

## Việc còn để ngỏ / chưa làm
- Chưa xác nhận CORS thật của Claude API khi gọi trực tiếp từ trình duyệt thật (ngoài sandbox) — xem mục "Cách hoạt động" ở trên.
- Chưa có lưu lịch sử nhiều phiên, chưa có chọn giọng đọc, chưa có chấm điểm phát âm (chỉ chữa ngữ pháp/từ vựng qua text, không phân tích audio).
- Repo công khai: không đưa khoá API thật, tên khách hàng, dữ liệu cá nhân vào mã, ảnh chụp hay commit.
