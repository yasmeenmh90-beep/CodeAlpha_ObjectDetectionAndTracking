"""Fine-tune YOLO11 on your own objects and install it as the "My objects" model.

Usage (from the backend folder, venv active):
    python training/train_my_objects.py path/to/dataset/data.yaml --epochs 40

The dataset is standard YOLO format (images/ + labels/ with one .txt per image).
The best weights are copied to backend/models/my_objects.pt, which the
"Standard + My objects" mode in Detection Studio loads.
"""
from __future__ import annotations

import argparse
import shutil
from pathlib import Path

import torch
from ultralytics import YOLO

BACKEND = Path(__file__).resolve().parents[1]


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("data", help="path to the dataset data.yaml")
    parser.add_argument("--model", default="yolo11n.pt", help="base weights (yolo11n.pt is fastest live)")
    parser.add_argument("--epochs", type=int, default=40)
    parser.add_argument("--imgsz", type=int, default=640)
    args = parser.parse_args()

    device = "cuda" if torch.cuda.is_available() else "mps" if torch.backends.mps.is_available() else "cpu"
    model = YOLO(args.model)
    model.train(data=args.data, epochs=args.epochs, imgsz=args.imgsz, batch=16, device=device,
                project=str(BACKEND / "training" / "runs"), name="my_objects", exist_ok=True,
                patience=20, close_mosaic=10, degrees=10, scale=0.5, fliplr=0.5, hsv_v=0.5)
    best = Path(model.trainer.best)
    target = BACKEND / "models" / "my_objects.pt"
    target.parent.mkdir(exist_ok=True)
    shutil.copy(best, target)
    print(f"Installed {best} -> {target}")


if __name__ == "__main__":
    main()
