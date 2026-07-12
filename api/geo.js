// Vercel이 서버리스 함수 요청에 자동으로 붙여주는 지역 헤더를 그대로 읽어서
// 방문자의 국가 코드만 반환한다 (외부 IP 조회 API 불필요).
module.exports = function handler(req, res) {
  const country = req.headers['x-vercel-ip-country'] || null;
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({ country });
};
