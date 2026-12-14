# NEXORA

NEXORA là ứng dụng nhắn tin cho bạn bè và nhóm nhỏ. Giao diện Remix nằm ở `apps/web`. API Laravel, Sanctum và máy chủ realtime Reverb nằm ở `apps/api`.

## Chạy trên Windows

Cần Node.js 20 trở lên, npm, Composer, PHP 8.2 trở lên có `pdo_mysql`, máy chủ MySQL và Windows PowerShell.

1. Khi cài mới, tạo cơ sở dữ liệu MySQL `nexora` và một tài khoản có quyền chạy migration trên cơ sở dữ liệu đó. `setup.bat` tạo `apps/api/.env` nếu chưa có. Nếu thiết lập MySQL của bạn khác cấu hình mẫu, điền các biến `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME` và `DB_PASSWORD` trong tệp này, rồi chạy lại `setup.bat`. Dùng `setup.bat -Demo` một lần trên cơ sở dữ liệu trống nếu cần dữ liệu mẫu.
2. Chạy `start.bat` và mở [NEXORA](http://localhost:5173). Giữ cửa sổ console mở khi phát triển.
3. Nhấn Ctrl+C trong console hoặc chạy `stop.bat` để dừng. Watchdog dọn tiến trình do NEXORA khởi động khi console đóng. Nếu cổng đã bị chiếm lúc khởi động, script in cổng và PID để bạn xác định tiến trình đang sử dụng.

| Dịch vụ | Cổng | Tệp nhật ký |
| --- | --- | --- |
| Remix/Vite | 5173 | `logs/web.*.log` |
| Laravel API | 8000 | `logs/api.*.log` |
| Reverb | 8080 | `logs/reverb.*.log` |
| Laravel queue worker | — | `logs/queue.*.log` |

Trình duyệt gọi API và Sanctum qua Vite để cookie giữ cùng origin. Dùng nhất quán `http://localhost:5173` khi chạy local. Tệp `apps/api/.env` điều khiển cấu hình API, xác thực email và mail. Với `MAIL_MAILER=log`, liên kết đặt lại mật khẩu và xác thực được ghi vào `apps/api/storage/logs/laravel.log`.

## Kiểm chứng

Laravel chạy kiểm thử trên cơ sở dữ liệu MySQL riêng `nexora_test`. Cấp quyền cho tài khoản kiểm thử trên cơ sở dữ liệu này. Bộ kiểm thử tạo lại các bảng, vì vậy cấu hình kiểm thử cần trỏ đến cơ sở dữ liệu riêng.

```powershell
npm.cmd --prefix apps/web run typecheck
npm.cmd --prefix apps/web run build
Push-Location apps/api
php artisan test
Pop-Location
```

Với dữ liệu demo, mở hai hồ sơ trình duyệt riêng biệt và đăng nhập bằng `mai.anh@nexora.test` và `bao.long@nexora.test`. Mật khẩu của cả hai tài khoản demo là `password`. Mở hội thoại giữa hai tài khoản, gửi một tin theo mỗi hướng và kiểm tra tin đến tự động. Sau khi dừng, xác nhận ba cổng không còn listener.

```powershell
Get-NetTCPConnection -State Listen |
  Where-Object { $_.LocalPort -in 8000, 8080, 5173 }
```

