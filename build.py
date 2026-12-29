#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""يبني صفحات HTML ثابتة لكل تطبيق + sitemap + robots + كارت مشاركة.
بيتشافى من apps.json و site.json بس، ومحتاجش أي مكتبة غير Pillow للصور.
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
SITE_BASE = "https://mb-codelab.pages.dev"
RELEASE_BASE = "https://github.com/mohamedhelmybadr5-maker/mb-codelab/releases/download/"
APP_URL = SITE_BASE + "/app/"          # لينك قصير: /app/<id>
ICON_RE = re.compile(r"^[A-Za-z0-9._-]+\.(png|jpg|jpeg|webp)$")
CSS_V = "19"
THEME_V = "6"
SITE_V = "17"

ICONS = {
    "download": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m7 11 5 5 5-5"/><path d="M5 21h14"/></svg>',
    "check": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4 12.5 5 5L20 6.5"/></svg>',
    "arrow": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m11 18-6-6 6-6"/></svg>',
    "shield": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v6c0 4.4-3 7.6-7 9-4-1.4-7-4.6-7-9V6z"/><path d="m9 12 2 2 4-4"/></svg>',
    "spark": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/></svg>',
    "list": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/></svg>',
    "clock": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    "warn": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4 2.8 20h18.4z"/><path d="M12 10v4M12 17h.01"/></svg>',
    "key": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="4"/><path d="m11 11 9 9M17 17l2-2M14 14l2-2"/></svg>',
    "share": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.6 6.8-4M8.6 13.4l6.8 4"/></svg>',
}

CSP = ("default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; "
       "connect-src 'self' https://api.github.com; media-src 'none'; object-src 'none'; frame-src 'none'; "
       "worker-src 'none'; base-uri 'none'; form-action 'none'; upgrade-insecure-requests")


def clean(v):
    if v is None:
        return ""
    s = str(v).strip()
    if s in ("null", "undefined", "NaN"):
        return ""
    return s


def esc(s):
    s = clean(s)
    return (s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
             .replace('"', "&quot;").replace("'", "&#39;"))


def safe_apk_url(u):
    u = clean(u)
    if not u.startswith(RELEASE_BASE):
        return None
    if not u.lower().endswith(".apk"):
        return None
    if any(c in u for c in ('"', "'", "<", ">", " ", "\n", "\t")):
        return None
    return u


def icon_name(app):
    src = clean(app.get("icon"))
    return src if ICON_RE.match(src) else None


def category_label(categories, cid):
    for c in categories:
        if clean(c.get("id")) == clean(cid):
            return clean(c.get("label")) or "تطبيق"
    return "تطبيق"


def truncate(text, limit=155):
    t = clean(text)
    if len(t) <= limit:
        return t
    cut = t[:limit]
    sp = cut.rfind(" ")
    return (cut[:sp] if sp > limit - 25 else cut).strip() + "…"


def header(prefix):
    return f"""<a class="skip" href="#main">تخطى إلى المحتوى</a>
<header class="site-header">
  <div class="container header-inner">
    <a class="brand" href="{prefix}/index.html" aria-label="MB CodeLab — الرئيسية">
      <span class="brand-mark" aria-hidden="true">MB</span>
      <span><span>MB CodeLab</span><small>تطبيقات محمد بدر</small></span>
    </a>
    <button class="icon-btn menu-btn" id="menu-btn" type="button" aria-label="القائمة" aria-expanded="false" aria-controls="nav"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
    <nav class="nav" id="nav" aria-label="التنقل">
        <a href="{prefix}/index.html">الرئيسية</a>
        <a href="{prefix}/apps.html" aria-current="page">التطبيقات</a>
        <a href="{prefix}/install.html">التثبيت</a>
        <a href="{prefix}/privacy.html">الخصوصية</a>
        <a href="{prefix}/developer.html">المطور</a>
    </nav>
    <button class="icon-btn theme-btn" id="theme-btn" type="button" aria-label="الوضع الفاتح" aria-pressed="false"><svg class="moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a6.5 6.5 0 0 0 9.8 9.8z"/></svg><svg class="sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M18.8 5.2l-1.4 1.4M6.6 17.4l-1.4 1.4"/></svg></button>
  </div>
</header>"""


def footer(prefix):
    return f"""<footer class="site-footer">
  <div class="container">
    <div class="footer-inner">
      <div>
        <a class="brand" href="{prefix}/index.html">
          <span class="brand-mark" aria-hidden="true">MB</span>
          <span><span>MB CodeLab</span><small>تطبيقات أندرويد عربية</small></span>
        </a>
        <p class="footer-links mt-14">تطبيقات من تطوير محمد بدر — تحميل مباشر وآمن.</p>
      </div>
      <nav class="footer-links" aria-label="روابط الفوتر">
        <a href="{prefix}/apps.html">التطبيقات</a>
        <a href="{prefix}/install.html">طريقة التثبيت</a>
        <a href="{prefix}/privacy.html">سياسة الخصوصية</a>
        <a href="{prefix}/developer.html">المطور</a>
      </nav>
    </div>
    <div class="footer-bottom">
      <span>© 2026 MB CodeLab — محمد بدر</span>
      <span>بدون تتبّع ولا كوكيز</span>
    </div>
  </div>
</footer>"""


def download_cta(app, block=True):
    url = safe_apk_url((app.get("download") or {}).get("url"))
    if not url or not isinstance(app.get("sizeBytes"), int):
        return '<span class="pill soon pill-block" title="التطبيق لسه مش منشور للتحميل">قريب</span>'
    meta = " · ".join([x for x in [clean(app.get("sizeLabel")), ("إصدار " + clean(app.get("version"))) if clean(app.get("version")) else ""] if x])
    fn = clean((app.get("download") or {}).get("fileName"))
    small = f'<small>{esc(meta)}</small>' if meta else ""
    return (f'<a class="btn btn-primary btn-dl{" btn-block" if block else ""}" href="{esc(url)}" '
            f'rel="noopener noreferrer" download="{esc(fn)}" aria-label="تحميل {esc(app.get("name"))} APK">'
            f'<span class="btn-dl-main">{ICONS["download"]}تحميل APK</span>{small}</a>')


def panel(title, icon, inner, reveal=True):
    cls = "panel reveal in" if reveal else "panel"
    return f'<section class="{cls}"><h2>{ICONS[icon]}{esc(title)}</h2>{inner}</section>'


def spec_row(label, value):
    v = clean(value)
    if not v:
        return ""
    return f"<div><dt>{esc(label)}</dt><dd>{esc(v)}</dd></div>"


def app_page(app, data):
    categories = data.get("categories") or []
    name = clean(app.get("name"))
    tagline = clean(app.get("tagline"))
    desc = clean(app.get("description")) or tagline
    meta_desc = truncate(tagline + " — " + desc if tagline else desc, 155)
    url = APP_URL + clean(app.get("id"))
    icon = icon_name(app)
    og_image = f"{SITE_BASE}/og/{clean(app.get('id'))}.png"
    title = f"{name} — تحميل APK | MB CodeLab"

    icon_html = ""
    if icon:
        icon_html = (f'<div class="detail-icon"><img src="../{esc(icon)}" alt="أيقونة {esc(name)}" '
                     f'width="112" height="112" decoding="async" fetchpriority="high"></div>')

    pills = [f'<span class="pill accent">{esc(category_label(categories, app.get("category")))}</span>']
    if clean(app.get("version")):
        pills.append(f'<span class="pill">إصدار {esc(app.get("version"))}</span>')
    if clean(app.get("sizeLabel")):
        pills.append(f'<span class="pill">{esc(app.get("sizeLabel"))}</span>')
    if clean(app.get("minAndroid")):
        pills.append(f'<span class="pill">أندرويد {esc(app.get("minAndroid"))}+</span>')

    # left column
    left = [panel("نبذة", "list", f'<p class="tagline">{esc(desc)}</p>')]

    feats = [clean(f) for f in (app.get("features") or []) if clean(f)]
    if feats:
        lis = "".join(f'<li>{ICONS["check"]}<span>{esc(f)}</span></li>' for f in feats)
        left.append(panel("المميزات", "spark", f'<ul class="feature-list">{lis}</ul>'))

    perms = app.get("permissions")
    if isinstance(perms, list) and perms:
        rows = "".join(
            f'<tr><td><strong>{esc(p.get("label"))}</strong><br><code>{esc(p.get("name"))}</code></td>'
            f'<td>{esc(p.get("why"))}</td></tr>' for p in perms)
        left.append(panel("الأذونات وسببها", "key",
                          '<table class="perm"><thead><tr><th>الإذن</th><th>ليه محتاجه</th></tr></thead>'
                          f'<tbody>{rows}</tbody></table>'))
    elif perms is None:
        left.append(panel("الأذونات وسببها", "key", '<p class="tagline">قائمة الأذونات هتتضاف مع نشر التطبيق.</p>'))
    else:
        left.append(panel("الأذونات وسببها", "shield", '<p class="tagline">التطبيق ده مش بيطلب أي صلاحية.</p>'))

    log_items = [c for c in (app.get("changelog") or [])
                 if clean(c.get("version")) and ([clean(n) for n in (c.get("notes") or []) if clean(n)] or clean(c.get("date")))]
    if log_items:
        items = ""
        for c in log_items:
            notes = [clean(n) for n in (c.get("notes") or []) if clean(n)]
            ul = ("<ul>" + "".join(f"<li>{esc(n)}</li>" for n in notes) + "</ul>") if notes else ""
            when = f"<time>{esc(c.get('date'))}</time>" if clean(c.get("date")) else ""
            items += f'<div class="tl-item"><div class="tl-head"><strong>الإصدار {esc(c.get("version"))}</strong>{when}</div>{ul}</div>'
        left.append(panel("سجل التحديثات", "clock", f'<div class="timeline">{items}</div>'))

    vers = [v for v in (app.get("versions") or []) if safe_apk_url(v.get("url"))]
    if len(vers) > 1:
        rows = ""
        for i, v in enumerate(vers):
            sub = " · ".join([x for x in [clean(v.get("sizeLabel")), clean(v.get("date"))] if x])
            rows += ('<div class="tl-item"><div class="tl-head"><strong>الإصدار ' + esc(v.get("version")) +
                     (" (الأحدث)" if i == 0 else "") + '</strong>' +
                     ('<time>' + esc(v.get("date")) + '</time>' if clean(v.get("date")) else '') + '</div>' +
                     ('<p class="tagline">' + esc(sub) + '</p>' if sub else '') +
                     '<a class="btn btn-ghost" href="' + esc(safe_apk_url(v.get("url"))) + '" rel="noopener noreferrer" download="' +
                     esc(v.get("fileName")) + '">تحميل ' + esc(v.get("version")) + '</a></div>')
        left.append(panel("كل الإصدارات", "download", '<div class="timeline">' + rows + '</div>'))

    shots = [s for s in (app.get("screenshots") or []) if ICON_RE.match(clean(s))]
    if shots:
        imgs = "".join(f'<img src="../{esc(s)}" alt="صورة من {esc(name)}" width="240" height="520" loading="lazy" decoding="async">' for s in shots)
        left.append(panel("صور من التطبيق", "spark", f'<div class="shots">{imgs}</div>'))

    # right column
    specs = "".join([
        spec_row("الإصدار", app.get("version")),
        spec_row("الحجم", app.get("sizeLabel")),
        spec_row("آخر تحديث", app.get("updated")),
        spec_row("أقل إصدار أندرويد", (clean(app.get("minAndroid")) + "+") if clean(app.get("minAndroid")) else ""),
        spec_row("اسم الحزمة", app.get("package")),
    ])
    right = [panel("بيانات التطبيق", "shield", f'<dl class="specs">{specs}</dl>')]

    if clean(app.get("sha256")):
        right.append(panel("بصمة الملف", "key",
                           '<p class="tagline">SHA-256 للملف اللي هتحمّله — تقدر تتأكد منه بعد التحميل.</p>'
                           f'<p><code class="hash">{esc(app.get("sha256"))}</code></p>'))
    right.append(f'<div class="note">{ICONS["warn"]}<p>التطبيق بيتثبّت من برّه المتجر، فيظهر تحذير «تثبيت من مصدر غير معروف» — اسمح بيه للتطبيق ده بس.</p></div>')
    right.append(f'<p class="panel-note"><a class="link-more" href="../install.html">طريقة التثبيت خطوة بخطوة{ICONS["arrow"]}</a></p>')

    has_dl = bool(safe_apk_url((app.get("download") or {}).get("url"))) and isinstance(app.get("sizeBytes"), int)
    foot_meta = (" · ".join([x for x in [clean(app.get("sizeLabel")), ("إصدار " + clean(app.get("version"))) if clean(app.get("version")) else ""] if x])
                 if has_dl else "التطبيق لسه مش منشور للتحميل — هيتضاف هنا أول ما ينزل.")

    ld = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": name,
        "description": truncate(desc, 300),
        "url": url,
        "operatingSystem": "Android " + (clean(app.get("minAndroid")) + "+" if clean(app.get("minAndroid")) else ""),
        "applicationCategory": "GameApplication" if clean(app.get("category")) in ("games", "puzzles", "quiz") else "UtilitiesApplication",
        "softwareVersion": clean(app.get("version")),
        "fileSize": clean(app.get("sizeLabel")),
        "inLanguage": "ar",
        "offers": {"@type": "Offer", "price": "0", "priceCurrency": "EGP"},
        "publisher": {"@type": "Person", "name": "محمد بدر"},
    }
    if icon:
        ld["image"] = f"{SITE_BASE}/{icon}"
    ld_json = json.dumps(ld, ensure_ascii=False).replace("</", "<\\/")

    return f"""<!doctype html>
<html lang="ar" dir="rtl" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(meta_desc)}">
<link rel="canonical" href="{esc(url)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="MB CodeLab">
<meta property="og:locale" content="ar_AR">
<meta property="og:title" content="{esc(name)} — {esc(tagline)}">
<meta property="og:description" content="{esc(meta_desc)}">
<meta property="og:url" content="{esc(url)}">
<meta property="og:image" content="{esc(og_image)}">
<meta property="og:image:secure_url" content="{esc(og_image)}">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{esc(name)} — {esc(tagline)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(name)} — {esc(tagline)}">
<meta name="twitter:description" content="{esc(meta_desc)}">
<meta name="twitter:image" content="{esc(og_image)}">
<meta http-equiv="Content-Security-Policy" content="{CSP}">
<meta name="referrer" content="no-referrer">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#f6f9fc">
<link rel="icon" href="../favicon.svg" type="image/svg+xml">
<link rel="preload" href="../cairo-arabic.woff2" as="font" type="font/woff2" crossorigin>
<script src="../theme-init.js?v={THEME_V}"></script>
<link rel="stylesheet" href="../style.css?v={CSS_V}">
<script type="application/ld+json">{ld_json}</script>
</head>
<body>
{header("../")}
<main id="main">
<div class="container" id="app-detail" data-app-id="{esc(app.get('id'))}">
  <section class="detail-hero">
    {icon_html}
    <div>
      <h1>{esc(name)}</h1>
      <p class="tagline">{esc(tagline)}</p>
      <div class="detail-meta">{"".join(pills)}</div>
    </div>
    <div class="detail-cta">
      {download_cta(app)}
      <div class="share-wrap">
        <button class="btn btn-ghost" id="share-btn" type="button" aria-haspopup="true" aria-expanded="false">{ICONS["share"]}مشاركة التطبيق</button>
        <div class="share-menu" id="share-menu" hidden>
          <a href="#" id="share-wa" rel="noopener noreferrer" target="_blank">واتساب</a>
          <a href="#" id="share-fb" rel="noopener noreferrer" target="_blank">فيسبوك</a>
          <button type="button" id="share-copy">نسخ اللينك</button>
        </div>
      </div>
    </div>
  </section>
  <div class="split">
    <div>{"".join(left)}</div>
    <div>{"".join(right)}</div>
  </div>
  <section class="panel reveal in download-foot">
    <div>
      <h2>نزّل {esc(name)}</h2>
      <p class="tagline">{esc(foot_meta)}</p>
    </div>
    {download_cta(app, block=False)}
  </section>
</div>
</main>
{footer("../")}
<script src="../site.js?v={SITE_V}" defer></script>
</body>
</html>
"""


def build_pages(data, out_dir):
    apps = [a for a in (data.get("apps") or []) if clean(a.get("id")) and clean(a.get("id")) not in (data.get("hidden") or [])]
    os.makedirs(out_dir, exist_ok=True)
    written = []
    for app in apps:
        page = app_page(app, data)
        path = os.path.join(out_dir, clean(app["id"]) + ".html")
        with open(path, "w", encoding="utf-8") as fh:
            fh.write(page)
        written.append((app, path))
    return written


def build_sitemap(data, written):
    lines = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    updated = clean((data.get("site") or {}).get("updated")) or "2026-12-30"
    for path, prio in [("/", "1.0"), ("/apps.html", "0.9"), ("/install.html", "0.6"),
                       ("/privacy.html", "0.4"), ("/developer.html", "0.5")]:
        lines.append(f"  <url><loc>{SITE_BASE}{path}</loc><lastmod>{updated}</lastmod>"
                     f"<changefreq>weekly</changefreq><priority>{prio}</priority></url>")
    for app, _ in written:
        last = clean(app.get("updated")) or updated
        lines.append(f"  <url><loc>{APP_URL}{clean(app.get('id'))}</loc><lastmod>{last}</lastmod>"
                     f"<changefreq>weekly</changefreq><priority>0.8</priority></url>")
    lines.append("</urlset>\n")
    with open(os.path.join(ROOT, "sitemap.xml"), "w", encoding="utf-8") as fh:
        fh.write("\n".join(lines))
    with open(os.path.join(ROOT, "robots.txt"), "w", encoding="utf-8") as fh:
        fh.write("User-agent: *\nAllow: /\n\nSitemap: %s/sitemap.xml\n" % SITE_BASE)


def main():
    with open(os.path.join(ROOT, "apps.json"), encoding="utf-8") as fh:
        data = json.load(fh)
    written = build_pages(data, os.path.join(ROOT, "app"))
    build_sitemap(data, written)
    print("صفحات ثابتة:", len(written))
    for app, path in written:
        print("  ", os.path.relpath(path, ROOT), clean(app.get("name")))
    return 0


if __name__ == "__main__":
    sys.exit(main())


# ---------------------------------------------------------------- share cards
OG_W, OG_H = 1200, 630
OG_BG = (246, 249, 252)
OG_INK = (11, 26, 40)
OG_MUTED = (68, 88, 110)
OG_ACCENT = (10, 122, 92)
OG_ACCENT2 = (31, 111, 208)


def _font(weight, size):
    from PIL import ImageFont
    path = os.path.join(ROOT, "assets", "cairo-%s.ttf" % weight)
    return ImageFont.truetype(path, size)


def _wrap(draw, text, font, max_w):
    words = clean(text).split()
    lines, cur = [], ""
    for w in words:
        trial = (cur + " " + w).strip()
        if draw.textlength(trial, font=font, direction="rtl", language="ar") <= max_w or not cur:
            cur = trial
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def build_og(app):
    """كارت مشاركة 1200×630: أيقونة التطبيق + اسمه + وصفه."""
    try:
        from PIL import Image, ImageDraw
    except Exception:
        return None
    aid = clean(app.get("id"))
    icon = icon_name(app)
    card = Image.new("RGB", (OG_W, OG_H), OG_BG)
    d = ImageDraw.Draw(card)

    # شريط علوي متدرّج
    for x in range(OG_W):
        t = x / (OG_W - 1)
        col = tuple(int(OG_ACCENT[i] + (OG_ACCENT2[i] - OG_ACCENT[i]) * t) for i in range(3))
        d.line([(x, 0), (x, 7)], fill=col)

    # دائرة خلفية خفيفة خلف الأيقونة
    d.ellipse([36, 120, 456, 540], fill=(238, 243, 249))

    if icon:
        try:
            ic = Image.open(os.path.join(ROOT, icon)).convert("RGBA")
            size = 300
            ic = ic.resize((size, size), Image.LANCZOS)
            mask = Image.new("L", (size, size), 0)
            ImageDraw.Draw(mask).rounded_rectangle([0, 0, size - 1, size - 1], radius=68, fill=255)
            pos = (96, 180)
            card.paste(ic, pos, Image.composite(ic.split()[3], mask, mask))
        except Exception:
            pass

    bold_big = _font("bold", 72)
    bold_mid = _font("bold", 34)
    reg = _font("regular", 34)
    bold_small = _font("bold", 27)

    right = OG_W - 72

    def rtl(draw, xy_right, y, text, font, fill):
        w = draw.textlength(text, font=font, direction="rtl", language="ar")
        draw.text((xy_right - w, y), text, font=font, fill=fill, anchor="la", direction="rtl", language="ar")

    name_lines = _wrap(d, clean(app.get("name")), bold_big, 620)[:2]
    y = 150
    for line in name_lines:
        rtl(d, right, y, line, bold_big, OG_INK)
        y += 84

    y += 6
    for line in _wrap(d, clean(app.get("tagline")), reg, 640)[:2]:
        rtl(d, right, y, line, reg, OG_MUTED)
        y += 48

    meta = " · ".join([x for x in [
        ("إصدار " + clean(app.get("version"))) if clean(app.get("version")) else "",
        clean(app.get("sizeLabel")),
        "تحميل مباشر APK",
    ] if x])
    rtl(d, right, y + 14, meta, bold_mid, OG_ACCENT)

    foot = "MB CodeLab — mb-codelab.pages.dev"
    fw = d.textlength(foot, font=bold_small)
    d.text((right - fw, OG_H - 62), foot, font=bold_small, fill=OG_MUTED)

    out_dir = os.path.join(ROOT, "og")
    os.makedirs(out_dir, exist_ok=True)
    path = os.path.join(out_dir, aid + ".png")
    card.save(path, optimize=True)
    return path
