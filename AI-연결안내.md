# 수영로 콘텐츠 레이더 V2.2 — Gemini AI 기획실 연결

## 1. 기존 GitHub 웹 업데이트

- 전체 ZIP을 풀어 기존 저장소의 같은 경로에 파일을 교체하세요. V2.1 사용 중이라면 업데이트 ZIP의 `site/index.html`, `site/style.css`, `site/app.js`, `site/planner.js` 네 파일만 기존 저장소 `site/`에 덮어쓰거나 새로 추가하면 됩니다. `ai/worker.mjs`는 Cloudflare에 붙여넣는 별도 서버 코드입니다. GitHub에 함께 올려도 키가 포함되지 않습니다.
- 기존 `site/config.js`(선택적 실시간 YouTube 연결 설정) 및 `YOUTUBE_API_KEY`는 변경하지 마세요. 기존 자료함은 같은 주소와 브라우저에서 유지됩니다.
- https://github.com/leehyesung516/sooyoungro-youtube-radar/actions 에서 YouTube radar → Run workflow → Run workflow(main)를 한 번 실행합니다. 성공 후 기존 웹사이트를 새로고침합니다. API 검색 할당량 때문에 반복 실행은 피하세요.

## 2. Gemini 전용 키 만들기

1. https://aistudio.google.com/apikey 에 구글 로그인합니다.
2. Create API key 또는 Get API key를 선택합니다. 가능하면 별도 Gemini 전용 프로젝트로 시작합니다. 무료 사용에 프로젝트 확인이 요구될 수 있습니다.
3. 키를 복사합니다. YouTube API 키와 다른 키입니다. GitHub의 코드, 공개 페이지, 채팅, 스크린샷에 노출하지 마세요.
4. 기본 모델은 `gemini-3.1-flash-lite`입니다. 무료 사용 자격과 할당량은 https://ai.google.dev/gemini-api/docs/pricing 및 AI Studio에서 확인하세요. 유료 결제를 활성화하면 사용량 과금이 발생할 수 있습니다. 무료 계층에서 보내는 입력·출력은 Google 제품 개선에 사용될 수 있으니 공개 자료만 넣으세요.

## 3. Cloudflare Worker 생성 (YouTube 통계 Worker와 별개)

1. https://dash.cloudflare.com/ 에 로그인/가입합니다. Workers & Pages → Create application / Create Worker → Hello World 또는 기본 Worker를 선택합니다. 이름 예: `sooyoungro-radar-ai`. 생성 후 Deploy합니다. 화면에 따라 메뉴 이름은 다를 수 있습니다.
2. 생성한 Worker → Edit code로 들어가 기존 샘플 코드를 전부 지우고 이 ZIP의 `ai/worker.mjs` 파일 내용을 통째로 복사하여 붙여넣습니다. Deploy를 누릅니다. 외부 패키지, KV, 데이터베이스는 필요 없습니다.
3. Worker → Settings → Variables and Secrets → Add를 사용해 다음 값을 추가하고 변경사항을 배포합니다. 키와 접속 암호는 반드시 Secret 유형입니다.

| Name | Type | Value |
|---|---|---|
| GEMINI_API_KEY | Secret | AI Studio에서 발급받은 Gemini 키 |
| RADAR_ACCESS_TOKEN | Secret | 암호 관리자로 생성한 24자 이상 무작위 암호 (권장 32자 이상 영문·숫자) |
| SITE_ORIGIN | Text | https://leehyesung516.github.io |
| GEMINI_MODEL | Text (선택) | gemini-3.1-flash-lite (생략 가능) |

SITE_ORIGIN에는 저장소 경로나 끝의 슬래시를 쓰지 마세요. 다른 GitHub 사용자명으로 배포했다면 실제 origin을 넣어야 합니다. Worker의 `https://이름.계정.workers.dev` 주소를 복사합니다. 이 주소를 그냥 브라우저에서 열면 허용 오류가 나올 수 있으며 이는 정상입니다. 기획실은 POST /plan만 사용합니다.

## 4. 웹사이트에서 연결

1. https://leehyesung516.github.io/sooyoungro-youtube-radar/ → AI 기획실 → Gemini 연결 설정.
2. Worker 주소를 붙여넣고 주소 저장을 누릅니다. 주소 끝의 `/plan`은 자동 처리됩니다.
3. AI 접속 암호에는 위 RADAR_ACCESS_TOKEN 값을 입력합니다. Gemini API 키를 입력하는 칸이 아닙니다. 접속 암호는 새로고침 시 다시 입력해야 합니다.
4. 최신 영상, 내 자료함 또는 둘 다 선택하고 주제, 대상, 형식, 제작 여건, 기획안 개수를 선택합니다. 자료함을 선택하면 폴더 선택도 가능합니다. 개인 메모나 폴더명은 전송하지 않습니다.
5. 공개 데이터 전송 안내 확인 후 체크박스에 동의하고 AI 콘텐츠 추천받기를 누릅니다. 최초 정상 응답이 연결 성공 확인입니다.
6. 추천한 참고 영상은 기존 내 자료함에 저장할 수 있습니다. 기획안 자체는 저장한 AI 기획안에서 보관하거나 텍스트로 내보내세요. 기획안과 영상 자료함은 브라우저에만 저장되며 기기 간 자동 동기화되지 않습니다. 기획안은 기존 자료함 백업 파일에 포함되지 않으므로 텍스트 내보내기로 별도 보관하세요.

## 5. 설계와 주의사항

- AI 요청은 버튼을 눌렀을 때만 1회 발생합니다. 자동 영상 수집은 기존 4시간 주기를 유지하며 추가 YouTube 검색 호출을 하지 않습니다.
- 제목·업로더 설명·공개 통계 등 최대 36편의 후보 정보를 분석합니다. AI는 영상 본편, 자막, 댓글 본문을 시청·열람하지 않습니다. 참고 영상 ID는 입력 데이터에 실제 포함된 ID만 허용합니다. AI가 설명한 추천 이유 및 신학적 판단은 목회자가 직접 확인해야 합니다. 조회수 상승은 보장하지 않습니다.
- 수영로교회 공식 영상과 타 채널을 비교하고, 적은 인력으로 제작할 수 있는 구성을 우선합니다. 제목, 썸네일 문구, 핵심 내용, 도입, 영상 구성, 제작 방법, 참고 링크, 주의점을 생성합니다.
- 401: 접속 암호 불일치. 403: 허용 origin 또는 Gemini 권한 설정 확인. 429: Gemini 할당량 초과. 502: 모델·API 요청 또는 응답 오류. 503: Worker Secret/모델 설정 확인. `Failed to fetch`는 Worker 주소, origin, 배포 상태를 확인하세요.
- 접속 암호 유출 시 Cloudflare에서 RADAR_ACCESS_TOKEN을 바꾸세요. Gemini 키 유출 시 폐기하고 재발급하세요. 암호는 공유하지 마세요. 무료 요금제의 사용량 한도와 서비스 약관을 확인하고 결제를 활성화할 경우 별도 비용 관리가 필요합니다.
- 테스트: Node 수집/자료함/AI 서버 모의 테스트. 실제 Gemini 키와 Cloudflare 및 GitHub 배포는 사용자 계정에서 확인해야 합니다.
