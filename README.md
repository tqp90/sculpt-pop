# Sculpt Pop

Game puzzle voxel 3D viết bằng HTML5 Canvas thuần (không engine, không thư viện), làm cho YouTube Playables.

## Cách chơi
- Xoay mô hình voxel bằng cách kéo (hoặc phím mũi tên).
- Chạm vào khối ở hàng đầu khay (hoặc phím 1 đến 5) để đưa lên ô chờ. Khối sẽ tự bắn vỡ các ô cùng màu mà nó nhìn thấy, mỗi phát trừ 1 vào con số.
- 3 khối cùng màu nằm trong ô chờ sẽ gộp thành 1 khối mạnh, giải phóng 2 ô và cộng xu.
- Thua khi tất cả ô chờ đều đầy và không khối nào bắn được trong thời gian đếm ngược "quá tải" (6 giây, màn trùm 4,5 giây). Có thể chơi tiếp một lần.
- Trợ giúp: Hoàn tác (Z), Xáo trộn (S), +1 Ô. Hết lượt thì mua bằng 60 xu.

## Hành trình level (thiết kế lại)
Mỗi chương 5 màn theo nhịp răng cưa, mỗi chương dạy một cơ chế mới:

| Nhịp | Vai trò | Đặc điểm |
|---|---|---|
| 1. Giới thiệu | Làm quen cơ chế mới | Dễ, nhiều ô |
| 2. Luyện | Dùng cơ chế thành thạo | Khó vừa |
| 3. Thưởng | Thở, thấy mình giỏi | 6 ô, khối sao chổi bắn xuyên, bắn nhanh, xu x1,5 |
| 4. Biến tấu | Cơ chế theo cách bất ngờ | Khó vừa, ngắn |
| 5. Trùm | Đỉnh căng thẳng | 4 ô, xếp khối "chơi khó", quá tải 4,5 giây, xu x2, thưởng mỗi loại trợ giúp +1 |

Giữ chân: 20 mô hình gốc có bộ sưu tập, sao theo thời gian, quà mỗi ngày, xem trước mô hình tiếp theo.

Chương: Vườn (gộp khối), Biển (lõi màu ẩn), Nhà (khối "?"), Trời (khối khóa). Sau 20 màn là các mùa remix với màu mới.

Điểm chạm cảm xúc: thẻ mở chương, banner TRÙM/THƯỞNG, nhạc đổi sang hợp âm thứ ở màn trùm, nhịp tim và viền đỏ khi khay gần đầy, thưởng "thoát hiểm" +5 xu, chuỗi thắng liên tiếp, slow-motion và zoom ở 3% khối cuối, trợ giúp thêm 1 ô sau 2 lần thua cùng màn.

## Tích hợp YouTube Playables SDK
| Yêu cầu | Cách làm trong game |
|---|---|
| SDK nạp trước code game | `<script src="https://www.youtube.com/game_api/v1">` là script đầu tiên trong `index.html` |
| `firstFrameReady` / `gameReady` | Gọi `firstFrameReady` khi màn loading đã vẽ, `gameReady` sau khi màn loading bị gỡ và màn chơi tương tác được |
| Lưu tiến trình | Chỉ dùng `loadData` / `saveData`, và chỉ save sau khi load xong. Save khi thắng màn, đổi cài đặt, mua trợ giúp và khi `onPause`. Dữ liệu chỉ khoảng 300 byte |
| Save từ bản cũ | `parseSave` gộp từng trường với giá trị mặc định nên không bao giờ crash |
| Âm thanh | Tuân theo `isAudioEnabled` + `onAudioEnabledChange`, chỉ phát sau khi người chơi chạm lần đầu. Không có nút tắt tiếng tổng, chỉ có bật/tắt riêng nhạc nền và hiệu ứng |
| Pause / Resume | `onPause` dừng vòng lặp vẽ, logic, nhạc và AudioContext. `onResume` chạy lại. Không dùng Page Visibility API |
| Ngôn ngữ | `getLanguage()` (có tiếng Anh và tiếng Việt), không dùng `navigator.language` |
| Điểm | `sendScore` gửi tổng điểm, khớp với `score` trong save |
| Lỗi | `window.onerror` gọi `health.logError()` |
| Mạng | Không gọi mạng ngoài nào, không dùng font hay ảnh bên ngoài, âm thanh được tổng hợp bằng WebAudio |
| Kích thước | Khoảng 100 KB cho 3 file, tên file hợp lệ, chỉ dùng đường dẫn tương đối |
| Responsive | Dọc và ngang, mọi tỷ lệ, có chạm, chuột và bàn phím. Esc đóng hộp thoại và không chặn `preventDefault` |
| Haptic | Có công tắc bật/tắt rung |
| Hiệu năng | Giới hạn số pixel của canvas và tự giảm độ phân giải nếu máy chậm. Heap khoảng 10 MB |

Khi chạy ngoài YouTube (mở file trực tiếp hoặc xem trước trên web), game dùng một lớp giả lập SDK nhỏ, lưu tạm bằng localStorage. Lớp này không bao giờ chạy trên YouTube vì `ytgame.IN_PLAYABLES_ENV` là true ở đó. Thêm `#vi` vào URL để xem bản tiếng Việt khi chạy ngoài YouTube.

## Chạy thử local
Mở `index.html` trực tiếp, hoặc chạy `npx serve .` trong thư mục này. Để kiểm tra tích hợp thật, dùng Playables SDK Test Suite: developers.google.com/youtube/gaming/playables/test_suite

## Gửi lên YouTube
1. Điền form bày tỏ quan tâm của chương trình Playables (đang ở giai đoạn tiếp cận sớm).
2. Zip toàn bộ thư mục (index.html nằm ở thư mục gốc) và tải lên Playables Developer Portal.
3. Điền metadata: tên, mô tả, thumbnail (không chèn logo), tag accessibility.
