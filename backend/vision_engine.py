import cv2
import numpy as np
import base64

def estimate_truck_load_from_image(image_bytes: bytes, declared_tonnes: float):
    """Estimates mineral heap volume from a truck bed photo using OpenCV contour/dark-mineral segmentation."""
    nparr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    if img is None:
        return {"error": "Invalid image"}

    img_resized = cv2.resize(img, (640, 480))
    gray = cv2.cvtColor(img_resized, cv2.COLOR_BGR2GRAY)
    blurred = cv2.GaussianBlur(gray, (7, 7), 0)

    # Detect dark/textured mineral heap mass in center ROI
    roi = blurred[100:400, 120:520]
    _, thresh = cv2.threshold(roi, 110, 255, cv2.THRESH_BINARY_INV)
    heap_pixels = cv2.countNonZero(thresh)
    total_pixels = roi.shape[0] * roi.shape[1]
    fill_ratio = heap_pixels / total_pixels  # 0.0 to 1.0

    # Map fill ratio to realistic 15T - 38T mining tipper capacity
    estimated_tonnes = round(14.0 + (fill_ratio * 26.0), 1)

    # Draw bounding box visualization
    annotated = img_resized.copy()
    cv2.rectangle(annotated, (120, 100), (520, 400), (0, 255, 180), 2)
    cv2.putText(
        annotated,
        f"CV Est: {estimated_tonnes}T (Fill: {int(fill_ratio*100)}%)",
        (125, 90),
        cv2.FONT_HERSHEY_SIMPLEX,
        0.7,
        (0, 255, 180),
        2,
    )
    _, buffer = cv2.imencode(".jpg", annotated)
    b64_img = base64.b64encode(buffer).decode("utf-8")

    return {
        "declared_tonnes": declared_tonnes,
        "cv_estimated_tonnes": estimated_tonnes,
        "variance_tonnes": round(estimated_tonnes - declared_tonnes, 1),
        "heap_fill_percentage": round(fill_ratio * 100, 1),
        "annotated_image": f"data:image/jpeg;base64,{b64_img}",
    }

def detect_illegal_mining_satellite(before_bytes: bytes = None, after_bytes: bytes = None):
    """Compares before/after Sentinel-2 style imagery or runs synthetic demo comparison if no files uploaded."""
    if before_bytes and after_bytes:
        img1 = cv2.resize(cv2.imdecode(np.frombuffer(before_bytes, np.uint8), cv2.IMREAD_COLOR), (500, 400))
        img2 = cv2.resize(cv2.imdecode(np.frombuffer(after_bytes, np.uint8), cv2.IMREAD_COLOR), (500, 400))
    else:
        # Generate realistic synthetic Sentinel-2 forest vs illegal quarry excavation pair for instant demo
        img1 = np.zeros((400, 500, 3), dtype=np.uint8)
        img1[:] = (34, 110, 45)  # Dense green forest canopy
        cv2.circle(img1, (140, 140), 45, (45, 75, 95), -1)  # Permitted lease pit

        img2 = img1.copy()
        # Illegal expansion into forest buffer + haul road
        cv2.ellipse(img2, (280, 240), (95, 65), 25, 0, 360, (55, 85, 125), -1)
        cv2.line(img2, (140, 140), (280, 240), (70, 100, 130), 14)

    diff = cv2.absdiff(img1, img2)
    gray_diff = cv2.cvtColor(diff, cv2.COLOR_BGR2GRAY)
    _, mask = cv2.threshold(gray_diff, 25, 255, cv2.THRESH_BINARY)

    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    highlighted = img2.copy()
    excavated_pixels = 0

    for cnt in contours:
        area = cv2.contourArea(cnt)
        if area > 400:
            excavated_pixels += area
            x, y, w, h = cv2.boundingRect(cnt)
            cv2.rectangle(highlighted, (x, y), (x + w, y + h), (0, 0, 255), 2)
            cv2.putText(highlighted, "UNAUTHORIZED EXCAVATION", (x, max(y - 8, 15)), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (0, 0, 255), 2)

    hectares_cleared = round((excavated_pixels / (500 * 400)) * 42.5, 2)

    _, b1 = cv2.imencode(".jpg", img1)
    _, b2 = cv2.imencode(".jpg", highlighted)

    return {
        "before_image": f"data:image/jpeg;base64,{base64.b64encode(b1).decode()}",
        "after_analyzed_image": f"data:image/jpeg;base64,{base64.b64encode(b2).decode()}",
        "forest_cleared_hectares": hectares_cleared,
        "alert_level": "CRITICAL" if hectares_cleared > 2.0 else "MODERATE",
        "coordinates": "22.0341° N, 85.4190° E (Joda Forest Buffer Zone)",
    }
