#!/usr/bin/env python3
import os, re, shutil, datetime

ROOT = os.path.expanduser('~/Political-science')
STUB = '''<script>
window.SC_QUEUE_PUSH = function(type, data) {
  window.__scQueue = window.__scQueue || [];
  window.__scQueue.push([type, data]);
};
</script>'''

def backup(path):
    ts = datetime.datetime.now().strftime('%Y%m%d_%H%M%S')
    b = path + '.bak_' + ts
    shutil.copy2(path, b)
    return b

def fix_html(path):
    s = open(path, encoding='utf-8', errors='ignore').read()
    original = s
    s = re.sub(r'<script>\s*\n?window\.SC_QUEUE_PUSH\s*=\s*function[\s\S]*?</script>\s*', '', s, flags=re.M)

    if '<head>' in s.lower():
        idx = s.lower().find('<head>') + len('<head>')
        s = s[:idx] + '\n' + STUB + '\n' + s[idx:]
    elif '<html' in s.lower():
        m = re.search(r'<html[^>]*>', s, re.I)
        if m:
            s = s[:m.end()] + '\n' + STUB + '\n' + s[m.end():]
        else:
            s = STUB + '\n' + s
    else:
        s = STUB + '\n' + s

    if s != original:
        b = backup(path)
        open(path, 'w', encoding='utf-8').write(s)
        return True, b
    return False, None

def main():
    html_files = []
    for dirpath, _, filenames in os.walk(ROOT):
        for f in filenames:
            if f.lower().endswith('.html'):
                html_files.append(os.path.join(dirpath, f))

    print(f"Found {len(html_files)} HTML files in {ROOT}\n")
    fixed = 0
    for f in sorted(html_files):
        try:
            changed, b = fix_html(f)
            if changed:
                print(f"✅ FIXED: {f} (backup: {os.path.basename(b)})")
                fixed += 1
            else:
                print(f"—  OK:    {f}")
        except Exception as e:
            print(f"❌ ERROR: {f}: {e}")
    print(f"\nTotal fixed: {fixed}")

if __name__ == '__main__':
    main()
