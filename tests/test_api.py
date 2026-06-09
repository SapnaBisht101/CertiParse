import json


def test_health_endpoint(client):
    response = client.get("/api/v1/health")

    assert response.status_code == 200
    assert response.json() == {"status": "UP"}


def test_extract_png_certificate(client, sample_png):
    response = client.post("/api/v1/certificate/extract", files={"file": sample_png})

    assert response.status_code == 200
    body = response.json()
    assert body["success"] is True
    assert body["data"]["certificateId"] == "CERT-123"
    assert body["data"]["achievementDescription"] is None


def test_extract_jpg_certificate_ocr(client, sample_jpg):
    response = client.post("/api/v1/certificate/ocr", files={"file": sample_jpg})

    assert response.status_code == 200
    assert response.json()["text"] == "OCR text from certificate.jpg"


def test_extract_internship_pdf_certificate(client, sample_internship_pdf):
    response = client.post("/api/v1/certificate/extract", files={"file": sample_internship_pdf})

    assert response.status_code == 200
    assert response.json()["data"]["recipientName"] == "Jane Doe"


def test_extract_college_certificate_pdf_with_custom_schema(client, sample_college_pdf):
    response = client.post(
        "/api/v1/certificate/extract-schema",
        files={"file": sample_college_pdf},
        data={"schema": json.dumps({"name": "", "college": "", "cgpa": ""})},
    )

    assert response.status_code == 200
    assert response.json() == {
        "success": True,
        "data": {"name": "Jane Doe", "college": "Example College", "cgpa": "9.1"},
    }
