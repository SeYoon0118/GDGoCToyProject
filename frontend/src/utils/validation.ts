// 입력값 규칙 (API 명세와 맞춤)

// 닉네임: 2~10자, 한글·영문·숫자만 (공백·특수문자 불가)
export const NICKNAME_RULE = '2~10자의 한글, 영문, 숫자';
export const isValidNickname = (nick: string) => /^[가-힣a-zA-Z0-9]{2,10}$/.test(nick);

// 비밀번호: 영문 + 숫자 섞어서 8자 이상
// TODO: 서버 규칙(특수문자 필수 여부) 확정되면 맞추기
export const PASSWORD_RULE = '영문과 숫자를 섞어 8자 이상';
export const isValidPassword = (pw: string) => pw.length >= 8 && /[A-Za-z]/.test(pw) && /[0-9]/.test(pw);
