"""Export the same handouts as the print action. Run build.py and serve the repo on localhost:3000 first."""
from pathlib import Path
import sys
import shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
output = root / 'docs/content/LISAN-grammar.pdf'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(reduced_motion='reduce')
    page.goto((sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:3000/') + 'Lisan.html#gram/all')
    page.wait_for_selector('.book-index')
    page.emulate_media(media='print')
    page.evaluate("""async () => {
      document.title='LISAN | دستور زبان عربی برای فارسی‌زبانان'
      for (const d of $$('.handout details')) d.open=true
      if ($$('.handout article').length!==C.gram.length ||
          $$('.handout .subtopic').length!==C.syntax.length) throw Error('Incomplete handouts')
      await document.fonts.ready
    }""")
    page.pdf(path=output,format='A4',print_background=True,outline=True,
             margin={'top':'15mm','right':'16mm','bottom':'18mm','left':'16mm'},
             display_header_footer=True,header_template='<i></i>',
             footer_template='<div style="width:100%;margin:0 16mm;text-align:center;color:#245948;font:10px sans-serif">L I S A N　 /　 <span class="pageNumber"></span>　 /　 <span class="totalPages"></span></div>')
    browser.close()
    print(output, output.stat().st_size)
