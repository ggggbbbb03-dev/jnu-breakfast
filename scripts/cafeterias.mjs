// 식당 목록과 운영 정보.
// cheonwon.weekdays 는 천원의 아침밥 운영 요일 (0=일 ~ 6=토).
// closedOnHolidays: 원본에 '공휴일 휴무'가 적힌 식당. 나머지 식당은 공휴일 운영 여부를 알 수 없어 화면에 '확인 필요'로 표시한다.
// times 는 화면의 "운영 중/마감" 표시용 끼니별 시간. [평일, 주말]로 다르면 배열로 적는다.
// prices 는 카드에 보여 줄 끼니별 가격 요약.
// 메뉴는 매번 학교 페이지에서 가져오지만, 운영시간·가격 같은 안내 문구는 표 바깥에 자유 형식으로
// 적혀 있어 자동으로 읽기 어렵다. 아래 값은 checkedAt 날짜에 원본 페이지를 보고 옮긴 것이다.

const BASE = 'https://www.jejunu.ac.kr/camp/stud/foodmenu';

export const CHECKED_AT = '2026-10-19';

export const cafeterias = [
  {
    id: 'dorm6',
    name: '학생생활관 6호관',
    operator: '아이비푸드',
    url: `${BASE}/fixfirst.htm`,
    scrape: true,
    // 업체(아이비푸드) 게시판에 다음 주 식단표 그림이 먼저 올라온다. 학교 페이지에 없는 날은 그 그림을
    // Gemini 로 읽은 메뉴를 보여 주고, 읽기에 실패하면 그림을 그대로 보여 준다 (scripts/gemini.mjs).
    weekImage: true,
    cheonwon: {
      weekdays: [1, 2, 3, 4, 5, 6],
      hours: '월~토 07:30~09:30 (일요일 미운영)',
      price: '1,000원 (재학생만)',
      note: '간편식은 50개 한정',
    },
    hours: ['조식 월~토 07:30~09:30', '중식 월~금 11:40~13:30 / 토·일 11:40~13:00', '석식 매일 17:00~19:00'],
    times: { breakfast: '07:30-09:30', lunch: ['11:40-13:30', '11:40-13:00'], dinner: '17:00-19:00' },
    prices: { lunch: '6,000원', dinner: '6,000원' },
    location: '학생생활관 6호관 F동 지하1층',
  },
  {
    id: 'baekdu',
    name: '백두관',
    operator: '생활협동조합',
    url: `${BASE}/firstfixmenu.htm`,
    scrape: true,
    // 가격표에 08:30~10:00 / 1,000원 줄이 있지만 항목 이름이 비어 있어 천원의 아침밥으로 단정하지 않는다.
    cheonwon: null,
    hours: ['라면(밥) 08:30~10:00', '중식 11:00~14:30', '일품 11:30~ (한정수량)', '석식 17:00~18:30'],
    times: { lunch: '11:00-14:30', dinner: '17:00-18:30' },
    prices: { lunch: '6,500원 · 일품 7,000원', dinner: '6,500원' },
    location: '아라캠퍼스 백두관',
  },
  {
    id: 'sara',
    name: '사라캠퍼스',
    operator: '',
    url: `${BASE}/secondfixmenu.htm`,
    scrape: true,
    cheonwon: null,
    hours: ['중식 11:00~14:00', '석식 17:00~19:00'],
    times: { lunch: '11:00-14:00', dinner: '17:00-19:00' },
    prices: { lunch: '6,000원 (비구성원 7,000원)', dinner: '7,000원' },
    location: '사라캠퍼스(교육대학)',
  },
];
