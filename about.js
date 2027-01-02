/* Giới thiệu, điều khoản, quyền riêng tư, miễn trừ y tế. Chỉ định nghĩa hàm; dùng head/esc của app.js khi gọi. */
const ABOUT = { name: 'My Gym Home', ver: '2026.12', year: 2026, author: 'khanhpham06111979-vn', gh: 'https://github.com/khanhpham06111979-vn/my-gym-home', prof: 'https://github.com/khanhpham06111979-vn' };

const abLinks = cur => `<div class="days" style="margin:8px 0">${[['', 'Giới thiệu'], ['terms', 'Điều khoản'], ['privacy', 'Quyền riêng tư'], ['medical', 'Miễn trừ y tế']].map(x => `<a class="btn sm ${cur === x[0] ? 'on' : ''}" href="#/about${x[0] ? '/' + x[0] : ''}">${x[1]}</a>`).join('')}</div>`;

function vAbout(sub) {
  const A_ = ABOUT, back = sub ? '#/about' : '#/profile';
  if (sub === 'terms') return `${head('Điều khoản sử dụng', back)}${abLinks('terms')}<div class="card ab">
<p>Cập nhật: tháng 12/2026.</p>
<h3>1. Bản quyền</h3><p>© ${A_.year} ${A_.author}. Bảo lưu mọi quyền. Mã nguồn, giao diện, nội dung và hình ảnh của ${A_.name} thuộc về tác giả.</p>
<h3>2. Bạn được phép</h3><p>Dùng ứng dụng <b>miễn phí cho mục đích cá nhân và gia đình</b>, cài lên điện thoại của mình, chia sẻ đường link ứng dụng cho người quen dùng cùng cách đó.</p>
<h3>3. Bạn không được</h3><p>Sao chép, sửa, đăng lại, bán hoặc cho thuê mã nguồn hay ứng dụng; gỡ tên tác giả; dùng cho mục đích thương mại; làm quá tải hoặc tấn công hệ thống cộng đồng; đăng nội dung vi phạm pháp luật hay xúc phạm người khác. Muốn dùng ngoài phạm vi trên, hãy xin phép tác giả qua trang GitHub.</p>
<h3>4. Cộng đồng</h3><p>Biệt danh và thành tích bạn chọn chia sẻ sẽ hiển thị cho thành viên cùng nhóm hoặc bảng xếp hạng. Tác giả có thể xoá nội dung hoặc tài khoản vi phạm.</p>
<h3>5. Không bảo đảm</h3><p>Ứng dụng được cung cấp "nguyên trạng", không bảo đảm luôn đúng, luôn chạy hoặc không mất dữ liệu. Hãy xuất sao lưu thường xuyên. Tác giả không chịu trách nhiệm đối với thiệt hại phát sinh từ việc sử dụng, trong phạm vi pháp luật cho phép.</p>
<h3>6. Dịch vụ bên thứ ba</h3><p>Thời tiết (Open-Meteo), radar (RainViewer), bản đồ nền (CARTO/OpenStreetMap), đăng nhập và cộng đồng (Google Firebase), phân tích ảnh (Google Gemini hoặc Anthropic, bằng khoá của bạn) và đồng bộ (GitHub) thuộc về các bên đó và theo điều khoản của họ. Thư viện bản đồ Leaflet dùng theo giấy phép BSD-2.</p>
<h3>7. Thay đổi</h3><p>Điều khoản có thể được cập nhật khi ứng dụng thay đổi.</p></div>`;
  if (sub === 'privacy') return `${head('Quyền riêng tư', back)}${abLinks('privacy')}<div class="card ab">
<p>Cập nhật: tháng 12/2026. Nguyên tắc: dữ liệu của bạn ở trên điện thoại của bạn.</p>
<h3>Lưu trên máy, không gửi đi</h3><p>Buổi tập, cân nặng, ảnh tiến độ, bữa ăn, xét nghiệm, thuốc, rượu bia, acid uric, nhật ký giấc ngủ và hồ sơ sức khoẻ chỉ nằm trong bộ nhớ trình duyệt của máy bạn. Tác giả không có máy chủ nhận các dữ liệu này và không đọc được chúng.</p>
<h3>Chỉ gửi đi khi bạn bật</h3>
<ul>
<li><b>Cộng đồng (Firebase):</b> khi bạn đăng nhập và bật chia sẻ, chỉ gửi biệt danh, biểu tượng và số liệu tổng hợp theo tuần/tháng (số buổi, khối lượng, bước, km, chuỗi ngày). Không gửi bữa ăn, cân nặng, xét nghiệm, thuốc, rượu bia hay ảnh. Bạn có thể tắt chia sẻ và rời nhóm bất cứ lúc nào.</li>
<li><b>Thời tiết và radar:</b> app tải dữ liệu từ Open-Meteo, RainViewer và CARTO. Các dịch vụ này thấy địa chỉ IP của bạn. Vị trí GPS chỉ dùng khi bạn bấm "Dùng vị trí của tôi" và chỉ lưu trên máy.</li>
<li><b>Phân tích kỹ thuật tập:</b> video hoặc ảnh bạn chọn được nhận diện dáng người bằng MediaPipe Pose ngay trên máy (mô hình nằm trong app). Video và ảnh không được tải lên đâu và không được lưu; chỉ điểm số được lưu nếu bạn bấm lưu. Riêng mô hình “Chính xác cao” tải một tệp mô hình từ Google Cloud Storage (nơi đó thấy địa chỉ IP của bạn). Kết quả chỉ để tham khảo, không phải lời khuyên y tế.</li>
<li><b>Hỏi thời tiết và tìm món/bài tập bằng giọng nói:</b> khi bạn bấm micro (hoặc dùng Đọc chính tả của bàn phím), trình duyệt (Chrome, Edge, Safari) hoặc hệ điều hành có thể gửi âm thanh tới máy chủ của hãng để nhận dạng giọng nói. App không lưu âm thanh. Gõ câu hỏi thì không gửi gì. Nếu bạn dùng “Nói không cần mạng”, app tải thư viện nhận giọng nói từ jsDelivr và mô hình từ Hugging Face một lần (hai dịch vụ này thấy địa chỉ IP của bạn), sau đó âm thanh được xử lý hoàn toàn trên máy bạn và không gửi đi đâu. Giọng đọc câu trả lời do thiết bị tạo ra. Nếu máy chưa có giọng tiếng Việt, app có thể dùng dịch vụ đọc của Google qua mạng và chỉ gửi nội dung câu trả lời thời tiết (tắt được trong mục Giọng đọc).</li>
<li><b>Ước tính món theo tên bằng AI:</b> khi bạn bấm nút 🤖, chỉ tên món bạn gõ được gửi tới nhà cung cấp AI bạn chọn, bằng khoá API của chính bạn.</li>
<li><b>Quét ảnh món ăn bằng AI:</b> ảnh được gửi tới nhà cung cấp AI bạn chọn, bằng khoá API của chính bạn. Khoá lưu trên máy bạn.</li>
<li><b>Đồng bộ qua GitHub:</b> dữ liệu sao lưu vào Gist riêng tư của tài khoản GitHub bạn, bằng token của bạn.</li>
<li><b>Khôi phục khoá bằng Gmail:</b> dùng Google Identity Services để xác nhận địa chỉ Gmail, không gửi dữ liệu sức khoẻ.</li>
</ul>
<h3>Xoá dữ liệu</h3><p>Hồ sơ → Xoá toàn bộ dữ liệu sẽ xoá dữ liệu trên máy. Dữ liệu cộng đồng xoá bằng cách rời nhóm hoặc tắt chia sẻ trong màn Cộng đồng.</p>
<h3>Liên hệ</h3><p>Qua trang GitHub của tác giả (mục Giới thiệu).</p></div>`;
  if (sub === 'medical') return `${head('Miễn trừ y tế', back)}${abLinks('medical')}<div class="card ab">
<p><b>${A_.name} không phải thiết bị hay dịch vụ y tế.</b></p>
<ul><li>Lời khuyên về tập luyện, dinh dưỡng, purin, acid uric, thời tiết và giấc ngủ chỉ mang tính tham khảo chung, không thay chẩn đoán hay điều trị của bác sĩ.</li>
<li>Nếu bạn có bệnh nền (gút, gan, tim mạch, huyết áp, tiểu đường...) hoặc đang dùng thuốc, hãy hỏi bác sĩ trước khi đổi chế độ tập hoặc ăn. Không tự ý đổi hay bỏ thuốc theo ứng dụng.</li>
<li>Dừng tập và đi khám ngay khi đau ngực, khó thở, chóng mặt, ngất, đau dữ dội ở khớp hoặc cơ.</li>
<li>Số calo, đạm, purin của món ăn là ước lượng. Kết quả quét ảnh bằng AI có thể sai.</li>
<li>Giờ hoàng đạo và lịch âm chỉ mang tính tham khảo văn hoá. Dự báo thời tiết và radar có thể sai lệch, đừng dựa vào đó cho quyết định an toàn.</li></ul></div>`;
  return `${head('Giới thiệu', back)}${abLinks('')}<div class="card ab" style="text-align:center"><img src="icons/icon-192.png" width="72" height="72" alt="" style="border-radius:18px"><h2 style="margin:8px 0 0">${A_.name}</h2><div class="sub">Phiên bản ${A_.ver}</div><p>Nhật ký tập luyện, dinh dưỡng, sức khoẻ và thời tiết cho gia đình, riêng tư và chạy offline.</p></div>
<div class="card ab"><div class="sub">Tác giả</div><b>${A_.author}</b><div class="mt"><a class="btn block" href="${A_.prof}" target="_blank" rel="noopener">Trang GitHub của tác giả</a></div>
<div class="sub mt">© ${A_.year} ${A_.author}. Bảo lưu mọi quyền. Cho phép dùng cá nhân miễn phí. Xem Điều khoản để biết chi tiết.</div></div>
<div class="card ab"><div class="sub">Thư viện và dữ liệu bên thứ ba</div><div class="sub">Leaflet (BSD-2) · transformers.js (Apache-2.0) · Whisper (MIT) · MediaPipe Pose (Apache-2.0) · OpenStreetMap · CARTO · RainViewer · Open-Meteo · Google Firebase. Thuật toán lịch âm của Hồ Ngọc Đức.</div></div>`;
}
