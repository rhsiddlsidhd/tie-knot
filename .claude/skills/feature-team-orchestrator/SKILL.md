---
name: feature-team-orchestrator
description: "이 프로젝트(tie-knot)에서 새 엔드포인트·새 화면·새 데이터모델이 동시에 얽히는 풀스택 신규 기능을 처음부터 끝까지(API 설계→UI 설계→DB 설계→구현→경계면 검증→테스트→PR) 구현할 때 반드시 사용. '~기능 만들어줘/추가해줘/구현해줘' 같은 신규 기능 요청뿐 아니라, 이미 이 스킬로 진행 중이던 기능의 재실행·부분 수정·보완·설계 변경·다시 시작·이전 결과 개선 요청에도 사용한다. `feat` 성격 작업 전용이다 — 단순 버그 수정(`fix`), 성능 개선, 프레젠테이션만 바꾸는 UI 수정에는 쓰지 않는다(설계 팬아웃 자체가 무의미해서 오버킬)."
---

# Feature Team Orchestrator

> Claude Code 전용(Codex 미지원)

리더가 풀스택 신규 기능(`feat`)의 요구사항 분해부터 설계, 구현과 경계 검증, 테스트, PR 생성까지 Phase 0~5를 조율한다. 브랜치·워크트리 관리, 단계별 승인과 통합 리포트 작성도 리더가 담당한다.

**스코프:** `feat` prefix 작업만. `{domain}`은 `~/.codex/docs/GIT.md` 브랜치 prefix(사실상 `feat` 고정), `{name}`은 브랜치 슬러그다 — `_workspace/{domain}/{name}/`은 브랜치명 `{domain}/{name}`을 그대로 미러한다(비즈니스 영역 그룹핑 아님).

**진행 방식:** 기본은 순차 — 한 번의 실행은 피처 하나(`{domain}/{name}`)를 Phase 0부터 Phase 5(또는 사람 개입이 필요한 블로킹 지점)까지 완주하고 종료한다. 완료 후 다음 피처로 자동 이어가지 않는다.

**공통 절차** — 리더는 kickoff 때 작업 지시와 함께 프로젝트 컨벤션 파일 경로를 각 역할에 전달한다. 재개·재호출 시에도 동일하게 전달한다. 구현 뒤에는 관련 테스트와 `.github/workflows/static.yml`의 검사, `npm run build` 결과를 확인한다.

## 실행 모드: 하이브리드

| Phase                      | 모드                         | 이유                                                                                                                            |
| -------------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Phase 0                    | 리더 단독                    | 요구사항 분해·브랜치 확정은 조율 대상이 없음                                                                                    |
| Phase 1 (설계 팬아웃)      | 에이전트 팀                  | api-designer의 응답 shape이 ui-designer의 상태설계·db-migrator의 필드명에 직접 영향                                             |
| Phase 2+3 (구현+검증 루프) | 에이전트 팀 (+워크트리 격리) | backend-impl/frontend-impl이 동시에 파일을 쓴다 — git 레이스(같은 index/워킹트리 공유) 방지가 비용보다 중요해서 워크트리로 격리 |
| Phase 4 (통합+테스트)      | 서브 에이전트                | test-suite 1명, 이미 Phase2/3에서 교차검증 끝난 상태라 팀 통신 불필요                                                           |

## 에이전트 구성

| 팀원                       | 활성 Phase | model  | 스킬               |
| -------------------------- | ---------- | ------ | ------------------ |
| api-designer               | 1          | opus   | — (docs 직접 참조) |
| ui-designer                | 1          | opus   | —                  |
| db-migrator                | 1          | opus   | —                  |
| backend-impl               | 2+3        | sonnet | —                  |
| frontend-impl              | 2+3        | sonnet | —                  |
| boundary-verifier          | 2+3 (상주) | opus   | boundary-verify    |
| test-suite                 | 4          | sonnet | —                  |
| (리더 = 이 스킬 실행 주체) | 0~5        | —      | 이 스킬 자체       |

## 워크플로우

### Phase 0: 브랜치 확정 + 요구사항 분석

1. 기능 슬러그(`{name}`)를 사용자 요청에서 도출(kebab-case, 영문). `{domain}`은 `feat`. 애매하면 사용자에게 짧게 확인.
2. 브랜치 상태 확인 (리더의 메인 작업 디렉토리에서 — 워크트리 아님):
   - 로컬 브랜치 `feat/{name}` 이미 존재 → **재개**. `git checkout feat/{name}`
   - 존재하지 않음 → **초기 실행**. `dev`를 최신화(`git checkout dev && git pull`)하고 `git checkout -b feat/{name} dev`
3. `_workspace/feat/{name}/` 존재 여부로 세분화:
   - **미존재** → 신규. 디렉토리 생성 후 4번으로
   - **존재 + 부분 수정/재실행 요청** → 기존 산출물을 읽고, 어느 Phase까지 끝났는지(`00_requirements.json`의 `passes`, `03_boundary/`, `04_*` 존재 여부) 판단해 **해당 Phase부터만** 재개
   - **존재 + 완전히 새 요구사항** → 기존 `_workspace/feat/{name}/`을 `_workspace/feat/{name}_{YYYYMMDD_HHMMSS}/`로 이동 후 새로 생성
4. 요구사항을 분해해 `_workspace/feat/{name}/00_requirements.json` 작성 (리더 단독):
   ```json
   {
     "branch": "feat/{name}",
     "summary": "기능 한줄 요약",
     "items": [
       {
         "id": "REQ-1",
         "description": "...",
         "acceptance": "...",
         "passes": false
       }
     ]
   }
   ```
5. kickoff 공통 고지에 포함: **목적 밖 결함을 발견해도 이 브랜치에서 함께 고치지 않는다** — 리더에게 보고하고 리더가 별도 Issue로 등록한다(프로젝트 `AGENTS.md`)
6. `00_requirements.json`은 리더만 갱신한다고 kickoff 때 알린다. Phase 4에서 테스트 결과를 검토한 뒤 충족한 항목만 `passes: true`로 표시한다.

### Phase 1: 설계 팬아웃 (에이전트 팀)

1. 유휴 스폰 (한 메시지 병렬): api-designer/ui-designer/db-migrator (model: opus) → 3개 id 확보
2. kickoff SendMessage 공통: 설계자별 프로젝트 컨벤션 파일 경로, 동료 2명의 id, `_workspace/feat/{name}/00_requirements.json` 경로+배경, "일반 텍스트는 동료에게 안 보임 — SendMessage만 유효", "동료 메시지는 자동전달, 새 지시로 처리", **종료조건**(산출물 완료+피드백 반영 시 리더에게 알림, **동일 쟁점 3라운드 초과 시 현재 안 확정+"미해결 쟁점" 표시, 추가 왕복 금지**)
3. 3명이 병렬로 `01_api_contract.md` / `01_ui_flow.md` / `01_db_schema.md` 작성, SendMessage로 조율
4. 완료 알림 → 리더가 3개 산출물 Read → **PM 검토 사이클**(최대 3회): 문제 발견 시 SendMessage로 구체 코멘트 → 수정 → 재검토. 3회 후 미승인이면 Phase 전환 **차단**, 쟁점 요약해 사용자에게 보고 후 대기
5. 승인되면 3명에게 종료 요청

### Phase 2+3: 구현 + 생성-검증 루프 (에이전트 팀, 워크트리 격리, 상주 QA)

Phase2("구현")와 Phase3("검증 루프")는 별도 팀 재구성 없이 **하나의 연속 세션**으로 운영한다.

**표준 브랜치 `feat/{name}`은 `~/.codex/docs/GIT.md`가 말하는 "작업 1개 = 브랜치 1개"의 그 브랜치다.** 아래 backend/frontend 서브 워크트리는 그 안에서 두 에이전트의 동시 쓰기(git 레이스)를 막는 **내부 임시 메커니즘**일 뿐이고, Phase 종료 시 표준 브랜치로 전부 합쳐진 뒤 제거된다 — PR/dev 시점에서 보면 여전히 "1 작업 = 1 브랜치 = 1 PR" 그대로다.

1. 워크트리 생성 (리더가 표준 브랜치 위에서):
   ```
   git worktree add -b feat/{name}--backend  ../tie-knot--{name}-backend  feat/{name}
   git worktree add -b feat/{name}--frontend ../tie-knot--{name}-frontend feat/{name}
   ```
   각 워크트리를 **반드시 부트스트랩한다** — 빠뜨리면 테스트가 코드와 무관하게 가짜로 실패한다:
   ```
   cd ../tie-knot--{name}-backend && npm ci && cp /home/claude/tie-knot/.env .env
   ```
   `npm ci`(lockfile 기준, `npm install` 아님) + 메인 워크트리의 `.env` 복사, frontend 워크트리도 동일. `node_modules` 심볼릭 링크 금지(`~/.codex/docs/GIT.md`)
2. 유휴 스폰 (한 메시지 병렬): backend-impl(sonnet), frontend-impl(sonnet), boundary-verifier(opus, `boundary-verify` 스킬 사용 지시 포함) → id 확보. backend-impl/frontend-impl에게 각자 워크트리 절대경로를 작업 위치로 명시
3. kickoff SendMessage 공통:
   - 구현자와 검증자 각 역할에 해당하는 프로젝트 컨벤션 파일 경로와 동료 2명의 id
   - `01_api_contract.md`/`01_ui_flow.md`/`01_db_schema.md` 경로(표준 브랜치 쪽 `_workspace/`, 워크트리 안이 아님)
   - "표준 브랜치는 `~/.codex/docs/GIT.md`의 '작업 1개=브랜치 1개' 그 자체다. 지금 워크트리는 병렬 쓰기 충돌을 막는 내부 메커니즘이고 이 Phase 끝나면 사라진다"
   - 양쪽 구현자는 테스트를 먼저 작성하고 예상한 이유로 실패하는지 확인한 뒤(red) 구현한다. 대응 테스트를 모두 다시 실행해 통과를 확인한다(green). 리더는 두 출력을 받아 실패 원인과 통과 결과를 검토한다.
   - 프론트엔드는 계약에 따라 조회는 stub, 상태를 유지할 때는 fake, 호출 기록 확인에는 spy를 쓴다. 관찰할 상태가 없는 외부 명령 자체가 결과일 때만 mock을 쓴다. SWR 통합 테스트는 HTTP 응답만 MSW로 대체한다.
   - backend-impl/frontend-impl에게: "유닛(엔드포인트/화면) 하나 끝나면 자기 워크트리 브랜치에 `~/.codex/docs/GIT.md` 포맷(`feat: ...`)으로 커밋 → boundary-verifier에게 검증 요청 → PASS 받으면 그 즉시 리더에게 병합 요청 SendMessage(브랜치명+커밋 확인 포함) — 다 끝날 때까지 몰아두지 말 것"
   - boundary-verifier에게: "완성 알림마다 즉시 판정, 두 워크트리 절대경로를 동시에 Read해서 교차비교, REDO 카운터는 `_workspace/feat/{name}/03_boundary/{endpoint-slug}.json`에 기록"
   - 종료조건: 모든 유닛이 PASS(또는 강제 PASS) 되면 각자 리더에게 완료 알림
4. **로컬 merge는 리더만 수행한다.** 구현자로부터 "유닛 X PASS, 병합 요청" SendMessage를 받으면, 리더가 표준 브랜치에서 `git merge feat/{name}--backend`(또는 `--frontend`)를 그 즉시 실행 — 몰아두지 않는다.
   - 병합 충돌 시 강제 해결 금지. 리더가 양쪽 diff 확인 후 자명하면 직접 resolve+재검증 요청, 애매하면 사용자 에스컬레이션
   - FIX/REDO 반영 뒤 관련 테스트와 정적 검증을 다시 확인한다. 동일 실패가 반복되면 구현자가 리더에게 원인과 증거를 에스컬레이션한다.
   - `[MANUAL_INTERVENTION_REQUIRED]`로 강제 PASS된 유닛도 CI required checks는 그대로 통과해야 한다 — 커밋 메시지에 표기를 남겨 이력에서 식별되게 한다.
5. 진행 중 리더 역할:
   - `[MANUAL_INTERVENTION_REQUIRED]` 에스컬레이션(2회 REDO 초과) 수신 시, 설계 재검토가 필요하면 api-designer를 단독 재스폰해 해당 부분만 재설계. **재설계 결과는 리더가 backend-impl/frontend-impl 양쪽에 직접 SendMessage로 재전달한다**(재스폰된 api-designer는 이미 종료된 frontend-impl의 id를 모르므로 직접 통신 불가 — 반드시 리더 경유)
   - 완료 알림에서 예상 밖으로 왕복이 길어지는 팀원이 보이면 SendMessage로 개입
6. 3명 모두 완료 알림 → 리더가 `03_boundary/`의 모든 판정 파일 Read해서 전체 상태 확인 → 3명에게 종료 요청
7. **워크트리 정리**: 두 워크트리의 커밋이 모두 표준 브랜치에 병합됐는지 확인(`git log feat/{name}--backend..feat/{name}`이 비어있어야 함, frontend도 동일) 후 `git worktree remove` + 서브 브랜치 로컬 삭제. 표준 브랜치만 남긴다.

### Phase 4: 통합 + 테스트 (서브 에이전트)

워크트리가 이미 정리됐으므로 표준 브랜치(리더의 메인 작업 디렉토리) 위에서 진행한다.

1. 리더가 `_workspace/feat/{name}/04_integration_report.md`에 Phase 1~3 산출물과 `03_boundary/MANUAL_INTERVENTION_REQUIRED.md`의 남은 항목을 정리한다.
2. `Agent(subagent_type:"test-suite", model:"sonnet", ...)`를 단독 호출한다. kickoff에 프로젝트 컨벤션 파일 경로, `04_integration_report.md`와 `_workspace/feat/{name}/` 경로를 전달하고 핵심 사용자 흐름의 e2e와 필요한 unit·integration 회귀 테스트를 요청한다.
3. 리더가 반환값과 `04_test_report.md`의 실행 결과를 확인한 뒤 각 요구사항의 acceptance를 판정한다. 근거가 충분한 항목만 `00_requirements.json`에서 `passes: true`로 갱신하고 나머지는 `false`로 둔다. 최종 판정을 통합 리포트에 반영하고 테스트 추가분은 표준 브랜치에 커밋한다.

### Phase 5: 정리 + PR

0. **진입 게이트** — `_workspace/feat/{name}/04_test_report.md`가 실제 파일로 존재하는지 확인한다. 없으면 Phase5로 넘어가지 않는다: test-suite가 반환값만 주고 파일을 안 남긴 경우이므로 재호출해 파일부터 받는다(과거 실행 6건 중 1건이 이 파일 없이 종료됐다). 반환값 요약을 리더가 대신 옮겨 적어 게이트를 통과시키지 않는다 — 실행 명령과 결과는 테스트를 실제로 돌린 쪽만 안다.
1. `_workspace/feat/{name}/` 보존(삭제하지 않음 — 브랜치는 나중에 머지되면 삭제돼도 이 디렉토리는 남는다. 재실행 시 Phase0 3번 분기가 처리)
2. **모든 REQ의 acceptance가 충족됐다면(Phase4 통과), 확인질문 없이 `gh pr create --base dev`로 PR을 생성한다.** PR 본문에 `04_integration_report.md` 요약과 `MANUAL_INTERVENTION_REQUIRED` 항목(있다면 반드시)을 포함시킨다. **Merge는 항상 사람이 직접 한다** — 하네스는 merge를 실행하지 않고, auto-merge 설정도 걸지 않는다.
   - **PR 제목은 프로젝트 `AGENTS.md`의 한국어 규칙을 따른다**: `feat: {한국어 서술형}` 또는 `feat({scope}): {한국어 서술형}`, 72자 이내, 마침표 없음, squash merge 결과로 써도 의미가 완전할 것. 로컬 커밋 메시지는 영문 그대로다
   - PR 본문의 test plan에 `04_test_report.md`가 기록한 실행 명령과 결과를 그대로 옮긴다
3. 시작점이 된 GitHub Issue 번호가 있으면 PR 본문에 `Closes #번호`를 남긴다. 직접 해결하지 않고 관련만 있으면 `Related to #번호`를 사용한다.
4. 사용자에게 요약 보고: 완료된 REQ 항목, 남은 `MANUAL_INTERVENTION_REQUIRED` 항목(있다면 강조), PR 링크와 Issue 연결 상태, 생성/수정된 주요 파일 목록

## 데이터 흐름

```
[리더] Phase0: dev → checkout -b feat/{name} → 00_requirements.json
  │
  ▼ (팀 스폰 + id릴레이, 표준 브랜치 위에서)
[api-designer]⇄[ui-designer]⇄[db-migrator]  → 01_api_contract.md / 01_ui_flow.md / 01_db_schema.md
  │ (리더 검토 최대 3회, 승인 후 팀 종료)
  ▼ (표준 브랜치에서 서브 워크트리 2개 분기 + 팀 재구성)
[backend-impl @ worktree--backend] ⇄ [frontend-impl @ worktree--frontend] ⇄ [boundary-verifier(상주, 양쪽 교차Read)]
  │  유닛별 커밋 → 03_boundary/{endpoint-slug}.json 판정 기록 → PASS 시 병합 요청 → 리더가 표준 브랜치로 병합
  ▼ (전체 PASS → 팀 종료 → 워크트리 제거)
[리더] 04_integration_report.md 작성
  ▼
[test-suite] 테스트 작성·실행 → 04_test_report.md
  ▼
[리더] 테스트 결과 검토 → acceptance 판정 → 통합 리포트와 passes 갱신 → 전부 충족 시 PR 생성 → 사용자 보고
```

## 에러 핸들링

| 상황                                     | 전략                                                                                                                           |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Phase1 팀원 1명 실패/중지                | SendMessage 상태 확인 → 재시작. 재실패 시 해당 역할만 재스폰(산출물은 파일로 존재, 새 스폰이 Read해서 이어감)                  |
| Phase1 3회 검토 후 미승인                | Phase 전환 차단, 쟁점 요약해 사용자에게 보고 후 대기                                                                           |
| Phase2+3 팀원 1명 실패/중지              | SendMessage 상태 확인 → 재시작. 실제 코드가 워크트리에 파일로 존재하므로 새 스폰이 같은 워크트리 경로를 이어받기 쉬움          |
| lint·tsc·build 정적 검증 실패            | boundary-verifier PASS와 별개로 원인을 해결한다. 같은 유닛에서 연속 3회 실패하면 리더에게 에스컬레이션                         |
| 표준 브랜치 로컬 merge 충돌              | 강제 해결 금지. 리더가 양쪽 diff 확인 후 자명하면 직접 resolve+재검증 요청, 애매하면 사용자 에스컬레이션                       |
| boundary-verifier가 같은 경계면 2회 REDO | 강제 PASS + `MANUAL_INTERVENTION_REQUIRED` 플래그(커밋 메시지에도 표기), 리더에게 즉시 에스컬레이션. 최종 보고서에 반드시 명시 |
| Phase2+3 응답 없음 장기화                | SendMessage 상태 확인 시도 → 무응답 지속 시 현재까지 파일 산출물로 부분 진행, 미완료 항목은 보고서에 명시                      |

## 테스트 시나리오

### 정상 흐름

1. 사용자: "답례품 주문에 배송지 메모 기능 추가해줘" 요청
2. Phase0: `name="delivery-memo"` → `dev`에서 `feat/delivery-memo` 분기 → `_workspace/feat/delivery-memo/00_requirements.json` 작성
3. Phase1: 3명 팀 구성 → 3개 설계 산출물 → 리더 1회 검토 후 승인
4. Phase2+3: 워크트리 2개 분기 → backend가 필드 추가+API 반영 → PASS → 커밋 → 리더에게 병합요청 → 리더가 표준 브랜치로 merge → frontend가 폼에 입력란 추가+연동 → PASS → 커밋 → 병합요청 → merge → 전체 PASS → 워크트리 제거
5. Phase4: 리더가 통합 리포트를 작성하고 test-suite가 주문 생성 e2e를 실행한다. 리더가 테스트 결과를 확인해 acceptance를 판정하고 테스트 추가분을 커밋한다.
6. Phase5: `00_requirements.json` REQ 전부 `passes:true` → `gh pr create --base dev` 자동 생성 → 사용자에게 PR 링크와 Issue 연결 상태를 함께 보고

### 에러 흐름

1. Phase2+3에서 `src/server/actions/create-order-action.ts`의 `createOrderAction` Action에 배송 메모를 추가한다고 가정한다. 요청 계약에 필요한 메모 필드가 빠져 boundary-verifier가 REDO로 판정한다.
2. 1차 수정 후에도 REDO(2회째) → `redoCount:2` 기록, 강제 PASS + `MANUAL_INTERVENTION_REQUIRED.md` 기록 + 커밋 메시지 표기, 리더에게 에스컬레이션
3. 리더가 api-designer 단독 재스폰해 해당 필드 설계만 재검토 → 수정안을 리더가 backend-impl/frontend-impl 양쪽에 직접 SendMessage로 전달
4. Phase4 통합 리포트에 "memo 필드 설계 1회 재검토됨" 명시, Phase5 PR 본문과 최종 보고에서도 강조
