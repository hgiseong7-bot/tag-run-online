TAG RUN 온라인 술래잡기 - 배포 안내

포함 파일
- index.html
- client.js
- style.css
- server.js
- package.json

Render 배포 설정
1. GitHub 저장소에 위 파일을 모두 업로드합니다. 기존 index.html은 교체합니다.
2. Render에서 New + > Web Service를 선택하고 저장소를 연결합니다.
3. Runtime/Environment가 Docker로 되어 있으면 Node로 바꿉니다.
4. Build Command: npm install
5. Start Command: npm start
6. 배포를 시작합니다.

게임 방법
1. 배포된 주소를 첫 번째 태블릿에서 엽니다.
2. '방 만들기'를 누릅니다.
3. '초대 링크 복사'를 눌러 친구에게 보냅니다.
4. 친구가 링크를 열면 같은 방에 참가합니다.
5. 두 명이 들어오면 자동으로 3분 게임이 시작됩니다.

참고
- 이 게임은 서버가 계속 실행되어야 온라인 플레이가 됩니다.
- Render 무료 제공 조건과 카드 등록 요구 여부는 계정/시점에 따라 달라질 수 있습니다.
- 방은 최대 2명이며, 플레이어가 모두 나가면 방 데이터가 사라집니다.
