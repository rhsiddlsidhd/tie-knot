# Contract Test

## Purpose

실제 외부 API를 호출해 응답이 **지금도 앱이 기대하는 형식인지** 정기적으로 확인한다. 다른 테스트가
쓰는 대역은 준비된 응답을 처리하는지만 증명하며, 외부 서비스의 현재 응답은 증명하지 않는다.

Pact의 consumer-driven contract testing과는 다른 방식이다.

## Location and Command

- 파일: `test/contract/<service>.contract.test.ts`
- 설정: [`vitest.contract.config.ts`](../../vitest.contract.config.ts)
- 명령: `npm run test:contract`
- 정기 실행: [`contract.yml`](../../.github/workflows/contract.yml)이 매일 한 번 실행한다.

`npm test`와 PR 검사에는 포함하지 않는다. 외부 장애가 코드 변경을 막지 않게 하기 위해서다.

## Rules

1. 제품의 adapter를 그대로 호출해 요청 구성과 응답 처리 코드를 함께 통과시킨다.
2. 값이 아니라 앱이 읽는 필드의 존재와 형식을 확인한다.
3. 읽기 요청만 보낸다. 결제처럼 비용이나 상태 변경이 생기는 흐름은 포함하지 않는다.
4. 필요한 환경변수가 없으면 건너뛰지 않고 변수 이름을 밝혀 실패한다.
5. 재시도로 실패를 숨기지 않는다.

## Targets

| API                        | 확인하는 형식                       | 환경변수                                        |
| -------------------------- | ----------------------------------- | ----------------------------------------------- |
| PortOne 은행 목록          | `items[].bank`, `items[].name.ko`   | 없음                                            |
| 카카오 주소 검색           | `documents[].x`·`y`가 숫자형 문자열 | `KAKAO_REST_API_KEY`                            |
| 서울 열린데이터광장 지하철 | 각 행의 `STATION_NM`, `LINE_NUM`    | `SUBWAY_SEOUL_BASE_URL`, `SEOUL_PUBLIC_API_KEY` |

PortOne 결제 조회는 실제 결제가 필요하므로 이 검증의 범위 밖이다.

## When It Fails

1. 요청 오류, 인증 만료, 서비스 장애, 호출 제한, 응답 형식 변경 중 무엇인지 먼저 구분한다.
2. 형식이 바뀌었으면 adapter를 수정하고 새 응답 사례로 Unit Test를 갱신한다.
3. Unit Test와 `npm run test:contract`를 모두 다시 실행한다. 대역만 새 형식으로 고치고 끝내지 않는다.
