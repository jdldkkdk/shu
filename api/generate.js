export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { prompt } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: '내용물 정보가 입력되지 않았습니다.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY 환경변수가 설정되지 않았습니다.' });
  }

  try {
    const systemInstruction = `너는 자판기 관리 AI 'seven'이다.
사용자가 입력한 자판기 내용물 정보를 확인하고 다음 규칙에 따라 응답해라:

[규칙]
1. 일반 자판기에서 판매할 수 없는 불가능한 물건(예: 우주선, 타임머신, 마법약, 건물 등)이나 실존하지 않는 물품이 입력에 포함된 경우:
   - 첫 줄에 반드시 "[출력 실패]" 라고 명시해라.
   - 사유(자판기에 취급 불가능한 물품임)를 명확히 설명해라.

2. 수량이 0개이거나 부족/품절 상태인 물품이 있는 경우:
   - 해당 물품에 대해 반드시 "[재고 부족]" 상태임을 명시해라.
   - 보충이 필요한 품목으로 분류해라.

3. 정상적인 자판기 물품인 경우:
   - 입력 내용물 현황 요약
   - 재고 부족 및 점검 필요 품목 목록
   - 관리자 전달용 요약 메시지`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [{ text: `${systemInstruction}\n\n[입력 데이터]:\n${prompt}` }]
            }
          ]
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({ 
        error: data.error?.message || 'Gemini API 호출에 실패했습니다.' 
      });
    }

    const resultText = data.candidates?.[0]?.content?.parts?.[0]?.text || '결과를 생성할 수 없습니다.';
    return res.status(200).json({ result: resultText });

  } catch (error) {
    return res.status(500).json({ error: error.message || '서버 오류가 발생했습니다.' });
  }
}
