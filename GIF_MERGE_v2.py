import os
import glob
from PIL import Image, ImageSequence
from tqdm import tqdm

INPUT_DIR = r"C:\Users\Flitto\Desktop\업무용\프로젝트폴더\올리브영\GIF 절단기\GIF_MERGE_v2_input"
OUTPUT_DIR = r"C:\Users\Flitto\Desktop\업무용\프로젝트폴더\올리브영\GIF 절단기\GIF_MERGE_v2_output"

os.makedirs(OUTPUT_DIR, exist_ok=True)

folders = [
    f for f in glob.glob(os.path.join(INPUT_DIR, "*"))
    if os.path.isdir(f)
]

print("폴더 개수:", len(folders))

for folder_path in folders:

    folder_name = os.path.basename(folder_path)

    output_gif = os.path.join(
        OUTPUT_DIR,
        f"{folder_name}.gif"
    )

    # 이미 결과 GIF 있으면 스킵
    if os.path.exists(output_gif):
        print(f"\n[SKIP] 이미 존재함: {folder_name}.gif")
        continue

    frame_files = []

    for ext in ["*.png", "*.jpg", "*.jpeg", "*.webp"]:
        frame_files.extend(
            glob.glob(os.path.join(folder_path, ext))
        )

    frame_files = sorted(frame_files)

    print(f"\n[{folder_name}]")
    print("프레임 수:", len(frame_files))

    if not frame_files:
        print("[SKIP] 이미지 없음")
        continue

    # INPUT 폴더 안에서 원본 GIF 찾기
    source_gif_list = glob.glob(
        os.path.join(folder_path, "*.gif")
    )

    durations = 33

    # 원본 GIF가 있으면 속도 읽기
    if source_gif_list:

        source_gif = source_gif_list[0]

        print("원본 GIF 속도 읽는 중...")

        gif = Image.open(source_gif)

        durations = [
            frame.info.get("duration", 33)
            for frame in ImageSequence.Iterator(gif)
        ]

        print("원본 duration 개수:", len(durations))

    frames = []

    for f in tqdm(frame_files, desc=f"{folder_name} 로딩중"):

        img = Image.open(f).convert("RGBA")

        frames.append(img)

    # 프레임 수와 duration 수 다르면 자동 보정
    if isinstance(durations, list):

        if len(durations) < len(frames):

            last_duration = durations[-1]

            durations.extend(
                [last_duration] *
                (len(frames) - len(durations))
            )

        elif len(durations) > len(frames):

            durations = durations[:len(frames)]

    print("GIF 저장중...")

    frames[0].save(
        output_gif,
        save_all=True,
        append_images=frames[1:],
        duration=durations,
        loop=0,
        disposal=2
    )

    print(f"[완료] {output_gif}")

print("\n모든 GIF 생성 완료")