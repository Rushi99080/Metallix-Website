"""Marks every editable text on the site pages with data-cms="key", in place.

The admin editor (assets/cms-edit.js) lets an admin change any element that has a data-cms key,
and assets/cms.js applies the saved text when the page loads. Keys come from the element's
tag and original text, so they stay the same when the page is edited later; the same text in the
same kind of element shares a key (one change updates every copy, such as repeated buttons or the
looping ticker), and text in the header, menu and footer gets a "shared." key so one change
applies on every page. Elements that already
have a key are left alone, so the script can be run again after adding new content.

usage: python3 scripts/cms_tag.py index.html services.html contact.html studio.html 404.html
"""
import hashlib
import re
import sys
from html.parser import HTMLParser

BLOCK_CANDIDATES = {"h1", "h2", "h3", "h4", "h5", "h6", "p", "li", "dt", "dd", "a", "span", "b", "strong",
                    "small", "figcaption", "label", "td", "th", "blockquote", "summary", "em"}
INLINE_OK = {"b", "strong", "i", "em", "span", "br", "small", "sup", "sub", "u", "mark", "abbr"}
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}
SKIP_INSIDE = {"head", "script", "style", "svg", "noscript", "template", "select", "button", "textarea", "form"}
# JS fills or controls these; their text must not be overwritten
SKIP_IDS = {"fabStage", "fabNav", "fabCode", "fabDim", "fabNo", "fabName", "configure", "sp", "toast"}
SKIP_CLASSES = {"studio", "hud", "tblock", "dim", "cm", "footmark", "stage", "pnav", "mq-track-x"}
SHARED_PARENTS = {"header", "footer"}


class Node:
    def __init__(self, tag, attrs, start, end_of_start):
        self.tag, self.attrs, self.start, self.eos = tag, dict(attrs), start, end_of_start
        self.children, self.text, self.parent = [], "", None


class Tree(HTMLParser):
    def __init__(self, src):
        super().__init__(convert_charrefs=True)
        self.src = src
        self.lines = [0]
        for m in re.finditer("\n", src):
            self.lines.append(m.end())
        self.root = Node("#root", [], 0, 0)
        self.stack = [self.root]

    def off(self):
        line, col = self.getpos()
        return self.lines[line - 1] + col

    def handle_starttag(self, tag, attrs):
        start = self.off()
        n = Node(tag, attrs, start, start + len(self.get_starttag_text()))
        n.parent = self.stack[-1]
        self.stack[-1].children.append(n)
        if tag not in VOID:
            self.stack.append(n)

    def handle_startendtag(self, tag, attrs):
        start = self.off()
        n = Node(tag, attrs, start, start + len(self.get_starttag_text()))
        n.parent = self.stack[-1]
        self.stack[-1].children.append(n)

    def handle_endtag(self, tag):
        for i in range(len(self.stack) - 1, 0, -1):
            if self.stack[i].tag == tag:
                del self.stack[i:]
                break

    def handle_data(self, data):
        self.stack[-1].children.append(data)


def text_of(n):
    out = []
    for c in n.children:
        out.append(c if isinstance(c, str) else text_of(c))
    return "".join(out)


def inline_only(n):
    for c in n.children:
        if isinstance(c, str):
            continue
        if c.tag not in INLINE_OK or not inline_only(c):
            return False
    return True


def skipped(n):
    p = n
    while p is not None:
        if p.tag in SKIP_INSIDE:
            return True
        if p.attrs.get("id") in SKIP_IDS:
            return True
        if set((p.attrs.get("class") or "").split()) & SKIP_CLASSES:
            return True
        p = p.parent
    return False


def shared(n):
    p = n.parent
    while p is not None:
        if p.tag in SHARED_PARENTS or p.attrs.get("id") == "menu":
            return True
        p = p.parent
    return False


def tag_file(path):
    src = open(path, encoding="utf-8").read()
    page = path.rsplit("/", 1)[-1].replace(".html", "")
    t = Tree(src)
    t.feed(src)
    inserts = []

    def walk(n):
        for c in n.children:
            if isinstance(c, str):
                continue
            if "data-cms" in c.attrs:
                continue
            txt = re.sub(r"\s+", " ", text_of(c)).strip()
            href = c.attrs.get("href") or ""
            ok = (
                c.tag in BLOCK_CANDIDATES
                and txt
                and inline_only(c)
                and not skipped(c)
                and not href.startswith(("tel:", "mailto:"))
                and "foot-addr" not in (c.attrs.get("class") or "")
                and len(txt) > 1
            )
            if ok:
                scope = "shared" if shared(c) else page
                key = f"{scope}.{hashlib.sha1((c.tag + ':' + txt).encode()).hexdigest()[:10]}"
                inserts.append((c.eos - (2 if src[c.eos - 2:c.eos] == "/>" else 1), f' data-cms="{key}"'))
            else:
                walk(c)

    walk(t.root)
    for pos, s in sorted(inserts, reverse=True):
        src = src[:pos] + s + src[pos:]
    open(path, "w", encoding="utf-8").write(src)
    return len(inserts)


for f in sys.argv[1:]:
    print(f, tag_file(f), "elements marked")
