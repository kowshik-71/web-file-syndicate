import os
import io
import math
import zipfile
from flask import Flask, request, send_file, send_from_directory, jsonify
from PIL import Image, ImageOps, ImageDraw, ImageFont, ImageEnhance, ImageFilter
from pypdf import PdfReader, PdfWriter
import pandas as pd
import fitz  # PyMuPDF
from docx import Document
from pptx import Presentation
from pptx.util import Inches
from pdf2docx import Converter
from reportlab.pdfgen import canvas as rl_canvas
from reportlab.lib.pagesizes import letter
import tempfile


app = Flask(__name__, static_folder='.', static_url_path='')

@app.route('/')
def index():
    return send_from_directory('.', 'index.html')

@app.route('/<path:filename>')
def static_files(filename):
    return send_from_directory('.', filename)

# 1. Image Format Converter (JPG, JPEG, PNG, WebP, BMP, TIFF, ICO)
@app.route('/api/image/convert', methods=['POST'])
def convert_image_format():
    file = request.files['file']
    fmt = request.form.get('format', 'JPEG').upper()
    img = Image.open(file.stream)

    if fmt in ["JPEG", "JPG", "BMP"] and img.mode in ("RGBA", "P", "LA"):
        bg = Image.new("RGB", img.size, (255, 255, 255))
        bg.paste(img, mask=img.split()[-1] if img.mode in ("RGBA", "LA") else None)
        img = bg
    elif fmt != "PNG" and fmt != "WEBP" and fmt != "ICO" and img.mode != "RGB":
        img = img.convert("RGB")

    buf = io.BytesIO()
    pil_fmt = "JPEG" if fmt in ["JPG", "JPEG"] else fmt
    if pil_fmt == "ICO":
        img.save(buf, format="ICO", sizes=[(256, 256), (128, 128), (64, 64)])
    else:
        img.save(buf, format=pil_fmt, quality=95)
    buf.seek(0)
    return send_file(buf, as_attachment=True, download_name=f"spidey_converted.{fmt.lower()}")

# 2. Exact KB / MB Size Reducer (Without Losing Quality)
@app.route('/api/image/compress-kb', methods=['POST'])
def compress_kb():
    file = request.files['file']
    target_val = float(request.form.get('target_val', 100))
    unit = request.form.get('unit', 'KB').upper()
    target_bytes = int(target_val * 1024 * 1024) if unit == 'MB' else int(target_val * 1024)

    orig = Image.open(file.stream)
    if orig.mode in ("RGBA", "P"):
        orig = orig.convert("RGB")

    best_buf = None
    for scale in [1.0, 0.85, 0.7, 0.55, 0.4, 0.25]:
        if scale < 1.0:
            new_w = max(100, int(orig.width * scale))
            new_h = max(100, int(orig.height * scale))
            img = orig.resize((new_w, new_h), Image.Resampling.LANCZOS)
        else:
            img = orig

        low, high = 60, 95
        while low <= high:
            mid = (low + high) // 2
            buf = io.BytesIO()
            img.save(buf, format="JPEG", quality=mid, optimize=True, subsampling=0)
            if buf.tell() <= target_bytes:
                best_buf = buf
                low = mid + 1
            else:
                high = mid - 1
        if best_buf:
            break

    if not best_buf:
        best_buf = io.BytesIO()
        img.save(best_buf, format="JPEG", quality=45, optimize=True)

    best_buf.seek(0)
    clean_num = int(target_val) if target_val.is_integer() else target_val
    return send_file(buf if not best_buf else best_buf, mimetype='image/jpeg', as_attachment=True, download_name=f"spidey_{clean_num}{unit}.jpg")

# 3. Multiple Images Collage Maker
@app.route('/api/image/collage', methods=['POST'])
def create_collage():
    files = request.files.getlist('files')
    cols = max(1, min(6, int(request.form.get('cols', 2))))
    gap = max(0, int(request.form.get('gap', 12)))
    bg_color = request.form.get('bg_color', '#0a0a0e')

    imgs = [Image.open(f.stream).convert("RGB") for f in files]
    cell_size = 500
    rows = math.ceil(len(imgs) / cols)

    canvas_w = cols * cell_size + (cols + 1) * gap
    canvas_h = rows * cell_size + (rows + 1) * gap
    collage = Image.new("RGB", (canvas_w, canvas_h), bg_color)

    for idx, im in enumerate(imgs):
        r = idx // cols
        c = idx % cols
        fitted = ImageOps.fit(im, (cell_size, cell_size), Image.Resampling.LANCZOS)
        x = gap + c * (cell_size + gap)
        y = gap + r * (cell_size + gap)
        collage.paste(fitted, (x, y))

    buf = io.BytesIO()
    collage.save(buf, format="JPEG", quality=92)
    buf.seek(0)
    return send_file(buf, mimetype='image/jpeg', as_attachment=True, download_name="spidey_collage.jpg")

# 4. Image Compression, Resize & Aspect Ratio Crop
@app.route('/api/image/resize-aspect', methods=['POST'])
def resize_aspect():
    file = request.files['file']
    aspect = request.form.get('aspect', 'free')
    width = request.form.get('width')
    height = request.form.get('height')
    quality = int(request.form.get('quality', 85))

    img = Image.open(file.stream).convert("RGB")

    if aspect != 'free' and ':' in aspect:
        aw, ah = map(float, aspect.split(':'))
        target_ratio = aw / ah
        cur_ratio = img.width / img.height
        if cur_ratio > target_ratio:
            new_w = int(img.height * target_ratio)
            left = (img.width - new_w) // 2
            img = img.crop((left, 0, left + new_w, img.height))
        elif cur_ratio < target_ratio:
            new_h = int(img.width / target_ratio)
            top = (img.height - new_h) // 2
            img = img.crop((0, top, img.width, top + new_h))

    if width and height:
        img = img.resize((int(width), int(height)), Image.Resampling.LANCZOS)
    elif width:
        w_int = int(width)
        h_int = int(img.height * (w_int / img.width))
        img = img.resize((w_int, h_int), Image.Resampling.LANCZOS)
    elif height:
        h_int = int(height)
        w_int = int(img.width * (h_int / img.height))
        img = img.resize((w_int, h_int), Image.Resampling.LANCZOS)

    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=quality, optimize=True)
    buf.seek(0)
    return send_file(buf, mimetype='image/jpeg', as_attachment=True, download_name="spidey_resized.jpg")

# 5. Add Watermark Studio
@app.route('/api/image/watermark', methods=['POST'])
def add_watermark():
    file = request.files['file']
    text = request.form.get('text', 'SPIDEY STUDIO')
    position = request.form.get('position', 'bottom-right')
    opacity = int(request.form.get('opacity', 180))

    base = Image.open(file.stream).convert("RGBA")
    txt_layer = Image.new("RGBA", base.size, (255, 255, 255, 0))
    draw = ImageDraw.Draw(txt_layer)

    font_size = max(20, base.width // 22)
    try:
        font = ImageFont.truetype("arial.ttf", font_size)
    except Exception:
        font = ImageFont.load_default()

    bbox = draw.textbbox((0, 0), text, font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    pad = max(16, base.width // 40)

    if position == 'center':
        x, y = (base.width - tw) // 2, (base.height - th) // 2
    elif position == 'top-left':
        x, y = pad, pad
    elif position == 'bottom-left':
        x, y = pad, base.height - th - pad
    else:
        x, y = base.width - tw - pad, base.height - th - pad

    draw.text((x + 2, y + 2), text, font=font, fill=(0, 0, 0, opacity))
    draw.text((x, y), text, font=font, fill=(255, 255, 255, opacity))

    combined = Image.alpha_composite(base, txt_layer).convert("RGB")
    buf = io.BytesIO()
    combined.save(buf, format="JPEG", quality=93)
    buf.seek(0)
    return send_file(buf, mimetype='image/jpeg', as_attachment=True, download_name="spidey_watermarked.jpg")

# 6. Change Image Quality, DPI & Resolution Enhance
@app.route('/api/image/enhance-dpi', methods=['POST'])
def enhance_dpi():
    file = request.files['file']
    dpi = int(request.form.get('dpi', 300))
    scale = float(request.form.get('scale', 1.0))
    sharpness = float(request.form.get('sharpness', 1.3))
    quality = int(request.form.get('quality', 95))

    img = Image.open(file.stream).convert("RGB")
    if scale > 1.0:
        img = img.resize((int(img.width * scale), int(img.height * scale)), Image.Resampling.LANCZOS)

    img = ImageEnhance.Sharpness(img).enhance(sharpness)
    img = ImageEnhance.Contrast(img).enhance(1.08)

    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=quality, dpi=(dpi, dpi))
    buf.seek(0)
    return send_file(buf, mimetype='image/jpeg', as_attachment=True, download_name=f"spidey_{dpi}dpi_enhanced.jpg")

# 7. Free Creative Image Filters
@app.route('/api/image/filter', methods=['POST'])
def apply_filter():
    file = request.files['file']
    preset = request.form.get('preset', 'bw')
    img = Image.open(file.stream).convert("RGB")

    if preset == 'bw':
        img = ImageOps.grayscale(img).convert("RGB")
    elif preset == 'sepia':
        gray = ImageOps.grayscale(img)
        img = ImageOps.colorize(gray, "#2e1a0f", "#f3d5b5")
    elif preset == 'spiderverse':
        img = ImageEnhance.Color(img).enhance(1.55)
        img = ImageEnhance.Contrast(img).enhance(1.3)
        img = ImageEnhance.Sharpness(img).enhance(1.4)
    elif preset == 'warm':
        r, g, b = img.split()
        r = r.point(lambda i: min(255, int(i * 1.12)))
        b = b.point(lambda i: int(i * 0.88))
        img = Image.merge("RGB", (r, g, b))
    elif preset == 'cool':
        r, g, b = img.split()
        r = r.point(lambda i: int(i * 0.88))
        b = b.point(lambda i: min(255, int(i * 1.15)))
        img = Image.merge("RGB", (r, g, b))
    elif preset == 'blur':
        img = img.filter(ImageFilter.GaussianBlur(radius=3))
    elif preset == 'sharpen':
        img = img.filter(ImageFilter.UnsharpMask(radius=2, percent=160, threshold=3))

    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=93)
    buf.seek(0)
    return send_file(buf, mimetype='image/jpeg', as_attachment=True, download_name=f"spidey_{preset}_filter.jpg")

# 1A. Images to PDF
@app.route('/api/pdf/from-images', methods=['POST'])
def images_to_pdf():
    files = request.files.getlist('files')
    imgs = [Image.open(f.stream).convert("RGB") for f in files]
    buf = io.BytesIO()
    imgs[0].save(buf, format="PDF", save_all=True, append_images=imgs[1:])
    buf.seek(0)
    return send_file(buf, mimetype='application/pdf', as_attachment=True, download_name="spidey_images.pdf")

# 1B. PDF to Images (JPG/PNG ZIP)
@app.route('/api/pdf/to-images', methods=['POST'])
def pdf_to_images():
    file = request.files['file']
    fmt = request.form.get('format', 'JPG').upper()
    doc = fitz.open(stream=file.read(), filetype="pdf")
    zip_buf = io.BytesIO()
    with zipfile.ZipFile(zip_buf, "w", zipfile.ZIP_DEFLATED) as zf:
        for i, page in enumerate(doc):
            pix = page.get_pixmap(dpi=180)
            ext = "jpg" if fmt == "JPG" else "png"
            img_bytes = pix.tobytes("jpeg" if ext == "jpg" else "png")
            zf.writestr(f"page_{i+1}.{ext}", img_bytes)
    zip_buf.seek(0)
    return send_file(zip_buf, mimetype='application/zip', as_attachment=True, download_name="spidey_pdf_images.zip")

# 2A. PDF to Word (.docx)
@app.route('/api/pdf/to-word', methods=['POST'])
def pdf_to_word():
    file = request.files['file']
    with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp_pdf:
        file.save(tmp_pdf.name)
        pdf_path = tmp_pdf.name
    docx_path = pdf_path.replace(".pdf", ".docx")
    cv = Converter(pdf_path)
    cv.convert(docx_path)
    cv.close()
    with open(docx_path, "rb") as f:
        data = io.BytesIO(f.read())
    os.remove(pdf_path)
    os.remove(docx_path)
    data.seek(0)
    return send_file(data, as_attachment=True, download_name="spidey_converted.docx")

# 2B. Word (.docx) to PDF
@app.route('/api/pdf/from-word', methods=['POST'])
def word_to_pdf():
    file = request.files['file']
    doc = Document(file.stream)
    buf = io.BytesIO()
    c = rl_canvas.Canvas(buf, pagesize=letter)
    y = 750
    for para in doc.paragraphs:
        text = para.text.strip()
        if not text:
            y -= 12
            continue
        for line in [text[i:i+85] for i in range(0, len(text), 85)]:
            if y < 50:
                c.showPage()
                y = 750
            c.drawString(50, y, line)
            y -= 16
    c.save()
    buf.seek(0)
    return send_file(buf, mimetype='application/pdf', as_attachment=True, download_name="spidey_word.pdf")

# 3A. PDF to PPT (.pptx)
@app.route('/api/pdf/to-ppt', methods=['POST'])
def pdf_to_ppt():
    file = request.files['file']
    doc = fitz.open(stream=file.read(), filetype="pdf")
    prs = Presentation()
    blank_layout = prs.slide_layouts[6]
    for page in doc:
        pix = page.get_pixmap(dpi=150)
        img_stream = io.BytesIO(pix.tobytes("png"))
        slide = prs.slides.add_slide(blank_layout)
        slide.shapes.add_picture(img_stream, Inches(0.5), Inches(0.4), width=Inches(9))
    buf = io.BytesIO()
    prs.save(buf)
    buf.seek(0)
    return send_file(buf, as_attachment=True, download_name="spidey_slides.pptx")

# 3B. PPT (.pptx) to PDF
@app.route('/api/pdf/from-ppt', methods=['POST'])
def ppt_to_pdf():
    file = request.files['file']
    prs = Presentation(file.stream)
    buf = io.BytesIO()
    c = rl_canvas.Canvas(buf, pagesize=letter)
    for idx, slide in enumerate(prs.slides, start=1):
        c.setFont("Helvetica-Bold", 14)
        c.drawString(50, 750, f"Slide {idx}")
        c.setFont("Helvetica", 11)
        y = 720
        for shape in slide.shapes:
            if shape.has_text_frame:
                for line in shape.text.split('\n'):
                    if y < 50:
                        break
                    c.drawString(50, y, line[:90])
                    y -= 18
        c.showPage()
    c.save()
    buf.seek(0)
    return send_file(buf, mimetype='application/pdf', as_attachment=True, download_name="spidey_presentation.pdf")

# 4. Merge PDFs
@app.route('/api/pdf/merge', methods=['POST'])
def merge_pdfs():
    files = request.files.getlist('files')
    writer = PdfWriter()
    for f in files:
        writer.append(f.stream)
    buf = io.BytesIO()
    writer.write(buf)
    buf.seek(0)
    return send_file(buf, mimetype='application/pdf', as_attachment=True, download_name="spidey_merged.pdf")

# 5. Edit & Organize PDF (Sort/Reorder, Delete, Rotate, Page Numbers & Watermark)
@app.route('/api/pdf/edit-organize', methods=['POST'])
def edit_organize_pdf():
    file = request.files['file']
    order_str = request.form.get('order', '').strip()
    rotate_deg = int(request.form.get('rotate', 0))
    add_numbers = request.form.get('page_numbers', 'false') == 'true'
    watermark = request.form.get('watermark', '').strip()

    reader = PdfReader(file.stream)
    total = len(reader.pages)

    if order_str:
        indices = [int(x.strip()) - 1 for x in order_str.split(',') if x.strip().isdigit() and 1 <= int(x.strip()) <= total]
    else:
        indices = list(range(total))

    writer = PdfWriter()
    for new_idx, orig_idx in enumerate(indices, start=1):
        page = reader.pages[orig_idx]
        if rotate_deg:
            page.rotate(rotate_deg)

        if add_numbers or watermark:
            packet = io.BytesIO()
            w = float(page.mediabox.width)
            h = float(page.mediabox.height)
            can = rl_canvas.Canvas(packet, pagesize=(w, h))
            if add_numbers:
                can.setFont("Helvetica", 10)
                can.drawCentredString(w / 2, 20, f"Page {new_idx} of {len(indices)}")
            if watermark:
                can.saveState()
                can.setFillColorRGB(0.6, 0.6, 0.6, alpha=0.35)
                can.setFont("Helvetica-Bold", 36)
                can.translate(w / 2, h / 2)
                can.rotate(35)
                can.drawCentredString(0, 0, watermark)
                can.restoreState()
            can.save()
            packet.seek(0)
            overlay_pdf = PdfReader(packet)
            page.merge_page(overlay_pdf.pages[0])

        writer.add_page(page)

    buf = io.BytesIO()
    writer.write(buf)
    buf.seek(0)
    return send_file(buf, mimetype='application/pdf', as_attachment=True, download_name="spidey_edited.pdf")

@app.route('/api/util/spreadsheet', methods=['POST'])
def convert_spreadsheet():
    file = request.files['file']
    name = file.filename.lower()
    buf = io.BytesIO()
    if name.endswith('.csv'):
        df = pd.read_csv(file.stream)
        df.to_excel(buf, index=False)
        buf.seek(0)
        return send_file(buf, as_attachment=True, download_name="converted.xlsx")
    else:
        df = pd.read_excel(file.stream)
        df.to_csv(buf, index=False)
        buf.seek(0)
        return send_file(buf, as_attachment=True, download_name="converted.csv")

@app.route('/api/util/zip-rename', methods=['POST'])
def zip_rename():
    files = request.files.getlist('files')
    prefix = request.form.get('prefix', 'spidey')
    zip_buf = io.BytesIO()
    with zipfile.ZipFile(zip_buf, "w", zipfile.ZIP_DEFLATED) as zf:
        for i, f in enumerate(files, start=1):
            ext = os.path.splitext(f.filename)[1]
            zf.writestr(f"{prefix}_{i:03d}{ext}", f.read())
    zip_buf.seek(0)
    return send_file(zip_buf, mimetype='application/zip', as_attachment=True, download_name=f"{prefix}.zip")

if __name__ == '__main__':
    print("🕷️ Spidey Studio running at http://127.0.0.1:5000")
    app.run(debug=True, port=5000)
