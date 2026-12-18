---
name: boundary-verify
description: "API, Server Action, 서버 조회와 외부 연동의 실제 소비 경로, DTO 매핑, 라우팅과 상태 전이를 교차 검증한다. PASS/FIX/REDO 판정과 REDO 재시도 상한 관리에 사용한다."
---

# Boundary Verify

> Claude Code 전용(Codex 미지원)

## 0. 생산자와 소비자 교차 검증

메인 세션(오케스트레이터)이 작업 지시와 함께 전달한 프로젝트 컨벤션을 따른다. 생산자와 실제 소비자를 함께 읽고 입력부터 응답 처리까지 추적한다. 서버 조회는 Server Component, Action은 호출 컴포넌트, 앱 API는 훅이나 위젯과 대조한다. 웹훅·Cron은 공급자 계약이나 스케줄 설정에서 메서드·인증·응답을 확인한다.

저장 문서와 DTO를 대조할 때는 `src/server/db/<subject>.ts`의 모델을 확인한다. 외부 API의 요청과 응답은 `src/server/integrations/<service>/`의 클라이언트와 대조한다.

## 1. 7가지 판정 기준

| #   | 기준                         | 왼쪽(생산자)                             | 오른쪽(소비자)                                                  | 놓치는 이유                                                     |
| --- | ---------------------------- | ---------------------------------------- | --------------------------------------------------------------- | --------------------------------------------------------------- |
| 1   | 앱 API 응답 래핑             | `routeSuccess(data)`의 실제 `data`       | `fetcher<T>`가 반환하는 `T`와 사용 코드                         | 목록 객체와 배열, 정상 부재를 타입 단언으로 숨길 수 있음        |
| 2   | 저장 문서 → DTO → 소비자     | Document에서 DTO로 변환한 이름·타입·값   | 소비자가 읽는 필드와 외부 계약                                  | 필드명이 달라도 매핑이 정확하면 유효함                          |
| 3   | 공개 URL ↔ 링크 경로         | 동적 값을 반영한 실제 페이지의 공개 URL  | 코드 내 `href`/`router.push`/`redirect` 값                      | 링크가 의도한 페이지에 도달하는지 확인                          |
| 4   | 상태 전이 맵 ↔ update 코드   | 설계 문서의 상태 전이표(`01_ui_flow.md`) | 실제 `.update({status:...})`/상태 세터 코드                     | 맵 존재 확인만 하고 모든 업데이트 코드를 추적 안 하면 누락 놓침 |
| 5   | 호출 경로 누락               | 계약별 진입점과 인증 조건                | 실제 호출 코드 또는 외부 호출 설정·계약                         | 웹훅·Cron·Action에 프론트 조회 훅을 요구하면 오판함             |
| 6   | 즉시 응답 ↔ 비동기 결과 혼동 | route가 즉시 반환하는 shape              | 프론트가 접근하는 필드(비동기 결과 필드를 즉시 응답에서 읽는지) | 동기/비동기 구분 없이 타입만 보면 놓침                          |
| 7   | 옵셔널 필드 처리             | 스키마의 optional/nullable 정의          | 양쪽의 null/undefined 처리 코드                                 | 한쪽만 옵셔널 처리하면 다른 쪽에서 크래시                       |

## 2. 판정 절차

1. **확정된 프로젝트 컨벤션과 기능 계약을 우선한다.** `01_api_contract.md`, `01_db_schema.md`, `01_ui_flow.md`에서 적용할 조건을 확인한다. 기존 구현은 참고 사례로만 사용한다.
2. **재검증 라운드(round ≥ 2)에서는 7기준보다 먼저 이전 라운드의 지시 항목을 하나씩 대조한다.** 미반영 항목이 있으면 그것을 첫 번째 근거로 기록한다 — 설계 문서에 옮겨지지 않은 지시는 구현에 절대 도달하지 않으므로, 같은 결함이 다음 라운드로 그대로 전파된다
3. 생산자와 소비자 코드 또는 외부 호출 계약을 같은 턴에 읽는다.
4. 일곱 기준을 순서대로 대조하고 적용되지 않는 항목은 이유를 남긴다. 위반 근거는 파일과 줄 번호로 기록한다.
5. 판정:
   - **PASS** — 적용되는 기준을 모두 충족한다.
   - **FIX** — 부분 수정으로 해결 가능(필드명 하나 틀림, null 처리 누락 등). 담당 구현자에게 구체 수정 지시.
   - **REDO** — 설계 자체가 실제 요구를 충족하지 못해 계약 수정이 필요하다. 담당자와 리더에게 근거를 알린다. 확정된 계약 안에서 구현만 고칠 수 있으면 FIX로 판정한다.
6. 판정 결과를 `_workspace/{domain}/{name}/03_boundary/{endpoint-slug}.json`에 기록 (형식은 아래 3절)

## 3. REDO 카운터 — 파일 기반 영속

에이전트는 매번 새로 스폰되거나 컨텍스트가 길어질 수 있으므로, REDO 횟수를 **반드시 파일에 저장**한다 (메모리로만 들고 있으면 유실됨).

`_workspace/{domain}/{name}/03_boundary/{endpoint-slug}.json`:

```json
{
  "endpoint": "/api/mobile-invitations",
  "rounds": [
    {
      "round": 1,
      "verdict": "REDO",
      "reason": "...",
      "at": "2026-07-31T10:00:00Z"
    },
    {
      "round": 2,
      "verdict": "REDO",
      "reason": "...",
      "at": "2026-07-31T10:20:00Z"
    }
  ],
  "redoCount": 2,
  "forcedPass": false
}
```

**파일 규약 — 어기면 리더가 집계할 수 없다.**

- 파일명은 `{endpoint-slug}.json` 하나로 통일한다. 경계면이 아닌 사전 조사·기준선 메모를 `00_preconditions.json`, `_baseline.json` 같은 이름으로 같은 디렉토리에 섞지 않는다 — 그런 내용은 SendMessage로 리더에게 보내거나 판정 파일의 `rounds[].reason`에 넣는다
- `verdict` 값은 **`"PASS"` | `"FIX"` | `"REDO"` 셋 중 하나의 문자열만** 허용한다. 설명·판단 근거·예외 사유는 전부 `reason`에 쓴다. `verdict`에 산문을 넣으면 그 라운드는 집계에서 누락된다
- `rounds[]`는 append-only다. 이전 라운드를 덮어쓰지 않는다

- 매 판정마다 이 파일을 Read → 기존 `redoCount` 확인 → 새 라운드 append → Write
- **같은 엔드포인트에서 `redoCount`가 2에 도달한 상태로 또 REDO 판정이 나오면**: `forcedPass: true`로 바꾸고 `verdict`는 그대로 REDO로 기록하되 실질 처리는 PASS로 넘긴다(다음 엔드포인트 진행 차단하지 않음)
- 이때 `_workspace/{domain}/{name}/03_boundary/MANUAL_INTERVENTION_REQUIRED.md`에 한 줄 추가: `- {endpoint}: 2회 REDO 초과, 강제 PASS. 사유: {요약}`
- 리더에게 SendMessage로 즉시 에스컬레이션 (다음 통합 리포트까지 기다리지 않는다)

## 4. 판정 리포트 형식

담당 구현자에게 보내는 SendMessage에는 판정 근거가 되는 파일과 줄 번호를 적는다. FIX·REDO는 수정 방향도 포함한다. 다음은 초대장 조회에서 두 기준을 확인한 예다.

```text
판정: PASS (기준 1·7)
경계면: GET /api/mobile-invitations/[orderId] ↔ useFetchMobileInvitation
기준: #1 응답 래핑, #7 nullable 처리
생산자: src/app/api/mobile-invitations/[orderId]/route.ts:15에서 초대장이 없으면 routeSuccess(null)을 반환한다.
소비자: src/app/(account)/my-orders/[orderId]/mobile-invitation/_hooks/useFetchMobileInvitation.ts:11에서 fetcher<MobileInvitationEditor | null>(url)로 data를 받는다.
결과: 두 기준 모두 일치한다. 정상 응답의 null은 SWR이 아직 데이터를 받지 못한 undefined와 구별한다.
```
