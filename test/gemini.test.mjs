import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toDays, pickModel } from '../scripts/gemini.mjs';

const WEEK = { start: '2026-12-21', end: '2026-12-27' };

// 2026년 12월 4주차 그림(방학 직전 주)을 옮긴 응답 모양
const RAW = {
  columns: [
    {
      weekday: '월', printedDate: '12/21', meals: [
        { row: '간편식', items: [], note: '2027년 천원의아침밥 사업 운영 전까지 조식은 일반식만 운영 (6,000원)' },
        { row: '조식', items: ['백미밥', '돈순두부찌개', '오징어까스*타르타르s', '배추김치'] },
        { row: '중식', items: ['흑돈폭찹스테이크', '크림스프', ' 추가밥 '] },
        { row: '석식', items: ['백미밥', '해물짬뽕만두국', '★'] },
      ],
    },
    { weekday: '화', printedDate: '12/22', meals: [{ row: '석식', items: [] }, { row: '조식', items: ['백미밥', '청양콩나물국'] }] },
    { weekday: '수', printedDate: '12/23', meals: [{ row: '중식', items: [], note: '12월 28일에 만나요' }] },
  ],
};

test('그림 응답을 날짜·끼니별 식단으로 바꾼다', () => {
  const days = toDays(RAW, WEEK);
  assert.deepEqual(days.map((d) => d.date), ['2026-12-21', '2026-12-22', '2026-12-23']);
  const [mon, tue, wed] = days;
  assert.deepEqual(mon.meals.map((m) => m.name), ['조식(간편식)', '조식(일반식)', '중식', '석식']);
  assert.equal(mon.meals[0].closed, true);
  assert.match(mon.meals[0].note, /일반식만 운영/);
  assert.deepEqual(mon.meals[2].items, ['흑돈폭찹스테이크', '크림스프', '추가밥']);
  assert.deepEqual(mon.meals[3].items, ['백미밥', '해물짬뽕만두국']);
  assert.equal(mon.meals[1].cheonwon, false);
  // 끼니 순서는 조식 → 중식 → 석식, 빈 칸은 미운영
  assert.deepEqual(tue.meals.map((m) => [m.name, m.closed]), [['조식(일반식)', false], ['석식', true]]);
  assert.equal(tue.meals[1].note, '미운영');
  assert.equal(wed.meals[0].note, '12월 28일에 만나요');
});

test('그림의 날짜가 계산한 주와 다르면 오류', () => {
  const raw = { columns: [{ weekday: '월', printedDate: '12/14', meals: [{ row: '중식', items: ['밥'] }] }] };
  assert.throws(() => toDays(raw, WEEK), /다릅니다/);
});

test('메뉴가 하나도 없거나 요일을 모르면 오류', () => {
  assert.throws(() => toDays({ columns: [{ weekday: '월', meals: [{ row: '중식', items: [] }] }] }, WEEK), /하나도 없습니다/);
  assert.throws(() => toDays({ columns: [{ weekday: 'Mon', meals: [] }] }, WEEK), /알 수 없는 요일/);
  assert.throws(() => toDays({}, WEEK), /columns/);
});

test('정식 이름의 flash 모델 중 가장 새 것을 고른다', () => {
  const gen = ['generateContent'];
  const models = [
    { name: 'models/gemini-2.5-flash', supportedGenerationMethods: gen },
    { name: 'models/gemini-3-flash', supportedGenerationMethods: gen },
    { name: 'models/gemini-3.5-flash-lite', supportedGenerationMethods: gen },
    { name: 'models/gemini-4-flash-preview', supportedGenerationMethods: gen },
    { name: 'models/gemini-3.5-flash', supportedGenerationMethods: ['embedContent'] },
  ];
  assert.equal(pickModel(models), 'gemini-3-flash');
  assert.equal(pickModel([]), null);
});
