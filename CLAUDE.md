# BSTenglish – ghi chú cho Claude

Web app tĩnh (PWA, KHÔNG phải artifact — artifact không xin được quyền micro) để luyện nói tiếng Anh với AI. Chủ dự án là kỹ sư kết cấu BIM, nhắn tiếng Việt không dấu; trả lời bằng tiếng Việt có dấu, ngắn gọn, đưa kết quả trước.

## Cấu trúc
- `index.html` – toàn bộ app (một file, IIFE trong thẻ script, giống phong cách BSTpdf). Không có bước build, không có `package.json`/node_modules — mở thẳng bằng trình duyệt hoặc deploy thẳng lên GitHub Pages.
- `manifest.json`, `icons/` – PWA (cài vào màn hình chính điện thoại, `icons/icon-192.png`/`icon-512.png`/`icon-512-maskable.png` tạo bằng `make_icons.py` lúc đầu, không cần chạy lại trừ khi đổi logo).
- `sw.js` – service worker chỉ cache app shell (index.html, manifest, icon) để mở offline/cài đặt được; KHÔNG bao giờ can thiệp request sang `api.groq.com`/`api.anthropic.com` (route bỏ qua mọi origin khác origin trang).
- `.github/workflows/deploy.yml` – tự deploy lên GitHub Pages mỗi khi push `main` (dùng `actions/upload-pages-artifact` + `actions/deploy-pages`, không cần build step). Bật GitHub Pages ở Settings → Pages → Source: GitHub Actions (làm một lần, qua web UI, phiên cloud không bật hộ được).

## Giao diện: "cuộc gọi" với giáo viên AI, không phải khung chat
- Màn hình chính (`#callStage`) là avatar tròn (🧑‍🏫, `#avatarWrap`/`#avatarRing`) + nhãn trạng thái (`#stateLabel`) + phụ đề của câu vừa trao đổi (`#caption`/`#captionVi`/`#captionFix`), giống cảm giác đang gọi điện/nói chuyện trực tiếp với một người thật, KHÔNG phải cuộn đọc từng bong bóng chat. `setState(mode, label)` đổi `avatarWrap.className` (`''`/`listening`/`thinking`/`speaking`) để chạy animation CSS tương ứng (pulse đỏ khi nghe, pulse xanh khi đang nói, "thở" khi đang nghĩ) và đổi nhãn. `setCaption(main, vi, fix)` đổi phụ đề, ẩn dòng VI/FIX khi rỗng (`style.display`) để không hiện khung trống.
- Lịch sử hội thoại đầy đủ (bong bóng chat như trước) chuyển vào modal riêng `#historyModal`, mở bằng nút 📜 (`#btnHistory`) ở header — vẫn dùng chung `addBubble`/`addViLine`/`addFixLine`/`addSysNote` ghi vào `#chat` như cũ, chỉ là không hiện mặc định nữa.
- **Tự động nghe tiếp (auto-listen) như một cuộc gọi thật**: `sessionOn` bật từ lần đầu bấm 🎤, chỉ tắt khi người dùng chủ động bấm ⏹️ để dừng hẳn (`stopRec(true)`). Sau khi AI nói xong (`speak()` gọi callback `onDone`), nếu `sessionOn` vẫn true và không đang ghi âm, tự `startRec()` lại sau 400ms — không cần bấm mic lại cho mỗi lượt, chỉ cần bấm 🎤 một lần để "bắt đầu cuộc gọi", nói chuyện qua lại tự nhiên, và bấm ⏹️ khi muốn dừng hẳn.

## Cách hoạt động (AI + giọng nói)
- Gọi thẳng API Groq/Claude từ trình duyệt (fetch), không qua backend riêng:
  - Nhận diện giọng nói: Groq Whisper (`api.groq.com/openai/v1/audio/transcriptions`, model `whisper-large-v3-turbo`). Để Whisper tự nhận diện ngôn ngữ (không ép) thì câu ngắn rất hay bị đoán nhầm sang hẳn một ngôn ngữ thứ 3 (không phải Anh/Việt), ra chữ loạn xạ — nên `groqTranscribe()` gọi Whisper **2 lần song song** (`groqTranscribeOne`), ép cứng `language='en'` và `language='vi'` riêng từng lần, rồi chọn bản nào hợp lý hơn dựa trên mật độ dấu tiếng Việt trong bản ép `vi` (`VI_DIACRITICS`): nhiều dấu rõ ràng → chọn bản `vi`; ít/không có dấu → chọn bản `en`. Luôn tốn gấp đôi lệnh gọi STT mỗi lượt nói, đổi lại đảm bảo kết quả luôn là tiếng Anh hoặc tiếng Việt, không bao giờ ra ngôn ngữ khác. CHỈ Groq có STT, nên dù chọn AI trả lời bằng Claude vẫn luôn cần khoá Groq để nhận diện giọng nói (xem mục Cài đặt bên dưới).
  - Trả lời hội thoại: Groq (`/openai/v1/chat/completions`, OpenAI-compatible) hoặc Claude (`api.anthropic.com/v1/messages`, header bắt buộc `anthropic-dangerous-direct-browser-access: true` để vượt qua chặn CORS mặc định của Anthropic cho gọi từ trình duyệt).
  - **Chưa test được bằng khoá thật** trong phiên cloud này (mạng sandbox chặn `api.groq.com`/`api.anthropic.com`) — đã test toàn bộ luồng UI bằng Playwright với route giả lập 2 endpoint trên, chạy đúng. Khi chủ dự án dùng khoá thật, nếu Claude báo lỗi CORS trong console trình duyệt dù đã có header trên, báo lại để xem xét bỏ hẳn lựa chọn gọi Claude trực tiếp từ trình duyệt.
  - `pickProvider()`: giống Call Translator — `auto` (mặc định) ưu tiên Claude nếu có khoá và không đang "tạm lánh" sau lỗi hết hạn mức; hết khoá Claude hoặc đang tạm lánh thì dùng Groq nếu có khoá; không khoá nào thì vẫn trả `anthropic` để lỗi hiện rõ là thiếu khoá gì. `askAI()` tự phục hồi: gọi theo `pickProvider()`, lỗi kiểu hết hạn mức (`quotaLike`) thì thử lại ngay bằng Groq và đặt tạm lánh Claude 2 phút.
  - **AI đóng vai giáo viên song ngữ thật sự** (`SYSTEM_PROMPT`), không phải máy dịch rập khuôn: nói tiếng Anh thì AI trò chuyện tự nhiên bằng tiếng Anh (đa dạng câu, không lặp khuôn, thỉnh thoảng hỏi lại/giao bài tập nhỏ) và chữa lỗi ngữ pháp bằng tiếng Việt nếu có; nói/hỏi bằng tiếng Việt (hỏi nghĩa từ, nhờ giải thích...) thì AI trả lời chính bằng tiếng Việt kèm ví dụ tiếng Anh. Định dạng trả lời 4 dòng `LANG:`/`REPLY:`/`VI:`/`FIX:` (`parseReply`) — `LANG` là `en`/`vi` cho biết `REPLY` viết bằng ngôn ngữ nào (đây là phần hiện bong bóng chính + được đọc to); `VI` chỉ có khi `LANG=en` (bản dịch để đối chiếu, tắt được ở Cài đặt); `FIX` là ghi chú sửa lỗi (tắt được, để trống nếu không có lỗi hoặc đang nói tiếng Việt).
- Đọc to bằng `speechSynthesis` (trình duyệt, miễn phí, không qua API) — `speak(text, lang, onDone)` tự chọn giọng `en-US` hoặc `vi-VN` theo `lang` của câu trả lời, gọi `onDone` khi đọc xong (để kích hoạt auto-listen ở trên); tắt/bật đọc to ở Cài đặt.
- Ghi âm: `MediaRecorder` (định dạng `audio/webm`), ghi tới khi bấm ⏹️ (chính là nút 🎤 khi đang ghi) để dừng và gửi đi — không tự ngắt theo khoảng lặng.
- Cài đặt (khoá API, model, chủ đề, trình độ, bật/tắt đọc to/hiện dịch/hiện chữa lỗi) lưu ở `localStorage['bste.settings']`, dạng JSON rõ (không mã hoá — chạy trên máy/điện thoại của chính người dùng, không đóng gói phân phối như 2 app Electron kia nên không cần `safeStorage`). Khối nhập khoá Groq trong Cài đặt LUÔN hiện (không ẩn theo provider) vì luôn bắt buộc; `renderKeyStatus()` kiểm tra đúng điều kiện này (thiếu Groq → báo đỏ, dù đã có Claude).
- Hội thoại chỉ giữ trong bộ nhớ (`HIST`), mất khi tải lại trang hoặc bấm Xoá hội thoại trong khay Lịch sử — chưa lưu lịch sử lâu dài (có thể thêm sau nếu cần).

## Phát hành
1. Sửa code, commit, push `main` → GitHub Actions tự build+deploy lên GitHub Pages (`https://tin91h-2426.github.io/BSTenglish/`).
2. Theo dõi: `gh api repos/tin91h-2426/BSTenglish/actions/runs?per_page=1`.
3. Mở bằng trình duyệt điện thoại (Chrome/Safari) → menu → "Thêm vào màn hình chính" để dùng như app thật (PWA).

## Thử nghiệm
- `python3 -m http.server` phục vụ thư mục, Playwright (`chromium.launch` với `--use-fake-ui-for-media-stream --use-fake-device-for-media-stream`, context `permissions:['microphone']`) để giả lập micro; `context.route(...)` giả lập 2 endpoint Groq (STT + chat) để test không cần khoá thật.

## Việc còn để ngỏ / chưa làm
- Chưa xác nhận CORS thật của Claude API khi gọi trực tiếp từ trình duyệt thật (ngoài sandbox) — xem mục "Cách hoạt động" ở trên.
- Chưa có lưu lịch sử nhiều phiên, chưa có chọn giọng đọc, chưa có chấm điểm phát âm (chỉ chữa ngữ pháp/từ vựng qua text, không phân tích audio).
- iOS Safari không có giọng đọc `vi-VN` sẵn trên mọi máy — nếu máy không có, `speak()` sẽ rơi về giọng mặc định của hệ thống (vẫn đọc được, chỉ không đúng giọng Việt).
- Repo công khai: không đưa khoá API thật, tên khách hàng, dữ liệu cá nhân vào mã, ảnh chụp hay commit.
