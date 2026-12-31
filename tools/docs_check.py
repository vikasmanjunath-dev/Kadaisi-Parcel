#!/usr/bin/env python3
"""Mechanical checks for docs/ (stdlib only). Run from the repository root: python3 tools/docs_check.py

Checks: header block, relative links, listed-in-README, referenced ID is defined in its home file,
test and code paths named in backticks exist, mermaid fences, stamp commit, no stale placeholder text.
Exit code 1 if any error. Warnings do not fail the run.
"""
import glob, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
docs = sorted(glob.glob('docs/**/*.md', recursive=True)) + ['CHANGELOG.md']
errors, warns = [], []
err = lambda f, m: errors.append(f'{f}: {m}')
warn = lambda f, m: warns.append(f'{f}: {m}')
text = {f: open(f, encoding='utf8').read() for f in docs}

# 1 header block (CHANGELOG is exempt)
HEAD = ['Version:', 'Owner:', 'Classification:', 'Source of truth:', 'Current as of:']
for f in docs:
    if f == 'CHANGELOG.md':
        continue
    head = '\n'.join(text[f].split('\n')[:10])
    if not text[f].startswith('# KP-'):
        err(f, 'title must start with "# KP-<ID> "')
    for h in HEAD:
        if h not in head:
            err(f, f'header block lacks "{h}"')
    if '## Document control' not in text[f]:
        err(f, 'no Document control table')

# 2 relative links
for f in docs:
    for m in re.finditer(r'\[[^\]]*\]\(([^)\s]+)\)', text[f]):
        t = m.group(1)
        if t.startswith(('http', 'mailto:', '#')):
            continue
        p = os.path.normpath(os.path.join(os.path.dirname(f), t.split('#')[0]))
        if not os.path.exists(p):
            err(f, f'broken link {t}')

# 3 every docs file is listed in the README index
readme = text['docs/README.md']
for f in docs:
    if f in ('docs/README.md', 'CHANGELOG.md'):
        continue
    rel = os.path.relpath(f, 'docs')
    if f'({rel})' not in readme:
        err('docs/README.md', f'{rel} is not listed in the index')

# 4 referenced IDs are defined in their home file
HOME = {'FR': 'docs/specs/FRD.md', 'BRULE': 'docs/specs/FRD.md', 'NFR': 'docs/specs/NFR.md',
        'US': 'docs/specs/STORIES.md', 'AC': 'docs/specs/STORIES.md', 'API': 'docs/specs/API.md',
        'TH': 'docs/security/THREAT_MODEL.md', 'CL': 'docs/NOT_MEASURED.md', 'OQ': 'docs/DECISIONS.md',
        'F': 'docs/reports/AUDIT_2026-12-20.md', 'BR': 'docs/specs/BRD.md'}
WITHDRAWN = {'F-05'}
for f in docs:
    scan = re.sub(r'Next free:[^\n]*', '', text[f])  # a counter names the next ID, which is not defined yet
    for m in set(re.finditer(r'(?<![A-Za-z0-9`-])(FR|BRULE|NFR|US|AC|API|TH|CL|OQ|F|BR)-(\d{2})\b', scan)):
        pre, n = m.group(1), m.group(2)
        key = f'{pre}-{n}'
        home = text.get(HOME[pre], '')
        # defined means the ID appears in a table row of its home file (a range names both ends)
        in_table = any(line.lstrip().startswith('|') and key in line for line in home.split('\n'))
        if key in WITHDRAWN:
            continue
        if not in_table:
            err(f, f'{key} is not defined in {HOME[pre]}')

# 5 files named in backticks exist
tests = {os.path.relpath(p, 'tests') for p in glob.glob('tests/**/*.*', recursive=True)}
def exists(tok):
    tok = tok.split(':')[0].rstrip('/')
    if any(c in tok for c in '*<>{}$ ') or tok.startswith(('http', '-', '/')):
        return True
    if re.match(r'^(src|supabase|scripts|public|tests|tools|docs|\.github)/', tok) or tok in ('package.json', 'package-lock.json', 'vercel.json', 'README.md', 'RUNBOOK.md', 'SECURITY.md', 'blueprint.md', 'goals.md', 'plan.md', 'tracker.md', 'LOG.md', 'BUGS.md', 'AUDIT.md', 'TEST_REPORT.md', 'MARKET.md', 'CONTRIBUTING.md', 'CHANGELOG.md', '.nvmrc', '.env.example', 'tailwind.config.js', 'playwright.config.ts'):
        return os.path.exists(tok)
    if re.search(r'\.(test|spec)\.tsx?$', tok):
        return tok in tests or any(t.endswith('/' + tok) for t in tests)
    return True
for f in docs:
    for m in re.finditer(r'`([^`\n]+)`', text[f]):
        if not exists(m.group(1)):
            err(f, f'path not found: {m.group(1)}')

# 5b path:line references must point inside the file
for f in docs:
    for m in re.finditer(r'`([A-Za-z0-9_./-]+\.[a-z]+):(\d+)(?:-(\d+))?`', text[f]):
        p, a, b = m.group(1), int(m.group(2)), int(m.group(3) or m.group(2))
        if os.path.exists(p):
            n = len(open(p, encoding='utf8', errors='ignore').read().split('\n'))
            if max(a, b) > n:
                err(f, f'{p}:{max(a, b)} is past the end of the file ({n} lines)')
# 6 mermaid fences
for f in docs:
    body = text[f]
    if body.count('```') % 2:
        err(f, 'unbalanced code fences')
    for m in re.finditer(r'```mermaid\n(\w+)', body):
        if m.group(1) not in ('flowchart', 'sequenceDiagram', 'stateDiagram', 'stateDiagram-v2', 'erDiagram', 'gantt', 'classDiagram'):
            err(f, f'unknown mermaid type {m.group(1)}')

# 7 stamp commit
try:
    head = subprocess.check_output(['git', 'rev-parse', '--short', 'HEAD'], text=True).strip()
    for f in docs:
        m = re.search(r'Current as of: ([0-9a-f]{7})', text[f])
        if m and m.group(1) != head:
            warn(f, f'stamp {m.group(1)} is older than HEAD {head}: refresh or say why not')
except Exception:
    warn('git', 'no git history, stamp not compared')

# 8 placeholders must be explicit
for f in docs:
    for m in re.finditer(r'\b(TBD|TODO|lorem|xxx)\b', text[f], re.I):
        err(f, f'placeholder word {m.group(0)}; use [UNKNOWN: question -> owner]')
    for m in re.finditer(r'\[UNKNOWN:([^\]]*)\]', text[f]):
        if '->' not in m.group(1):
            err(f, f'[UNKNOWN:{m.group(1)}] has no owner after "->"')

# 9 banned words need a number nearby
BAN = re.compile(r'\b(accurate|robust|production-ready|bulletproof)\b', re.I)
for f in docs:
    for i, line in enumerate(text[f].split('\n'), 1):
        if BAN.search(line) and not re.search(r'\d|must not|MUST NOT', line):
            warn(f'{f}:{i}', 'quality word without a number')

for w in warns:
    print('WARN ', w)
for e in errors:
    print('ERROR', e)
print(f'{len(docs)} documents checked, {len(errors)} errors, {len(warns)} warnings')
sys.exit(1 if errors else 0)
