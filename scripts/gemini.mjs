// 6호관 업체 게시판의 주간식단표 그림(public/data/dorm6-week.jpg)을 Gemini 로 읽어 날짜·끼니별 메뉴로 바꾼다.
// - 키는 GitHub 저장소 Secrets 의 GEMINI_API_KEY 로만 받는다 (저장소 파일에 적지 않는다).
// - 모델은 GEMINI_MODEL 로 정할 수 있고, 비워 두면 쓸 수 있는 모델 목록에서 가장 새 'gemini-N-flash' 를 고른다.
// - 그림을 잘못 읽을 수 있으므로 화면에는 'AI로 읽은 메뉴'라고 적고 원본 그림 링크를 함께 보여 준다.

const API = 'https://generativelanguage.googleapis.com/v1beta';
const WEEKDAYS = ['월', '화', '수', '목', '금', '토', '일'];
// 그림의 줄 이름 → 학교 페이지와 같은 끼니 이름
const MEAL_NAMES = { 간편식: '조식(간편식)', 조식: '조식(일반식)', 중식: '중식', 석식: '석식' };

const PROMPT = `이 그림은 대학교 기숙사 식당의 주간 식단표다. 표의 열은 요일(월~일), 행은 끼니(간편식, 조식, 중식, 석식)다.
표에 적힌 그대로 옮겨라. 추측하거나 없는 메뉴를 만들지 마라.
- columns: 표의 요일 열마다 하나씩. weekday 는 '월'~'일' 한 글자, printedDate 는 열 머리에 적힌 날짜를 'M/D' 형식으로 (안 보이면 빈 문자열).
- meals: 그 요일 열의 각 끼니 칸. row 는 행 이름(간편식/조식/중식/석식) 그대로.
- items: 칸 안의 메뉴를 위에서 아래 순서로 한 줄에 하나씩. 메뉴 이름만 적고 장식 기호는 빼라.
- 칸이 비어 있거나, 여러 칸을 합친 안내문·그림(예: 운영 안내, 방학 인사)만 있으면 items 는 빈 배열로 두고 note 에 그 안내문을 짧게 적어라.
- 표 바깥의 문구(제목, 아래쪽 안내)는 넣지 마라.`;

const SCHEMA = {
  type: 'OBJECT',
  properties: {
    columns: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          weekday: { type: 'STRING' },
          printedDate: { type: 'STRING' },
          meals: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                row: { type: 'STRING' },
                items: { type: 'ARRAY', items: { type: 'STRING' } },
                note: { type: 'STRING' },
              },
              required: ['row', 'items'],
            },
          },
        },
        required: ['weekday', 'meals'],
      },
    },
  },
  required: ['columns'],
};

function addDays(iso, n) {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
}

function clean(text, max) {
  const s = String(text ?? '').replace(/\s+/g, ' ').trim();
  return s.length > max ? '' : s;
}

// Gemini 가 준 표를 menus.json 의 days 형식으로 바꾸고 검사한다. 이상하면 오류를 던진다.
// week.start 는 그 주 월요일 (ibfood.mjs 의 weekAfter).
export function toDays(raw, week) {
  if (!Array.isArray(raw?.columns)) throw new Error('응답에 columns 가 없습니다');
  const days = [];
  for (const column of raw.columns) {
    const index = WEEKDAYS.indexOf(clean(column.weekday, 3).replace('요일', ''));
    if (index < 0) throw new Error(`알 수 없는 요일: ${column.weekday}`);
    const date = addDays(week.start, index);
    if (date > week.end) continue;
    if (days.some((d) => d.date === date)) throw new Error(`요일이 두 번 나왔습니다: ${column.weekday}`);
    // 그림에 적힌 날짜가 있으면 게시글 날짜로 계산한 주와 맞는지 본다 (다른 주 그림을 잘못 받은 경우)
    const printed = clean(column.printedDate, 10).match(/^(\d{1,2})\s*[/.월]\s*(\d{1,2})/);
    if (printed && (Number(printed[1]) !== Number(date.slice(5, 7)) || Number(printed[2]) !== Number(date.slice(8)))) {
      throw new Error(`그림의 날짜(${column.printedDate})가 ${date} 와 다릅니다`);
    }
    const meals = [];
    for (const cell of column.meals ?? []) {
      const name = MEAL_NAMES[clean(cell.row, 10)];
      if (!name || meals.some((m) => m.name === name)) continue;
      const items = (cell.items ?? []).map((i) => clean(i, 30).replace(/^[★☆*·\-\s]+|[★☆\s]+$/g, '')).filter(Boolean).slice(0, 15);
      const meal = { name, items, cheonwon: false, limit: null, closed: items.length === 0 };
      if (meal.closed) meal.note = clean(cell.note, 80) || '미운영';
      meals.push(meal);
    }
    meals.sort((a, b) => Object.values(MEAL_NAMES).indexOf(a.name) - Object.values(MEAL_NAMES).indexOf(b.name));
    days.push({ date, weekday: WEEKDAYS[index], meals });
  }
  days.sort((a, b) => a.date.localeCompare(b.date));
  if (!days.some((d) => d.meals.some((m) => !m.closed))) throw new Error('읽은 메뉴가 하나도 없습니다');
  return days;
}

async function call(url, init, attempts = 3) {
  let lastError;
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url, { ...init, signal: AbortSignal.timeout(90_000) });
      const body = await res.json().catch(() => ({}));
      if (res.ok) return body;
      lastError = new Error(`HTTP ${res.status} ${body.error?.status ?? ''}`.trim());
      if (res.status !== 429 && res.status < 500) break; // 키·모델 이름 문제는 다시 해도 같다
    } catch (err) {
      lastError = err;
    }
    if (i < attempts - 1) await new Promise((r) => setTimeout(r, 5000 * 2 ** i));
  }
  throw lastError;
}

// 'gemini-2.5-flash' 처럼 정식 이름의 flash 모델을 버전이 높은 것부터 (lite·preview 등은 뺀다)
export function rankModels(models) {
  return models
    .filter((m) => (m.supportedGenerationMethods ?? []).includes('generateContent'))
    .map((m) => m.name.replace(/^models\//, ''))
    .map((name) => ({ name, version: name.match(/^gemini-(\d+(?:\.\d+)?)-flash$/)?.[1] }))
    .filter((m) => m.version)
    .sort((a, b) => Number(b.version) - Number(a.version))
    .map((m) => m.name);
}

export function pickModel(models) {
  return rankModels(models)[0] ?? null;
}

// 쓸 모델 후보. GEMINI_MODEL 이 있으면 그것만, 없으면 최신 flash 부터 두 개까지 (하나가 붐비면 다음 것)
async function chooseModels(key) {
  if (process.env.GEMINI_MODEL) return [process.env.GEMINI_MODEL];
  const body = await call(`${API}/models?pageSize=1000`, { headers: { 'x-goog-api-key': key } });
  const models = rankModels(body.models ?? []).slice(0, 2);
  if (!models.length) throw new Error('쓸 수 있는 gemini-N-flash 모델이 없습니다 (GEMINI_MODEL 로 직접 정해 주세요)');
  return models;
}

// image: jpg 바이트, week: { start, end }. 돌려주는 값: { model, days }
export async function readWeekImage(image, week, key = process.env.GEMINI_API_KEY) {
  if (!key) throw new Error('GEMINI_API_KEY 가 없습니다');
  const errors = [];
  for (const model of await chooseModels(key)) {
    try {
      return { model, days: await readWith(model, image, week, key) };
    } catch (err) {
      errors.push(`${model}: ${err.message}`);
      // 붐빔(429·503)일 때만 다음 모델로. 응답 내용이 이상한 경우는 다른 모델로 덮지 않는다
      if (!/HTTP (429|5\d\d)/.test(err.message)) break;
    }
  }
  throw new Error(errors.join(' / '));
}

async function readWith(model, image, week, key) {
  const body = await call(`${API}/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST',
    headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{
        parts: [
          { text: PROMPT },
          { inlineData: { mimeType: 'image/jpeg', data: Buffer.from(image).toString('base64') } },
        ],
      }],
      generationConfig: { temperature: 0, responseMimeType: 'application/json', responseSchema: SCHEMA },
    }),
  });
  const text = (body.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? '').join('');
  if (!text) throw new Error(`빈 응답 (${body.candidates?.[0]?.finishReason ?? body.promptFeedback?.blockReason ?? '이유 모름'})`);
  return toDays(JSON.parse(text), week);
}
