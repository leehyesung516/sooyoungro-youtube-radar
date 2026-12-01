# 수영로교회 콘텐츠 레이더

압축을 풀고 site/index.html을 브라우저로 열면 참고 영상으로 화면을 확인할 수 있습니다. 실제 수집은 아래 설정 후 시작됩니다.

## GitHub Pages로 시작하기

1. [Google Cloud 콘솔](https://console.cloud.google.com/apis/library/youtube.googleapis.com)에서 프로젝트를 선택하고 YouTube Data API v3를 사용 설정합니다. 사용자 인증 정보에서 API 키를 만들고 API 제한을 YouTube Data API v3로 설정합니다. 서버에서 쓰는 키이므로 웹사이트 URL 제한은 적용하지 않습니다.
2. GitHub에 기본 브랜치가 main인 저장소를 만들고 압축을 푼 **내용 전체**를 루트에 올립니다. 최상위에 site, tools, live와 **.github/workflows/pages.yml**이 있어야 합니다. 숨김 폴더가 빠지면 자동 갱신이 작동하지 않습니다. 기본 브랜치가 다르면 pages.yml의 branches도 수정합니다.
3. 저장소 Settings → Secrets and variables → Actions → New repository secret에서 이름을 YOUTUBE_API_KEY, 값을 발급받은 키로 저장합니다.
4. Settings → Pages → Build and deployment → Source에서 GitHub Actions를 선택합니다.
5. Actions → YouTube radar → Run workflow를 실행합니다. 배포가 성공하면 Settings → Pages의 주소를 엽니다. iPhone에서는 Safari 공유 → 홈 화면에 추가를 선택합니다.
6. 이후 4시간 간격으로 수집·배포합니다. 예약 실행은 지연될 수 있습니다. 새로고침은 마지막 배포 자료를 다시 읽습니다. 수집 오류가 나면 배포를 중단하고 직전 성공본을 유지합니다. Actions 실행 기록과 API 할당량을 확인하세요.

## 방문 중 최신 조회수까지 확인하기 (선택)

GitHub Pages는 정적 호스팅입니다. 포함한 Cloudflare Worker를 연결하면 방문 시 수집 후보를 최대 4시간, 조회수를 최대 5분 캐시해 제공합니다. 공개 API 집계 자체에도 지연이 있을 수 있습니다. 화면은 열려 있을 때 5분마다 갱신합니다.

1. Node.js 22 이상과 Cloudflare 계정을 준비한 뒤 터미널에서 live 폴더로 이동합니다.
2. wrangler.toml.example을 wrangler.toml로 복사합니다. npx wrangler login 후 npx wrangler kv namespace create FEED를 실행합니다.
3. 반환된 namespace id를 wrangler.toml의 id에, 실제 Pages 주소의 origin을 SITE_ORIGIN에 입력합니다. 예를 들어 https://mychurch.github.io/radar/ 주소라면 https://mychurch.github.io 입니다.
4. npx wrangler deploy 후 npx wrangler secret put YOUTUBE_API_KEY로 키를 입력합니다.
5. site/config.js의 RADAR_LIVE_URL에 배포된 Worker 주소 뒤 /videos를 붙이고 GitHub에 올립니다. Worker가 응답하지 않으면 Pages의 최근 배포본을 사용합니다.
6. API 할당량은 Google Cloud 콘솔에서 확인합니다. 기본 배포와 Worker는 각각 별도로 후보를 수집합니다. 방문량이나 할당량에 따라 갱신 주기를 조정하세요.

## 순위와 제작 아이디어

최근 30일 자료에서 제목·채널, 24시간·7일·30일 기준으로 좁힐 수 있습니다. 일반은 한국 인기 차트 후보, 기독교는 주제별 검색 결과입니다. 각 검색 결과 상위 25개와 일반 차트 최대 50개를 대상으로 중복 ID를 합치고 공개 영상의 누적 조회수로 정렬합니다. 한국 전체 영상 순위 또는 시간당 증가 순위와는 범위가 다릅니다.

'담임목사 알리기'는 수영로 공식 채널의 이규현 목사 검색과 다른 목회자 사례를 함께 수집합니다. 'AI 제작 참고'는 관련 검색 결과로 제작 방식을 탐색하는 곳입니다. 제작 제안은 분류별 편집 아이디어이며 AI 사용 여부를 검증한 표시는 아닙니다. 카드 설명은 업로더 설명의 첫 부분입니다. 실제 설교로 제작할 때에는 목회자 발화와 문맥을 확인하고 AI 삽화·음성을 표시하세요.

검색어와 채널은 tools/youtube.mjs에서 변경합니다. 참고 영상의 과거 수치는 [11월 4일 공개 집계](https://kurve.gg/youtube/UCsIAuv29LejTMQJZcCHPb1g)의 반올림 표기입니다.
