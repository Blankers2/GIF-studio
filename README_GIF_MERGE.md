# GIF 병합 작업 가이드

## 작업 개요

폴더별로 저장된 이미지 시퀀스를 GIF로 병합하는 작업입니다.

원본 GIF가 있는 경우 원본 GIF의 프레임 속도(duration)를 읽어와 동일한 속도로 GIF를 생성합니다.

---

## 사용 스크립트

```text
GIF_MERGE_v2.py
```

---

## 필요 라이브러리

```bash
pip install pillow tqdm
```

---

## 폴더 구조

### Input

```text
input_MERGE/
├─ GIF_A/
│  ├─ 01.png
│  ├─ 02.png
│  ├─ 03.png
│  └─ source.gif
│
├─ GIF_B/
│  ├─ 01.png
│  ├─ 02.png
│  └─ 03.png
│
└─ GIF_C/
   ├─ 01.jpg
   ├─ 02.jpg
   └─ 03.jpg
```

### Output

```text
output_MERGE/
├─ GIF_A.gif
├─ GIF_B.gif
└─ GIF_C.gif
```

---

## 경로 설정

```python
INPUT_DIR = r"이미지 폴더가 모여있는 경로"
OUTPUT_DIR = r"GIF 저장 경로"
```

예시

```python
INPUT_DIR = r"C:\Users\Flitto\Desktop\SM\GIF_MERGE\input_MERGE"
OUTPUT_DIR = r"C:\Users\Flitto\Desktop\SM\GIF_MERGE\output_MERGE"
```

---

## 실행

```bash
python GIF_MERGE_v2.py
```

---

## 동작 방식

### 1. 폴더 검색

INPUT_DIR 내부의 모든 폴더를 탐색합니다.

### 2. 이미지 수집

아래 확장자를 자동으로 수집합니다.

- PNG
- JPG
- JPEG
- WEBP

파일명 기준으로 정렬 후 GIF를 생성합니다.

### 3. 원본 GIF 속도 유지

폴더 내부에 GIF 파일이 존재하면 원본 GIF의 프레임 속도(duration)를 읽어와 새 GIF에 적용합니다.

원본 GIF가 없는 경우 기본값을 사용합니다.

```python
duration = 33
```

### 4. GIF 생성

각 폴더를 하나의 GIF로 저장합니다.

예시

```text
Banner_01/
├─ 01.png
├─ 02.png
└─ 03.png
```

↓

```text
Banner_01.gif
```

---

## 자동 보정 기능

원본 GIF의 프레임 수와 이미지 수가 다를 경우 자동으로 보정합니다.

### Duration 부족

이미지 수보다 Duration 수가 적으면 마지막 Duration 값을 복사하여 채웁니다.

### Duration 초과

이미지 수보다 Duration 수가 많으면 이미지 개수에 맞게 잘라냅니다.

---

## 스킵 조건

### 결과 GIF가 이미 존재하는 경우

```text
[SKIP] 이미 존재함
```

### 이미지가 없는 경우

```text
[SKIP] 이미지 없음
```

---

## 지원 포맷

### 입력

- PNG
- JPG
- JPEG
- WEBP

### 출력

- GIF

---

## 체크리스트

- [ ] 이미지 파일이 폴더별로 정리되어 있는지 확인
- [ ] 파일명이 순서대로 정렬되는지 확인
- [ ] INPUT_DIR 경로 확인
- [ ] OUTPUT_DIR 경로 확인
- [ ] 원본 GIF 포함 여부 확인
- [ ] 생성된 GIF 정상 재생 확인

---

## 주의사항

- 이미지 파일명 순서가 GIF 재생 순서가 됩니다.
- 원본 GIF는 속도(duration) 추출 용도로만 사용됩니다.
- 이미 생성된 GIF는 자동으로 건너뜁니다.
- GIF 품질은 입력 이미지 품질에 따라 결정됩니다.
