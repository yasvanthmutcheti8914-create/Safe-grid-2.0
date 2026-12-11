import os
import subprocess
import cv2
from pathlib import Path
from typing import Tuple, List, Optional
from backend.config import settings
from backend.services.storage_service import storage_service

class VideoService:
    def __init__(self):
        # Load OpenCV Haar cascade for face blurring
        cascade_path = cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
        self.face_cascade = cv2.CascadeClassifier(cascade_path) if os.path.exists(cascade_path) else None

    def get_video_metadata(self, file_path: str) -> Tuple[float, int, int]:
        """Returns (duration_seconds, width, height) using OpenCV."""
        cap = cv2.VideoCapture(file_path)
        if not cap.isOpened():
            return 0.0, 0, 0
            
        fps = cap.get(cv2.CAP_PROP_FPS) or 25.0
        frame_count = cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0
        width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH) or 0)
        height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT) or 0)
        duration = float(frame_count / fps) if fps > 0 else 0.0
        cap.release()
        return duration, width, height

    def normalize_video(self, input_path: str, output_path: str) -> bool:
        """
        Normalizes video via FFmpeg to standard H.264 MP4 with faststart
        so browsers can immediately stream and seek.
        """
        try:
            cmd = [
                "ffmpeg", "-y",
                "-i", input_path,
                "-c:v", "libx264",
                "-preset", "veryfast",
                "-crf", "23",
                "-c:a", "aac",
                "-b:a", "128k",
                "-movflags", "+faststart",
                output_path
            ]
            result = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=120)
            return result.returncode == 0 and os.path.exists(output_path)
        except Exception:
            # Fallback to copy if ffmpeg fails
            try:
                import shutil
                shutil.copyfile(input_path, output_path)
                return True
            except Exception:
                return False

    def cut_evidence_clip(
        self,
        source_video: str,
        start_seconds: float,
        end_seconds: float,
        output_clip_path: str,
        pad_seconds: float = 2.0
    ) -> bool:
        """
        Cuts a snippet around the flagged event [start - pad, end + pad]
        for immediate human-reviewer scrutiny.
        """
        clip_start = max(0.0, start_seconds - pad_seconds)
        clip_duration = max(1.0, (end_seconds - start_seconds) + (pad_seconds * 2))

        try:
            cmd = [
                "ffmpeg", "-y",
                "-ss", str(clip_start),
                "-t", str(clip_duration),
                "-i", source_video,
                "-c:v", "libx264",
                "-preset", "veryfast",
                "-c:a", "aac",
                "-movflags", "+faststart",
                output_clip_path
            ]
            res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=60)
            return res.returncode == 0 and os.path.exists(output_clip_path)
        except Exception:
            return False

    def extract_thumbnails(
        self,
        video_path: str,
        start_seconds: float,
        end_seconds: float,
        base_filename_stem: str,
        blur_faces: bool = False
    ) -> List[str]:
        """
        Extracts 2-3 keyframe thumbnails across the event interval.
        Optionally blurs detected face regions for privacy protection.
        """
        thumbnails = []
        cap = cv2.VideoCapture(video_path)
        if not cap.isOpened():
            return thumbnails

        fps = cap.get(cv2.CAP_PROP_FPS) or 25.0
        timestamps = [
            start_seconds,
            start_seconds + (end_seconds - start_seconds) / 2.0,
            end_seconds
        ]

        for idx, ts in enumerate(timestamps):
            frame_num = int(ts * fps)
            cap.set(cv2.CAP_PROP_POS_FRAMES, frame_num)
            success, frame = cap.read()
            if not success or frame is None:
                continue

            # Optional privacy blur
            if blur_faces and self.face_cascade is not None:
                frame = self._apply_face_blur(frame)

            thumb_filename = f"{base_filename_stem}_thumb_{idx}.jpg"
            thumb_path = (storage_service.thumbnails_dir / thumb_filename).resolve()
            cv2.imwrite(str(thumb_path), frame, [cv2.IMWRITE_JPEG_QUALITY, 85])
            
            # Store relative public URL
            thumbnails.append(storage_service.get_public_url(str(thumb_path)))

        cap.release()
        return thumbnails

    def _apply_face_blur(self, frame):
        try:
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            faces = self.face_cascade.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=4, minSize=(30, 30))
            for (x, y, w, h) in faces:
                face_roi = frame[y:y+h, x:x+w]
                # Gaussian blur applied to face region
                blurred = cv2.GaussianBlur(face_roi, (51, 51), 30)
                frame[y:y+h, x:x+w] = blurred
        except Exception:
            pass
        return frame

video_service = VideoService()
