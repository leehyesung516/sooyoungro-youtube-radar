# 수영로교회 콘텐츠 레이더 v2

기존 녹색·흰색 디자인을 유지하며 수영로 공식 채널, 인기 설교, 신학·성경·변증, 성도·가나안 성도의 질문, 비신자의 기독교 질문, 전도·복음, AI 제작 기독교 콘텐츠 후보를 기독교 메뉴 안으로 통합했습니다. 일반 인기 및 전체 메뉴는 유지했습니다. 일반 영상과 숏츠 후보의 순위는 독립적으로 정렬됩니다.

## 기존 GitHub 저장소 업데이트

1. 압축을 풀고 기존 저장소의 **루트에** site, tools, live, .github 폴더 및 README.md 내용을 같은 경로로 덮어씁니다. 모바일에서 숨김 폴더가 보이지 않을 경우 `.github/workflows/pages.yml`은 GitHub 편집 화면에서 직접 수정해야 합니다. 개별 파일을 편집하는 경우 `.github/workflows/pages.yml`을 먼저 교체하면 기존 자동 push 실행을 줄일 수 있습니다. 이미 Worker 주소를 연결했다면 `site/config.js`의 주소를 유지합니다. 기존 `YOUTUBE_API_KEY` Secret은 유지하며 새로 발급할 필요가 없습니다. API 키를 파일에 붙여넣지 마세요.
2. Settings → Pages → Build and deployment → Source: GitHub Actions 유지.
3. Actions → YouTube radar → Run workflow. main 브랜치 선택. 파일 수정 중 API 할당량을 소진하지 않도록 커밋(push) 자동 실행은 제거했습니다. 변경을 모두 저장한 뒤 수동으로 한 번 실행하세요.
4. 새 workflow에서 build와 publish가 모두 성공하면 Settings → Pages의 주소를 엽니다. 강력 새로고침 또는 브라우저 재접속을 권장합니다.
5. `github-pages` artifact를 못 찾던 문제에 대응하여 빌드·배포 작업을 분리하고 upload-pages-artifact@v4를 사용하며, 배포 전 artifact 등록을 확인합니다. GitHub 측 장애 또는 권한 문제까지 해결하는 것은 아닙니다.

## 처음 설치하는 경우

[Google Cloud 콘솔](https://console.cloud.google.com/apis/library/youtube.googleapis.com)에서 프로젝트를 선택하고 YouTube Data API v3 활성화 후 API 키를 발급합니다. API 제한은 YouTube Data API v3, 애플리케이션 제한은 서버 실행 방식에 맞게 설정합니다(기본 GitHub-hosted runner는 고정 IP가 없으므로 None). GitHub 저장소 Settings → Secrets and variables → Actions → New repository secret에서 `YOUTUBE_API_KEY`로 등록합니다. 이후 위의 Pages 설정과 실행을 따르세요.

## 데이터, 순위 및 한계

- 기본: 4시간 간격(UTC 매 4시간 19분) 자동 API 호출·배포. 화면은 5분 간격으로 저장된 JSON을 다시 읽습니다. 새로고침 버튼도 저장된 집계값을 읽으며 API를 즉시 호출하지 않습니다. 실제 집계 시각을 KST로 표시합니다. 예약 실행은 지연될 수 있습니다. 즉시 재수집은 Actions → Run workflow(할당량 주의).
- 공식 채널은 `@sooyoungrochurch7718`의 업로드 재생목록에서 최근 30일 영상(최대 1,000개 검사)을 가져옵니다. 다른 채널은 주제별 검색어별 상위 50개 후보를 취합합니다. 검색은 숏츠 후보용 4분 미만 및 일반용 4~20분 또는 전체 길이(신학), 설교는 20분 초과 추가 수집. 일반 인기는 한국 인기 차트와 4분 미만 일반 검색 후보입니다. YouTube 전체 순위는 아닙니다. 필터의 기간은 게시일 기준이고 순위는 누적 공개 수치 기준(기간 내 증가량이 아님)입니다. 최근 7일·24시간 필터는 30일 후보의 부분집합입니다.
- API는 타 채널 영상의 실제 Shorts 여부나 원본 화면 비율을 일반 공개 키로 제공하지 않습니다. 3분 이하를 숏츠 **후보**, 3분 초과 및 라이브를 일반 영상, 길이 미확인은 미분류로 표시합니다. 해시태그가 있으면 근거를 추가 표시합니다. 가로형 짧은 영상도 후보에 포함될 수 있습니다. 영상 링크는 정규 watch URL입니다.
- AI 메뉴는 기독교 검색 결과 중 제목·설명·태그에 AI 제작 관련 표현이 있거나 합성 미디어 공개 표시가 있는 후보를 제시합니다. 제목에 제작 방법·튜토리얼 등이 있으면 제외합니다. 실제 제작 방식은 사람이 확인해야 하며 오분류가 가능합니다. 미표기 AI 콘텐츠는 누락될 수 있습니다.
- 공개 조회수·좋아요·댓글을 가져오며, 미제공 데이터는 미공개/미확인으로 표시합니다. 카드 내용은 업로더의 설명에서 링크·공백을 정리한 발췌문이며 영상 전체 자막이나 AI 요약이 아닙니다. 설교자 표기는 제목에 명시된 경우만 추정 표기됩니다. 신학 및 콘텐츠 적절성은 목회자가 직접 확인해야 합니다.
- 1회 후보 검색은 14회, 예약 6회 실행 시 하루 84회입니다. 기본 검색 할당량 100회/일(프로젝트별 상이할 수 있음) 기준 하루에 수동 실행 1회 정도의 여유가 있습니다. 다른 앱이 같은 프로젝트를 사용하거나 여러 커밋을 하면 초과할 수 있습니다. 검색 외 호출은 별도 할당량을 사용합니다. API 할당량이 부족하거나 수집에 실패하면 직전 배포본이 유지됩니다.
- 샘플 영상의 과거 수치는 제거했습니다. 실제 API 수집 전에는 빈 화면을 표시합니다.

## 방문 중 최신 통계 확인 (선택, 별도 설정 필요)

GitHub Pages는 정적 호스팅이므로 추가 서버 없이 실시간 API 호출을 하지 않습니다. 포함한 Cloudflare Worker를 연결하면 기존 4시간 후보 목록을 재사용하면서 공개 통계만 최대 5분 캐시해 갱신합니다. YouTube 자체 집계도 지연될 수 있습니다. 무료 플랜 및 API 한도를 확인하세요. 여러 동시 요청에서는 캐시 갱신이 겹칠 수 있습니다. 기본 Pages만 사용할 경우 이 단계는 생략합니다.

1. Node.js 22 이상과 Cloudflare 계정을 준비한 뒤 터미널에서 live 폴더로 이동합니다.
2. `wrangler.toml.example`을 `wrangler.toml`로 복사합니다. `npx wrangler login` 후 `npx wrangler kv namespace create FEED`를 실행합니다.
3. namespace id 및 SITE_ORIGIN(예: https://mychurch.github.io), FEED_URL(예: https://mychurch.github.io/radar/data/videos.json)을 입력합니다.
4. `npx wrangler deploy` 후 `npx wrangler secret put YOUTUBE_API_KEY`로 키를 입력합니다.
5. `site/config.js`의 RADAR_LIVE_URL에 Worker URL 뒤 `/videos`를 붙이고 GitHub에 올립니다. Worker가 실패하면 Pages 배포본으로 돌아갑니다. API 키는 클라이언트에 저장하지 않습니다.

공식 문서: https://developers.google.com/youtube/data/determine_quota_cost / https://developers.google.com/youtube/data/reference/rest/v3/videos / https://support.google.com/youtube/answer/15424877 / https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages
