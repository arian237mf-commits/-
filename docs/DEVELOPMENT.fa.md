# راهنمای نگهداری لسان

**فقط main نسخهٔ جاری است.** چهار شاخهٔ زیر به ترتیب زمانی، نقاط بازیابی نسخه‌های قبلی‌اند. آن‌ها را دوباره در شاخهٔ اصلی ادغام نکنید. برای تغییر تازه از آخرین نسخهٔ main شروع کنید.

| نقطهٔ بازیابی | تغییر اصلی | ثبت |
| --- | --- | --- |
| codex/lisan-grammar-lab | درسنامه و کارگاه دستور | [3ba59ae](https://github.com/arian237mf-commits/-/commit/3ba59ae2eef5e6e1022a28119437138f7c4c1da2) |
| codex/lisan-l0 | فصل صفر و روخوانی | [ae28dab](https://github.com/arian237mf-commits/-/commit/ae28dabfffeeb8e199c92de55023a67d06655bdd) |
| codex/lisan-l1 | فصل یک، کارنامه و مأموریت‌ها | [9192e42](https://github.com/arian237mf-commits/-/commit/9192e421bd6a9538bc9ad78deaadca52a99d8af4) |
| codex/lisan-journey | مسیر اکتشافی و سنجش ترکیبی | [4e0c218](https://github.com/arian237mf-commits/-/commit/4e0c2184097b7aac60d8b1cb9bb39d2ec2d0c71b) |

## ساخت و آزمون

از ریشهٔ پروژه و با پایتون ۳ اجرا کنید. فایل تک‌صفحه‌ای و بستهٔ بازبین خروجی ساخت‌اند. در مخزن فقط کد، محتوای درس و دارایی‌های آن نگهداری می‌شوند. صدای زبان‌آموز و نسخه‌های پشتیبان را وارد مخزن نکنید.

```sh
python3 tools/build_course.py
python3 tools/journey_audit.py
python3 build.py
python3 tools/review_pack.py LISAN-Review.zip
python3 tools/verify_review.py LISAN-Review.zip
python3 -m http.server 3000 --bind 127.0.0.1
```

در ترمینال دوم، با Chromium و Playwright پایتون و ffmpeg آزمایش کنید.

```sh
python3 tests/audio.py
python3 tests/l0.py
python3 tests/transfer.py
python3 tests/production.py
python3 tests/journey.py
python3 tests/practicum.py
python3 tests/written.py
python3 tests/continuity.py
```

این آزمایش‌ها با داده و پاسخ شبیه‌سازی‌شده کار می‌کنند. آزمون یادگیری با انسان و تأیید تلفظ توسط متخصص به‌صورت جداگانه انجام می‌شوند.

### بررسی انتقال بین نسخه‌ها

به `tests/continuity.py` مسیر ورودی هر نسخهٔ پیشین را به عنوان آرگومان بدهید. این آزمون از هر مبدأ یک پشتیبان حاوی سه پاسخ در پنج آزمون و یک ضبط ساختگی می‌گیرد، در نمایهٔ جدید وارد می‌کند و بازگشت دوباره را می‌سنجد. برگهٔ واقعی زبان‌آموز یا گزارش بازبین در آزمایش لازم نیست.

ورودی چندفایلی همان `index.html` است. فایل تک‌صفحه‌ای را همیشه از روی سورس همان ثبت بسازید. گردش کار مخزن فقط ساخت و یکپارچگی را بررسی می‌کند و ضبط‌ها یا بستهٔ کامل را به‌عنوان انتشار عمومی بارگذاری نمی‌کند.
