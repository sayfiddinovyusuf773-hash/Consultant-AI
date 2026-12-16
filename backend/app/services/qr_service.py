from io import BytesIO
import qrcode
from PIL import Image, ImageDraw
from app.core.config import settings


def build_qr_target_url(qr_slug: str) -> str:
    base = settings.PUBLIC_BASE_URL.rstrip("/")
    return f"{base}/?qr={qr_slug}"


def generate_qr_png_bytes(qr_slug: str, caption: str) -> bytes:
    target_url = build_qr_target_url(qr_slug)
    qr = qrcode.QRCode(
        version=2,
        error_correction=qrcode.constants.ERROR_CORRECT_M,
        box_size=10,
        border=3,
    )
    qr.add_data(target_url)
    qr.make(fit=True)

    qr_img = qr.make_image(fill_color="#072219", back_color="#ffffff").convert("RGB")
    w, h = qr_img.size
    header_h = 54
    footer_h = 48
    canvas = Image.new("RGB", (w, h + header_h + footer_h), "#ffffff")
    canvas.paste(qr_img, (0, header_h))

    draw = ImageDraw.Draw(canvas)
    draw.rectangle([(0, 0), (w, header_h)], fill="#072219")
    draw.text((16, 12), "CONSULTANT AI | MIRZAOBOD", fill="#34d399")
    draw.text((16, 30), f"Source: {qr_slug}", fill="#e2e8f0")

    safe_caption = (caption or qr_slug)[:42]
    draw.text((16, h + header_h + 10), safe_caption, fill="#0f172a")
    draw.text((16, h + header_h + 26), target_url[:48], fill="#475569")

    buf = BytesIO()
    canvas.save(buf, format="PNG")
    return buf.getvalue()
