🕷️ Web File Syndicate — Spidey File Studio

Web File Syndicate is an all-in-one, dark-mode interactive file and media processing studio built with Python (Flask) and modern HTML/CSS/JavaScript. Designed with a tactile 3D workspace, drag-and-drop previews, and a full-screen output inspector, it handles everyday image, PDF, spreadsheet, and developer tasks in one clutter-free interface.

✨ Key Features


🖼️ Image Studio (7 Pro Tools)

• Format Converter: Convert between JPG, JPEG, PNG, WebP, BMP, TIFF, and ICO.
• Exact KB / MB Size Reducer: Binary-search compression with Lanczos scaling to hit exact target file sizes without losing visual clarity.
• Image Collage Maker: Combine multiple images into customizable multi-column grids with adjustable spacing.
• Compress, Resize & Aspect Ratio: Resize custom pixel dimensions or auto-crop to 1:1, 16:9, 4:5, 9:16, and 4:3 presets.
• Custom Watermark Studio: Stamp text watermarks with custom opacity and positioning (Bottom-Right, Bottom-Left, Top-Left, Center).
• Quality, DPI & Resolution Enhancer: Set print-ready DPI (72, 150, 300, 600 DPI), boost sharpness, and upscale resolution up to 2x.
• Creative Image Filters: Apply instant presets including Spider-Verse Neon, Classic Noir (B&W), Vintage Sepia, Golden Hour Warm, Midnight Blue Cool, Crisp Sharpen, and Soft Blur.

📑 PDF Studio (5 Two-Way Workflows)

• Images ↔ PDF: Combine multiple images into a single PDF or export PDF pages as high-resolution JPG images (ZIP).
• Word (DOCX) ↔ PDF: Convert PDFs into editable .docx documents or export .docx text files as clean PDFs.
• PPT (PPTX) ↔ PDF: Convert PDF pages into PowerPoint presentation slides or export .pptx text into PDFs.
• Merge PDFs: Combine multiple PDF documents into one unified file.
• Edit & Organize PDF: Reorder/sort pages (e.g., 3, 1, 2), delete unwanted pages, rotate pages (90°/180°/270°), add bottom page numbers, and stamp diagonal watermarks.

⚡ Data, Archives & Developer Suite

• CSV ↔ XLSX Converter: Seamless two-way conversion between CSV spreadsheets and Microsoft Excel workbooks.
• Batch Rename & ZIP: Rename multiple files sequentially with a custom prefix and bundle them into a downloadable .zip archive.
• JSON Formatter & Validator: Beautify and validate raw JSON payloads instantly.
• Base64 Encoder / Decoder: Encode plain text into Base64 strings or decode them back.

🖥️ Studio Experience

• Live Output Preview & Full-Screen Inspector: Inspect processed images and multi-page PDFs inside a full-screen viewer before downloading.
• Session Vault: Keep track of recently processed files during your active session for quick re-downloads.
• Zero Permanent Storage: All file operations run in temporary memory streams without storing user data on external databases.

🛠️ Tech Stack

• Backend: Python 3, Flask, Gunicorn
• Image & Document Engines: Pillow (PIL), PyMuPDF (fitz), PyPDF, pdf2docx, python-docx, python-pptx, ReportLab, Pandas, OpenPyXL
• Frontend: Semantic HTML5, Custom CSS3 (3D Perspective & Glassmorphism), Vanilla JavaScript

🚀 Local Setup & Installation

1. Clone the repository:bash
git clone https://github.com/your-username/web-file-syndicate.git
cd web-file-syndicate
Use code with caution.
2. Install dependencies:bash
pip install -r requirements.txt
Use code with caution.
3. Run the application:bash
python app.py
Use code with caution.
4. Open in browser:
Visit http://127.0.0.1:5000

☁️ Deploying on Render (Free Tier)

1. Push all project files (app.py, index.html, style.css, script.js, requirements.txt, README.md) to a GitHub repository.
2. Create a new Web Service on Render connected to your repository.
3. Configure the service settings:
	• Runtime: Python 3
	• Build Command: pip install -r requirements.txt
	• Start Command: gunicorn app:app
4. Click Deploy Web Service to get your live public HTTPS link.

📄 License

This project is open-source and available under the MIT License.
