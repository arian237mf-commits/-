# راهنمای نگهداری لسان

شاخهٔ اصلی پروژه `main` است. برای تغییر تازه از آخرین ثبت این شاخه شروع کنید. پیوندهای جدول به ثبت‌های ثابت اشاره می‌کنند و برای بررسی نسخه‌های قدیمی یا آزمون انتقال به کار می‌روند.

| نقطهٔ بازیابی | تغییر اصلی | ثبت |
| --- | --- | --- |
| codex/lisan-grammar-lab | درسنامه و کارگاه دستور | [3ba59ae](https://github.com/arian237mf-commits/-/commit/3ba59ae2eef5e6e1022a28119437138f7c4c1da2) |
| codex/lisan-l0 | فصل صفر و روخوانی | [ae28dab](https://github.com/arian237mf-commits/-/commit/ae28dabfffeeb8e199c92de55023a67d06655bdd) |
| codex/lisan-l1 | فصل یک، کارنامه و مأموریت‌ها | [9192e42](https://github.com/arian237mf-commits/-/commit/9192e421bd6a9538bc9ad78deaadca52a99d8af4) |
| codex/lisan-journey | مسیر اکتشافی و سنجش ترکیبی | [4e0c218](https://github.com/arian237mf-commits/-/commit/4e0c2184097b7aac60d8b1cb9bb39d2ec2d0c71b) |
| codex/lisan-assessment | سنجش Field، بایگانی آزمون‌ها و تمرین عملی | [a43a03b](https://github.com/arian237mf-commits/-/commit/a43a03be90d91609d87d7d5167ff092be041d70b) |
| codex/lisan-l2 | درس‌های فصل دو و آزمون‌های مبحث و فصل | [a846b53](https://github.com/arian237mf-commits/-/commit/a846b530ff334dbb00504776c987b7e56cc64953) |
| codex/lisan-l3-roots | فصل سه و پیوند ریشه‌ها به معجم | [70bdc44](https://github.com/arian237mf-commits/-/commit/70bdc44aea90957503114aee3e21058418cc2941) |

## اجرا و ساخت

از ریشهٔ پروژه با پایتون ۳٫۱۰ یا بالاتر اجرا کنید. ساخت نسخهٔ تک‌فایلی به کتابخانهٔ استاندارد پایتون نیاز دارد. برای اجرای وب محلی، پس از راه‌اندازی سرور [برنامه](http://127.0.0.1:3000/) را باز کنید.

```sh
python3 build.py
python3 -m http.server 3000 --bind 127.0.0.1
```

پس از هر تغییر برنامه، `python3 build.py` را اجرا و تغییرات `sw.js` را همراه کد ثبت کنید. تک‌فایل `Lisan.html` خروجی محلی است و در Git ثبت نمی‌شود. فرمان `python3 build.py --check` هماهنگی تک‌فایل ساخته‌شده و منابع را کنترل می‌کند. بسته‌های بازبینی را محلی نگه دارید. نسخه‌های پشتیبان، صدای زبان‌آموز و برگه‌های فردی را در مخزن قرار ندهید.

<a id="release"></a>
## انتشار خودکار تک‌فایل

[دانلود پایدار](https://github.com/arian237mf-commits/-/releases/latest/download/Lisan.html) · [فهرست انتشارها](https://github.com/arian237mf-commits/-/releases) · [گردش ساخت و انتشار](../.github/workflows/lisan-offline.yml)

۱. در درخواست ادغام، ساخت از روی منابع، آزمون‌های مرورگر و بررسی صوت اجرا می‌شوند. انتشار فقط از `main` انجام می‌شود.
۲. پس از ثبت تغییر در `main`، مرحلهٔ `verify` نسخهٔ ساخته‌شده را با آزمون‌های وب و آفلاین بررسی می‌کند و فقط همان HTML را برای یک روز بین مراحل نگه می‌دارد. بستهٔ بازبینی و پشتیبان شخصی در انتشار قرار نمی‌گیرند.
۳. مرحلهٔ `release` پس از موفقیت `verify` و `audio`، صحت فایل و آخرین ثبت روی شاخه را کنترل می‌کند. با مجوز `contents: write` از توکن خود GitHub Actions استفاده می‌کند. برچسب هر انتشار از `lisan-` و دوازده نویسهٔ اول شناسهٔ ثبت ساخته می‌شود. تک‌فایل و `Lisan.html.sha256` در بخش Assets قرار می‌گیرند. سپس گردش کار آن‌ها را دوباره دانلود و بررسی می‌کند.
۴. برای تکرار، در **Actions → Verify LISAN offline → Run workflow** شاخهٔ `main` را انتخاب کنید. اجرای دوبارهٔ همان ثبت، پیش‌نویس نیمه‌تمام را تکمیل می‌کند یا فایل منتشرشده را دوباره می‌سنجد. اگر هنگام ساخت ثبت تازه‌ای روی شاخه آمده باشد، اجرای قدیمی کنار می‌رود.

برای بررسی محلی، هر دو فایل را از یک انتشار در یک پوشه ذخیره کنید. در لینوکس از `sha256sum -c Lisan.html.sha256` و در macOS از `shasum -a 256 -c Lisan.html.sha256` استفاده کنید. در PowerShell خروجی `Get-FileHash -Algorithm SHA256 .\Lisan.html` را با مقدار داخل فایل دوم مقایسه کنید.

## نمایهٔ جست‌وجوی معجم

پس از هر تغییر در `data/dictionary.js`، فرمان `python3 tools/dictionary_forms.py` را پیش از ساخت تک‌فایل اجرا کنید. این ابزار با دادهٔ محلی فهرست ۳۵۵٬۴۷۳ صورت نوشتاری را می‌سازد. این عدد شامل واژه‌ها با پیشوند و پسوند هم می‌شود. ابزار با گزینهٔ `--check` همهٔ ارجاع‌ها را با متن منبع می‌سنجد. هنگام تغییر شیوهٔ یکسان‌سازی رسم‌الخط، `lexFold` و سازندهٔ نمایه را با هم آزمایش کنید.

## به‌روزرسانی محتوا و آزمون‌ها

برای بازسازی گزارش‌ها و اجرای آزمون‌ها، Node.js، ابزار ffmpeg و Playwright پایتون لازم‌اند. برای تکرار محیط مرورگر از فرمان‌های زیر در یک محیط مجازی پایتون استفاده کنید. آزمون‌ها در صورت دسترسی به `chromium` در مسیر اجرایی سیستم، آن را انتخاب می‌کنند.

```sh
python3 -m pip install playwright==1.62.0
python3 -m playwright install --only-shell chromium
python3 tools/build_course.py
python3 tools/content_audit.py
python3 tools/journey_audit.py
python3 tools/words_audit.py
python3 tools/l3_audit.py
python3 tools/l4_audit.py
python3 build.py
python3 build.py --check
python3 tools/grammar_audit.py
python3 tools/l1_audit.py
python3 tools/l2_audit.py LISAN-L2-Review.zip
python3 tools/review_pack.py LISAN-Field-Review.zip
python3 tools/verify_review.py LISAN-Field-Review.zip
node tests/verbs.mjs
python3 tests/audio.py
python3 tests/browser_checks.py
```

| فایل | روش به‌روزرسانی |
| --- | --- |
| `data/course.js` | گردآوری منابع با `tools/build_course.py` |
| `lessons.csv` و `recording-queue.csv` | ثبت همهٔ سطوح و صف ضبط با `tools/content_audit.py` |
| `learning-journey.csv` | بررسی مسیر دو فصل و بانک آزمون با `tools/journey_audit.py` |
| `L2-audit.csv`، `L2-exams.csv` و `L2-audio.csv` | تطبیق ۲۰۷ درس، ۱۸۰ سؤال و ۱۳۸ ضبط با مسیر فصل دو در `tools/l2_audit.py` |
| `L3-*.csv` و `root-*.csv` | تطبیق ۹۵ درس فصل سه و شواهد واژه‌ها در `tools/l3_audit.py` |
| `L4-*.csv` | تطبیق ۴۹ درس فصل چهار، ۱۱۶ سؤال و ۳۰ ضبط در `tools/l4_audit.py` |
| `sw.js` و `Lisan.html` | ساخت مجدد با `build.py` پس از تغییر برنامه، داده، صدا یا تصویر |
| `grammar-coverage.csv` و `Lisan-L1-audit.csv` | استخراج از آخرین نسخهٔ تک‌فایلی با دو ابزار ممیزی مرورگر |

جدول‌ها در `docs/content` هستند. تغییرات فایل‌های تولیدشده را پیش از ثبت با `git diff` بررسی کنید. [گردش کار گیت‌هاب](../.github/workflows/lisan-offline.yml) اختلاف خروجی ساخت با فایل‌های ثبت‌شده، پخش فنی صدا، ۱۸ جدول بستهٔ بازبینی و مسیر یادگیری در مرورگر را بررسی می‌کند. فقط تک‌فایل کامل با منابع تعبیه‌شده و فایل بررسی صحت آن در بخش دانلود هر انتشار قرار می‌گیرند.

## انتقال پیشرفت بین نسخه‌ها

`tests/browser_checks.py` یک سرور موقت محلی می‌سازد و پس از آزمون‌ها آن را می‌بندد. برای بررسی انتقال از نسخه‌های قبلی، مسیر `index.html` یا فایل تک‌صفحه‌ای آن‌ها را هم بدهید. برای اجرای جداگانهٔ همین آزمون می‌توانید از نمونهٔ زیر در مخزنی با تاریخچهٔ کامل استفاده کنید.

```sh
git worktree add --detach ../lisan-field ff6fe81
python3 tests/continuity.py ../lisan-field/index.html
```

آزمون از هر مبدأ یک پشتیبان با سه پاسخ در هر یک از ۹ آزمون شامل تعیین سطح، هفتگی و آزمون‌های مبحثی و جامع و یک ضبط ساختگی می‌گیرد. پس از بازیابی در نمایهٔ تازه، جمع پاسخ‌های منتقل‌شده و بایگانی‌شده باید برای هر آزمون سه باشد. ورود دوباره نباید ضبط تکراری ایجاد کند. آزمون واقعی بین دستگاه‌ها و ارزیابی تلفظ در [راهنمای آمادگی](content/STATUS.fa.md) آمده‌اند.
