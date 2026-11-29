"""Outils communs : conversion HTML -> LaTeX, échappement, tableaux, figures."""
import html as _html
import re

UNI = {
    "ρ": r"$\rho$", "λ": r"$\lambda$", "σ": r"$\sigma$", "ξ": r"$\xi$", "π": r"$\pi$", "μ": r"$\mu$", "α": r"$\alpha$",
    "β": r"$\beta$", "θ": r"$\theta$", "φ": r"$\varphi$", "χ": r"$\chi$", "Δ": r"$\Delta$", "τ": r"$\tau$", "γ": r"$\gamma$",
    "≥": r"$\geq$", "≤": r"$\leq$", "×": r"$\times$", "−": r"\textminus{}", "→": r"$\rightarrow$", "←": r"$\leftarrow$",
    "↗": r"$\nearrow$", "↘": r"$\searrow$", "≈": r"$\approx$", "±": r"$\pm$", "≠": r"$\neq$", "∞": r"$\infty$",
    "²": r"\textsuperscript{2}", "³": r"\textsuperscript{3}", "‰": r"\textperthousand{}", "€": r"\texteuro{}",
    " ": "~", " ": r"\,", " ": r"\,", "…": r"\ldots{}", "°": r"\textdegree{}", "·": r"\textperiodcentered{}",
    "–": "--", "—": "---", "’": "'", "‘": "`", "“": "``", "”": "''", "√": r"$\surd$", "½": r"$\frac12$", "∑": r"$\sum$",
    "▶": "", "✓": "", "⚠": "", "≃": r"$\simeq$", "∈": r"$\in$", "‑": "-", "×": r"$\times$",
}
SPEC = {"\\": r"\textbackslash{}", "{": r"\{", "}": r"\}", "$": r"\$", "&": r"\&", "#": r"\#", "_": r"\_", "%": r"\%",
        "~": r"\textasciitilde{}", "^": r"\textasciicircum{}"}


def esc(t):
    """Échappe un texte brut (sans balises) pour LaTeX."""
    t = "".join(SPEC.get(c, c) for c in t)
    return "".join(UNI.get(c, c) for c in t)


MATH = re.compile(r"(\$\$.+?\$\$|\\\(.+?\\\))", re.S)


def h2l(s):
    """HTML (inline) -> LaTeX ; préserve les formules \\( \\) et $$ $$."""
    if not s:
        return ""
    out = []
    for i, part in enumerate(MATH.split(s)):
        if i % 2:
            m = _html.unescape(part)
            if m.startswith("$$"):
                out.append(r"\[" + m[2:-2].strip() + r"\]")
            else:
                out.append("$" + m[2:-2].strip() + "$")
            continue
        part = re.sub(r"<br\s*/?>", " ", part)
        toks = re.split(r"(<[^>]+>)", part)
        o = []
        for tk in toks:
            if tk.startswith("<"):
                tag = re.match(r"</?\s*([a-zA-Z0-9]+)", tk)
                name = tag.group(1).lower() if tag else ""
                close = tk.startswith("</")
                rep = {"b": ("\\textbf{", "}"), "strong": ("\\textbf{", "}"), "i": ("\\emph{", "}"), "em": ("\\emph{", "}"),
                       "sup": ("\\textsuperscript{", "}"), "sub": ("\\textsubscript{", "}"), "code": ("\\texttt{", "}")}.get(name)
                if rep:
                    o.append(rep[1] if close else rep[0])
                continue
            o.append(esc(_html.unescape(tk)))
        out.append("".join(o))
    r = "".join(out)
    return re.sub(r"\[\[[a-z]+\]\]", "", r)


def check(tex):
    bad = sorted({c for c in tex if ord(c) > 255 and c not in "œŒ«»"})
    if bad:
        print("   caractères non convertis :", "".join(bad))
    return tex


def rgb(s):
    m = re.findall(r"\d+", s)
    return ",".join(m[:3]) if m else "128,128,128"


def legend(items):
    if not items:
        return ""
    return "\\par\\smallskip{\\footnotesize " + "\\quad ".join(
        f"\\textcolor[RGB]{{{rgb(c)}}}{{\\rule{{7pt}}{{7pt}}}}\\,{esc(l)}" for c, l in items) + "}\\par"


def cap_case(t):
    t = t.strip()
    return t[:1] + t[1:].lower() if t.isupper() else t


def table(rows, caption, note="", label="", size="\\small"):
    if not rows:
        return ""
    head, body = rows[0], rows[1:]
    n = max(len(r) for r in rows)
    head = [cap_case(h) for h in head][:n]
    if len(head) > n:
        head = head[:n]
    num = lambda v: bool(re.fullmatch(r"[\s+\-−×~]*[\d\s  ,.]+\s*(%|M€|Md€|k€|€|j|ans|pt|pts)?", v or ""))
    cols = []
    for j in range(n):
        vals = [r[j] for r in body if j < len(r)]
        cols.append("r" if vals and all(num(v) for v in vals if v) and j > 0 else ("X" if j == 0 else "l"))
    spec = "".join(">{\\raggedright\\arraybackslash}X" if c == "X" else c for c in cols)
    lines = [" & ".join(f"\\textbf{{{esc(h)}}}" for h in head) + r" \\ \midrule"]
    for r in body:
        r = r + [""] * (n - len(r))
        lines.append(" & ".join(esc(v) for v in r[:n]) + r" \\")
    short = caption.replace("\\textbf{", "").rstrip("}") if caption.startswith("\\textbf{") else caption
    return (f"\\begin{{table}}[htbp]\\centering{size}\n\\caption[{short}]{{{caption}}}{label}\n"
            f"\\begin{{tabularx}}{{\\linewidth}}{{{spec}}}\\toprule\n" + "\n".join(lines) +
            "\n\\bottomrule\\end{tabularx}" + (f"\n\\par\\smallskip{{\\footnotesize\\itshape {note}}}" if note else "") + "\n\\end{table}\n")
