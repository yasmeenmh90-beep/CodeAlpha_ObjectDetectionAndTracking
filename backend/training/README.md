# My objects model

`backend/models/my_objects.pt` is a YOLO11n model fine-tuned on eight personal objects. Detection Studio uses it in **Model → Standard + My objects**: the standard COCO model and this model run on the same frame, and where both box the same object (IoU ≥ 0.5) the trained label replaces COCO look-alikes such as "toothbrush" or "bottle". Other COCO classes (cell phone, laptop, person…) keep their box when they are at least as confident as the trained guess, because the trained model has never seen them and may call them one of its eight classes.

| id | class |
|---|---|
| 0 | book |
| 1 | water bottle |
| 2 | pen |
| 3 | sunglasses |
| 4 | flower |
| 5 | apple watch |
| 6 | airpods |
| 7 | perfume |

## How it was built

1. **Data.** One 57-second phone video (720×1280) of the objects on a bed, sampled at 3 frames per second, plus one reference photo per object: 178 images.
2. **Labels.** Boxes were proposed automatically with YOLOE-11L visual prompts (one reference box per object, plus extra references from the video), limited to one box per class per frame, then reviewed by eye. Wrong classes were fixed, bad boxes removed, 7 unclear frames dropped and the partly visible water bottle boxed by hand in 9 frames. Result: 171 images (152 train, 19 validation).
3. **Training.** `yolo11n.pt`, 640 px, 40 epochs, CPU, default Ultralytics augmentation plus rotation, scale and brightness changes.

## Results (measured, not estimated)

Validation set: 19 frames taken from separate time blocks of the same video (79 boxes).

| class | mAP50 | mAP50-95 |
|---|---|---|
| all | 0.92 | 0.79 |
| book | 0.50 | 0.45 |
| water bottle | 1.00 | 0.81 |
| pen | 0.92 | 0.57 |
| sunglasses | 1.00 | 0.85 |
| flower | 0.96 | 0.79 |
| apple watch | 1.00 | 0.93 |
| airpods | 1.00 | 0.97 |
| perfume | 1.00 | 0.96 |

These numbers are optimistic: validation frames come from the same video, room and camera as the training frames (the book appears in only one validation frame).

A harder check on 12 frames from a **different camera** (a MacBook webcam recording in another part of the room, never used for training):

- found: flower (0.87) and AirPods (0.92);
- missed: sunglasses and the pen (in all frames where they appear);
- false positives: the dark purple pillow is often reported as "book" (scores up to 0.76).

A later live test on the laptop webcam (different room) found perfume (95%), water bottle (89–91%), flower (83–84%), sunglasses (58–64%), Apple Watch (78%, missed in some frames) and AirPods (85%). It missed the pen, once boxed a branch of blossoms as "water bottle" (63%), and called the back of an iPhone "book" (77–81%) while the standard model did not box the phone. Because of these false books, the app ignores the trained `book` class by default (`MY_OBJECTS_IGNORE=book` in `backend/.env`); the standard model still detects books.

**Conclusion:** the model recognises these specific items in conditions similar to the training video. To make it reliable on the laptop webcam, add frames recorded with that webcam and retrain.

## Retrain with more data

1. Record 30–60 s per object with the camera you will use live: different angles, distances, backgrounds and lighting. Include some frames with none of the objects.
2. Label the frames in YOLO format (for example with Roboflow, CVAT or Label Studio) using the class ids above.
3. Train and install:

```bash
cd backend
python training/train_my_objects.py path/to/dataset/data.yaml --epochs 40
```

The script picks CUDA, Apple MPS or CPU and copies the best weights to `backend/models/my_objects.pt`. Restart the backend afterwards.
