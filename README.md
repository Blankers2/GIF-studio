# GIF Studio

GIF/WebP **분할**과 GIF **병합**을 브라우저에서 한 번에 처리하는 웹 도구입니다.
기존 Python 스크립트(`image_cut_v3.py`, `GIF_MERGE_v2.py`)를 설치·터미널 없이 누구나 URL로
쓸 수 있도록 통합·웹앱화했습니다.

- **설치 불필요** — 브라우저만 있으면 됩니다.
- **서버 업로드 없음** — 모든 처리가 브라우저 안에서 일어나고, 파일은 기기를 벗어나지 않습니다.
- **폴더 그대로 입출력** — 폴더를 선택/드래그하면 결과를 다시 폴더에 저장합니다. (Chrome / Edge)

## 기능

### GIF 분할 (Cutter)
- 애니메이션 GIF·WebP를 프레임별 PNG(`frame_000.png` …)로 분리합니다.
- 파일마다 파일명 하위 폴더에 저장합니다.
- 이미 처리된 폴더는 건너뛰는 옵션을 제공합니다.

### GIF 병합 (Merge)
- 폴더(또는 하위 폴더들) 안의 이미지(PNG/JPG/JPEG/WEBP)를 파일명 순으로 묶어 GIF를 만듭니다.
- 폴더 안에 원본 `.gif`가 있으면 그 **프레임별 속도(duration)**를 그대로 적용합니다.
  (프레임 수가 다르면 마지막 값으로 채우거나 잘라냅니다. 원본이 없으면 33ms · 무한 반복.)

## 사용법

1. 상단 탭에서 **GIF 분할** 또는 **GIF 병합**을 고릅니다.
2. 입력 폴더를 선택하거나 드래그앤드롭합니다.
3. 출력 방식(폴더 저장 / ZIP 다운로드)과 옵션을 확인합니다.
4. **시작** 버튼을 누릅니다. 폴더 저장을 선택하면 결과를 저장할 폴더를 한 번 더 고릅니다.

> **브라우저**: 폴더 직접 저장은 File System Access API를 쓰는 **Chrome / Edge**에서 동작합니다.
> 그 외 브라우저에서는 자동으로 **ZIP 다운로드**로 동작합니다.

## 기술 스택

- Vite + React + TypeScript + Tailwind CSS v4
- 프레임 디코딩: WebCodecs `ImageDecoder` (GIF/WebP, 프레임별 duration 포함)
- GIF 인코딩: [`gifenc`](https://github.com/mattdesl/gifenc) (Web Worker에서 실행)
- 파일 입출력: File System Access API · `fflate`(ZIP 폴백)

## 로컬 개발

```bash
npm install
npm run dev      # 개발 서버 (http://localhost:5173)
npm run build    # 프로덕션 빌드 (dist/)
npm run preview  # 빌드 결과 미리보기
```

## 배포 (GitHub Pages)

`main` 브랜치에 push하면 `.github/workflows/deploy.yml`가 자동으로 빌드 후 GitHub Pages에
배포합니다. 최초 1회 저장소 설정이 필요합니다.

1. GitHub 저장소 → **Settings → Pages → Build and deployment → Source**를 **GitHub Actions**로 설정.
2. `main`에 push하면 Actions가 빌드·배포하고, 완료 후 공개 URL이 표시됩니다.

`vite.config.ts`의 `base: './'` 설정 덕분에 저장소 이름과 무관하게 하위 경로에서도 동작합니다.
