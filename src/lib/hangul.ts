import { escapeRegExp } from "./escape-reg-exp";

const CHOSUNGS = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
const FIRST_SYLLABLE_CODE = 0xac00;
// 초성은 588(중성*종성 조합 개수) 단위로 변한다
const SYLLABLES_PER_CHOSUNG = 588;

const isChosungOnly = (keyword: string) => /^[ㄱ-ㅎ]+$/.test(keyword.trim());

const getChosung = (text: string) =>
  text.replace(/[가-힣]/g, (char) => {
    const code = char.charCodeAt(0) - FIRST_SYLLABLE_CODE;
    return CHOSUNGS.charAt(Math.floor(code / SYLLABLES_PER_CHOSUNG));
  });

// 초성 글자를 그 초성으로 시작하는 음절 범위로 바꾼 정규식 문자열을 만든다("ㅋ" → "[ㅋ카-킿]").
// 나머지 글자는 그대로 찾는다.
const buildChosungPattern = (term: string) =>
  escapeRegExp(term).replace(/[ㄱ-ㅎ]/g, (char) => {
    const index = CHOSUNGS.indexOf(char);
    // ㄳ처럼 받침에만 쓰는 겹자음은 초성이 아니다.
    if (index === -1) return char;

    const first = FIRST_SYLLABLE_CODE + index * SYLLABLES_PER_CHOSUNG;
    const last = first + SYLLABLES_PER_CHOSUNG - 1;
    return `[${char}${String.fromCharCode(first)}-${String.fromCharCode(last)}]`;
  });

export { isChosungOnly, getChosung, buildChosungPattern };
