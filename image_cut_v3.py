from pathlib import Path
from PIL import Image
from tqdm import tqdm

def split_animated_images_with_report(input_dir: str, output_dir: str = "frames"):
    input_dir = Path(input_dir)
    output_dir = Path(output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    image_files = [
        p for p in input_dir.iterdir()
        if p.suffix.lower() in [".gif", ".webp"]
    ]

    if not image_files:
        print(f"파일이 없습니다: {input_dir}")
        return

    skipped_count = 0
    success_logs = [] # 성공 메시지를 담아둘 리스트

    # 진행 바 (작업 중에는 바만 보임)
    pbar = tqdm(image_files, desc="Processing", unit="file", leave=False)

    for image_path in pbar:
        image_name = image_path.stem
        image_output_dir = output_dir / image_name
        
        if image_output_dir.exists() and any(image_output_dir.iterdir()):
            skipped_count += 1
            continue

        image_output_dir.mkdir(exist_ok=True)
        try:
            with Image.open(image_path) as im:
                frame_count = getattr(im, "n_frames", 1)
                for frame_idx in range(frame_count):
                    im.seek(frame_idx)
                    frame = im.convert("RGBA")
                    frame_path = image_output_dir / f"frame_{frame_idx:03}.png"
                    frame.save(frame_path)

                # 즉시 출력하지 않고 리스트에 보관
                success_logs.append(f"[{image_name}] → {frame_count} 프레임 저장 완료")

        except Exception as e:
            success_logs.append(f"[오류] {image_path.name}: {e}")

    # --- 모든 작업 종료 후 출력 ---
    print("-" * 30)
    print(f"신규 처리: {len(success_logs)}건")
    print(f"건너뜀: {skipped_count}건")
    print("-" * 30)
    
    # 상세 내역 출력
    for log in success_logs:
        print(log)

if __name__ == "__main__":
    input_folder = r"C:\Users\Flitto\Desktop\업무용\프로젝트폴더\올리브영\GIF 절단기\input"
    output_folder = r"C:\Users\Flitto\Desktop\업무용\프로젝트폴더\올리브영\GIF 절단기\output"
    split_animated_images_with_report(input_folder, output_folder)