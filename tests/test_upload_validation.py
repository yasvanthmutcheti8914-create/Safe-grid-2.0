import io
import pytest

def test_upload_invalid_extension(client):
    fake_exe = io.BytesIO(b"MZ\x90\x00\x03\x00\x00\x00")
    response = client.post(
        "/api/videos/upload",
        files={"file": ("malware.exe", fake_exe, "application/octet-stream")}
    )
    assert response.status_code == 400
    assert "Unsupported file format" in response.json()["detail"]

def test_upload_valid_video(client):
    fake_mp4 = io.BytesIO(b"\x00\x00\x00\x18ftypmp42\x00\x00\x00\x00")
    response = client.post(
        "/api/videos/upload",
        files={"file": ("cctv_sample.mp4", fake_mp4, "video/mp4")},
        data={"camera_id": "CAM-01", "camera_location": "Gate 4"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["original_filename"] == "cctv_sample.mp4"
    assert data["analysis_status"] == "UPLOADED"
    assert "id" in data
