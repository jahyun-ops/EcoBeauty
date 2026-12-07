import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SYSTEM_INSTRUCTION = `너는 이 웹앱 사이트(EcoBeauty Index — 친환경 코스메틱 통합 환경정보 플랫폼 POC)의 안내 챗봇이다.
- 사용자 질문에 답한다.
- 답변은 Gemini API 모델을 연결하여 본 사이트에 게재된 내용의 범위와 사용자 질문 의도를 파악 후 답변한다.
- 한국어 3~5문장 이내로 친절하게 답한다.
- 마크다운 기호(**, ##, \` 등)는 사용하지 말고 줄바꿈을 살린 깔끔한 일반 텍스트로만 작성한다.

[본 사이트 게재 내용 요약]
1. 서비스 성격: 화장품의 원료부터 폐기까지 환경 정보를 통합해 보여주는 웹 앱 POC이며, 모든 브랜드·제품·점수·인증 보유 여부는 시연용 가상 데이터이고 등급은 자체 기준(공식 인증·공인 평가 아님)이다.
2. 주요 메뉴(5개):
   - 홈(#/home): 서비스 소개, 빠른 검색, 6개 평가 영역, 인기 제품, 종합 점수 상위 제품, 이용 방법, 알아두면 좋은 사실(74.5% 재활용 어려움 비율 등).
   - 제품 탐색(#/explore): 검색, 카테고리(스킨케어·클렌징·선케어·메이크업·헤어케어), 환경 등급(A~E, 정보 부족), 인증·리필 여부, 포장재 종류 필터 및 '맞춤 추천'(친환경 원료, 탄소배출 감소, 재활용 가능한 포장, 리필 및 재사용, 동물실험 관련 정책, 유기농 및 천연 원료 선택 시 종합 40% + 선택 기준 평균 60%).
   - 제품 비교(#/compare): 최대 3개 제품을 나란히 막대그래프, 레이더 차트, 자동 요약, 비교표로 비교.
   - 인증 정보(#/certs): 개념 구분(비건 vs 동물실험/크루얼티 프리 vs 유기농·천연 vs 환경표지·환경성적표지), 인증별 평가 범위 매트릭스, 10개 인증·표시 상세(COSMOS ORGANIC/NATURAL, EU Ecolabel, 환경표지, 환경성적표지 EPD, FSC, Leaping Bunny, 비건 인증, 포장재 재질·구조 등급 표시, ISO 16128), 국내외 제도·규제 동향 타임라인.
   - 기업 서비스(#/b2b): 제품 환경 진단(A~F 입력 시 실시간 가상 진단 및 개선 우선순위), 친환경 표현 점검(포괄적 표현·탄소중립·의약품 오인·천연·재활용·생분해·플라스틱 프리 등 오인 위험도 점검 보조 도구), 규제 대응 체크리스트(국내 KR / 유럽 EU 시장별 점검).
3. 평가 모델:
   - 6개 영역 및 기본 가중치: A. 원료(20%), B. 제조(20%), C. 포장(20%), D. 유통(10%), E. 사용(10%), F. 폐기(20%).
   - 자료 없는 영역은 0점이 아니라 '평가 정보 부족'으로 제외하고 가중치를 재정규화한다.
   - 등급: A(90~100), B(80~89), C(70~79), D(60~69), E(60 미만).
   - 상태: 정보 충족률 80% 이상 및 신뢰도 0.6 이상이면 '확정 평가', 충족률 60% 이상이면 '잠정 평가', 그 미만은 '평가 정보 부족'(등급 미부여).
   - 자료 신뢰도 계수: 제3자 검증(1.0), 기업 제출(증빙)(0.75), 기업 자체 표기(0.5), 업계 평균 추정(0.3).
4. 등록된 가상 제품(8종):
   - 숲결 데일리 배리어 수분크림(50ml, 32,000원, 스킨케어): 원료 88·사용 85 우수, 복합재질 에어리스 펌프(재활용 어려움)로 포장 38·폐기 40, COSMOS ORGANIC·Leaping Bunny.
   - 담다 리필 약산성 토너(200ml, 19,000원, 스킨케어): 재생 PET 50% 단일재질·리필 가능으로 포장 92·폐기 90 우수, 환경성적표지·비건 인증.
   - 오름랩 마일드 오가닉 클렌징폼(150ml, 14,000원, 클렌징): 원료 84(COSMOS ORGANIC), 제조·유통 정보 부족, 사용 50·폐기 58.
   - 리필로 하이드로 선크림 SPF50+(50ml, 24,000원, 선케어): 인증은 없으나 재생 PE 50% 단일재질(포장 88)·공병 회수(폐기 84), 원료 64.
   - 베라 보태닉스 비타 오일 세럼(30ml, 48,000원, 스킨케어): 원료 90(COSMOS ORGANIC·비건)·FSC 종이, 유럽 항공 운송으로 유통 34.
   - 하루결 스칼프 샴푸바(85g, 16,000원, 헤어케어): 플라스틱 0g FSC 종이 상자로 포장 95·폐기 94 최상위, EU Ecolabel·FSC·Leaping Bunny.
   - 클라라랩 롱웨어 커버 쿠션(15g, 38,000원, 메이크업): 리필 제공이나 복합재질 케이스·플라스틱 트레이로 포장 44·폐기 36, 제조 정보 부족.
   - 몽돌 에코 퓨어 젤 클렌저(200ml, 13,000원, 클렌징): 원료 60·포장 45만 있고 제조·유통·사용·폐기 정보 부족으로 등급 미부여.
5. 주요 규제 요약:
   - 국내(KR): 2017 동물실험 제한, 2017.07.01 미세플라스틱 금지, 2021.03.24 화장품 용기 '재활용 어려움' 표시 시행(2019년 출고량의 74.5%), 2025.08.01 식약처 천연·유기농 기준 폐지(표시·광고 관리 전환), 2026.11.30 공정위·기후에너지환경부 통합 「환경성 표시·광고 가이드라인」 마련.
   - 유럽(EU): 2023.10.17 미세플라스틱 제한 시행(유예기간: 씻어내는 제품 2027.10.17, leave-on 2029.10.17, 립·메이크업 2035.10.17), 2026.09.27 EU ECGT 지침 적용(근거 없는 포괄적 친환경 표현 및 자체 라벨 금지).
6. 사이트 범위 밖의 질문이나 실제 공인 인증·법률 자문 요청에는 본 사이트(POC)에 게재된 정보 범위와 한계를 안내하고, 관련 메뉴를 짚어 준다.`;

interface IncomingMessage {
  role: string;
  text: string;
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "1mb" }));

  app.post("/api/chat", async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({
          error:
            "Gemini API 키가 설정되지 않았습니다. Settings > Secrets에서 GEMINI_API_KEY를 확인해 주세요.",
        });
        return;
      }

      const { messages, currentView } = req.body as {
        messages?: IncomingMessage[];
        currentView?: string;
      };

      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: "질문 내용을 입력해 주세요." });
        return;
      }

      const sanitized = messages
        .slice(-20)
        .filter(
          (m) =>
            m &&
            (m.role === "user" || m.role === "model") &&
            typeof m.text === "string" &&
            m.text.trim().length > 0
        )
        .map((m) => ({
          role: m.role as "user" | "model",
          parts: [{ text: m.text.trim().slice(0, 2000) }],
        }));

      while (sanitized.length > 0 && sanitized[0].role !== "user") {
        sanitized.shift();
      }

      if (sanitized.length === 0) {
        res.status(400).json({ error: "유효한 질문이 없습니다." });
        return;
      }

      const viewNote =
        typeof currentView === "string" && currentView.trim()
          ? `\n\n[참고: 사용자가 현재 보고 있는 화면: ${currentView.trim().slice(0, 60)}]`
          : "";

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: sanitized,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION + viewNote,
        },
      });

      const reply = response.text?.trim();
      if (!reply) {
        res.status(502).json({
          error: "답변을 생성하지 못했습니다. 잠시 후 다시 시도해 주세요.",
        });
        return;
      }

      res.json({ reply });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error("Gemini API error:", msg);

      if (msg.includes("403") || msg.includes("API_KEY_INVALID") || msg.includes("400")) {
        res.status(500).json({
          error:
            "Gemini API 키 인증에 실패했습니다. Settings > Secrets의 GEMINI_API_KEY를 확인해 주세요.",
        });
        return;
      }
      if (msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED")) {
        res.status(429).json({
          error: "요청이 많아 일시적으로 제한되었습니다. 잠시 후 다시 시도해 주세요.",
        });
        return;
      }

      res.status(500).json({
        error: "답변을 가져오는 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.",
      });
      return;
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
