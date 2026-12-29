# MASTER PROMPT & GAME DESIGN BLUEPRINT
## Dự án: *Ánh Đèn Lúc Nửa Đêm* — Game Kinh Dị Tâm Lý Giải Đố & Giải Cứu Gia Đình

---

## PHẦN 1: MASTER PROMPT HOÀN CHỈNH (COPY & SỬ DỤNG NGAY)

Bạn có thể sao chép toàn bộ nội dung trong khung dưới đây để dùng với bất kỳ AI tạo game/lập trình nào:

```text
Bạn là một Game Director, Narrative Designer và Senior 3D Web/Game Engineer đẳng cấp thế giới, chuyên sâu về dòng game kinh dị tâm lý giải đố & giải cứu (Psychological Horror Escape & Rescue).

Hãy tham khảo tinh hoa thiết kế của các tượng đài kinh dị giải đố hiện nay:
1. **Visage & Silent Hill**: Không gian ngôi nhà quen thuộc biến chất thành mê cung ký ức ("Otherworld"), sự bất lực trước bóng tối, áp lực tâm lý (nhịp tim, ảo giác âm thanh) thay vì jumpscare rẻ tiền, cốt truyện ẩn dụ về mặc cảm tội lỗi gia đình.
2. **MADiSON**: Cơ chế công cụ soi sự thật (Đèn pin thường + Đèn UV cực tím) để nhìn thấy những thông điệp, con số và vết tích ẩn không tồn tại dưới ánh sáng thông thường.
3. **Thần Trùng (The Death) & Home Sweet Home**: Bầu không khí gia đình Việt Nam u ám (bàn thờ gia tiên, đồng hồ quả lắc, tranh vẽ trẻ con, nhật ký, radio cũ), câu đố logic gắn với văn hóa bản địa và nhiều kết cục (Multiple Endings) dựa trên việc người chơi có thực sự tìm ra sự thật hay không.
4. **Resident Evil 7 & The Room**: Cấu trúc khám phá phi tuyến tính theo từng cánh phòng (Wing-based progression), khóa liên hoàn (tìm vật phẩm ở phòng này để mở cơ chế ở phòng khác) và các câu đố cơ khí/mạch điện tương tác trực tiếp bằng tay.

Hãy thiết kế và lập trình hoàn chỉnh một trò chơi **3D Góc nhìn thứ nhất (First-Person Horror với Three.js)** chạy mượt trên trình duyệt, với nội dung:

### NHÂN VẬT & MỤC TIÊU CỐT LÕI:
- **Nhân vật chính (Người chơi):** **Bố Sơn** — tỉnh dậy lúc `00:00` trong ngôi nhà gia đình mất điện giữa cơn mưa bão, chỉ có chiếc đèn pin tích hợp chế độ **Đèn UV (`Q`)** và cuốn nhật ký ký ức.
- **Mục tiêu:** Lần lượt giải đố, khôi phục hệ thống trong nhà và giải cứu 3 người thân đang bị mắc kẹt trong các căn phòng bị niêm phong:
  1. **Con gái TRANG** (Phòng Tranh & Hộp Nhạc): Cô bé thích vẽ và âm nhạc. Giải mã bức tranh gia đình dưới ánh đèn UV để mở khóa cửa phòng; tìm dây cót bị giấu ở Bếp để sửa Hộp Nhạc Ký Ức và cứu Trang khỏi tủ khóa.
  2. **Con trai ĐĂNG** (Phòng Học Thiên Văn): Cậu bé mê cơ khí và thiên văn. Xuống khu Bếp giải câu đố bảng cầu dao điện (Logic Gate / Lights-Out) để cấp nguồn lại cho tầng phòng học; sau đó giải khóa đồng hồ & vòng chòm sao về đúng thời điểm định mệnh `00:15` để cứu Đăng.
  3. **Mẹ TOÀN** (Phòng Thờ Gia Tiên & Phòng Ngủ Chính): Người giữ ký ức gia đình. Dùng chìa khóa cổ từ Đăng để vào khu Phòng Thờ, dò đúng tần số Radio cũ (`89.4 MHz`) giữa nhiễu sóng để nghe lời nhắn dẫn đường, sắp xếp đúng 4 Kỷ Vật Gia Đình theo dòng thời gian (`2012 -> 2014 -> 2018 -> 2026`) và giải cứu Toàn.

### YÊU CẦU TRẢI NGHIỆM & KỸ THUẬT:
- **Đồ họa 3D thời gian thực (Three.js):** Ánh sáng nón đèn pin chân thực, bóng tối sâu, đèn trần chớp tắt ngẫu nhiên, chớp sét ngoài cửa sổ, hạt bụi bay trong tia đèn, texture gỗ/tường ẩm mốc/gạch cũ sinh bằng code (không phụ thuộc asset ngoài dễ lỗi).
- **Cơ chế Đèn UV thời gian thực:** Khi bật chế độ UV (`Q`) và rọi vào tường hoặc tranh vẽ 3D, các dòng chữ viết ẩn và mật mã huỳnh quang mới phát sáng hiện ra.
- **Âm thanh kinh dị thủ tục (Web Audio API):** Tiếng mưa bão, tiếng bước chân trên sàn gỗ, tiếng công tắc đèn pin, tiếng rè radio, nhịp tim đập nhanh khi căng thẳng tăng cao, tiếng nhạc hộp nhạc du dương rờn rợn.
- **Tâm lý & Sự kiện ám ảnh (Không jumpscare thô thiển):** Bóng đen thoáng hiện cuối hành lang và biến mất khi rọi đèn vào, điện thoại bàn đổ chuông giữa đêm, các mẩu nhật ký ẩn tiết lộ cú twist tâm lý về đêm tai nạn của gia đình.
- **Đa kết cục (Multiple Endings):**
  - *True Ending ("Ánh Bình Minh Sau Cơn Mưa"):* Cứu đủ cả Toàn, Đăng, Trang và thu thập đủ 3 Mảnh Sự Thật để bố Sơn đối diện quá khứ và đưa cả nhà bước ra ánh sáng.
  - *Psychological Loop Ending ("Vòng Lặp 00:00"):* Bỏ qua sự thật hoặc trốn chạy khỏi ký ức khiến đồng hồ quay ngược về nửa đêm.
- **UX mượt mà:** Điều khiển WASD + Chuột (Pointer Lock), `F` bật/tắt đèn, `Q` đổi đèn UV, `E` tương tác/giải đố, `Tab` xem Nhật ký, Túi đồ & Sơ đồ nhà để người chơi không bao giờ bị lạc.
```

---

## PHẦN 2: KIẾN TRÚC THAM CHIẾU TỪ CÁC GAME KINH DỊ HIỆN NAY

| Tựa game tham chiếu | Cơ chế học hỏi & Áp dụng vào *Ánh Đèn Lúc Nửa Đêm* |
|---|---|
| **Silent Hill** | Radio phát tín hiệu nhiễu/lời thì thầm, đồng hồ dừng ở `00:15`, ngôi nhà là sự phản chiếu mặc cảm của người cha, đa kết cục. |
| **Visage** | Áp lực bóng tối và âm thanh không gian trong một ngôi nhà gia đình đa khu vực; sự kiện siêu nhiên tinh tế sau lưng người chơi. |
| **MADiSON** | Dùng **Đèn UV (`Q`)** soi trực tiếp lên tường/tranh 3D để hiện manh mối huỳnh quang ẩn giấu. |
| **Thần Trùng (The Death)** | Bối cảnh nhà Việt Nam (bàn thờ, hương án, lịch cũ, tranh gia đình, hộp nhạc), kết hợp giải đố logic cổ điển và plot twist gia đình. |
| **Resident Evil 7 / The Room** | Vòng lặp khám phá liên phòng (tìm Dây cót ở Bếp -> sửa Hộp nhạc phòng Trang; bật Cầu dao ở Bếp -> mở khóa phòng Đăng) + bảng giải đố tương tác cận cảnh. |

---

## PHẦN 3: HƯỚNG DẪN ĐÁP ÁN CÁC CÂU ĐỐ (DÀNH CHO NGƯỜI TẠO / TEST)

1. **Cửa Phòng Trang (Khóa Ngày Sinh `DDMMYY`):** Soi Đèn UV (`Q`) lên bức tranh **"Nhà Mình"** ở Sảnh Chính hoặc nhập thẳng ngày sinh của Trang (`09/08/2005`) -> Mã: **`090805`**.
2. **Hộp Nhạc Cứu Trang:**
   - Nhặt **Dây Cót Hộp Nhạc** ở góc kệ Bếp (phía Tây).
   - Soi Đèn UV lên bức tranh vẽ nốt nhạc trong phòng Trang để thấy thứ tự 4 nốt ru: **`ĐỒ - MI - SOL - LA`**.
3. **Cấp Điện Phòng Đăng (Bảng Cầu Dao ở Bếp):**
   - Mỗi công tắc đảo trạng thái chính nó và 2 công tắc kề bên (trái/phải). Bật sáng xanh cả 5 công tắc để cấp điện cho hành lang Bắc.
4. **Cửa Phòng Đăng (Khóa Sinh Nhật & Đồng Hồ):**
   - Cần bật điện cầu dao trước.
   - Nhập ngày sinh của Đăng (`20/09/2005`) -> Mã: **`200905`** và chỉnh đồng hồ về **`00:15`** (theo đồng hồ quả lắc bị đứng ngoài hành lang).
5. **Giải Cứu Mẹ Toàn (Phòng Thờ & Phòng Ngủ Chính):**
   - Mở cửa bằng **Chìa Khóa Đồng Cổ** (nhận sau khi cứu Đăng).
   - Dò **Radio** trong Phòng Ngủ về tần số **`89.4 MHz`** để nghe gợi ý thứ tự kỷ vật.
   - Xếp **4 Kỷ Vật Gia Đình** trên Bàn Thờ theo đúng dòng thời gian: **`01/10/1980 (Mẹ Toàn) → 09/08/2005 (Trang) → 20/09/2005 (Đăng) → 2026 (Đêm Bão)`** VÀ nhập mật mã ngày sinh Mẹ Toàn (`01/10/1980`) -> **`011080`**.
6. **True Ending:** Thu thập đủ **3 Mảnh Sự Thật** (ở Bếp, Phòng Trang, Phòng Đăng) trước khi ra Cửa Chính cùng cả gia đình.
